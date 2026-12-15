import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

export function RankingsPage() {
  return (
    <PageShell
      title="Opportunity Rankings"
      description="Explainable ranking of screened companies with category scores, strengths, weaknesses, and missing data flags."
      actions={<Badge variant="accent">Phase 5</Badge>}
    >
      <Card title="Ranked Opportunities">
        <p class="text-sm text-text-muted">
          Run a screening to generate explainable rankings across Financial, Operational, Strategic,
          and Risk pillars.
        </p>
      </Card>
    </PageShell>
  );
}

export function RankingsComparePage() {
  return (
    <PageShell
      title="Side-by-Side Comparison"
      description="Compare two or three companies under the same investment thesis."
    >
      <Card title="Comparison Matrix">
        <p class="text-sm text-text-muted">
          Select companies from Rankings to compare metrics and score contributions side by side.
        </p>
      </Card>
    </PageShell>
  );
}
