"use client";

import { useState, useEffect } from "react";
import { X, ArrowRightLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type Account = Database["public"]["Tables"]["accounts"]["Row"];
type Category = Database["public"]["Tables"]["categories"]["Row"];

interface QuickAddModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function QuickAddModal({ isOpen, onClose, onSuccess }: QuickAddModalProps) {
  const supabase = createClient();

  const [type, setType] = useState<"expense" | "income" | "transfer">("expense");
  const [amount, setAmount] = useState("");
  const [payee, setPayee] = useState("");
  const [accountId, setAccountId] = useState("");
  const [destinationAccountId, setDestinationAccountId] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [date, setDate] = useState(() => new Date().toISOString().split("T")[0]);
  const [excludeFromSpendable, setExcludeFromSpendable] = useState(false);
  const [notes, setNotes] = useState("");

  const [accounts, setAccounts] = useState<Account[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    async function loadData() {
      setLoading(true);
      setError(null);

      // Fetch accounts
      const { data: accountsData } = await supabase
        .from("accounts")
        .select("*")
        .eq("is_active", true)
        .order("display_order", { ascending: true });

      // Fetch categories
      const { data: categoriesData } = await supabase
        .from("categories")
        .select("*")
        .order("name", { ascending: true });

      if (accountsData) {
        setAccounts(accountsData);
        if (accountsData.length > 0 && !accountId) {
          setAccountId(accountsData[0].id);
          if (accountsData.length > 1) {
            setDestinationAccountId(accountsData[1].id);
          }
        }
      }

      if (categoriesData) {
        setCategories(categoriesData);
        const defaultCat = categoriesData.find((c) => c.type === (type === "transfer" ? "expense" : type));
        if (defaultCat && !categoryId) {
          setCategoryId(defaultCat.id);
        }
      }

      setLoading(false);
    }

    loadData();
  }, [isOpen, type]);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid positive amount.");
      return;
    }

    if (!accountId) {
      setError("Please select an account.");
      return;
    }

    if (type === "transfer" && (!destinationAccountId || destinationAccountId === accountId)) {
      setError("Destination account must be selected and different from source.");
      return;
    }

    setSubmitting(true);

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("You must be signed in.");
      setSubmitting(false);
      return;
    }

    const isTransfer = type === "transfer";

    const { error: insertError } = await supabase.from("transactions").insert({
      user_id: user.id,
      account_id: accountId,
      destination_account_id: isTransfer ? destinationAccountId : null,
      category_id: isTransfer ? null : categoryId || null,
      type: type,
      amount: parsedAmount,
      date: date,
      payee: payee.trim() || (isTransfer ? "Internal Transfer" : "Transaction"),
      notes: notes.trim() || null,
      // Logic flags:
      is_internal_transfer: isTransfer,
      exclude_from_spendable: excludeFromSpendable,
      is_cleared: true,
    });

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    setSubmitting(false);
    // Reset form
    setAmount("");
    setPayee("");
    setNotes("");
    setExcludeFromSpendable(false);
    onSuccess?.();
    onClose();
  }

  const filteredCategories = categories.filter((c) =>
    type === "transfer" ? c.name === "Internal Transfer" : c.type === type
  );

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-none transition-opacity">
      <div className="w-full max-w-md rounded-t-xl border-t border-border bg-surface px-5 pb-safe-bottom pt-5 shadow-none max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <h3 className="text-base font-semibold text-foreground">Record Transaction</h3>
          <button
            onClick={onClose}
            className="flex h-7 w-7 items-center justify-center rounded text-zinc-400 hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {error && (
          <div className="mt-3 rounded border border-red-500/20 bg-red-50 p-2.5 text-xs text-red-700 dark:bg-red-950/30 dark:text-red-400">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* 3-way Segmented Control: Expense, Income, Transfer */}
          <div className="grid grid-cols-3 gap-1 rounded bg-surface-subtle p-1 border border-border">
            <button
              type="button"
              onClick={() => setType("expense")}
              className={`rounded py-2 text-xs font-semibold uppercase tracking-wider transition ${
                type === "expense"
                  ? "bg-expense text-expense-foreground"
                  : "text-zinc-500 hover:text-foreground"
              }`}
            >
              Expense
            </button>
            <button
              type="button"
              onClick={() => setType("income")}
              className={`rounded py-2 text-xs font-semibold uppercase tracking-wider transition ${
                type === "income"
                  ? "bg-income text-income-foreground"
                  : "text-zinc-500 hover:text-foreground"
              }`}
            >
              Income
            </button>
            <button
              type="button"
              onClick={() => setType("transfer")}
              className={`rounded py-2 text-xs font-semibold uppercase tracking-wider transition ${
                type === "transfer"
                  ? "bg-transfer text-transfer-foreground"
                  : "text-zinc-500 hover:text-foreground"
              }`}
            >
              Transfer
            </button>
          </div>

          {/* Amount Input */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Amount
            </label>
            <div className="relative mt-1">
              <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-lg font-semibold text-zinc-400">
                $
              </span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full rounded border border-border bg-background py-2.5 pl-8 pr-3 text-2xl font-bold tabular-nums text-foreground focus:border-zinc-900 focus:outline-none dark:focus:border-zinc-100"
              />
            </div>
          </div>

          {/* Accounts: Source & Destination (if Transfer) */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                {type === "transfer" ? "From Account" : "Account"}
              </label>
              {accounts.length === 0 && !loading ? (
                <p className="mt-1 text-xs text-amber-600 dark:text-amber-400">
                  No accounts found. Please add an account first in the Accounts tab.
                </p>
              ) : (
                <select
                  value={accountId}
                  onChange={(e) => setAccountId(e.target.value)}
                  className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-zinc-900 focus:outline-none"
                >
                  {accounts.map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.name} (${Number(acc.current_balance).toFixed(2)})
                    </option>
                  ))}
                </select>
              )}
            </div>

            {type === "transfer" && (
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  To Destination Account
                </label>
                <select
                  value={destinationAccountId}
                  onChange={(e) => setDestinationAccountId(e.target.value)}
                  className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-zinc-900 focus:outline-none"
                >
                  <option value="">Select destination...</option>
                  {accounts
                    .filter((acc) => acc.id !== accountId)
                    .map((acc) => (
                      <option key={acc.id} value={acc.id}>
                        {acc.name} (${Number(acc.current_balance).toFixed(2)})
                      </option>
                    ))}
                </select>
              </div>
            )}
          </div>

          {/* Category (if not transfer) */}
          {type !== "transfer" && (
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                Category
              </label>
              <select
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-zinc-900 focus:outline-none"
              >
                <option value="">Uncategorized</option>
                {filteredCategories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Payee & Date */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                {type === "transfer" ? "Reference" : "Payee / Merchant"}
              </label>
              <input
                type="text"
                value={payee}
                onChange={(e) => setPayee(e.target.value)}
                placeholder={type === "transfer" ? "Transfer" : "Trader Joe's"}
                className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                Date
              </label>
              <input
                type="date"
                required
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-zinc-900 focus:outline-none"
              />
            </div>
          </div>

          {/* Custom Logic Flag: exclude_from_spendable */}
          <div className="rounded border border-border bg-surface-subtle p-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-semibold text-foreground">
                  Exclude from Spendable Balance
                </span>
                <p className="text-[11px] text-zinc-500">
                  Transaction won&apos;t deduct from your discretionary Safe-to-Spend metric.
                </p>
              </div>
              <input
                type="checkbox"
                checked={excludeFromSpendable}
                onChange={(e) => setExcludeFromSpendable(e.target.checked)}
                className="h-4 w-4 rounded border-border accent-zinc-900 dark:accent-zinc-100"
              />
            </div>
          </div>

          {/* Notes */}
          <div>
            <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
              Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Dinner with friends, reimbursable"
              className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground placeholder:text-zinc-400 focus:border-zinc-900 focus:outline-none"
            />
          </div>

          {/* Submit Button */}
          <button
            type="submit"
            disabled={submitting || accounts.length === 0}
            className="w-full rounded bg-zinc-900 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
          >
            {submitting ? "Saving..." : "Record Transaction"}
          </button>
        </form>
      </div>
    </div>
  );
}
