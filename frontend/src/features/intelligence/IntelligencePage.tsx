import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

export function IntelligencePage() {
  return (
    <PageShell
      title="AI Intelligence"
      description="Document extraction, qualitative business analysis, and source-grounded Investment Assistant."
      actions={<Badge variant="accent">Phase 6</Badge>}
    >
      <Card
        title="Qualitative Intelligence & Assistant"
        subtitle="Grounded in available documents and company records"
      >
        <p class="text-sm text-text-muted">
          LLM provider abstraction, document analysis, and conversational assistant will be
          integrated in Phase 6.
        </p>
      </Card>
    </PageShell>
  );
}
