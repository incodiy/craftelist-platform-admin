export const BILLING_MODES = ["PAID", "TRIAL", "INTERNAL_COMPED"] as const;
export const SUBSCRIPTION_STATUSES = ["TRIAL", "ACTIVE", "GRACE_PERIOD", "SUSPENDED"] as const;

export function isValidOverrideReason(reason: string): boolean {
  return reason.trim().length >= 5;
}
