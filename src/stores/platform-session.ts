import { create } from "zustand";

export interface PlatformSessionState {
  adminUserId: string | null;
  email: string | null;
  setSession: (adminUserId: string, email: string) => void;
  reset: () => void;
}

export const usePlatformSessionStore = create<PlatformSessionState>((set) => ({
  adminUserId: null,
  email: null,
  setSession: (adminUserId, email) => set({ adminUserId, email }),
  reset: () => set({ adminUserId: null, email: null }),
}));
