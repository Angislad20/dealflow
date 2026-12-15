import { useParams } from "@solidjs/router";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

export function CompaniesPage() {
  return (
    <PageShell
      title="Company Universe"
      description="Centralized registry of target companies with CSV/Excel import, financial history, and data provenance."
      actions={<Badge variant="accent">Phase 3</Badge>}
    >
      <Card title="Companies Directory" subtitle="Filter by country, sector, and financial metrics">
        <p class="text-sm text-text-muted">
          No companies loaded yet. Company ingestion and CRUD will be connected in Phase 3.
        </p>
      </Card>
    </PageShell>
  );
}

export function CompanyDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <PageShell
      title={`Company #${params.id}`}
      description="Overview, Financials, Documents, AI Analysis, and Screening History."
      actions={<Badge variant="neutral">ID: {params.id}</Badge>}
    >
      <Card title="Company Profile">
        <p class="text-sm text-text-muted">
          Five-tab company view (Overview, Financials, Documents, AI Analysis, Screening History)
          will be implemented in Phase 3.
        </p>
      </Card>
    </PageShell>
  );
}
