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
import { TenantEntitlementDrawer } from "./TenantEntitlementDrawer";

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

type FeedbackState = { kind: "success" | "error"; text: string } | null;

export function TenantsManager() {
  const qc = useQueryClient();
  const { accessToken, hydrate } = usePlatformSessionStore();
  useEffect(() => {
    hydrate();
  }, [hydrate]);

  const [selectedTenant, setSelectedTenant] = useState<AdminTenant | null>(null);
  const [moduleTenant, setModuleTenant] = useState<AdminTenant | null>(null);
  const [planId, setPlanId] = useState("");
  const [billingMode, setBillingMode] = useState("INTERNAL_COMPED");
  const [status, setStatus] = useState("ACTIVE");
  const [reason, setReason] = useState("");
  const [feedback, setFeedback] = useState<FeedbackState>(null);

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
      setFeedback({ kind: "success", text: "Override langganan berhasil disimpan." });
      setSelectedTenant(null);
      setReason("");
      void qc.invalidateQueries({ queryKey: ["admin", "tenants"] });
      void qc.invalidateQueries({ queryKey: ["admin", "tenant-entitlements"] });
    },
    onError: (err) =>
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Override gagal.",
      }),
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
      {feedback ? (
        <div
          role={feedback.kind === "error" ? "alert" : "status"}
          className={`rounded-xl border px-3 py-2 text-xs font-medium ${
            feedback.kind === "error"
              ? "border-[var(--danger)]/40 bg-[var(--danger)]/10 text-[var(--danger-fg)]"
              : "border-[var(--success)]/40 bg-[var(--success)]/10 text-[var(--success-fg)]"
          }`}
        >
          {feedback.text}
        </div>
      ) : null}

      {moduleTenant ? (
        <TenantEntitlementDrawer
          tenantId={moduleTenant.id}
          tenantName={moduleTenant.business_name}
          tenantSlug={moduleTenant.slug}
          accessToken={accessToken}
          onClose={() => setModuleTenant(null)}
        />
      ) : null}

      {tenantsQuery.isLoading ? (
        <SkeletonBlock className="h-32 w-full" />
      ) : tenantsQuery.isError ? (
        <ErrorState message={tenantsQuery.error.message} onRetry={() => void tenantsQuery.refetch()} />
      ) : !tenantsQuery.data?.data.length ? (
        <EmptyState title="Belum ada tenant terdaftar" description="Tenant baru akan muncul setelah registrasi." />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {tenantsQuery.data.data.map((tenant) => (
            <SurfaceCard key={tenant.id} className="space-y-3">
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
              <div className="flex flex-wrap gap-2">
                <ActionButton
                  onClick={() => {
                    setModuleTenant(null);
                    setSelectedTenant(tenant);
                    if (!planId && plansQuery.data?.data[0]) setPlanId(plansQuery.data.data[0].id);
                  }}
                >
                  Override Langganan
                </ActionButton>
                <ActionButton
                  variant={moduleTenant?.id === tenant.id ? "primary" : "secondary"}
                  onClick={() => {
                    setSelectedTenant(null);
                    setModuleTenant(moduleTenant?.id === tenant.id ? null : tenant);
                  }}
                >
                  {moduleTenant?.id === tenant.id ? "Tutup Modul" : "Kelola Modul"}
                </ActionButton>
              </div>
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
            <ActionButton variant="secondary" onClick={() => setSelectedTenant(null)}>
              Tutup
            </ActionButton>
          </div>
          {plansQuery.isError ? (
            <ErrorState message={plansQuery.error.message} onRetry={() => void plansQuery.refetch()} />
          ) : null}
          <div className="grid gap-2 md:grid-cols-2">
            <select value={planId} onChange={(e) => setPlanId(e.target.value)} className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--text)]">
              {(plansQuery.data?.data ?? []).map((p) => (
                <option key={p.id} value={p.id}>{p.name} ({p.code})</option>
              ))}
            </select>
            <select value={billingMode} onChange={(e) => setBillingMode(e.target.value)} className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--text)]">
              <option value="PAID">PAID</option>
              <option value="TRIAL">TRIAL</option>
              <option value="INTERNAL_COMPED">INTERNAL_COMPED</option>
            </select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--text)]">
              <option value="ACTIVE">ACTIVE</option>
              <option value="TRIAL">TRIAL</option>
              <option value="GRACE_PERIOD">GRACE_PERIOD</option>
              <option value="SUSPENDED">SUSPENDED</option>
            </select>
            <input
              placeholder="Alasan override (minimal 5 karakter)"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-[var(--text)]"
            />
          </div>
          <ActionButton
            disabled={overrideMutation.isPending || reason.trim().length < 5 || !planId}
            onClick={() => overrideMutation.mutate()}
          >
            {overrideMutation.isPending ? "Menyimpan..." : "Simpan Override"}
          </ActionButton>
        </SurfaceCard>
      ) : null}
    </div>
  );
}
