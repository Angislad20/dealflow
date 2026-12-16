import { A } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { AlertTriangle, Building2, Play } from "lucide-solid";
import { For, Show } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";
import { getDashboardOverview } from "../../services/dashboard";
import { SECTOR_LABELS, formatCountry } from "../../services/format";
import { DEAL_STAGES, type DealStage } from "../../services/pipeline";

function stageLabel(stage: DealStage): string {
  return DEAL_STAGES.find((item) => item.id === stage)?.label ?? stage;
}

export function DashboardPage() {
  const overviewQuery = useQuery(() => ({
    queryKey: ["dashboard-overview"],
    queryFn: () => getDashboardOverview(),
  }));

  return (
    <PageShell
      title="Vue d'ensemble"
      description="Suivi quotidien de votre univers d'entreprises, des screenings, alertes de qualité et opportunités prioritaires."
      actions={
        <>
          <A
            href="/companies"
            class="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
          >
            <Building2 size={14} />
            Entreprises
          </A>
          <A
            href="/screening"
            class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#242424] px-3 text-xs font-medium text-[#F4F1EB] hover:bg-[#383633] dark:bg-accent dark:text-[#242424]"
          >
            <Play size={13} />
            Lancer un screening
          </A>
        </>
      }
    >
      <Show when={overviewQuery.isPending}>
        <Card>
          <p class="text-sm text-text-muted">Chargement du tableau de bord...</p>
        </Card>
      </Show>

      <Show when={overviewQuery.isError}>
        <Card>
          <p class="text-sm text-danger">
            Impossible de charger le tableau de bord : {overviewQuery.error?.message}
          </p>
        </Card>
      </Show>

      <Show when={overviewQuery.isSuccess && overviewQuery.data}>
        {(data) => (
          <div class="space-y-6">
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card title="Entreprises suivies">
                <p class="text-2xl font-semibold tabular-nums">{data().total_companies}</p>
                <p class="mt-1 text-xs text-text-muted">Univers CI · SN · GH</p>
              </Card>
              <Card title="Thèses actives">
                <p class="text-2xl font-semibold tabular-nums">{data().active_theses}</p>
                <p class="mt-1 text-xs text-text-muted">Critères configurables</p>
              </Card>
              <Card title="Screenings exécutés">
                <p class="text-2xl font-semibold tabular-nums">{data().screenings_count}</p>
                <p class="mt-1 text-xs text-text-muted">Snapshots archivés</p>
              </Card>
              <Card title="Opportunités en pipeline">
                <p class="text-2xl font-semibold tabular-nums">{data().active_pipeline_deals}</p>
                <p class="mt-1 text-xs text-text-muted">Hors dossiers rejetés</p>
              </Card>
            </div>

            <div class="grid gap-6 lg:grid-cols-3">
              <Card
                title="Opportunités prioritaires"
                subtitle="Meilleurs scores du dernier screening exécuté"
                actions={
                  <A href="/rankings" class="text-xs font-medium text-accent hover:underline">
                    Classement complet →
                  </A>
                }
                class="lg:col-span-2"
                padded={false}
              >
                <Show
                  when={data().top_opportunities.length > 0}
                  fallback={
                    <div class="p-6 text-sm text-text-muted">
                      Lancez un screening pour identifier les opportunités prioritaires.
                    </div>
                  }
                >
                  <ul class="divide-y divide-border">
                    <For each={data().top_opportunities}>
                      {(opp) => (
                        <li class="flex items-center justify-between gap-4 px-5 py-3 hover:bg-surface-subtle/50">
                          <div class="flex items-center gap-3">
                            <span class="w-6 text-xs font-semibold text-text-muted tabular-nums">
                              #{opp.rank}
                            </span>
                            <div>
                              <A
                                href={`/companies/${opp.company_id}`}
                                class="text-sm font-medium text-text hover:text-accent hover:underline"
                              >
                                {opp.company_name}
                              </A>
                              <p class="text-xs text-text-muted">
                                {formatCountry(opp.country)} · {SECTOR_LABELS[opp.sector]}
                              </p>
                            </div>
                          </div>
                          <Badge variant="success" class="tabular-nums">
                            {Number(opp.overall_score).toFixed(1)} / 100
                          </Badge>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </Card>

              <Card
                title="Alertes & points d'attention"
                subtitle="Données manquantes ou dossiers à vérifier"
              >
                <Show
                  when={data().alerts.length > 0}
                  fallback={
                    <p class="text-xs text-success">
                      Aucune alerte qualité active sur l'univers d'entreprises.
                    </p>
                  }
                >
                  <ul class="space-y-2.5">
                    <For each={data().alerts}>
                      {(alert) => (
                        <li>
                          <A
                            href={alert.href}
                            class="block rounded-sm border border-border bg-bg/50 p-3 transition-colors hover:border-accent"
                          >
                            <div class="flex items-center gap-2">
                              <AlertTriangle
                                size={14}
                                class={
                                  alert.severity === "warning" ? "text-warning" : "text-accent"
                                }
                              />
                              <span class="text-xs font-semibold text-text">{alert.title}</span>
                            </div>
                            <p class="mt-1 text-xs text-text-muted">{alert.detail}</p>
                          </A>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </Card>
            </div>

            <div class="grid gap-6 lg:grid-cols-2">
              <Card
                title="Screenings récents"
                actions={
                  <A
                    href="/screening/history"
                    class="text-xs font-medium text-accent hover:underline"
                  >
                    Tout voir →
                  </A>
                }
              >
                <Show
                  when={data().recent_screenings.length > 0}
                  fallback={
                    <p class="text-xs text-text-muted">Aucun screening exécuté pour le moment.</p>
                  }
                >
                  <ul class="divide-y divide-border">
                    <For each={data().recent_screenings}>
                      {(run) => (
                        <li class="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                          <div>
                            <A
                              href={`/screening/${run.id}`}
                              class="text-sm font-medium text-text hover:text-accent hover:underline"
                            >
                              {run.name}
                            </A>
                            <p class="text-xs text-text-muted">
                              {run.thesis_name} · {run.companies_evaluated} entreprise(s)
                            </p>
                          </div>
                          <Show when={run.average_score}>
                            <Badge variant="accent" class="tabular-nums">
                              {Number(run.average_score).toFixed(1)}
                            </Badge>
                          </Show>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </Card>

              <Card
                title="Activité du pipeline"
                actions={
                  <A href="/pipeline" class="text-xs font-medium text-accent hover:underline">
                    Ouvrir le Kanban →
                  </A>
                }
              >
                <Show
                  when={data().recent_deals.length > 0}
                  fallback={
                    <p class="text-xs text-text-muted">
                      Aucune opportunité enregistrée dans le pipeline.
                    </p>
                  }
                >
                  <ul class="divide-y divide-border">
                    <For each={data().recent_deals}>
                      {(deal) => (
                        <li class="flex items-center justify-between py-2.5 first:pt-0 last:pb-0">
                          <div>
                            <A
                              href={`/companies/${deal.company_id}`}
                              class="text-sm font-medium text-text hover:text-accent hover:underline"
                            >
                              {deal.company_name}
                            </A>
                            <p class="text-xs text-text-muted">
                              {deal.owner_name ?? "Non assigné"}
                            </p>
                          </div>
                          <Badge variant="neutral">{stageLabel(deal.stage)}</Badge>
                        </li>
                      )}
                    </For>
                  </ul>
                </Show>
              </Card>
            </div>
          </div>
        )}
      </Show>
    </PageShell>
  );
}
