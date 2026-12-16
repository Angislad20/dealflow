import { A } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { AlertTriangle, Building2, Play } from "lucide-solid";
import { For, Show } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";
import { t } from "../../i18n/translations";
import { getDashboardOverview } from "../../services/dashboard";
import { formatCountry, formatDealStage, formatSector } from "../../services/format";

export function DashboardPage() {
  const overviewQuery = useQuery(() => ({
    queryKey: ["dashboard-overview"],
    queryFn: () => getDashboardOverview(),
  }));

  return (
    <PageShell
      title={t("dash.title")}
      description={t("dash.subtitle")}
      actions={
        <>
          <A
            href="/companies"
            class="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
          >
            <Building2 size={14} />
            {t("nav.companies")}
          </A>
          <A
            href="/screening"
            class="inline-flex h-8 items-center gap-1.5 rounded-sm bg-[#242424] px-3 text-xs font-medium text-[#F4F1EB] hover:bg-[#383633] dark:bg-accent dark:text-[#242424]"
          >
            <Play size={13} />
            {t("dash.runScreening")}
          </A>
        </>
      }
    >
      <Show when={overviewQuery.isPending}>
        <Card>
          <p class="text-sm text-text-muted">{t("common.loading")}</p>
        </Card>
      </Show>

      <Show when={overviewQuery.isError}>
        <Card>
          <p class="text-sm text-danger">{overviewQuery.error?.message}</p>
        </Card>
      </Show>

      <Show when={overviewQuery.isSuccess && overviewQuery.data}>
        {(data) => (
          <div class="space-y-6">
            <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Card title={t("dash.kpiCompanies")}>
                <p class="text-2xl font-semibold tabular-nums">{data().total_companies}</p>
                <p class="mt-1 text-xs text-text-muted">{t("dash.kpiCompaniesSub")}</p>
              </Card>
              <Card title={t("dash.kpiTheses")}>
                <p class="text-2xl font-semibold tabular-nums">{data().active_theses}</p>
                <p class="mt-1 text-xs text-text-muted">{t("dash.kpiThesesSub")}</p>
              </Card>
              <Card title={t("dash.kpiScreenings")}>
                <p class="text-2xl font-semibold tabular-nums">{data().screenings_count}</p>
                <p class="mt-1 text-xs text-text-muted">{t("dash.kpiScreeningsSub")}</p>
              </Card>
              <Card title={t("dash.kpiPipeline")}>
                <p class="text-2xl font-semibold tabular-nums">{data().active_pipeline_deals}</p>
                <p class="mt-1 text-xs text-text-muted">{t("dash.kpiPipelineSub")}</p>
              </Card>
            </div>

            <div class="grid gap-6 lg:grid-cols-3">
              <Card
                title={t("dash.topOpps")}
                subtitle={t("dash.topOppsSub")}
                actions={
                  <A href="/rankings" class="text-xs font-medium text-accent hover:underline">
                    {t("dash.fullRanking")}
                  </A>
                }
                class="lg:col-span-2"
                padded={false}
              >
                <Show
                  when={data().top_opportunities.length > 0}
                  fallback={<div class="p-6 text-sm text-text-muted">{t("dash.noOpps")}</div>}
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
                                {formatCountry(opp.country)} · {formatSector(opp.sector)}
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

              <Card title={t("dash.alerts")} subtitle={t("dash.alertsSub")}>
                <Show
                  when={data().alerts.length > 0}
                  fallback={<p class="text-xs text-success">{t("dash.noAlerts")}</p>}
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
                title={t("dash.recentScreenings")}
                actions={
                  <A
                    href="/screening/history"
                    class="text-xs font-medium text-accent hover:underline"
                  >
                    {t("dash.seeAll")}
                  </A>
                }
              >
                <Show
                  when={data().recent_screenings.length > 0}
                  fallback={<p class="text-xs text-text-muted">{t("dash.noScreenings")}</p>}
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
                              {run.thesis_name} · {run.companies_evaluated} {t("common.companies")}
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
                title={t("dash.pipelineActivity")}
                actions={
                  <A href="/pipeline" class="text-xs font-medium text-accent hover:underline">
                    {t("dash.openKanban")}
                  </A>
                }
              >
                <Show
                  when={data().recent_deals.length > 0}
                  fallback={<p class="text-xs text-text-muted">{t("dash.noDeals")}</p>}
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
                              {deal.owner_name ?? t("dash.unassigned")}
                            </p>
                          </div>
                          <Badge variant="neutral">{formatDealStage(deal.stage)}</Badge>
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
