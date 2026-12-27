"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ActionButton,
  EmptyState,
  ErrorState,
  MoneyText,
  SkeletonBlock,
  StatusBadge,
  SurfaceCard,
} from "@craftelist/ui/primitives";
import { platformRequest } from "@/lib/api-client";
import { usePlatformSessionStore } from "@/stores/platform-session";
import { PlanEntitlementMatrix } from "./PlanEntitlementMatrix";

interface PlanItem {
  id: string;
  code: string;
  name: string;
  max_outlets: number;
  max_users: number;
  max_monthly_transactions: number;
  monthly_price: string;
  annual_price: string;
  is_active: boolean;
}

export function PlansManager() {
  const { accessToken, hydrate } = usePlatformSessionStore();
  useEffect(() => { hydrate(); }, [hydrate]);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);

  const plansQuery = useQuery({
    queryKey: ["admin", "plans", accessToken],
    queryFn: () => platformRequest<PlanItem[]>("/admin/plans", { method: "GET" }, accessToken),
    enabled: Boolean(accessToken),
  });

  if (!accessToken) {
    return (
      <SurfaceCard>
        <EmptyState
          title="Sesi Superadmin diperlukan"
          description="Silakan masuk terlebih dahulu untuk mengelola paket langganan SaaS."
        />
        <div className="mt-4">
          <Link href="/login" className="text-sm font-semibold underline">
            Buka Halaman Login
          </Link>
        </div>
      </SurfaceCard>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[var(--text-muted)]">
          Kelola harga resmi, kuota outlet/staf, status aktif, dan matriks modul setiap paket SaaS.
        </p>
        <Link
          href="/plans/create"
          className="inline-flex min-h-10 items-center rounded-xl bg-[var(--primary)] px-4 text-xs font-semibold text-[var(--primary-fg)] hover:opacity-90"
        >
          + Tambah Paket Baru
        </Link>
      </div>

      {selectedPlan ? (
        <PlanEntitlementMatrix
          planId={selectedPlan.id}
          planName={selectedPlan.name}
          planCode={selectedPlan.code}
          accessToken={accessToken}
          onClose={() => setSelectedPlan(null)}
        />
      ) : null}

      {plansQuery.isLoading ? (
        <SkeletonBlock className="h-32 w-full" />
      ) : plansQuery.isError ? (
        <ErrorState message={plansQuery.error.message} onRetry={() => void plansQuery.refetch()} />
      ) : !plansQuery.data?.data.length ? (
        <EmptyState title="Belum ada paket langganan" description="Tambahkan paket pertama melalui tombol + Tambah Paket Baru." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {plansQuery.data.data.map((plan) => (
            <SurfaceCard key={plan.id} className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{plan.name}</h3>
                <StatusBadge label={plan.is_active ? plan.code : `${plan.code} (Nonaktif)`} tone={plan.is_active ? "success" : "neutral"} />
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Kuota: <span className="font-mono tabular-nums">{plan.max_outlets === 0 ? "∞" : plan.max_outlets}</span> outlet ·{" "}
                <span className="font-mono tabular-nums">{plan.max_users === 0 ? "∞" : plan.max_users}</span> staf ·{" "}
                <span className="font-mono tabular-nums">{plan.max_monthly_transactions === 0 ? "∞" : plan.max_monthly_transactions}</span> tx/bln
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-muted)]">Bulanan</span>
                <MoneyText value={plan.monthly_price} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-muted)]">Tahunan</span>
                <MoneyText value={plan.annual_price} />
              </div>
              <div className="flex gap-2 pt-2">
                <Link
                  href={`/plans/${plan.id}/edit`}
                  className="inline-flex min-h-9 flex-1 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 text-xs font-semibold text-[var(--text)] hover:bg-[var(--surface-elevated)]"
                >
                  Edit Paket
                </Link>
                <ActionButton
                  variant={selectedPlan?.id === plan.id ? "primary" : "secondary"}
                  className="min-h-9 flex-1"
                  onClick={() => setSelectedPlan(selectedPlan?.id === plan.id ? null : plan)}
                >
                  {selectedPlan?.id === plan.id ? "Tutup Modul" : "Modul & Tier"}
                </ActionButton>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </div>
  );
}
