import { StatusBadge, SurfaceCard } from "@craftelist/ui/primitives";
import { TenantsManager } from "@/features/tenants/TenantsManager";

export default function AdminTenantsPage() {
  return (
    <section className="space-y-4">
      <header className="flex items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl font-bold">Manajemen Tenant & Override</h1>
          <p className="text-sm text-[var(--text-muted)]">
            Pantau status langganan bakery dan terapkan override INTERNAL_COMPED dengan audit log.
          </p>
        </div>
        <StatusBadge label="A-01" tone="success" />
      </header>
      <SurfaceCard>
        <TenantsManager />
      </SurfaceCard>
    </section>
  );
}
