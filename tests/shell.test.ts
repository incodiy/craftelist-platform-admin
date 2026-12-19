import { afterEach, describe, expect, it } from "vitest";
import { readApiBaseUrl } from "../src/lib/env";
import { SURFACE_HEADER, SURFACE_VALUE } from "../src/middleware";
import { usePlatformSessionStore } from "../src/stores/platform-session";

describe("craftelist-platform-admin shell", () => {
  const originalEnv = process.env.NEXT_PUBLIC_API_BASE_URL;

  afterEach(() => {
    if (originalEnv === undefined) {
      delete process.env.NEXT_PUBLIC_API_BASE_URL;
    } else {
      process.env.NEXT_PUBLIC_API_BASE_URL = originalEnv;
    }
    usePlatformSessionStore.getState().reset();
  });

  it("fails fast when NEXT_PUBLIC_API_BASE_URL is missing and strips trailing slash", () => {
    delete process.env.NEXT_PUBLIC_API_BASE_URL;
    expect(() => readApiBaseUrl()).toThrow(/NEXT_PUBLIC_API_BASE_URL/);

    process.env.NEXT_PUBLIC_API_BASE_URL = "https://api.craftelist.id/api/v1/";
    expect(readApiBaseUrl()).toBe("https://api.craftelist.id/api/v1");
  });

  it("exposes platform-admin surface header constant", () => {
    expect(SURFACE_HEADER).toBe("X-Craftelist-Surface");
    expect(SURFACE_VALUE).toBe("platform-admin");
  });

  it("sets and resets platform session state cleanly", () => {
    usePlatformSessionStore.getState().setSession("adm-1", "admin@craftelist.id");
    expect(usePlatformSessionStore.getState().adminUserId).toBe("adm-1");
    usePlatformSessionStore.getState().reset();
    expect(usePlatformSessionStore.getState().adminUserId).toBeNull();
    expect(usePlatformSessionStore.getState().email).toBeNull();
  });
});
