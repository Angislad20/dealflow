import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

export function ThesesPage() {
  return (
    <PageShell
      title="Investment Theses"
      description="Configure target geographies, priority sectors, financial criteria, and scoring weights."
      actions={<Badge variant="accent">Phase 4</Badge>}
    >
      <Card title="Default Scoring Weights" subtitle="Editable per thesis">
        <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Financial Performance</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">35%</dd>
          </div>
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Operational Quality</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">20%</dd>
          </div>
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Strategic Fit</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">30%</dd>
          </div>
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Risk Profile</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">15%</dd>
          </div>
        </dl>
      </Card>
    </PageShell>
  );
}

export function DataSourcesPage() {
  return (
    <PageShell
      title="Data Sources"
      description="Manage manual imports (CSV, Excel, PDF) and authorized public registries."
    >
      <Card title="Connected Sources">
        <p class="text-sm text-text-muted">
          Data ingestion pipelines and provenance tracking will be configured in Phase 3.
        </p>
      </Card>
    </PageShell>
  );
}

export function PreferencesPage() {
  return (
    <PageShell
      title="Preferences"
      description="Workspace display settings, currency defaults, and analyst preferences."
    >
      <Card title="Workspace Preferences">
        <p class="text-sm text-text-muted">
          Use the theme toggle in the top header to switch between Light and Dark themes.
        </p>
      </Card>
    </PageShell>
  );
}
