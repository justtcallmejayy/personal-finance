"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, ReceiptText, Plus, Landmark, Target } from "lucide-react";
import { QuickAddModal } from "@/components/transactions/quick-add-modal";

export function BottomNav() {
  const pathname = usePathname();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const navItems = [
    {
      label: "Overview",
      href: "/",
      icon: LayoutDashboard,
      active: pathname === "/",
    },
    {
      label: "Ledger",
      href: "/transactions",
      icon: ReceiptText,
      active: pathname.startsWith("/transactions"),
    },
    {
      label: "Accounts",
      href: "/accounts",
      icon: Landmark,
      active: pathname.startsWith("/accounts"),
    },
    {
      label: "Budgets",
      href: "/budgets",
      icon: Target,
      active: pathname.startsWith("/budgets"),
    },
  ];

  return (
    <>
      <nav className="fixed bottom-0 left-0 right-0 z-40 mx-auto max-w-md border-t border-border bg-surface/95 backdrop-blur-none pb-safe-bottom">
        <div className="flex h-15 items-center justify-around px-2">
          {/* First 2 items */}
          {navItems.slice(0, 2).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-1 flex-col items-center justify-center py-1 transition ${
                  item.active
                    ? "text-zinc-950 font-semibold dark:text-white"
                    : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[10px] tracking-tight">{item.label}</span>
              </Link>
            );
          })}

          {/* Quick Add Action Button (+) in Center */}
          <div className="flex flex-1 items-center justify-center">
            <button
              onClick={() => setIsAddOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-full bg-zinc-950 text-white shadow-none transition active:scale-95 dark:bg-zinc-100 dark:text-zinc-950"
              title="Record Transaction"
            >
              <Plus className="h-6 w-6 stroke-[2.5]" />
            </button>
          </div>

          {/* Last 2 items */}
          {navItems.slice(2).map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-1 flex-col items-center justify-center py-1 transition ${
                  item.active
                    ? "text-zinc-950 font-semibold dark:text-white"
                    : "text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-300"
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="mt-1 text-[10px] tracking-tight">{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Quick Add Modal */}
      <QuickAddModal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSuccess={() => {
          // Trigger a lightweight soft page refresh to reload data across views
          window.location.reload();
        }}
      />
    </>
  );
}
