"use client";

import { useState, useEffect } from "react";
import { formatCurrency } from "@/lib/utils/currency";
import { ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Trash2, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type TransactionWithRelations = Database["public"]["Tables"]["transactions"]["Row"] & {
  categories?: { name: string; icon: string | null } | null;
  accounts?: { name: string } | null;
};

type FilterType = "all" | "expense" | "income" | "transfer" | "excluded";

export default function TransactionsPage() {
  const supabase = createClient();
  const [transactions, setTransactions] = useState<TransactionWithRelations[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");

  async function loadTransactions() {
    setLoading(true);
    const { data } = await supabase
      .from("transactions")
      .select("*, categories(name, icon), accounts(name)")
      .order("date", { ascending: false })
      .order("created_at", { ascending: false });

    if (data) setTransactions(data as TransactionWithRelations[]);
    setLoading(false);
  }

  useEffect(() => {
    loadTransactions();
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this transaction? Account balance will be adjusted.")) return;

    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) {
      alert(`Error deleting transaction: ${error.message}`);
    } else {
      loadTransactions();
    }
  }

  const filteredTransactions = transactions.filter((tx) => {
    // Search query
    const matchesSearch =
      tx.payee.toLowerCase().includes(search.toLowerCase()) ||
      (tx.categories?.name && tx.categories.name.toLowerCase().includes(search.toLowerCase())) ||
      (tx.notes && tx.notes.toLowerCase().includes(search.toLowerCase()));

    if (!matchesSearch) return false;

    // Filter type
    if (filter === "all") return true;
    if (filter === "expense") return tx.type === "expense" && !tx.is_internal_transfer;
    if (filter === "income") return tx.type === "income" && !tx.is_internal_transfer;
    if (filter === "transfer") return tx.type === "transfer" || tx.is_internal_transfer;
    if (filter === "excluded") return tx.exclude_from_spendable;

    return true;
  });

  return (
    <div className="flex flex-col gap-4 px-4">
      {/* Title */}
      <div>
        <h1 className="text-xl font-bold tracking-tight text-foreground">Ledger</h1>
        <p className="text-xs text-zinc-500">Every manual expense, income, and transfer.</p>
      </div>

      {/* Search Input */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-zinc-400" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by payee, category, notes..."
          className="w-full rounded border border-border bg-background py-2 pl-9 pr-3 text-sm text-foreground placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
        />
      </div>

      {/* Filter Tabs */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 text-xs">
        {(
          [
            { id: "all", label: "All" },
            { id: "expense", label: "Expenses" },
            { id: "income", label: "Income" },
            { id: "transfer", label: "Transfers" },
            { id: "excluded", label: "Excluded" },
          ] as { id: FilterType; label: string }[]
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setFilter(tab.id)}
            className={`whitespace-nowrap rounded px-3 py-1 font-medium transition ${
              filter === tab.id
                ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-950"
                : "border border-border bg-surface text-zinc-500 hover:text-foreground"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Transactions Feed */}
      <div className="rounded border border-border bg-surface divide-y divide-border">
        {loading ? (
          <p className="p-6 text-center text-xs text-zinc-500">Loading ledger...</p>
        ) : filteredTransactions.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-500">
            No transactions matching &quot;{filter}&quot;.
          </div>
        ) : (
          filteredTransactions.map((tx) => {
            const isIncome = tx.type === "income";
            const isTransfer = tx.type === "transfer" || tx.is_internal_transfer;

            return (
              <div key={tx.id} className="flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded ${
                      isTransfer
                        ? "bg-transfer/10 text-transfer"
                        : isIncome
                        ? "bg-income/10 text-income"
                        : "bg-expense/10 text-expense"
                    }`}
                  >
                    {isTransfer ? (
                      <ArrowLeftRight className="h-4 w-4" />
                    ) : isIncome ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium text-foreground">{tx.payee}</span>
                      {tx.exclude_from_spendable && (
                        <span className="rounded bg-surface-subtle px-1.5 py-0.2 text-[9px] font-medium text-zinc-500 border border-border">
                          Excluded
                        </span>
                      )}
                      {isTransfer && (
                        <span className="rounded bg-blue-50 dark:bg-blue-950/40 px-1.5 py-0.2 text-[9px] font-medium text-transfer border border-blue-200 dark:border-blue-900">
                          Transfer
                        </span>
                      )}
                    </div>
                    <span className="text-[11px] text-zinc-500">
                      {tx.date} • {tx.accounts?.name || "Account"}
                      {tx.categories?.name ? ` • ${tx.categories.name}` : ""}
                    </span>
                    {tx.notes && (
                      <p className="text-[11px] text-zinc-400 italic mt-0.5">{tx.notes}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`text-sm font-semibold tabular-nums ${
                      isTransfer
                        ? "text-zinc-600 dark:text-zinc-400"
                        : isIncome
                        ? "text-income"
                        : "text-foreground"
                    }`}
                  >
                    {isIncome ? "+" : isTransfer ? "" : "-"}
                    {formatCurrency(Number(tx.amount))}
                  </span>
                  <button
                    onClick={() => handleDelete(tx.id)}
                    className="text-zinc-400 hover:text-red-500 transition"
                    title="Delete Transaction"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
