import { StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";

export default function AdminTenantsPage() {
  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Manajemen Tenant & Override</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Kontrol status TRIAL, ACTIVE, GRACE_PERIOD, SUSPENDED, serta mode INTERNAL_COMPED.
          </p>
        </div>
        <StatusBadge label="A-01" tone="warning" />
      </header>
      <SurfaceCard>
        <p className="font-mono text-xs text-[var(--text-muted)]">
          GET /api/v1/admin/tenants · PATCH /api/v1/admin/tenants/&#123;tenant_id&#125;/subscription-override
        </p>
      </SurfaceCard>
    </section>
  );
}
