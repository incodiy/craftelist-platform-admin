import { describe, expect, it } from "vitest";
import {
  BILLING_MODES,
  isValidOverrideReason,
  SUBSCRIPTION_STATUSES,
} from "../src/lib/billing-rules";

describe("A-01 platform-admin billing rules", () => {
  it("lists canonical billing modes and subscription statuses", () => {
    expect(BILLING_MODES).toEqual(["PAID", "TRIAL", "INTERNAL_COMPED"]);
    expect(SUBSCRIPTION_STATUSES).toEqual(["TRIAL", "ACTIVE", "GRACE_PERIOD", "SUSPENDED"]);
  });

  it("requires override reason of at least 5 characters", () => {
    expect(isValidOverrideReason("Akun uji coba internal")).toBe(true);
    expect(isValidOverrideReason("ok")).toBe(false);
    expect(isValidOverrideReason("    ")).toBe(false);
  });
});
