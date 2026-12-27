import { isValidOverrideReason } from "./billing-rules";

export interface TenantDependencyFlags {
  active_tempo_po_count: number;
  has_supplier_payment_history: boolean;
}

export const CONFIG_FIELD_LABELS: Record<string, { label: string; type: "bool" | "number" }> = {
  kiosk_mode_enabled: { label: "Mode Kiosk Browser Outlet", type: "bool" },
  dual_approval_payroll: { label: "Dual-Approval Payroll", type: "bool" },
  max_employees: { label: "Maks. Karyawan (kosong = tanpa batas)", type: "number" },
  allow_ter_payroll: { label: "Payroll PPh 21 TER & BPJS", type: "bool" },
  allow_leave_overtime: { label: "Cuti, Izin & Lembur", type: "bool" },
  allow_gl: { label: "Akuntansi Double-Entry GL", type: "bool" },
  allow_b2b_ar: { label: "Piutang B2B & Faktur", type: "bool" },
  allow_gateway_reconciliation: { label: "Rekonsiliasi Settlement Gateway", type: "bool" },
  allow_capex_depreciation: { label: "Penyusutan CapEx Otomatis", type: "bool" },
  allow_year_end_closing: { label: "Tutup Buku Tahunan", type: "bool" },
  max_range_days: { label: "Maks. Rentang Hari (kosong = bebas)", type: "number" },
  allow_multi_outlet_compare: { label: "Perbandingan Multi-Outlet & YoY", type: "bool" },
  allow_pdf_async: { label: "Ekspor PDF Async Worker", type: "bool" },
  allow_schedules: { label: "Jadwal Distribusi Tautan Aman", type: "bool" },
  allow_enterprise_reports: { label: "Laporan Enterprise (HR & GL)", type: "bool" },
  custom_domain_enabled: { label: "Custom Domain Storefront", type: "bool" },
  hide_powered_by: { label: "Sembunyikan Badge Craftelist", type: "bool" },
  max_nesting_depth: { label: "Kedalaman Sub-Resep (1–10)", type: "number" },
};

export function tierBadgeTone(tier: string): "neutral" | "info" | "success" {
  if (tier === "FULL") return "success";
  if (tier === "LITE") return "info";
  return "neutral";
}

export function isFinanceLockedByTempo(flags: TenantDependencyFlags | null | undefined): boolean {
  if (!flags) return false;
  return flags.active_tempo_po_count > 0 || flags.has_supplier_payment_history;
}

export function shouldWarnDisableReporting(
  moduleCode: string,
  targetTier: string,
  effectiveFinanceTier: string,
): boolean {
  return moduleCode === "reporting" && targetTier === "OFF" && effectiveFinanceTier !== "OFF";
}

export function canSaveEntitlementOverride(
  moduleCode: string,
  targetTier: string,
  reason: string,
  flags: TenantDependencyFlags | null | undefined,
): boolean {
  if (!isValidOverrideReason(reason)) return false;
  if (moduleCode === "finance" && targetTier === "OFF" && isFinanceLockedByTempo(flags)) {
    return false;
  }
  return true;
}
