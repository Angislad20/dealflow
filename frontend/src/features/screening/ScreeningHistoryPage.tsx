import { A } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { Play } from "lucide-solid";
import { For, Show } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";
import { listScreenings } from "../../services/screenings";

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function ScreeningHistoryPage() {
  const runsQuery = useQuery(() => ({
    queryKey: ["screenings"],
    queryFn: () => listScreenings(100),
  }));

  return (
    <PageShell
      title="Historique des screenings"
      description="Photographies immuables de chaque screening exécuté : critères figés, pondérations et résultats."
      actions={
        <A
          href="/screening"
          class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#242424] px-3 text-xs font-medium text-[#F4F1EB] hover:bg-[#383633] dark:bg-accent dark:text-[#242424]"
        >
          <Play size={13} />
          Nouveau screening
        </A>
      }
    >
      <Card padded={false}>
        <Show when={runsQuery.isPending}>
          <div class="p-8 text-center text-sm text-text-muted">Chargement de l'historique...</div>
        </Show>

        <Show when={runsQuery.isError}>
          <div class="p-8 text-center text-sm text-danger">
            Impossible de charger l'historique : {runsQuery.error?.message}
          </div>
        </Show>

        <Show when={runsQuery.isSuccess && runsQuery.data}>
          {(runs) => (
            <Show
              when={runs().length > 0}
              fallback={
                <div class="p-8 text-center text-sm text-text-muted">
                  Aucun screening enregistré pour le moment.
                </div>
              }
            >
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                      <th class="px-4 py-3">Screening</th>
                      <th class="px-4 py-3">Thèse appliquée</th>
                      <th class="px-4 py-3 text-right">Entreprises</th>
                      <th class="px-4 py-3 text-right">Score moyen</th>
                      <th class="px-4 py-3">Exécuté le</th>
                      <th class="px-4 py-3 text-right">Résultats</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border">
                    <For each={runs()}>
                      {(run) => (
                        <tr class="hover:bg-surface-subtle/50">
                          <td class="px-4 py-3 font-medium text-text">{run.name}</td>
                          <td class="px-4 py-3 text-text-muted">{run.thesis_name}</td>
                          <td class="px-4 py-3 text-right tabular-nums">
                            {run.companies_evaluated}
                          </td>
                          <td class="px-4 py-3 text-right tabular-nums">
                            <Show when={run.average_score} fallback="—">
                              <Badge variant="accent">
                                {Number(run.average_score).toFixed(1)} / 100
                              </Badge>
                            </Show>
                          </td>
                          <td class="px-4 py-3 text-xs text-text-muted tabular-nums">
                            {formatDate(run.created_at)}
                          </td>
                          <td class="px-4 py-3 text-right">
                            <A
                              href={`/screening/${run.id}`}
                              class="text-xs font-medium text-accent hover:underline"
                            >
                              Consulter →
                            </A>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>
            </Show>
          )}
        </Show>
      </Card>
    </PageShell>
  );
}
