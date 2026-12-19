import { StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";

export default function AdminPlansPage() {
  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Paket Langganan SaaS</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Kelola batas kuota outlet, staf, dan harga bulanan/tahunan (server-authoritative).
          </p>
        </div>
        <StatusBadge label="PRD-F-03" tone="info" />
      </header>
      <SurfaceCard>
        <p className="font-mono text-xs text-[var(--text-muted)]">
          GET / POST /api/v1/admin/plans
        </p>
      </SurfaceCard>
    </section>
  );
}
