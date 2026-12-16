import { For } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Card } from "../../components/ui";

const STAGES = [
  "Identifiée",
  "À examiner",
  "Présélectionnée",
  "En analyse approfondie",
  "Rejetée",
] as const;

export function PipelinePage() {
  return (
    <PageShell
      title="Deal Pipeline"
      description="Suivi structuré des opportunités d'investissement à travers les cinq étapes du processus."
    >
      <div class="grid gap-4 md:grid-cols-5">
        <For each={STAGES}>
          {(stage) => (
            <Card title={stage}>
              <p class="text-xs text-text-muted">0 dossier</p>
            </Card>
          )}
        </For>
      </div>
    </PageShell>
  );
}
