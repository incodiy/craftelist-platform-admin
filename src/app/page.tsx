import { StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";

export default function PlatformHomePage() {
  return (
    <main className="mx-auto max-w-4xl px-6 py-12">
      <SurfaceCard elevated className="space-y-3 p-6">
        <StatusBadge label="Platform Admin" tone="info" />
        <h1 className="text-2xl font-bold">Craftelist Platform Admin</h1>
        <p className="text-sm text-[var(--text-muted)]">
          Portal Superadmin SaaS untuk manajemen tenant, paket langganan, dan audit platform.
        </p>
      </SurfaceCard>
    </main>
  );
}
