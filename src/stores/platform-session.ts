import { create } from "zustand";

const STORAGE_KEY = "craftelist_platform_session";

export interface PlatformSessionState {
  accessToken: string | null;
  adminUserId: string | null;
  email: string | null;
  setSession: (adminUserId: string, email: string, accessToken?: string | null) => void;
  hydrate: () => void;
  reset: () => void;
}

export const usePlatformSessionStore = create<PlatformSessionState>((set) => ({
  accessToken: null,
  adminUserId: null,
  email: null,
  setSession: (adminUserId, email, accessToken = null) => {
    const next = { adminUserId, email, accessToken };
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage quota errors in restricted browsers.
      }
    }
    set(next);
  },
  hydrate: () => {
    if (typeof window === "undefined") return;
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        adminUserId?: string | null;
        email?: string | null;
        accessToken?: string | null;
      };
      set({
        adminUserId: parsed.adminUserId ?? null,
        email: parsed.email ?? null,
        accessToken: parsed.accessToken ?? null,
      });
    } catch {
      // Ignore corrupt sessionStorage entry.
    }
  },
  reset: () => {
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore storage removal errors.
      }
    }
    set({ adminUserId: null, email: null, accessToken: null });
  },
}));
