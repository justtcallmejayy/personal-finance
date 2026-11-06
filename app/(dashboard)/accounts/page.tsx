"use client";

import { useState, useEffect } from "react";
import { Plus, X, Landmark, CreditCard, PiggyBank, Banknote, Trash2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { formatCurrency } from "@/lib/utils/currency";
import type { Database, AccountType } from "@/lib/supabase/database.types";

type Account = Database["public"]["Tables"]["accounts"]["Row"];

export default function AccountsPage() {
  const supabase = createClient();
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("checking");
  const [balance, setBalance] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadAccounts() {
    setLoading(true);
    const { data } = await supabase
      .from("accounts")
      .select("*")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (data) setAccounts(data);
    setLoading(false);
  }

  useEffect(() => {
    loadAccounts();
  }, []);

  async function handleAddAccount(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const initialBalance = parseFloat(balance) || 0;
    if (!name.trim()) {
      setError("Please provide an account name.");
      return;
    }

    setSubmitting(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("User not authenticated.");
      setSubmitting(false);
      return;
    }

    const { error: insertError } = await supabase.from("accounts").insert({
      user_id: user.id,
      name: name.trim(),
      type: type,
      current_balance: initialBalance,
      currency: "USD",
      is_active: true,
      display_order: accounts.length,
    });

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    setName("");
    setBalance("");
    setType("checking");
    setIsModalOpen(false);
    setSubmitting(false);
    loadAccounts();
  }

  async function handleDeleteAccount(id: string) {
    if (!confirm("Are you sure you want to delete this account? Associated transactions may restrict deletion.")) return;
    const { error } = await supabase.from("accounts").delete().eq("id", id);
    if (error) {
      alert(`Could not delete account: ${error.message}`);
    } else {
      loadAccounts();
    }
  }

  // Group accounts
  const liquidAccounts = accounts.filter((a) => ["checking", "savings", "cash"].includes(a.type));
  const creditAccounts = accounts.filter((a) => ["credit_card", "loan"].includes(a.type));
  const otherAccounts = accounts.filter((a) => !["checking", "savings", "cash", "credit_card", "loan"].includes(a.type));

  const totalLiquid = liquidAccounts.reduce((sum, a) => sum + Number(a.current_balance), 0);
  const totalCredit = creditAccounts.reduce((sum, a) => sum + Math.abs(Number(a.current_balance)), 0);

  function getAccountIcon(t: AccountType) {
    switch (t) {
      case "checking":
        return <Landmark className="h-4 w-4" />;
      case "savings":
        return <PiggyBank className="h-4 w-4" />;
      case "credit_card":
        return <CreditCard className="h-4 w-4" />;
      case "cash":
        return <Banknote className="h-4 w-4" />;
      default:
        return <Landmark className="h-4 w-4" />;
    }
  }

  return (
    <div className="flex flex-col gap-5 px-4">
      {/* Header with Add Button */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Accounts</h1>
          <p className="text-xs text-zinc-500">Track all cash, savings, and credit liabilities.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 rounded bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          <Plus className="h-3.5 w-3.5" /> Add
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded border border-border bg-surface p-3.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            Total Liquid
          </span>
          <p className="mt-1 text-lg font-bold tabular-nums text-foreground">
            {formatCurrency(totalLiquid)}
          </p>
        </div>
        <div className="rounded border border-border bg-surface p-3.5">
          <span className="text-[11px] font-medium text-zinc-500 uppercase tracking-wider">
            Credit Balance
          </span>
          <p className="mt-1 text-lg font-bold tabular-nums text-expense">
            {totalCredit > 0 ? `-${formatCurrency(totalCredit)}` : "$0.00"}
          </p>
        </div>
      </div>

      {/* Liquid Banking Section */}
      <section className="rounded border border-border bg-surface">
        <div className="border-b border-border p-3.5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Cash &amp; Banking
          </h2>
        </div>
        <div className="divide-y divide-border">
          {liquidAccounts.length === 0 ? (
            <p className="p-4 text-xs text-zinc-500">No checking or savings accounts added.</p>
          ) : (
            liquidAccounts.map((acc) => (
              <div key={acc.id} className="flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded bg-surface-subtle text-foreground border border-border">
                    {getAccountIcon(acc.type)}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-foreground">{acc.name}</h3>
                    <span className="text-[11px] capitalize text-zinc-500">{acc.type}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold tabular-nums text-foreground">
                    {formatCurrency(Number(acc.current_balance))}
                  </span>
                  <button
                    onClick={() => handleDeleteAccount(acc.id)}
                    className="text-zinc-400 hover:text-red-500"
                    title="Delete Account"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Credit & Liabilities Section */}
      <section className="rounded border border-border bg-surface">
        <div className="border-b border-border p-3.5">
          <h2 className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Credit Cards &amp; Liabilities
          </h2>
        </div>
        <div className="divide-y divide-border">
          {creditAccounts.length === 0 ? (
            <p className="p-4 text-xs text-zinc-500">No credit accounts added.</p>
          ) : (
            creditAccounts.map((acc) => (
              <div key={acc.id} className="flex items-center justify-between p-3.5">
                <div className="flex items-center gap-3">
                  <div className="flex h-8 w-8 items-center justify-center rounded bg-surface-subtle text-foreground border border-border">
                    {getAccountIcon(acc.type)}
                  </div>
                  <div>
                    <h3 className="text-sm font-medium text-foreground">{acc.name}</h3>
                    <span className="text-[11px] capitalize text-zinc-500">{acc.type}</span>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold tabular-nums text-expense">
                    {formatCurrency(Number(acc.current_balance))}
                  </span>
                  <button
                    onClick={() => handleDeleteAccount(acc.id)}
                    className="text-zinc-400 hover:text-red-500"
                    title="Delete Account"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Add Account Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 pb-safe-bottom">
          <div className="w-full max-w-md rounded-t-xl border-t border-border bg-surface p-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-semibold text-foreground">Add New Account</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded border border-red-500/20 bg-red-50 p-2 text-xs text-red-600 dark:bg-red-950/30">
                {error}
              </div>
            )}

            <form onSubmit={handleAddAccount} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Account Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Chase Sapphire, High Yield Savings"
                  className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-zinc-900 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Account Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as AccountType)}
                  className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-zinc-900 focus:outline-none"
                >
                  <option value="checking">Checking Account</option>
                  <option value="savings">Savings Account</option>
                  <option value="credit_card">Credit Card</option>
                  <option value="cash">Physical Cash</option>
                  <option value="investment">Investment / Brokerage</option>
                  <option value="loan">Personal Loan</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Current Balance
                </label>
                <input
                  type="number"
                  step="0.01"
                  value={balance}
                  onChange={(e) => setBalance(e.target.value)}
                  placeholder="0.00"
                  className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm tabular-nums text-foreground focus:border-zinc-900 focus:outline-none"
                />
                <span className="mt-1 block text-[11px] text-zinc-500">
                  For credit cards, enter current owed balance (positive number).
                </span>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950"
              >
                {submitting ? "Adding Account..." : "Save Account"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
