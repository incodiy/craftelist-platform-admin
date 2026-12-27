import { describe, expect, it } from "vitest";
import {
  canSaveEntitlementOverride,
  isFinanceLockedByTempo,
  shouldWarnDisableReporting,
  tierBadgeTone,
} from "../src/lib/entitlement-rules";

describe("A-01 platform-admin entitlement dependency rules", () => {
  it("maps module tiers to honest badge tones", () => {
    expect(tierBadgeTone("FULL")).toBe("success");
    expect(tierBadgeTone("LITE")).toBe("info");
    expect(tierBadgeTone("OFF")).toBe("neutral");
  });

  it("blocks disabling finance when TEMPO POs or supplier payment history exist", () => {
    expect(isFinanceLockedByTempo({ active_tempo_po_count: 1, has_supplier_payment_history: false })).toBe(true);
    expect(isFinanceLockedByTempo({ active_tempo_po_count: 0, has_supplier_payment_history: true })).toBe(true);
    expect(isFinanceLockedByTempo({ active_tempo_po_count: 0, has_supplier_payment_history: false })).toBe(false);

    expect(
      canSaveEntitlementOverride("finance", "OFF", "Nonaktifkan keuangan", {
        active_tempo_po_count: 2,
        has_supplier_payment_history: false,
      }),
    ).toBe(false);
    expect(
      canSaveEntitlementOverride("finance", "LITE", "Downgrade aman ke LITE", {
        active_tempo_po_count: 2,
        has_supplier_payment_history: true,
      }),
    ).toBe(true);
    expect(
      canSaveEntitlementOverride("hr", "FULL", "ok", {
        active_tempo_po_count: 0,
        has_supplier_payment_history: false,
      }),
    ).toBe(false);
  });

  it("warns when disabling reporting while finance remains enabled", () => {
    expect(shouldWarnDisableReporting("reporting", "OFF", "LITE")).toBe(true);
    expect(shouldWarnDisableReporting("reporting", "OFF", "FULL")).toBe(true);
    expect(shouldWarnDisableReporting("reporting", "OFF", "OFF")).toBe(false);
    expect(shouldWarnDisableReporting("reporting", "LITE", "FULL")).toBe(false);
  });
});
