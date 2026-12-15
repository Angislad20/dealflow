import { useParams } from "@solidjs/router";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

export function ScreeningPage() {
  return (
    <PageShell
      title="Screening Engine"
      description="Select an investment thesis and company universe to run a reproducible, deterministic screening."
      actions={<Badge variant="accent">Phase 4</Badge>}
    >
      <Card title="New Screening Run" subtitle="Python deterministic scoring engine">
        <p class="text-sm text-text-muted">
          Thesis selection, parameter verification, and screening execution will be built in Phase
          4.
        </p>
      </Card>
    </PageShell>
  );
}

export function ScreeningHistoryPage() {
  return (
    <PageShell
      title="Screening History"
      description="Immutable snapshots of past screening runs, criteria, weights, and results."
    >
      <Card title="Past Screenings">
        <p class="text-sm text-text-muted">No screening runs recorded yet.</p>
      </Card>
    </PageShell>
  );
}

export function ScreeningDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <PageShell
      title={`Screening #${params.id}`}
      description="Snapshot of configuration, evaluated companies, and explainable scores."
      actions={<Badge variant="neutral">Run: {params.id}</Badge>}
    >
      <Card title="Screening Results">
        <p class="text-sm text-text-muted">
          Detailed screening output will appear here in Phase 4.
        </p>
      </Card>
    </PageShell>
  );
}
