import { A, useNavigate } from "@solidjs/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { Check, Columns2, Download, Kanban, Play } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, type BadgeVariant } from "../../components/ui";
import { t } from "../../i18n/translations";
import { API_BASE_URL } from "../../services/api";
import type { Sector } from "../../services/companies";
import {
  COUNTRY_OPTIONS,
  SECTOR_OPTIONS,
  formatCountry,
  formatMoney,
  formatSector,
} from "../../services/format";
import { createDeal } from "../../services/pipeline";
import { getRankings, listScreenings, type ReliabilityLevel } from "../../services/screenings";
import { getAccessToken } from "../../stores/auth";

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
  return value === null ? "—" : Number(value).toFixed(1);
}

export function RankingsPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [screeningId, setScreeningId] = createSignal("");
  const [country, setCountry] = createSignal("");
  const [sector, setSector] = createSignal<Sector | "">("");
  const [minScore, setMinScore] = createSignal("");
  const [minReliability, setMinReliability] = createSignal<ReliabilityLevel | "">("");
  const [selectedIds, setSelectedIds] = createSignal<string[]>([]);
  const [pipelinedIds, setPipelinedIds] = createSignal<string[]>([]);

  const addDealMutation = useMutation(() => ({
    mutationFn: (args: { companyId: string; runId: string }) =>
      createDeal({
        company_id: args.companyId,
        screening_run_id: args.runId,
        stage: "identified",
      }),
    onSuccess: async (_deal, variables) => {
      setPipelinedIds((prev) =>
        prev.includes(variables.companyId) ? prev : [...prev, variables.companyId],
      );
      await queryClient.invalidateQueries({ queryKey: ["pipeline-deals"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
    },
  }));

  const runsQuery = useQuery(() => ({
    queryKey: ["screenings"],
    queryFn: () => listScreenings(50),
  }));

  const rankingsQuery = useQuery(() => ({
    queryKey: ["rankings", screeningId(), country(), sector(), minScore(), minReliability()],
    queryFn: () =>
      getRankings({
        screening_id: screeningId() || undefined,
        country: country() || undefined,
        sector: sector() || undefined,
        min_score: minScore() || undefined,
        min_reliability: minReliability() || undefined,
      }),
  }));

  function toggleCompare(companyId: string) {
    setSelectedIds((prev) => {
      if (prev.includes(companyId)) {
        return prev.filter((id) => id !== companyId);
      }
      if (prev.length >= 3) {
        return prev;
      }
      return [...prev, companyId];
    });
  }

  function handleCompare() {
    const run = rankingsQuery.data?.screening_run;
    if (!run || selectedIds().length < 2) return;
    const query = new URLSearchParams({
      screening: run.id,
      companies: selectedIds().join(","),
    });
    navigate(`/rankings/compare?${query.toString()}`);
  }

  function exportHref(): string {
    const params = new URLSearchParams({ format: "xlsx" });
    if (screeningId()) params.set("screening_id", screeningId());
    if (country()) params.set("country", country());
    if (sector()) params.set("sector", sector());
    if (minScore()) params.set("min_score", minScore());
    if (minReliability()) params.set("min_reliability", minReliability());
    return `${API_BASE_URL}/rankings/export?${params.toString()}`;
  }

  async function handleExportExcel() {
    const token = getAccessToken();
    const res = await fetch(exportHref(), {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "dealflow_classement.xlsx";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <PageShell
      title={t("rank.title")}
      description={t("rank.subtitle")}
      actions={
        <>
          <Show when={rankingsQuery.data?.screening_run}>
            <Button variant="secondary" size="sm" onClick={() => void handleExportExcel()}>
              <Download size={13} />
              Excel
            </Button>
          </Show>
          <Button size="sm" disabled={selectedIds().length < 2} onClick={handleCompare}>
            <Columns2 size={14} />
            {t("rank.compare")} ({selectedIds().length}/3)
          </Button>
        </>
      }
    >
      <Card padded={false}>
        <div class="flex flex-col gap-3 border-b border-border p-4 lg:flex-row lg:items-center lg:justify-between">
          <div class="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Sélectionner un screening"
              value={screeningId()}
              onChange={(e) => {
                setScreeningId(e.currentTarget.value);
                setSelectedIds([]);
              }}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">Dernier screening exécuté</option>
              <For each={runsQuery.data ?? []}>
                {(run) => (
                  <option value={run.id}>
                    {run.name} ({run.thesis_name})
                  </option>
                )}
              </For>
            </select>

            <select
              aria-label="Filtrer par pays"
              value={country()}
              onChange={(e) => setCountry(e.currentTarget.value)}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">Tous les pays</option>
              <For each={COUNTRY_OPTIONS}>
                {(item) => (
                  <option value={item.code}>
                    {item.label} ({item.code})
                  </option>
                )}
              </For>
            </select>

            <select
              aria-label="Filtrer par secteur"
              value={sector()}
              onChange={(e) => setSector(e.currentTarget.value as Sector | "")}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">Tous les secteurs</option>
              <For each={SECTOR_OPTIONS}>
                {(item) => <option value={item.value}>{item.label}</option>}
              </For>
            </select>

            <select
              aria-label="Score minimal"
              value={minScore()}
              onChange={(e) => setMinScore(e.currentTarget.value)}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">Tous les scores</option>
              <option value="60">Score &gt;= 60</option>
              <option value="75">Score &gt;= 75</option>
              <option value="85">Score &gt;= 85</option>
            </select>

            <select
              aria-label="Fiabilité minimale"
              value={minReliability()}
              onChange={(e) => setMinReliability(e.currentTarget.value as ReliabilityLevel | "")}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">{t("rank.reliabilityAll")}</option>
              <option value="medium">{t("rank.reliabilityMinMedium")}</option>
              <option value="high">{t("rank.reliabilityMinHigh")}</option>
            </select>
          </div>

          <Show when={rankingsQuery.data?.screening_run}>
            {(run) => (
              <div class="flex items-center gap-2 text-xs text-text-muted">
                <span>Thèse : {run().thesis_name}</span>
                <A href={`/screening/${run().id}`} class="font-medium text-accent hover:underline">
                  Détail du run →
                </A>
              </div>
            )}
          </Show>
        </div>

        <Show when={rankingsQuery.isPending}>
          <div class="p-8 text-center text-sm text-text-muted">Chargement du classement...</div>
        </Show>

        <Show when={rankingsQuery.isError}>
          <div class="p-8 text-center text-sm text-danger">
            Impossible de charger le classement : {rankingsQuery.error?.message}
          </div>
        </Show>

        <Show when={rankingsQuery.isSuccess && rankingsQuery.data}>
          {(data) => (
            <Show
              when={data().screening_run !== null}
              fallback={
                <div class="space-y-3 p-8 text-center">
                  <p class="text-sm text-text-muted">
                    Aucun screening n'a encore été exécuté. Lancez un screening pour générer le
                    classement.
                  </p>
                  <A
                    href="/screening"
                    class="inline-flex h-9 items-center gap-1.5 rounded-sm bg-[#242424] px-4 text-sm font-medium text-[#F4F1EB] hover:bg-[#383633] dark:bg-accent dark:text-[#242424]"
                  >
                    <Play size={14} />
                    Lancer un screening
                  </A>
                </div>
              }
            >
              <Show
                when={data().items.length > 0}
                fallback={
                  <div class="p-8 text-center text-sm text-text-muted">
                    Aucune entreprise ne correspond aux filtres sélectionnés.
                  </div>
                }
              >
                <div class="overflow-x-auto">
                  <table class="w-full border-collapse text-left text-sm">
                    <thead>
                      <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                        <th class="w-10 px-4 py-3">
                          <span class="sr-only">Comparer</span>
                        </th>
                        <th class="px-3 py-3">#</th>
                        <th class="px-4 py-3">Entreprise</th>
                        <th class="px-3 py-3">Pays</th>
                        <th class="px-3 py-3">Secteur</th>
                        <th class="px-3 py-3 text-right">CA</th>
                        <th class="px-3 py-3 text-right">EBITDA</th>
                        <th class="px-3 py-3 text-right">Fin.</th>
                        <th class="px-3 py-3 text-right">Ops.</th>
                        <th class="px-3 py-3 text-right">Strat.</th>
                        <th class="px-3 py-3 text-right">Risque</th>
                        <th class="px-4 py-3 text-right">Score</th>
                        <th class="px-3 py-3">{t("rank.reliability")}</th>
                        <th class="px-4 py-3">Synthèse</th>
                        <th class="px-4 py-3 text-right">Pipeline</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-border">
                      <For each={data().items}>
                        {(item) => {
                          const checked = () => selectedIds().includes(item.company_id);
                          const disabled = () => !checked() && selectedIds().length >= 3;
                          return (
                            <tr
                              class={`transition-colors hover:bg-surface-subtle/50 ${
                                checked() ? "bg-accent/5" : ""
                              }`}
                            >
                              <td class="px-4 py-3">
                                <input
                                  type="checkbox"
                                  checked={checked()}
                                  disabled={disabled()}
                                  aria-label={`Sélectionner ${item.company_name_snapshot} pour comparaison`}
                                  onChange={() => toggleCompare(item.company_id)}
                                  class="cursor-pointer accent-accent disabled:cursor-not-allowed"
                                />
                              </td>
                              <td class="px-3 py-3 font-semibold text-text tabular-nums">
                                {item.rank}
                              </td>
                              <td class="px-4 py-3">
                                <A
                                  href={`/companies/${item.company_id}`}
                                  class="font-medium text-text hover:text-accent hover:underline"
                                >
                                  {item.company_name_snapshot}
                                </A>
                              </td>
                              <td class="px-3 py-3 text-text">
                                {formatCountry(item.country_snapshot)}
                              </td>
                              <td class="px-3 py-3 text-text-muted">
                                {formatSector(item.sector_snapshot)}
                              </td>
                              <td class="px-3 py-3 text-right text-text tabular-nums">
                                {formatMoney(
                                  item.financial_snapshot.revenue,
                                  item.currency_snapshot,
                                )}
                              </td>
                              <td class="px-3 py-3 text-right text-text tabular-nums">
                                {formatMoney(
                                  item.financial_snapshot.ebitda,
                                  item.currency_snapshot,
                                )}
                              </td>
                              <td class="px-3 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(item.financial_score)}
                              </td>
                              <td class="px-3 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(item.operational_score)}
                              </td>
                              <td class="px-3 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(item.strategic_score)}
                              </td>
                              <td class="px-3 py-3 text-right text-text-muted tabular-nums">
                                {formatScore(item.risk_score)}
                              </td>
                              <td class="px-4 py-3 text-right tabular-nums">
                                <Badge variant={scoreBadgeVariant(Number(item.overall_score))}>
                                  {Number(item.overall_score).toFixed(1)}
                                </Badge>
                              </td>
                              <td class="px-3 py-3">
                                <div class="flex flex-col items-start gap-0.5">
                                  <Badge variant={reliabilityVariant(item.reliability_level)}>
                                    {reliabilityLabel(item.reliability_level)}
                                  </Badge>
                                  <span class="text-[11px] text-text-muted tabular-nums">
                                    {Number(item.data_completeness).toFixed(0)}% ·{" "}
                                    {item.evaluated_pillars}/4
                                  </span>
                                </div>
                              </td>
                              <td class="px-4 py-3">
                                <div class="flex flex-wrap gap-1">
                                  <Badge variant="success">+{item.strengths.length}</Badge>
                                  <Show when={item.weaknesses.length > 0}>
                                    <Badge variant="danger">-{item.weaknesses.length}</Badge>
                                  </Show>
                                  <Show when={item.missing_data.length > 0}>
                                    <Badge variant="neutral">
                                      {item.missing_data.length} manq.
                                    </Badge>
                                  </Show>
                                </div>
                              </td>
                              <td class="px-4 py-3 text-right">
                                <Show
                                  when={!pipelinedIds().includes(item.company_id)}
                                  fallback={
                                    <span class="inline-flex items-center gap-1 text-xs font-medium text-success">
                                      <Check size={13} />
                                      Ajouté
                                    </span>
                                  }
                                >
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    disabled={addDealMutation.isPending}
                                    onClick={() => {
                                      const run = data().screening_run;
                                      if (run) {
                                        addDealMutation.mutate({
                                          companyId: item.company_id,
                                          runId: run.id,
                                        });
                                      }
                                    }}
                                  >
                                    <Kanban size={13} />
                                    Suivre
                                  </Button>
                                </Show>
                              </td>
                            </tr>
                          );
                        }}
                      </For>
                    </tbody>
                  </table>
                </div>
              </Show>
            </Show>
          )}
        </Show>
      </Card>
    </PageShell>
  );
}
