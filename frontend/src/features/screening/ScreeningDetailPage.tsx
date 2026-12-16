import { A, useParams } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card, type BadgeVariant } from "../../components/ui";
import { t } from "../../i18n/translations";
import { SECTOR_LABELS, formatCountry, formatMoney } from "../../services/format";
import {
  getScreening,
  type CriterionBreakdown,
  type ReliabilityLevel,
  type ScreeningResult,
} from "../../services/screenings";

const PILLAR_LABELS: Record<CriterionBreakdown["pillar"], string> = {
  financial: "Financier",
  operational: "Opérationnel",
  strategic: "Stratégique",
  risk: "Risque",
};

const STATUS_LABELS: Record<CriterionBreakdown["status"], string> = {
  passed: "Validé",
  failed: "Écart",
  missing: "Donnée absente",
};

function statusVariant(status: CriterionBreakdown["status"]): BadgeVariant {
  if (status === "passed") return "success";
  if (status === "failed") return "danger";
  return "neutral";
}

function scoreBadgeVariant(score: number): BadgeVariant {
  if (score >= 75) return "success";
  if (score >= 50) return "accent";
  return "warning";
}

function reliabilityVariant(level: ReliabilityLevel): BadgeVariant {
  if (level === "high") return "success";
  if (level === "medium") return "accent";
  return "warning";
}

function reliabilityLabel(level: ReliabilityLevel): string {
  if (level === "high") return t("rank.reliabilityHigh");
  if (level === "medium") return t("rank.reliabilityMedium");
  return t("rank.reliabilityLow");
}

function formatScore(value: string | null): string {
  if (value === null) return "—";
  return Number(value).toFixed(1);
}

function ExplainablePanel(props: { result: ScreeningResult }) {
  return (
    <div class="space-y-4 bg-bg/60 p-5">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <div class="flex flex-wrap items-center gap-2">
          <p class="text-xs font-semibold tracking-wider text-text-muted uppercase">
            Explication du score — {props.result.company_name_snapshot}
          </p>
          <Badge variant={reliabilityVariant(props.result.reliability_level)}>
            {t("rank.reliability")} : {reliabilityLabel(props.result.reliability_level)} (
            {props.result.evaluated_pillars}/4 piliers ·{" "}
            {Number(props.result.data_completeness).toFixed(0)}%)
          </Badge>
        </div>
        <A
          href={`/companies/${props.result.company_id}`}
          class="text-xs font-medium text-accent hover:underline"
        >
          Ouvrir la fiche entreprise →
        </A>
      </div>

      <Show when={props.result.reliability_level === "low"}>
        <div class="rounded-sm border border-warning/40 bg-warning/10 px-3.5 py-2 text-xs text-text">
          {t("rank.reliabilityLowWarn")}
        </div>
      </Show>

      <div class="grid gap-4 md:grid-cols-3">
        <div class="rounded-sm border border-border bg-surface p-3.5">
          <p class="text-xs font-semibold text-success">Points forts</p>
          <Show
            when={props.result.strengths.length > 0}
            fallback={<p class="mt-1.5 text-xs text-text-muted">Aucun point fort identifié.</p>}
          >
            <ul class="mt-2 space-y-1 text-xs text-text">
              <For each={props.result.strengths}>{(item) => <li>• {item}</li>}</For>
            </ul>
          </Show>
        </div>

        <div class="rounded-sm border border-border bg-surface p-3.5">
          <p class="text-xs font-semibold text-danger">Points d'attention</p>
          <Show
            when={props.result.weaknesses.length > 0}
            fallback={<p class="mt-1.5 text-xs text-text-muted">Aucun critère en écart.</p>}
          >
            <ul class="mt-2 space-y-1 text-xs text-text">
              <For each={props.result.weaknesses}>{(item) => <li>• {item}</li>}</For>
            </ul>
          </Show>
        </div>

        <div class="rounded-sm border border-border bg-surface p-3.5">
          <p class="text-xs font-semibold text-text-muted">Données manquantes (non pénalisées)</p>
          <Show
            when={props.result.missing_data.length > 0}
            fallback={
              <p class="mt-1.5 text-xs text-success">
                Jeu de données complet (100 % des critères évalués).
              </p>
            }
          >
            <ul class="mt-2 space-y-1 text-xs text-text-muted">
              <For each={props.result.missing_data}>{(item) => <li>• {item}</li>}</For>
            </ul>
          </Show>
        </div>
      </div>

      <div class="overflow-x-auto rounded-sm border border-border bg-surface">
        <table class="w-full border-collapse text-left text-xs">
          <thead>
            <tr class="border-b border-border bg-bg/50 font-semibold text-text-muted uppercase">
              <th class="px-3 py-2">Pilier</th>
              <th class="px-3 py-2">Critère</th>
              <th class="px-3 py-2">Valeur</th>
              <th class="px-3 py-2">Cible</th>
              <th class="px-3 py-2">Statut</th>
              <th class="px-3 py-2 text-right">Score</th>
              <th class="px-3 py-2">Justification</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-border">
            <For each={props.result.criteria_breakdown}>
              {(criterion) => (
                <tr>
                  <td class="px-3 py-2 font-medium text-text-muted">
                    {PILLAR_LABELS[criterion.pillar]}
                  </td>
                  <td class="px-3 py-2 font-medium text-text">{criterion.label}</td>
                  <td class="px-3 py-2 text-text tabular-nums">{criterion.actual_value ?? "—"}</td>
                  <td class="px-3 py-2 text-text-muted tabular-nums">{criterion.target_value}</td>
                  <td class="px-3 py-2">
                    <Badge variant={statusVariant(criterion.status)}>
                      {STATUS_LABELS[criterion.status]}
                    </Badge>
                  </td>
                  <td class="px-3 py-2 text-right font-medium text-text tabular-nums">
                    {formatScore(criterion.score)}
                  </td>
                  <td class="px-3 py-2 text-text-muted">{criterion.explanation}</td>
                </tr>
              )}
            </For>
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ScreeningDetailPage() {
  const params = useParams<{ id: string }>();
  const [expandedId, setExpandedId] = createSignal<string | null>(null);

  const screeningQuery = useQuery(() => ({
    queryKey: ["screening", params.id],
    queryFn: () => getScreening(params.id),
  }));

  function toggleRow(resultId: string) {
    setExpandedId((prev) => (prev === resultId ? null : resultId));
  }

  return (
    <div class="mx-auto max-w-7xl space-y-5">
      <div>
        <A
          href="/screening/history"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text"
        >
          <ArrowLeft size={14} />
          Retour à l'historique des screenings
        </A>
      </div>

      <Show when={screeningQuery.isPending}>
        <Card>
          <p class="text-sm text-text-muted">Chargement des résultats du screening...</p>
        </Card>
      </Show>

      <Show when={screeningQuery.isError}>
        <Card>
          <p class="text-sm text-danger">
            Impossible de charger ce screening : {screeningQuery.error?.message}
          </p>
        </Card>
      </Show>

      <Show when={screeningQuery.isSuccess && screeningQuery.data}>
        {(run) => (
          <PageShell
            title={run().name}
            description={`Thèse figée : ${run().thesis_name} · ${run().companies_evaluated} entreprise(s) évaluée(s)`}
            actions={
              <Show when={run().average_score}>
                <Badge variant="accent" class="tabular-nums">
                  Score moyen : {Number(run().average_score).toFixed(1)} / 100
                </Badge>
              </Show>
            }
          >
            <Card
              title="Classement explicable"
              subtitle="Cliquez sur une ligne pour consulter la décomposition complète critère par critère"
              padded={false}
            >
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                      <th class="px-4 py-3">#</th>
                      <th class="px-4 py-3">Entreprise</th>
                      <th class="px-4 py-3">Pays</th>
                      <th class="px-4 py-3">Secteur</th>
                      <th class="px-4 py-3 text-right">CA</th>
                      <th class="px-4 py-3 text-right">Fin.</th>
                      <th class="px-4 py-3 text-right">Ops.</th>
                      <th class="px-4 py-3 text-right">Strat.</th>
                      <th class="px-4 py-3 text-right">Risque</th>
                      <th class="px-4 py-3 text-right">Score / 100</th>
                      <th class="px-4 py-3 text-right">Complétude</th>
                      <th class="px-4 py-3">{t("rank.reliability")}</th>
                      <th class="px-4 py-3" />
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border">
                    <For each={run().results}>
                      {(res) => {
                        const isOpen = () => expandedId() === res.id;
                        return (
                          <>
                            <tr
                              onClick={() => toggleRow(res.id)}
                              class="cursor-pointer transition-colors hover:bg-surface-subtle/50"
                            >
                              <td class="px-4 py-3 font-semibold text-text tabular-nums">
                                {res.rank}
                              </td>
                              <td class="px-4 py-3 font-medium text-text">
                                {res.company_name_snapshot}
                              </td>
                              <td class="px-4 py-3 text-text">
                                {formatCountry(res.country_snapshot)}
                              </td>
                              <td class="px-4 py-3 text-text-muted">
                                {SECTOR_LABELS[res.sector_snapshot]}
                              </td>
                              <td class="px-4 py-3 text-right text-text tabular-nums">
                                {formatMoney(res.financial_snapshot.revenue, res.currency_snapshot)}
                              </td>
                              <td class="px-4 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(res.financial_score)}
                              </td>
                              <td class="px-4 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(res.operational_score)}
                              </td>
                              <td class="px-4 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(res.strategic_score)}
                              </td>
                              <td class="px-4 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(res.risk_score)}
                              </td>
                              <td class="px-4 py-3 text-right tabular-nums">
                                <Badge variant={scoreBadgeVariant(Number(res.overall_score))}>
                                  {Number(res.overall_score).toFixed(1)}
                                </Badge>
                              </td>
                              <td class="px-4 py-3 text-right text-xs text-text-muted tabular-nums">
                                {Number(res.data_completeness).toFixed(0)}%
                              </td>
                              <td class="px-4 py-3">
                                <Badge variant={reliabilityVariant(res.reliability_level)}>
                                  {reliabilityLabel(res.reliability_level)}
                                </Badge>
                              </td>
                              <td class="px-4 py-3 text-right text-text-muted">
                                <Show when={isOpen()} fallback={<ChevronDown size={16} />}>
                                  <ChevronUp size={16} />
                                </Show>
                              </td>
                            </tr>
                            <Show when={isOpen()}>
                              <tr>
                                <td colSpan={13} class="p-0">
                                  <ExplainablePanel result={res} />
                                </td>
                              </tr>
                            </Show>
                          </>
                        );
                      }}
                    </For>
                  </tbody>
                </table>
              </div>
            </Card>
          </PageShell>
        )}
      </Show>
    </div>
  );
}
