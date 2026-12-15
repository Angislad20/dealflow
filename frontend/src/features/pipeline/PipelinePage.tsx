import { For } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

const STAGES = ["Identified", "To Review", "Shortlisted", "Deep Dive", "Rejected"] as const;

export function PipelinePage() {
  return (
    <PageShell
      title="Deal Pipeline"
      description="Track investment opportunities across the five-stage analyst workflow."
      actions={<Badge variant="accent">Phase 7</Badge>}
    >
      <div class="grid gap-4 md:grid-cols-5">
        <For each={STAGES}>
          {(stage) => (
            <Card title={stage}>
              <p class="text-xs text-text-muted">0 deals</p>
            </Card>
          )}
        </For>
      </div>
    </PageShell>
  );
}
