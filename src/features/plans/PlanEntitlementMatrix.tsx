"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import { CONFIG_FIELD_LABELS, tierBadgeTone } from "@/lib/entitlement-rules";

export interface PlanEntitlementRow {
  module_code: string;
  module_name: string;
  description: string;
  allowed_tiers: string[];
  tier: string;
  config_json: Record<string, unknown>;
}

interface PlanEntitlementMatrixProps {
  planId: string;
  planName: string;
  planCode: string;
  accessToken: string;
  onClose: () => void;
}

type FeedbackState = { kind: "success" | "error"; text: string } | null;

export function PlanEntitlementMatrix({
  planId,
  planName,
  planCode,
  accessToken,
  onClose,
}: PlanEntitlementMatrixProps) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<PlanEntitlementRow[]>([]);
  const [feedback, setFeedback] = useState<FeedbackState>(null);

  const query = useQuery({
    queryKey: ["admin", "plan-entitlements", planId],
    queryFn: () =>
      platformRequest<PlanEntitlementRow[]>(
        `/platform/plans/${planId}/entitlements`,
        { method: "GET" },
        accessToken,
      ),
    enabled: Boolean(accessToken && planId),
  });

  useEffect(() => {
    if (query.data?.data) {
      setDraft(query.data.data.map((row) => ({ ...row, config_json: { ...row.config_json } })));
    }
  }, [query.data]);

  const saveMutation = useMutation({
    mutationFn: () =>
      platformRequest<PlanEntitlementRow[]>(
        `/platform/plans/${planId}/entitlements`,
        {
          method: "PUT",
          body: JSON.stringify({
            items: draft.map((row) => ({
              module_code: row.module_code,
              tier: row.tier,
              config_json: row.config_json,
            })),
          }),
        },
        accessToken,
      ),
    onSuccess: (res) => {
      qc.setQueryData(["admin", "plan-entitlements", planId], res);
      void qc.invalidateQueries({ queryKey: ["admin", "plans"] });
      setFeedback({
        kind: "success",
        text: "Matriks modul paket disimpan dan versi cache Redis dinaikkan otomatis.",
      });
    },
    onError: (err) =>
      setFeedback({
        kind: "error",
        text: err instanceof Error ? err.message : "Gagal menyimpan matriks modul.",
      }),
  });

  function updateTier(code: string, nextTier: string) {
    setFeedback(null);
    setDraft((prev) => prev.map((r) => (r.module_code === code ? { ...r, tier: nextTier } : r)));
  }

  function updateConfigKey(code: string, key: string, value: unknown) {
    setFeedback(null);
    setDraft((prev) =>
      prev.map((r) =>
        r.module_code === code ? { ...r, config_json: { ...r.config_json, [key]: value } } : r,
      ),
    );
  }

  return (
    <SurfaceCard className="space-y-4 border-[var(--primary)]/30">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-semibold">
            Matriks Entitlement: {planName}{" "}
            <span className="font-mono text-sm text-[var(--text-muted)]">({planCode})</span>
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            Setiap perubahan langsung menginkrementasi plan_ver di Redis untuk seluruh tenant di paket ini.
          </p>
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

      {query.isLoading ? (
        <SkeletonBlock className="h-48 w-full" />
      ) : query.isError ? (
        <ErrorState message={query.error.message} onRetry={() => void query.refetch()} />
      ) : !draft.length ? (
        <EmptyState
          title="Belum ada katalog modul"
          description="Pastikan migrasi 0031 dan bootstrap feature_modules sudah berjalan."
        />
      ) : (
        <div className="space-y-3">
          {draft.map((row) => {
            const configEntries = Object.keys(row.config_json);
            return (
              <div
                key={row.module_code}
                className="space-y-3 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/40 p-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-semibold text-[var(--text)]">{row.module_name}</h3>
                      <span className="font-mono text-[11px] text-[var(--text-muted)]">
                        {row.module_code}
                      </span>
                      <StatusBadge label={row.tier} tone={tierBadgeTone(row.tier)} />
                    </div>
                    <p className="text-xs text-[var(--text-muted)]">{row.description}</p>
                  </div>
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label={`Tier ${row.module_name}`}>
                    {row.allowed_tiers.map((allowed) => {
                      const active = row.tier === allowed;
                      return (
                        <button
                          key={allowed}
                          type="button"
                          onClick={() => updateTier(row.module_code, allowed)}
                          className={`min-h-9 rounded-lg border px-3 text-xs font-semibold transition ${
                            active
                              ? "border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-fg)]"
                              : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
                          }`}
                        >
                          {allowed}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {row.tier !== "OFF" && configEntries.length > 0 ? (
                  <div className="grid gap-2 border-t border-[var(--border)] pt-3 sm:grid-cols-2 lg:grid-cols-3">
                    {configEntries.map((key) => {
                      const meta = CONFIG_FIELD_LABELS[key];
                      const val = row.config_json[key];
                      const isNum = meta?.type === "number" || typeof val === "number" || val === null;
                      if (!isNum && typeof val === "boolean") {
                        return (
                          <label
                            key={key}
                            className="flex min-h-9 cursor-pointer items-center gap-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5 text-xs"
                          >
                            <input
                              type="checkbox"
                              checked={val}
                              onChange={(e) => updateConfigKey(row.module_code, key, e.target.checked)}
                              className="h-4 w-4 accent-[var(--primary)]"
                            />
                            <span className="text-[var(--text)]">{meta?.label ?? key}</span>
                          </label>
                        );
                      }
                      return (
                        <label key={key} className="space-y-1 text-xs">
                          <span className="block text-[11px] font-medium text-[var(--text-muted)]">
                            {meta?.label ?? key}
                          </span>
                          <input
                            type="number"
                            min={key === "max_nesting_depth" ? 1 : 0}
                            max={key === "max_nesting_depth" ? 10 : undefined}
                            value={val === null || val === undefined ? "" : String(val)}
                            placeholder="Tanpa batas"
                            onChange={(e) => {
                              const raw = e.target.value.trim();
                              updateConfigKey(row.module_code, key, raw === "" ? null : Number(raw));
                            }}
                            className="min-h-9 w-full rounded-lg border border-[var(--border)] bg-[var(--surface)] px-2.5 font-mono text-xs tabular-nums text-[var(--text)]"
                          />
                        </label>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}

          <div className="flex justify-end gap-2 pt-2">
            <ActionButton variant="secondary" onClick={onClose}>
              Batal
            </ActionButton>
            <ActionButton
              disabled={saveMutation.isPending}
              onClick={() => saveMutation.mutate()}
            >
              {saveMutation.isPending ? "Menyimpan..." : "Simpan Matriks Modul"}
            </ActionButton>
          </div>
        </div>
      )}
    </SurfaceCard>
  );
}
