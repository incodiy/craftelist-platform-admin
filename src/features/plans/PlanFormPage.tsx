"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
  max_monthly_transactions: number;
  monthly_price: string;
  annual_price: string;
  is_active: boolean;
}

export function PlanFormPage({ planId }: { planId?: string }) {
  const isEdit = Boolean(planId);
  const router = useRouter();
  const qc = useQueryClient();
  const { accessToken, hydrate } = usePlatformSessionStore();
  useEffect(() => { hydrate(); }, [hydrate]);

  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [maxOutlets, setMaxOutlets] = useState("3");
  const [maxUsers, setMaxUsers] = useState("10");
  const [maxTx, setMaxTx] = useState("5000");
  const [monthlyPrice, setMonthlyPrice] = useState("99000");
  const [annualPrice, setAnnualPrice] = useState("990000");
  const [isActive, setIsActive] = useState(true);
  const [prefilled, setPrefilled] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "success" | "error"; text: string } | null>(null);

  const listQ = useQuery({
    queryKey: ["admin", "plans", accessToken],
    queryFn: () => platformRequest<PlanItem[]>("/admin/plans", { method: "GET" }, accessToken),
    enabled: Boolean(accessToken && isEdit),
  });
  const existing = isEdit ? (listQ.data?.data ?? []).find((p) => p.id === planId) ?? null : null;

  useEffect(() => {
    if (isEdit && existing && !prefilled) {
      setCode(existing.code);
      setName(existing.name);
      setMaxOutlets(String(existing.max_outlets));
      setMaxUsers(String(existing.max_users));
      setMaxTx(String(existing.max_monthly_transactions));
      setMonthlyPrice(existing.monthly_price);
      setAnnualPrice(existing.annual_price);
      setIsActive(existing.is_active);
      setPrefilled(true);
    }
  }, [isEdit, existing, prefilled]);

  const saveMut = useMutation({
    mutationFn: () =>
      isEdit && planId
        ? platformRequest<PlanItem>(
            `/admin/plans/${planId}`,
            {
              method: "PATCH",
              body: JSON.stringify({
                name: name.trim(),
                max_outlets: Number(maxOutlets),
                max_users: Number(maxUsers),
                max_monthly_transactions: Number(maxTx),
                monthly_price: monthlyPrice.trim(),
                annual_price: annualPrice.trim(),
                is_active: isActive,
              }),
            },
            accessToken,
          )
        : platformRequest<PlanItem>(
            "/admin/plans",
            {
              method: "POST",
              body: JSON.stringify({
                code: code.trim().toUpperCase(),
                name: name.trim(),
                max_outlets: Number(maxOutlets),
                max_users: Number(maxUsers),
                max_monthly_transactions: Number(maxTx),
                monthly_price: monthlyPrice.trim(),
                annual_price: annualPrice.trim(),
              }),
            },
            accessToken,
          ),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: ["admin", "plans"] });
      router.push("/plans");
    },
    onError: (e) => setFeedback({ kind: "error", text: e instanceof Error ? e.message : "Gagal menyimpan paket." }),
  });

  if (!accessToken) {
    return (
      <SurfaceCard>
        <EmptyState title="Sesi Superadmin diperlukan" description="Silakan masuk terlebih dahulu." />
        <Link href="/login" className="mt-4 inline-block text-sm font-semibold underline">Buka Halaman Login</Link>
      </SurfaceCard>
    );
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFeedback(null);
    saveMut.mutate();
  };

  const monthlyNum = Number(monthlyPrice) || 0;
  const annualNum = Number(annualPrice) || 0;
  const savingPct = monthlyNum > 0 && annualNum < monthlyNum * 12
    ? Math.round(((monthlyNum * 12 - annualNum) / (monthlyNum * 12)) * 100)
    : 0;
  const inputCls = "min-h-10 w-full rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--text)] focus:border-[var(--primary)] focus:outline-none";

  return (
    <section className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">{isEdit ? `Edit Paket ${code}` : "Tambah Paket Langganan"}</h1>
          <p className="text-sm text-[var(--text-muted)]">Kelola kuota outlet, staf, batas transaksi bulanan, dan harga resmi paket SaaS.</p>
        </div>
        <Link href="/plans" className="inline-flex min-h-10 items-center rounded-xl border border-[var(--border)] px-4 text-xs font-semibold hover:bg-[var(--surface-elevated)]">
          ← Kembali ke Paket
        </Link>
      </header>

      {feedback ? (
        <p role="alert" className="rounded-xl border border-[var(--danger)]/40 bg-[var(--danger)]/10 px-3 py-2 text-xs font-medium text-[var(--danger-fg)]">
          {feedback.text}
        </p>
      ) : null}

      {isEdit && listQ.isLoading ? (
        <SkeletonBlock className="h-52 w-full" />
      ) : isEdit && listQ.isError ? (
        <ErrorState message={listQ.error.message} onRetry={() => void listQ.refetch()} />
      ) : isEdit && !existing ? (
        <ErrorState message="Paket langganan tidak ditemukan." onRetry={() => void listQ.refetch()} />
      ) : (
        <form onSubmit={onSubmit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
          <SurfaceCard className="grid gap-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs font-semibold">
              <span>Kode Paket *</span>
              <input required disabled={isEdit} value={code} onChange={(e) => setCode(e.target.value)} placeholder="STARTER" className={`${inputCls} font-mono uppercase disabled:opacity-60`} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Nama Paket *</span>
              <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="Starter Bakery" className={inputCls} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Maks Outlet (0 = Unlimited)</span>
              <input required type="number" min={0} value={maxOutlets} onChange={(e) => setMaxOutlets(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Maks Staf (0 = Unlimited)</span>
              <input required type="number" min={0} value={maxUsers} onChange={(e) => setMaxUsers(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
            </label>
            <label className="space-y-1 text-xs font-semibold sm:col-span-2">
              <span>Maks Transaksi / Bulan (0 = Unlimited)</span>
              <input required type="number" min={0} value={maxTx} onChange={(e) => setMaxTx(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Harga Bulanan (Rp)</span>
              <input required value={monthlyPrice} onChange={(e) => setMonthlyPrice(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
            </label>
            <label className="space-y-1 text-xs font-semibold">
              <span>Harga Tahunan (Rp)</span>
              <input required value={annualPrice} onChange={(e) => setAnnualPrice(e.target.value)} className={`${inputCls} font-mono tabular-nums`} />
            </label>
            {isEdit ? (
              <label className="flex items-center gap-2 text-xs font-medium sm:col-span-2">
                <input type="checkbox" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} className="h-4 w-4 accent-[var(--primary)]" />
                Paket Aktif (tampil untuk checkout tenant baru)
              </label>
            ) : null}
          </SurfaceCard>
          <aside className="space-y-4 lg:sticky lg:top-20">
            <SurfaceCard className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wide">Ringkasan Paket</h2>
                <StatusBadge label={isActive ? "Aktif" : "Nonaktif"} tone={isActive ? "success" : "neutral"} dot />
              </div>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between gap-2"><dt className="text-[var(--text-muted)]">Outlet / Staf</dt><dd className="font-mono tabular-nums">{maxOutlets === "0" ? "∞" : maxOutlets} / {maxUsers === "0" ? "∞" : maxUsers}</dd></div>
                <div className="flex justify-between gap-2"><dt className="text-[var(--text-muted)]">Bulanan</dt><dd><MoneyText value={monthlyPrice || "0"} /></dd></div>
                <div className="flex justify-between gap-2"><dt className="text-[var(--text-muted)]">Tahunan</dt><dd><MoneyText value={annualPrice || "0"} /></dd></div>
                {savingPct > 0 ? (
                  <div className="flex justify-between gap-2"><dt className="text-[var(--text-muted)]">Hemat Tahunan</dt><dd className="font-mono font-bold text-[var(--success-fg)]">{savingPct}%</dd></div>
                ) : null}
              </dl>
              <ActionButton type="submit" disabled={saveMut.isPending} className="min-h-10 w-full">
                {saveMut.isPending ? "Menyimpan..." : isEdit ? "Simpan Perubahan" : "Simpan Paket"}
              </ActionButton>
            </SurfaceCard>
          </aside>
        </form>
      )}
    </section>
  );
}
