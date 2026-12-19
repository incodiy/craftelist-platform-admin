"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ActionButton, ErrorState, StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";
import { platformRequest } from "@/lib/api-client";
import { usePlatformSessionStore } from "@/stores/platform-session";

interface LoginTokens {
  access_token: string;
}

interface MePayload {
  user_id: string;
  email: string;
  is_superadmin: boolean;
}

export function PlatformLoginForm() {
  const router = useRouter();
  const setSession = usePlatformSessionStore((s) => s.setSession);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const login = await platformRequest<LoginTokens>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
      });
      const token = login.data.access_token;
      const me = await platformRequest<MePayload>("/auth/me", { method: "GET" }, token);
      if (!me.data.is_superadmin) {
        throw new Error("Akun ini bukan Superadmin platform Craftelist.");
      }
      setSession(me.data.user_id, me.data.email, token);
      router.push("/plans");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Gagal masuk ke portal platform.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto max-w-md py-8">
      <SurfaceCard className="space-y-4">
        <header className="space-y-1">
          <StatusBadge label="Superadmin Portal" tone="info" />
          <h1 className="text-2xl font-bold">Masuk Platform Admin</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Akses pengelolaan paket SaaS dan tenant Craftelist.
          </p>
        </header>
        {error ? <ErrorState message={error} onRetry={() => setError(null)} /> : null}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2"
              placeholder="superadmin@craftelist.id"
            />
          </label>
          <label className="block space-y-1 text-sm">
            <span className="font-medium">Kata Sandi</span>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-card)] px-3 py-2"
            />
          </label>
          <ActionButton type="submit" disabled={submitting} className="w-full">
            {submitting ? "Memverifikasi..." : "Masuk"}
          </ActionButton>
        </form>
      </SurfaceCard>
    </div>
  );
}
