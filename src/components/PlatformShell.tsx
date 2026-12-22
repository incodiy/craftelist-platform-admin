"use client";

import { ThemeToggle } from "@craftelist/ui/primitives";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const NAV_ITEMS = [
  { href: "/plans", label: "Paket Langganan" },
  { href: "/tenants", label: "Daftar Tenant" },
];

export function PlatformShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/login") {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center p-6">
        <div className="absolute right-6 top-6">
          <ThemeToggle />
        </div>
        <main className="w-full max-w-md">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="w-full border-b border-[var(--border)] bg-[var(--surface)] p-4 md:w-60 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-bold text-[var(--primary)]">Craftelist Admin</span>
          <ThemeToggle />
        </div>
        <nav className="mt-5 flex flex-wrap gap-2 md:flex-col" aria-label="Navigasi Platform">
          {NAV_ITEMS.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-xl px-3 py-2 text-sm font-medium text-[var(--text)] hover:bg-[var(--surface-elevated)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="flex-1 p-6">{children}</main>
    </div>
  );
}
