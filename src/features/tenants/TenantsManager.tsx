"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ActionButton,
  EmptyState,
  ErrorState,
  SkeletonBlock,
  StatusBadge,
  SurfaceCard,
} from "@craftelist/ui/primitives";
import { platformRequest } from "@/lib/api-client";
import { usePlatformSessionStore } from "@/stores/platform-session";

interface AdminTenant {
  id: string;
  slug: string;
  business_name: string;
  status: string;
}

interface PlanOption {
  id: string;
  code: string;
  name: string;
}

export function TenantsManager() {
  const qc = useQueryClient();
  const { accessToken, hydrate } = usePlatformSessionStore();
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const [selectedTenant, setSelectedTenant] = useState<AdminTenant | null>(null);
  const [planId, setPlanId] = useState("");
  const [billingMode, setBillingMode] = useState("INTERNAL_COMPED");
  const [status, setStatus] = useState("ACTIVE");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);

  const tenantsQuery = useQuery({
    queryKey: ["admin", "tenants", accessToken],
    queryFn: () =>
      platformRequest<AdminTenant[]>("/admin/tenants?page=1&per_page=20", { method: "GET" }, accessToken),
    enabled: Boolean(accessToken),
  });

  const plansQuery = useQuery({
    queryKey: ["admin", "plans", accessToken],
    queryFn: () => platformRequest<PlanOption[]>("/admin/plans", { method: "GET" }, accessToken),
    enabled: Boolean(accessToken),
  });

  const overrideMutation = useMutation({
    mutationFn: () => {
      if (!selectedTenant) throw new Error("Pilih tenant terlebih dahulu.");
      return platformRequest<null>(
        `/admin/tenants/${selectedTenant.id}/subscription-override`,
        {
          method: "PATCH",
          body: JSON.stringify({
            plan_id: planId,
            billing_mode: billingMode,
            status,
            override_reason: reason.trim(),
          }),
        },
        accessToken,
      );
    },
    onSuccess: () => {
      setFeedback("Override langganan berhasil disimpan.");
      setSelectedTenant(null);
      setReason("");
      void qc.invalidateQueries({ queryKey: ["admin", "tenants"] });
    },
    onError: (err) => setFeedback(err instanceof Error ? err.message : "Override gagal."),
  });

  if (!accessToken) {
    return (
      <SurfaceCard>
        <EmptyState
          title="Sesi Superadmin diperlukan"
          description="Masuk terlebih dahulu untuk melihat daftar tenant dan melakukan override langganan."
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
      {feedback ? <p className="text-xs text-[var(--text-muted)]">{feedback}</p> : null}
      {tenantsQuery.isLoading ? (
        <SkeletonBlock className="h-32 w-full" />
      ) : tenantsQuery.isError ? (
        <ErrorState message={tenantsQuery.error.message} onRetry={() => void tenantsQuery.refetch()} />
      ) : !tenantsQuery.data?.data.length ? (
        <EmptyState title="Belum ada tenant terdaftar" description="Tenant baru akan muncul setelah registrasi." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {tenantsQuery.data.data.map((tenant) => (
            <SurfaceCard key={tenant.id} className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold">{tenant.business_name}</h3>
                  <p className="font-mono text-xs text-[var(--text-muted)]">{tenant.slug}</p>
                </div>
                <StatusBadge
                  label={tenant.status}
                  tone={tenant.status === "ACTIVE" ? "success" : tenant.status === "SUSPENDED" ? "danger" : "warning"}
                />
              </div>
              <ActionButton
                onClick={() => {
                  setSelectedTenant(tenant);
                  if (!planId && plansQuery.data?.data[0]) setPlanId(plansQuery.data.data[0].id);
                }}
              >
                Override Langganan
              </ActionButton>
            </SurfaceCard>
          ))}
        </div>
      )}

      {selectedTenant ? (
        <SurfaceCard className="space-y-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-semibold">
              Override Langganan: {selectedTenant.business_name}
            </h2>
            <ActionButton onClick={() => setSelectedTenant(null)}>Tutup</ActionButton>
          </div>
          <div className="grid gap-2 md:grid-cols-2">
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2">
              {(plansQuery.data?.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
              ))}
            </select>
            <select value={billingMode} onChange={(e) => setBillingMode(e.target.value)} className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2">
              <option value="PAID">PAID</option>
              <option value="TRIAL">TRIAL</option>
              <option value="INTERNAL_COMPED">INTERNAL_COMPED</option>
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2">
              <option value="ACTIVE">ACTIVE</option>
              <option value="TRIAL">TRIAL</option>
              <option value="GRACE_PERIOD">GRACE_PERIOD</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
            <input
              placeholder="Alasan override (minimal 5 karakter)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] px-3 py-2"
            />
          </div>
          <ActionButton
            disabled={overrideMutation.isPending || reason.trim().length < 5}
            onClick={() => overrideMutation.mutate()}
          >
            {overrideMutation.isPending ? "Menyimpan..." : "Simpan Override"}
          </ActionButton>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
