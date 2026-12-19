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
  const [formMsg, setFormMsg] = useState<string | null>(null);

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
      setFormMsg("Paket langganan berhasil dibuat.");
      void qc.invalidateQueries({ queryKey: ["admin", "plans"] });
    },
    onError: (err) => setFormMsg(err instanceof Error ? err.message : "Gagal membuat paket."),
  });

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormMsg(null);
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

  return (
    <div className="space-y-4">
      <SurfaceCard className="space-y-3">
        <h2 className="text-lg font-semibold">Tambah Paket Baru</h2>
        {formMsg ? <p className="text-xs text-[var(--text-muted)]">{formMsg}</p> : null}
        <form onSubmit={onSubmit} className="grid gap-3 md:grid-cols-4">
          <input required placeholder="Kode (STARTER)" value={code} onChange={(e) => setCode(e.target.value)} className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm" />
          <input required placeholder="Nama Paket" value={name} onChange={(e) => setName(e.target.value)} className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm" />
          <input required type="number" min={0} placeholder="Max Outlet" value={maxOutlets} onChange={(e) => setMaxOutlets(e.target.value)} className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm" />
          <input required type="number" min={0} placeholder="Max Staf" value={maxUsers} onChange={(e) => setMaxUsers(e.target.value)} className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm" />
          <input required type="number" min={0} placeholder="Max Tx/Bln" value={maxTx} onChange={(e) => setMaxTx(e.target.value)} className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm" />
          <input required placeholder="Harga Bulanan" value={monthlyPrice} onChange={(e) => setMonthlyPrice(e.target.value)} className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm" />
          <input required placeholder="Harga Tahunan" value={annualPrice} onChange={(e) => setAnnualPrice(e.target.value)} className="rounded-lg border border-[var(--border-subtle)] px-3 py-2 text-sm" />
          <ActionButton type="submit" disabled={createPlan.isPending}>
            {createPlan.isPending ? "Menyimpan..." : "Simpan Paket"}
          </ActionButton>
        </form>
      </SurfaceCard>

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
                Kuota: {plan.max_outlets === 0 ? "Unlimited" : plan.max_outlets} outlet ·{" "}
                {plan.max_users === 0 ? "Unlimited" : plan.max_users} staf
              </p>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-muted)]">Bulanan</span>
                <MoneyText value={plan.monthly_price} />
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--text-muted)]">Tahunan</span>
                <MoneyText value={plan.annual_price} />
              </div>
            </SurfaceCard>
          ))}
        </div>
      )}
    </div>
  );
}
