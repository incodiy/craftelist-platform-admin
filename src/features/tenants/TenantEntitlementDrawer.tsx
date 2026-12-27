"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import {
  ActionButton,
  EmptyState,
  ErrorState,
  SkeletonBlock,
  StatusBadge,
  SurfaceCard,
} from "@craftelist/ui/primitives";
import { platformRequest } from "@/lib/api-client";
import {
  canSaveEntitlementOverride,
  isFinanceLockedByTempo,
  shouldWarnDisableReporting,
  tierBadgeTone,
  type TenantDependencyFlags,
} from "@/lib/entitlement-rules";

interface ResolvedEntitlementRow {
  module_code: string;
  module_name: string;
  description: string;
  allowed_tiers: string[];
  plan_tier: string;
  active_tier: string;
  archived_tiers: string[];
  config: Record<string, unknown>;
  override_active: boolean;
  override_reason: string | null;
  override_expires_at: string | null;
}

interface TenantEntitlementsOverview {
  tenant_id: string;
  plan_id: string;
  plan_code: string;
  plan_name: string;
  entitlements: ResolvedEntitlementRow[];
  dependency_flags: TenantDependencyFlags;
}

interface TenantEntitlementDrawerProps {
  tenantId: string;
  tenantName: string;
  tenantSlug: string;
  accessToken: string;
  onClose: () => void;
}

type FeedbackState = { kind: "success" | "error"; text: string } | null;

export function TenantEntitlementDrawer({
  tenantId,
  tenantName,
  tenantSlug,
  accessToken,
  onClose,
}: TenantEntitlementDrawerProps) {
  const qc = useQueryClient();
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [tier, setTier] = useState("LITE");
  const [reason, setReason] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const query = useQuery({
    queryKey: ["admin", "tenant-entitlements", tenantId],
    queryFn: () =>
      platformRequest<TenantEntitlementsOverview>(
        `/platform/tenants/${tenantId}/entitlements`,
        { method: "GET" },
        accessToken,
      ),
    enabled: Boolean(accessToken && tenantId),
  });

  const saveOverride = useMutation({
    mutationFn: (moduleCode: string) =>
      platformRequest<TenantEntitlementsOverview>(
        `/platform/tenants/${tenantId}/entitlements/${moduleCode}`,
        {
          method: "PUT",
          body: JSON.stringify({
            tier,
            reason: reason.trim(),
            expires_at: expiresAt ? new Date(expiresAt).toISOString() : null,
          }),
        },
        accessToken,
      ),
    onSuccess: (res) => {
      qc.setQueryData(["admin", "tenant-entitlements", tenantId], res);
      setEditingCode(null);
      setReason("");
      setExpiresAt("");
      setFeedback({
        kind: "success",
        text: "Override modul tenant tersimpan & cache Redis tenant langsung dibersihkan.",
      });
    },
    onError: (err) =>
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan override modul.",
      }),
  });

  const removeOverride = useMutation({
    mutationFn: (moduleCode: string) =>
      platformRequest<TenantEntitlementsOverview>(
        `/platform/tenants/${tenantId}/entitlements/${moduleCode}`,
        { method: "DELETE" },
        accessToken,
      ),
    onSuccess: (res) => {
      qc.setQueryData(["admin", "tenant-entitlements", tenantId], res);
      setEditingCode(null);
      setFeedback({
        kind: "success",
        text: "Override dicabut. Modul kembali mengikuti default paket langganan.",
      });
    },
    onError: (err) =>
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal mencabut override modul.",
      }),
  });

  const overview = query.data?.data;
  const financeLockedByTempo = isFinanceLockedByTempo(overview?.dependency_flags);
  const effectiveFinanceTier =
    overview?.entitlements.find((e) => e.module_code === "finance")?.active_tier ?? "OFF";

  return (
    <SurfaceCard className="space-y-4 border-[var(--primary)]/30">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            Modul & Override: {tenantName}{" "}
            <span className="font-mono text-xs text-[var(--text-muted)]">({tenantSlug})</span>
          </h2>
          {overview ? (
            <p className="text-xs text-[var(--text-muted)]">
              Paket aktif: <strong className="text-[var(--text)]">{overview.plan_name}</strong>{" "}
              (<span className="font-mono">{overview.plan_code}</span>)
            </p>
          ) : null}
        </div>
        <ActionButton variant="secondary" onClick={onClose}>
          Tutup
        </ActionButton>
      </div>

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

      {financeLockedByTempo && overview ? (
        <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 px-3 py-2 text-xs text-[var(--text)]">
          <strong>Guard Dependensi TEMPO:</strong> Tenant memiliki{" "}
          <span className="font-mono tabular-nums font-semibold">
            {overview.dependency_flags.active_tempo_po_count}
          </span>{" "}
          PO TEMPO aktif
          {overview.dependency_flags.has_supplier_payment_history
            ? " serta riwayat pembayaran supplier"
            : ""}
          . Modul Keuangan minimal harus <span className="font-mono font-semibold">LITE</span>.
        </div>
      ) : null}

      {query.isLoading ? (
        <SkeletonBlock className="h-44 w-full" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : !overview?.entitlements.length ? (
        <EmptyState
          title="Belum ada data entitlement"
          description="Periksa paket langganan tenant dan migrasi 0031."
        />
      ) : (
        <div className="space-y-3">
          {overview.entitlements.map((row) => {
            const isEditing = editingCode === row.module_code;
            const showReportingWarn =
              isEditing && shouldWarnDisableReporting(row.module_code, tier, effectiveFinanceTier);
            const showFinanceBlock =
              row.module_code === "finance" && isEditing && tier === "OFF" && financeLockedByTempo;

            return (
              <div
                key={row.module_code}
                className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/40 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[var(--text)]">{row.module_name}</h3>
                      <StatusBadge label={`Aktif: ${row.active_tier}`} tone={tierBadgeTone(row.active_tier)} />
                      <StatusBadge label={`Paket: ${row.plan_tier}`} tone="neutral" />
                      {row.override_active ? <StatusBadge label="Override" tone="warning" /> : null}
                      {row.archived_tiers.length > 0 ? (
                        <StatusBadge
                          label={`Arsip Read-Only: ${row.archived_tiers.join(", ")}`}
                          tone="info"
                        />
                      ) : null}
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">{row.description}</p>
                    {row.override_active && row.override_reason ? (
                      <p className="text-[11px] text-[var(--text-muted)]">
                        Alasan: <span className="text-[var(--text)]">{row.override_reason}</span>
                        {row.override_expires_at
                          ? ` · Kedaluwarsa: ${new Date(row.override_expires_at).toLocaleString("id-ID")}`
                          : " · Permanen"}
                      </p>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <ActionButton
                      variant="secondary"
                      onClick={() => {
                        setFeedback(null);
                        setEditingCode(isEditing ? null : row.module_code);
                        setTier(row.active_tier);
                        setReason(row.override_reason ?? "");
                        setExpiresAt(
                          row.override_expires_at
                            ? new Date(row.override_expires_at).toISOString().slice(0, 16)
                            : "",
                        );
                      }}
                    >
                      {isEditing ? "Tutup" : "Atur Override"}
                    </ActionButton>
                    {row.override_active ? (
                      <ActionButton
                        variant="secondary"
                        disabled={removeOverride.isPending}
                        onClick={() => removeOverride.mutate(row.module_code)}
                      >
                        Cabut
                      </ActionButton>
                    ) : null}
                  </div>
                </div>

                {isEditing ? (
                  <div className="space-y-3 border-t border-[var(--border)] pt-3">
                    <div className="grid gap-3 md:grid-cols-3">
                      <label className="space-y-1 text-xs">
                        <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                          Tier Override
                        </span>
                        <select
                          value={tier}
                          onChange={(e) => setTier(e.target.value)}
                          className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
                        >
                          {row.allowed_tiers.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                          Kedaluwarsa (opsional)
                        </span>
                        <input
                          type="datetime-local"
                          value={expiresAt}
                          onChange={(e) => setExpiresAt(e.target.value)}
                          className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 font-mono text-xs text-[var(--text)]"
                        />
                      </label>
                      <label className="space-y-1 text-xs">
                        <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                          Alasan Override (min. 5 karakter)
                        </span>
                        <input
                          value={reason}
                          onChange={(e) => setReason(e.target.value)}
                          placeholder="Contoh: Uji coba HR FULL 30 hari"
                          className="min-h-10 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-3 text-sm text-[var(--text)]"
                        />
                      </label>
                    </div>

                    {showFinanceBlock ? (
                      <p className="text-xs font-medium text-[var(--danger-fg)]">
                        Diblokir server: PO TEMPO aktif atau riwayat pembayaran supplier melarang finance = OFF.
                      </p>
                    ) : null}
                    {showReportingWarn ? (
                      <p className="text-xs text-[var(--text-muted)]">
                        Peringatan: Keuangan masih aktif; ringkasan Laba Rugi dasar tetap tersedia read-only dari Buku Kas.
                      </p>
                    ) : null}

                    <div className="flex justify-end gap-2">
                      <ActionButton
                        disabled={
                          saveOverride.isPending ||
                          !canSaveEntitlementOverride(
                            row.module_code,
                            tier,
                            reason,
                            overview.dependency_flags,
                          )
                        }
                        onClick={() => saveOverride.mutate(row.module_code)}
                      >
                        {saveOverride.isPending ? "Menyimpan..." : "Simpan Override"}
                      </ActionButton>
                    </div>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </SurfaceCard>
  );
}
