import { createClient } from "@/lib/supabase/server";
import Link from "next/link";
import { formatCurrency } from "@/lib/utils/currency";
import { ArrowUpRight, ArrowDownLeft, ArrowLeftRight, Plus, ChevronRight } from "lucide-react";

export default async function DashboardPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  // 1. Fetch Accounts
  const { data: accounts = [] } = await supabase
    .from("accounts")
    .select("*")
    .eq("user_id", user.id)
    .eq("is_active", true)
    .order("display_order", { ascending: true });

  // 2. Fetch Recent Transactions with Categories and Accounts
  const { data: transactions = [] } = await supabase
    .from("transactions")
    .select("*, categories(name, icon), accounts(name)")
    .eq("user_id", user.id)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(8);

  // 3. Fetch Active Bills
  const { data: bills = [] } = await supabase
    .from("bills")
    .select("amount")
    .eq("user_id", user.id)
    .eq("is_active", true);

  // Calculations
  const userAccounts = accounts || [];
  const userTransactions = transactions || [];

  // Asset vs Liability rollup
  let liquidAssets = 0;
  let totalLiabilities = 0;

  userAccounts.forEach((acc) => {
    const bal = Number(acc.current_balance) || 0;
    if (["checking", "savings", "cash"].includes(acc.type)) {
      liquidAssets += bal;
    } else if (["credit_card", "loan"].includes(acc.type)) {
      totalLiabilities += Math.abs(bal);
    } else {
      liquidAssets += bal;
    }
  });

  const netWorth = liquidAssets - totalLiabilities;

  // Monthly Cash Flow (strictly excluding internal transfers)
  const currentMonth = new Date().toISOString().slice(0, 7); // 'YYYY-MM'
  
  let monthIncome = 0;
  let monthExpenses = 0;
  let monthExcluded = 0;

  userTransactions.forEach((tx) => {
    if (tx.date.startsWith(currentMonth)) {
      if (!tx.is_internal_transfer) {
        if (tx.type === "income") monthIncome += Number(tx.amount);
        if (tx.type === "expense") monthExpenses += Number(tx.amount);
      }
      if (tx.exclude_from_spendable) {
        monthExcluded += Number(tx.amount);
      }
    }
  });

  const netSavings = monthIncome - monthExpenses;
  const committedBills = (bills || []).reduce((sum, b) => sum + Number(b.amount || 0), 0);
  
  // Safe to Spend = Liquid Assets minus bills and ring-fenced exclusions
  const safeToSpend = Math.max(0, liquidAssets - committedBills - monthExcluded);

  return (
    <div className="flex flex-col gap-5 px-4">
      {/* Onboarding State: Prompt to add first account if empty */}
      {userAccounts.length === 0 && (
        <div className="rounded border border-border bg-surface-subtle p-4">
          <h2 className="text-sm font-semibold text-foreground">Welcome to Ledger</h2>
          <p className="mt-1 text-xs text-zinc-500">
            Get started by adding your first account (Checking, Savings, or Credit Card).
          </p>
          <Link
            href="/accounts"
            className="mt-3 inline-flex items-center gap-1.5 rounded bg-zinc-900 px-3 py-1.5 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-950"
          >
            <Plus className="h-3.5 w-3.5" /> Add Account
          </Link>
        </div>
      )}

      {/* Primary Hero: Safe-To-Spend Card */}
      <section className="rounded border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Safe-to-Spend Balance
          </span>
          <span className="rounded bg-surface-subtle px-2 py-0.5 text-[10px] font-medium text-zinc-500">
            Liquid Available
          </span>
        </div>
        <div className="mt-2 flex items-baseline gap-2">
          <h1 className="text-3xl font-bold tracking-tight tabular-nums text-foreground">
            {formatCurrency(safeToSpend)}
          </h1>
        </div>
        <p className="mt-2 text-xs text-zinc-500">
          Liquid cash ({formatCurrency(liquidAssets)}) minus committed bills ({formatCurrency(committedBills)}) &amp; exclusions ({formatCurrency(monthExcluded)}).
        </p>

        {/* Assets vs Liabilities Breakdown */}
        <div className="mt-5 grid grid-cols-2 gap-3 border-t border-border pt-4">
          <div>
            <span className="text-[11px] font-medium text-zinc-500">Liquid Cash</span>
            <p className="text-sm font-semibold tabular-nums text-foreground">
              {formatCurrency(liquidAssets)}
            </p>
          </div>
          <div>
            <span className="text-[11px] font-medium text-zinc-500">Credit Liabilities</span>
            <p className="text-sm font-semibold tabular-nums text-expense">
              {totalLiabilities > 0 ? `-${formatCurrency(totalLiabilities)}` : "$0.00"}
            </p>
          </div>
        </div>
      </section>

      {/* Monthly Cash Flow Metric (Excludes Internal Transfers) */}
      <section className="rounded border border-border bg-surface p-4">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            This Month&apos;s Flow
          </span>
          <span className="text-[11px] text-zinc-400">Transfers Excluded</span>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2 text-center">
          <div>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">Income</span>
            <p className="mt-1 text-sm font-semibold tabular-nums text-income">
              +{formatCurrency(monthIncome)}
            </p>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">Expenses</span>
            <p className="mt-1 text-sm font-semibold tabular-nums text-expense">
              -{formatCurrency(monthExpenses)}
            </p>
          </div>
          <div>
            <span className="text-[10px] uppercase tracking-wider text-zinc-500">Net Flow</span>
            <p
              className={`mt-1 text-sm font-semibold tabular-nums ${
                netSavings >= 0 ? "text-income" : "text-expense"
              }`}
            >
              {netSavings >= 0 ? "+" : ""}
              {formatCurrency(netSavings)}
            </p>
          </div>
        </div>
      </section>

      {/* Recent Transactions List */}
      <section className="rounded border border-border bg-surface">
        <div className="flex items-center justify-between p-4 border-b border-border">
          <span className="text-xs font-medium uppercase tracking-wider text-zinc-500">
            Recent Ledger Activity
          </span>
          <Link
            href="/transactions"
            className="flex items-center text-xs font-medium text-zinc-500 hover:text-foreground"
          >
            View All <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-border">
          {userTransactions.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              No transactions recorded yet. Tap the <strong className="text-foreground">+</strong> button below to log your first expense, income, or transfer.
            </div>
          ) : (
            userTransactions.map((tx) => {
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
                        <span className="text-sm font-medium text-foreground">
                          {tx.payee}
                        </span>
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
                    </div>
                  </div>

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
                </div>
              );
            })
          )}
        </div>
      </section>
    </div>
  );
}
