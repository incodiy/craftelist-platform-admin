import { afterEach, describe, expect, it, vi } from "vitest";
import { buildPlatformHeaders, platformRequest } from "../src/lib/api-client";

describe("platform api-client", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("builds JSON headers with and without bearer token", () => {
    expect(buildPlatformHeaders(null)).toEqual({ "Content-Type": "application/json" });
    expect(buildPlatformHeaders("tok-123")).toEqual({
      "Content-Type": "application/json",
      Authorization: "Bearer tok-123",
    });
  });

  it("throws backend error message when envelope reports failure", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: false,
        status: 403,
        json: async () => ({ success: false, message: "Akses ditolak" }),
      }),
    );
    await expect(
      platformRequest("/admin/plans", { method: "GET" }, "tok-bad", "https://api.example.test/api/v1"),
    ).rejects.toThrow("Akses ditolak");
  });

  it("returns parsed ApiEnvelope on success", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        status: 200,
        json: async () => ({ success: true, data: [{ code: "PRO" }], message: "OK" }),
      }),
    );
    const res = await platformRequest<{ code: string }[]>(
      "/admin/plans",
      { method: "GET" },
      "tok-ok",
      "https://api.example.test/api/v1",
    );
    expect(res.data[0]?.code).toBe("PRO");
  });
});
