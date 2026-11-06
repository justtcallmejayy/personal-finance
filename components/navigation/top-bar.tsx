"use client";

import Link from "next/link";
import { LogOut } from "lucide-react";

interface TopBarProps {
  userEmail?: string | null;
}

export function TopBar({ userEmail }: TopBarProps) {
  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-surface/95 backdrop-blur-none">
      <div className="flex h-13 items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded bg-zinc-900 text-xs font-bold text-white dark:bg-zinc-100 dark:text-zinc-950">
            L
          </div>
          <span className="text-sm font-semibold tracking-tight text-foreground">
            Ledger
          </span>
        </Link>

        <div className="flex items-center gap-3">
          {userEmail && (
            <span className="max-w-[140px] truncate text-xs text-zinc-500">
              {userEmail}
            </span>
          )}
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              title="Sign out"
              className="flex h-8 w-8 items-center justify-center rounded border border-border text-zinc-500 hover:text-foreground dark:hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </form>
        </div>
      </div>
    </header>
  );
}
