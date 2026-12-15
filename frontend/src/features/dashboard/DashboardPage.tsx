import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

export function DashboardPage() {
  return (
    <PageShell
      title="Investment Overview"
      description="Daily analyst command center for screening activity, opportunity alerts, and pipeline progress."
      actions={<Badge variant="accent">Phase 8</Badge>}
    >
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Companies Tracked">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">CI · SN · GH universe</p>
        </Card>
        <Card title="Matching Thesis">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">Active investment criteria</p>
        </Card>
        <Card title="Screenings Run">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">Deterministic snapshots</p>
        </Card>
        <Card title="Active Pipeline">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">Opportunities in review</p>
        </Card>
      </div>
    </PageShell>
  );
}
