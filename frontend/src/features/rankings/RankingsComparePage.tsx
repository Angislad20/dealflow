import { A, useSearchParams } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { ArrowLeft } from "lucide-solid";
import { For, Show } from "solid-js";

import { ComparisonRadarChart } from "../../components/charts/ComparisonRadarChart";
import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";
import { t } from "../../i18n/translations";
import { formatCountry, formatMoney, formatPercent, formatSector } from "../../services/format";
import { getRankings, type ScreeningResult } from "../../services/screenings";

interface MetricRow {
  label: string;
  getValue: (item: ScreeningResult) => number | null;
  format: (item: ScreeningResult) => string;
  higherIsBetter?: boolean;
}

const METRIC_ROWS: MetricRow[] = [
  {
    label: "Score global (/ 100)",
    getValue: (r) => Number(r.overall_score),
    format: (r) => Number(r.overall_score).toFixed(1),
    higherIsBetter: true,
  },
  {
    label: "Performance financière",
    getValue: (r) => (r.financial_score !== null ? Number(r.financial_score) : null),
    format: (r) => (r.financial_score !== null ? Number(r.financial_score).toFixed(1) : "—"),
    higherIsBetter: true,
  },
  {
    label: "Qualité opérationnelle",
    getValue: (r) => (r.operational_score !== null ? Number(r.operational_score) : null),
    format: (r) => (r.operational_score !== null ? Number(r.operational_score).toFixed(1) : "—"),
    higherIsBetter: true,
  },
  {
    label: "Adéquation stratégique",
    getValue: (r) => (r.strategic_score !== null ? Number(r.strategic_score) : null),
    format: (r) => (r.strategic_score !== null ? Number(r.strategic_score).toFixed(1) : "—"),
    higherIsBetter: true,
  },
  {
    label: "Profil de risque",
    getValue: (r) => (r.risk_score !== null ? Number(r.risk_score) : null),
    format: (r) => (r.risk_score !== null ? Number(r.risk_score).toFixed(1) : "—"),
    higherIsBetter: true,
  },
  {
    label: "Complétude des données",
    getValue: (r) => Number(r.data_completeness),
    format: (r) => `${Number(r.data_completeness).toFixed(0)}%`,
    higherIsBetter: true,
  },
  {
    label: "Chiffre d'affaires",
    getValue: (r) =>
      r.financial_snapshot.revenue !== null ? Number(r.financial_snapshot.revenue) : null,
    format: (r) => formatMoney(r.financial_snapshot.revenue, r.currency_snapshot),
    higherIsBetter: true,
  },
  {
    label: "EBITDA",
    getValue: (r) =>
      r.financial_snapshot.ebitda !== null ? Number(r.financial_snapshot.ebitda) : null,
    format: (r) => formatMoney(r.financial_snapshot.ebitda, r.currency_snapshot),
    higherIsBetter: true,
  },
  {
    label: "Marge EBITDA",
    getValue: (r) =>
      r.financial_snapshot.ebitda_margin !== null
        ? Number(r.financial_snapshot.ebitda_margin)
        : null,
    format: (r) => formatPercent(r.financial_snapshot.ebitda_margin),
    higherIsBetter: true,
  },
  {
    label: "Croissance CA (YoY)",
    getValue: (r) =>
      r.financial_snapshot.revenue_growth !== null
        ? Number(r.financial_snapshot.revenue_growth)
        : null,
    format: (r) => formatPercent(r.financial_snapshot.revenue_growth),
    higherIsBetter: true,
  },
  {
    label: "Levier Dette / EBITDA",
    getValue: (r) =>
      r.financial_snapshot.debt_to_ebitda !== null
        ? Number(r.financial_snapshot.debt_to_ebitda)
        : null,
    format: (r) =>
      r.financial_snapshot.debt_to_ebitda !== null
        ? `${Number(r.financial_snapshot.debt_to_ebitda).toFixed(2)}x`
        : "—",
    higherIsBetter: false,
  },
];

function isBestValue(items: ScreeningResult[], row: MetricRow, current: ScreeningResult): boolean {
  const val = row.getValue(current);
  if (val === null) return false;
  const numericValues = items
    .map((item) => row.getValue(item))
    .filter((v): v is number => v !== null);
  if (numericValues.length < 2) return false;
  const target =
    row.higherIsBetter === false ? Math.min(...numericValues) : Math.max(...numericValues);
  return val === target;
}

export function RankingsComparePage() {
  const [searchParams] = useSearchParams();

  const screeningId = () => {
    const raw = searchParams.screening;
    return typeof raw === "string" ? raw : undefined;
  };

  const companyIds = () => {
    const raw = searchParams.companies;
    if (typeof raw !== "string" || !raw.trim()) return [];
    return raw
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 3);
  };

  const compareQuery = useQuery(() => ({
    queryKey: ["rankings-compare", screeningId(), companyIds().join(",")],
    queryFn: () =>
      getRankings({
        screening_id: screeningId(),
        company_ids: companyIds(),
      }),
    enabled: companyIds().length >= 2,
  }));

  return (
    <div class="mx-auto max-w-7xl space-y-5">
      <div>
        <A
          href="/rankings"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text"
        >
          <ArrowLeft size={14} />
          Retour aux classements
        </A>
      </div>

      <PageShell
        title="Comparaison côte à côte"
        description={
          compareQuery.data?.screening_run
            ? `Thèse appliquée : ${compareQuery.data.screening_run.thesis_name}`
            : "Analyse comparative de 2 à 3 entreprises selon une même thèse d'investissement."
        }
      >
        <Show
          when={companyIds().length >= 2}
          fallback={
            <Card title="Sélection insuffisante">
              <p class="text-sm text-text-muted">
                Sélectionnez 2 ou 3 entreprises depuis la page{" "}
                <A href="/rankings" class="font-medium text-accent underline">
                  Classements
                </A>{" "}
                pour lancer une comparaison côte à côte.
              </p>
            </Card>
          }
        >
          <Show when={compareQuery.isPending}>
            <Card>
              <p class="text-sm text-text-muted">Chargement de la comparaison...</p>
            </Card>
          </Show>

          <Show when={compareQuery.isError}>
            <Card>
              <p class="text-sm text-danger">
                Impossible de charger la comparaison : {compareQuery.error?.message}
              </p>
            </Card>
          </Show>

          <Show when={compareQuery.isSuccess && compareQuery.data}>
            {(data) => (
              <div class="space-y-6">
                <Card
                  title={t("rank.compareTitle")}
                  subtitle="Superposition des 4 piliers de scoring (/ 100)"
                >
                  <ComparisonRadarChart items={data().items} />
                </Card>

                <Card
                  title="Matrice scores & ratios"
                  subtitle="La meilleure performance sur chaque ligne est mise en évidence"
                  padded={false}
                >
                  <div class="overflow-x-auto">
                    <table class="w-full border-collapse text-left text-sm">
                      <thead>
                        <tr class="border-b border-border bg-bg/60">
                          <th class="w-56 px-4 py-3 text-xs font-semibold tracking-wider text-text-muted uppercase">
                            Indicateur
                          </th>
                          <For each={data().items}>
                            {(item) => (
                              <th class="px-4 py-3">
                                <div class="flex items-center gap-2">
                                  <Badge variant="accent">#{item.rank}</Badge>
                                  <A
                                    href={`/companies/${item.company_id}`}
                                    class="font-semibold text-text hover:text-accent hover:underline"
                                  >
                                    {item.company_name_snapshot}
                                  </A>
                                </div>
                                <p class="mt-0.5 text-xs font-normal text-text-muted">
                                  {formatCountry(item.country_snapshot)} ·{" "}
                                  {formatSector(item.sector_snapshot)}
                                </p>
                              </th>
                            )}
                          </For>
                        </tr>
                      </thead>
                      <tbody class="divide-y divide-border">
                        <For each={METRIC_ROWS}>
                          {(row) => (
                            <tr class="hover:bg-surface-subtle/40">
                              <td class="px-4 py-2.5 text-xs font-medium text-text-muted">
                                {row.label}
                              </td>
                              <For each={data().items}>
                                {(item) => {
                                  const best = () => isBestValue(data().items, row, item);
                                  return (
                                    <td
                                      class={`px-4 py-2.5 tabular-nums ${
                                        best()
                                          ? "bg-success-soft/50 font-semibold text-success"
                                          : "text-text"
                                      }`}
                                    >
                                      {row.format(item)}
                                    </td>
                                  );
                                }}
                              </For>
                            </tr>
                          )}
                        </For>
                      </tbody>
                    </table>
                  </div>
                </Card>

                <div class="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                  <For each={data().items}>
                    {(item) => (
                      <Card
                        title={item.company_name_snapshot}
                        subtitle={`Rang #${item.rank} · Score ${Number(item.overall_score).toFixed(1)} / 100`}
                      >
                        <div class="space-y-4 text-xs">
                          <div>
                            <p class="font-semibold text-success">Points forts</p>
                            <Show
                              when={item.strengths.length > 0}
                              fallback={<p class="mt-1 text-text-muted">—</p>}
                            >
                              <ul class="mt-1.5 space-y-1 text-text">
                                <For each={item.strengths}>{(s) => <li>• {s}</li>}</For>
                              </ul>
                            </Show>
                          </div>

                          <div class="border-t border-border pt-3">
                            <p class="font-semibold text-danger">Points d'attention</p>
                            <Show
                              when={item.weaknesses.length > 0}
                              fallback={<p class="mt-1 text-text-muted">Aucun écart majeur.</p>}
                            >
                              <ul class="mt-1.5 space-y-1 text-text">
                                <For each={item.weaknesses}>{(w) => <li>• {w}</li>}</For>
                              </ul>
                            </Show>
                          </div>

                          <div class="border-t border-border pt-3">
                            <p class="font-semibold text-text-muted">Données manquantes</p>
                            <Show
                              when={item.missing_data.length > 0}
                              fallback={<p class="mt-1 text-success">Aucune donnée manquante.</p>}
                            >
                              <ul class="mt-1.5 space-y-1 text-text-muted">
                                <For each={item.missing_data}>{(m) => <li>• {m}</li>}</For>
                              </ul>
                            </Show>
                          </div>
                        </div>
                      </Card>
                    )}
                  </For>
                </div>
              </div>
            )}
          </Show>
        </Show>
      </PageShell>
    </div>
  );
}
