"use client";

import { AppFooter, ThemeToggle, type ApiHealthState } from "@craftelist/ui/primitives";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

const NAV_ITEMS = [
  { href: "/plans", label: "Paket Langganan" },
  { href: "/tenants", label: "Daftar Tenant" },
];

export function PlatformShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const appVersion = process.env.NEXT_PUBLIC_APP_VERSION;
  const [apiStatus, setApiStatus] = useState<ApiHealthState>("checking");

  useEffect(() => {
    const raw = process.env.NEXT_PUBLIC_API_BASE_URL;
    if (!raw) {
      setApiStatus("offline");
      return;
    }
    let active = true;
    const ping = async () => {
      try {
        const base = raw.replace(/\/api\/v1\/?$/, "");
        const res = await fetch(`${base}/health`, { method: "GET" });
        if (active) setApiStatus(res.ok ? "online" : "offline");
      } catch {
        if (active) setApiStatus("offline");
      }
    };
    void ping();
    const id = window.setInterval(() => void ping(), 60_000);
    return () => {
      active = false;
      window.clearInterval(id);
    };
  }, []);

  if (pathname === "/login") {
    return (
      <div className="relative flex min-h-screen flex-col items-center justify-center p-6">
        <div className="absolute right-6 top-6">
          <ThemeToggle compact />
        </div>
        <main className="w-full max-w-md">{children}</main>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--canvas)] md:flex-row">
      <aside className="w-full border-b border-[var(--border)] bg-[var(--surface)] p-4 md:sticky md:top-0 md:h-screen md:w-60 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center justify-between gap-2">
          <span className="text-base font-bold text-[var(--primary)]">Craftelist Admin</span>
          <ThemeToggle compact />
        </div>
        <nav className="scroll-fade mt-5 flex flex-wrap gap-2 md:flex-col" aria-label="Navigasi Platform">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-xl px-3 py-2 text-sm transition ${
                  active
                    ? "bg-[var(--primary)]/12 font-semibold text-[var(--primary)]"
                    : "font-medium text-[var(--text-muted)] hover:bg-[var(--surface-elevated)] hover:text-[var(--text)]"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="mx-auto w-full max-w-[1920px] flex-1 px-[clamp(1rem,2.5vw,3rem)] py-5">
          {children}
        </main>
        <AppFooter
          appName="Craftelist Platform Admin"
          version={appVersion}
          apiStatus={apiStatus}
          links={[{ label: "Paket Langganan", href: "/plans" }, { label: "Daftar Tenant", href: "/tenants" }]}
          renderLink={(item, className) => (
            <Link href={item.href} className={className}>
              {item.label}
            </Link>
          )}
        />
      </div>
    </div>
  );
}
