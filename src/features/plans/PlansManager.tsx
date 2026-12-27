"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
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
  monthly_price: string;
  annual_price: string;
  is_active: boolean;
}

type FeedbackState = { kind: "success" | "error"; text: string } | null;

export function PlansManager() {
  const qc = useQueryClient();
  const { accessToken, hydrate } = usePlatformSessionStore();
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [maxOutlets, setMaxOutlets] = useState("3");
  const [maxUsers, setMaxUsers] = useState("10");
  const [maxTx, setMaxTx] = useState("5000");
  const [monthlyPrice, setMonthlyPrice] = useState("99000");
  const [annualPrice, setAnnualPrice] = useState("990000");
  const [feedback, setFeedback] = useState<FeedbackState>(null);
  const [selectedPlan, setSelectedPlan] = useState<PlanItem | null>(null);

  const plansQuery = useQuery({
    queryKey: ["admin", "plans", accessToken],
    queryFn: () => platformRequest<PlanItem[]>("/admin/plans", { method: "GET" }, accessToken),
    enabled: Boolean(accessToken),
  });

  const createPlan = useMutation({
    mutationFn: () =>
      platformRequest<PlanItem>(
        "/admin/plans",
        {
          method: "POST",
          body: JSON.stringify({
            code: code.trim().toUpperCase(),
            name: name.trim(),
            max_outlets: Number(maxOutlets),
            max_users: Number(maxUsers),
            max_monthly_transactions: Number(maxTx),
            monthly_price: monthlyPrice,
            annual_price: annualPrice,
          }),
        },
        accessToken,
      ),
    onSuccess: () => {
      setCode("");
      setName("");
      setFeedback({
        kind: "success",
        text: "Paket langganan berhasil dibuat beserta entitlement default.",
      });
      void qc.invalidateQueries({ queryKey: ["admin", "plans"] });
    },
    onError: (err) =>
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal membuat paket.",
      }),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFeedback(null);
    createPlan.mutate();
  }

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

  const inputCls =
    "min-h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none";

  return (
    <div className="space-y-4">
      <SurfaceCard className="space-y-3">
        <h2 className="text-lg font-semibold">Tambah Paket Baru</h2>
        {feedback ? (
          <p
            role={feedback.kind === "error" ? "alert" : "status"}
            className={`text-xs font-medium ${
              feedback.kind === "error" ? "text-[var(--danger-fg)]" : "text-[var(--success-fg)]"
            }`}
          >
            {feedback.text}
          </p>
        ) : null}
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-4 md:items-end">
          <div className="space-y-1">
            <label htmlFor="plan-code" className="block text-[11px] font-semibold text-[var(--text-muted)]">Kode Paket</label>
            <input id="plan-code" required placeholder="STARTER" value={code} onChange={(e) => setCode(e.target.value)} className={`${inputCls} font-mono uppercase`} />
          </div>
          <div className="space-y-1">
            <label htmlFor="plan-name" className="block text-[11px] font-semibold text-[var(--text-muted)]">Nama Paket</label>
            <input id="plan-name" required placeholder="Starter Bakery" value={name} onChange={(e) => setName(e.target.value)} className={inputCls} />
          </div>
          <div className="space-y-1">
            <label htmlFor="plan-outlets" className="block text-[11px] font-semibold text-[var(--text-muted)]">Maks Outlet (0=∞)</label>
            <input id="plan-outlets" required type="number" min={0} value={maxOutlets} onChange={(e) => setMaxOutlets(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
          <div className="space-y-1">
            <label htmlFor="plan-users" className="block text-[11px] font-semibold text-[var(--text-muted)]">Maks Staf (0=∞)</label>
            <input id="plan-users" required type="number" min={0} value={maxUsers} onChange={(e) => setMaxUsers(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
          <div className="space-y-1">
            <label htmlFor="plan-tx" className="block text-[11px] font-semibold text-[var(--text-muted)]">Maks Tx/Bln (0=∞)</label>
            <input id="plan-tx" required type="number" min={0} value={maxTx} onChange={(e) => setMaxTx(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
          <div className="space-y-1">
            <label htmlFor="plan-monthly" className="block text-[11px] font-semibold text-[var(--text-muted)]">Harga Bulanan (Rp)</label>
            <input id="plan-monthly" required value={monthlyPrice} onChange={(e) => setMonthlyPrice(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
          <div className="space-y-1">
            <label htmlFor="plan-annual" className="block text-[11px] font-semibold text-[var(--text-muted)]">Harga Tahunan (Rp)</label>
            <input id="plan-annual" required value={annualPrice} onChange={(e) => setAnnualPrice(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
          </div>
          <ActionButton type="submit" disabled={createPlan.isPending} className="min-h-10">
            {createPlan.isPending ? "Menyimpan..." : "Simpan Paket"}
          </ActionButton>
        </form>
      </SurfaceCard>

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
        <EmptyState title="Belum ada paket langganan" description="Tambahkan paket pertama melalui formulir di atas." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {plansQuery.data.data.map((plan) => (
            <SurfaceCard key={plan.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="font-semibold">{plan.name}</h3>
                <StatusBadge label={plan.code} tone={plan.is_active ? "success" : "neutral"} />
              </div>
              <p className="text-xs text-[var(--text-muted)]">
                Kuota: <span className="font-mono tabular-nums">{plan.max_outlets === 0 ? "Unlimited" : plan.max_outlets}</span> outlet ·{" "}
                <span className="font-mono tabular-nums">{plan.max_users === 0 ? "Unlimited" : plan.max_users}</span> staf
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-muted)]">Bulanan</span>
                <MoneyText value={plan.monthly_price} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-muted)]">Tahunan</span>
                <MoneyText value={plan.annual_price} />
              </div>
              <div className="pt-2">
                <ActionButton
                  variant={selectedPlan?.id === plan.id ? "primary" : "secondary"}
                  className="w-full"
                  onClick={() => setSelectedPlan(selectedPlan?.id === plan.id ? null : plan)}
                >
                  {selectedPlan?.id === plan.id ? "Menutup Matriks Modul" : "Kelola Modul & Tier"}
                </ActionButton>
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </div>
  );
}
