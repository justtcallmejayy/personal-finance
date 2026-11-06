"use client";

import { useState, useEffect } from "react";
import { Plus, X, Trash2, Target } from "lucide-react";
import { formatCurrency } from "@/lib/utils/currency";
import { createClient } from "@/lib/supabase/client";
import type { Database } from "@/lib/supabase/database.types";

type BudgetWithCategory = Database["public"]["Tables"]["budgets"]["Row"] & {
  categories?: { name: string; type: string } | null;
};
type Category = Database["public"]["Tables"]["categories"]["Row"];

export default function BudgetsPage() {
  const supabase = createClient();
  const [budgets, setBudgets] = useState<BudgetWithCategory[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [categorySpent, setCategorySpent] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [selectedCategory, setSelectedCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadData() {
    setLoading(true);

    // Load categories
    const { data: catData } = await supabase
      .from("categories")
      .select("*")
      .eq("type", "expense")
      .order("name", { ascending: true });

    if (catData) {
      setCategories(catData);
      if (catData.length > 0 && !selectedCategory) {
        setSelectedCategory(catData[0].id);
      }
    }

    // Load budgets
    const { data: budgetData } = await supabase
      .from("budgets")
      .select("*, categories(name, type)")
      .order("created_at", { ascending: true });

    if (budgetData) {
      setBudgets(budgetData as BudgetWithCategory[]);
    }

    // Calculate this month's spending per category
    const currentMonth = new Date().toISOString().slice(0, 7);
    const { data: txData } = await supabase
      .from("transactions")
      .select("category_id, amount, is_internal_transfer, type, date")
      .eq("type", "expense")
      .eq("is_internal_transfer", false)
      .gte("date", `${currentMonth}-01`);

    const spentMap: Record<string, number> = {};
    if (txData) {
      txData.forEach((tx) => {
        if (tx.category_id) {
          spentMap[tx.category_id] = (spentMap[tx.category_id] || 0) + Number(tx.amount);
        }
      });
    }
    setCategorySpent(spentMap);
    setLoading(false);
  }

  useEffect(() => {
    loadData();
  }, []);

  async function handleAddBudget(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedAmount = parseFloat(amount);
    if (isNaN(parsedAmount) || parsedAmount <= 0) {
      setError("Please enter a valid budget amount.");
      return;
    }

    if (!selectedCategory) {
      setError("Please select a category.");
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

    const today = new Date().toISOString().slice(0, 10);

    const { error: insertError } = await supabase.from("budgets").insert({
      user_id: user.id,
      category_id: selectedCategory,
      amount: parsedAmount,
      period: "monthly",
      start_date: today,
    });

    if (insertError) {
      setError(insertError.message);
      setSubmitting(false);
      return;
    }

    setAmount("");
    setIsModalOpen(false);
    setSubmitting(false);
    loadData();
  }

  async function handleDeleteBudget(id: string) {
    if (!confirm("Delete this budget target?")) return;
    await supabase.from("budgets").delete().eq("id", id);
    loadData();
  }

  const totalBudgeted = budgets.reduce((sum, b) => sum + Number(b.amount), 0);
  const totalSpent = budgets.reduce(
    (sum, b) => sum + (categorySpent[b.category_id] || 0),
    0
  );

  return (
    <div className="flex flex-col gap-5 px-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-foreground">Budgets</h1>
          <p className="text-xs text-zinc-500">Monthly category pacing &amp; spending caps.</p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-1.5 rounded bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200"
        >
          <Plus className="h-3.5 w-3.5" /> Set Budget
        </button>
      </div>

      {/* Overview Card */}
      <div className="rounded border border-border bg-surface p-4">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Monthly Budget Cap
          </span>
          <span className="text-xs font-semibold tabular-nums text-foreground">
            {formatCurrency(totalSpent)} / {formatCurrency(totalBudgeted)}
          </span>
        </div>
        {/* Progress bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-subtle">
          <div
            className={`h-full transition-all ${
              totalSpent > totalBudgeted
                ? "bg-expense"
                : totalSpent > totalBudgeted * 0.8
                ? "bg-amber-500"
                : "bg-zinc-900 dark:bg-zinc-100"
            }`}
            style={{
              width: `${Math.min(
                100,
                totalBudgeted > 0 ? (totalSpent / totalBudgeted) * 100 : 0
              )}%`,
            }}
          />
        </div>
      </div>

      {/* Budgets List */}
      <div className="space-y-3">
        {loading ? (
          <p className="p-6 text-center text-xs text-zinc-500">Loading budgets...</p>
        ) : budgets.length === 0 ? (
          <div className="rounded border border-border bg-surface p-8 text-center text-xs text-zinc-500">
            No category budgets created yet. Tap <strong>Set Budget</strong> to cap spending for Groceries, Dining, etc.
          </div>
        ) : (
          budgets.map((b) => {
            const spent = categorySpent[b.category_id] || 0;
            const limit = Number(b.amount);
            const percentage = limit > 0 ? Math.round((spent / limit) * 100) : 0;
            const isOver = spent > limit;

            return (
              <div key={b.id} className="rounded border border-border bg-surface p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-foreground">
                    {b.categories?.name || "Category"}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-semibold tabular-nums text-foreground">
                      {formatCurrency(spent)}{" "}
                      <span className="text-zinc-400 font-normal">/ {formatCurrency(limit)}</span>
                    </span>
                    <button
                      onClick={() => handleDeleteBudget(b.id)}
                      className="text-zinc-400 hover:text-red-500"
                      title="Delete Budget"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* Individual Pacing Bar */}
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
                  <div
                    className={`h-full transition-all ${
                      isOver ? "bg-expense" : percentage > 80 ? "bg-amber-500" : "bg-income"
                    }`}
                    style={{ width: `${Math.min(100, percentage)}%` }}
                  />
                </div>

                <div className="mt-1.5 flex justify-between text-[10px] text-zinc-500">
                  <span>{percentage}% used</span>
                  <span className={isOver ? "text-expense font-semibold" : ""}>
                    {isOver
                      ? `${formatCurrency(spent - limit)} over budget`
                      : `${formatCurrency(limit - spent)} remaining`}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Budget Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 pb-safe-bottom">
          <div className="w-full max-w-md rounded-t-xl border-t border-border bg-surface p-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h3 className="text-base font-semibold text-foreground">Set Monthly Budget</h3>
              <button onClick={() => setIsModalOpen(false)} className="text-zinc-400 hover:text-foreground">
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mt-3 rounded border border-red-500/20 bg-red-50 p-2 text-xs text-red-600 dark:bg-red-950/30">
                {error}
              </div>
            )}

            <form onSubmit={handleAddBudget} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Expense Category
                </label>
                <select
                  value={selectedCategory}
                  onChange={(e) => setSelectedCategory(e.target.value)}
                  className="mt-1 w-full rounded border border-border bg-background px-3 py-2 text-sm text-foreground focus:border-zinc-900 focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium uppercase tracking-wider text-zinc-500">
                  Monthly Limit Amount
                </label>
                <div className="relative mt-1">
                  <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-sm text-zinc-400">
                    $
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    required
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="500.00"
                    className="w-full rounded border border-border bg-background py-2 pl-7 pr-3 text-sm tabular-nums text-foreground focus:border-zinc-900 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded bg-zinc-900 py-2.5 text-sm font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-zinc-100 dark:text-zinc-950"
              >
                {submitting ? "Saving..." : "Save Budget"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
