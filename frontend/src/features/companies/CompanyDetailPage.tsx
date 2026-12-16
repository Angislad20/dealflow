import { A, useParams } from "@solidjs/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { ArrowLeft, Check, Kanban, Plus, Sparkles } from "lucide-solid";
import { For, Match, Show, Switch, createSignal } from "solid-js";

import { FinancialHistoryChart } from "../../components/charts/FinancialHistoryChart";
import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, Input, type BadgeVariant } from "../../components/ui";
import { t, type TranslationKey } from "../../i18n/translations";
import {
  getCompany,
  upsertFinancialRecord,
  type DataSourceType,
  type FinancialRecordPayload,
  type ValidationStatus,
} from "../../services/companies";
import {
  formatCountry,
  formatMoney,
  formatPercent,
  formatSector,
  formatValidationStatus,
} from "../../services/format";
import { analyzeCompany, listCompanyAnalyses } from "../../services/intelligence";
import { createDeal } from "../../services/pipeline";
import { listCompanyScreenings } from "../../services/screenings";

type CompanyTab = "overview" | "financials" | "documents" | "ai_analysis" | "screening_history";

const TABS: { id: CompanyTab; labelKey: TranslationKey }[] = [
  { id: "overview", labelKey: "comp.tabOverview" },
  { id: "financials", labelKey: "comp.tabFinancials" },
  { id: "documents", labelKey: "comp.tabDocuments" },
  { id: "ai_analysis", labelKey: "comp.tabAi" },
  { id: "screening_history", labelKey: "comp.tabHistory" },
];

const SOURCE_TYPE_LABELS: Record<DataSourceType, string> = {
  manual: "Saisie manuelle",
  csv_import: "Import CSV",
  excel_import: "Import Excel",
  pdf_extraction: "Extraction PDF",
  public_api: "API publique",
  public_registry: "Registre public",
  synthetic: "Jeu de démonstration",
};

function validationBadgeVariant(status: ValidationStatus): BadgeVariant {
  if (status === "verified") return "success";
  if (status === "flagged") return "warning";
  return "neutral";
}

export function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = createSignal<CompanyTab>("overview");
  const [showFinForm, setShowFinForm] = createSignal(false);
  const [fiscalYear, setFiscalYear] = createSignal("2025");
  const [revenue, setRevenue] = createSignal("");
  const [ebitda, setEbitda] = createSignal("");
  const [netIncome, setNetIncome] = createSignal("");
  const [totalDebt, setTotalDebt] = createSignal("");
  const [cash, setCash] = createSignal("");
  const [finError, setFinError] = createSignal<string | null>(null);
  const [addedToPipeline, setAddedToPipeline] = createSignal(false);

  const companyQuery = useQuery(() => ({
    queryKey: ["company", params.id],
    queryFn: () => getCompany(params.id),
  }));

  const screeningHistoryQuery = useQuery(() => ({
    queryKey: ["company-screenings", params.id],
    queryFn: () => listCompanyScreenings(params.id),
    enabled: activeTab() === "screening_history",
  }));

  const analysesQuery = useQuery(() => ({
    queryKey: ["company-analyses", params.id],
    queryFn: () => listCompanyAnalyses(params.id),
    enabled: activeTab() === "ai_analysis",
  }));

  const runAnalysisMutation = useMutation(() => ({
    mutationFn: () => analyzeCompany({ company_id: params.id }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company-analyses", params.id] });
    },
  }));

  const addToPipelineMutation = useMutation(() => ({
    mutationFn: () => createDeal({ company_id: params.id, stage: "identified" }),
    onSuccess: async () => {
      setAddedToPipeline(true);
      await queryClient.invalidateQueries({ queryKey: ["pipeline-deals"] });
      await queryClient.invalidateQueries({ queryKey: ["dashboard-overview"] });
    },
  }));

  const finMutation = useMutation(() => ({
    mutationFn: (payload: FinancialRecordPayload) => upsertFinancialRecord(params.id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company", params.id] });
      await queryClient.invalidateQueries({ queryKey: ["companies"] });
      setRevenue("");
      setEbitda("");
      setNetIncome("");
      setTotalDebt("");
      setCash("");
      setFinError(null);
      setShowFinForm(false);
    },
    onError: (err: Error) => {
      setFinError(err.message);
    },
  }));

  function handleSaveFinancials(event: SubmitEvent) {
    event.preventDefault();
    const company = companyQuery.data;
    if (!company) return;

    const year = Number(fiscalYear());
    if (Number.isNaN(year) || year < 1900 || year > 2100) {
      setFinError("Veuillez saisir un exercice fiscal valide.");
      return;
    }

    finMutation.mutate({
      fiscal_year: year,
      currency: company.currency,
      revenue: revenue().trim() || null,
      ebitda: ebitda().trim() || null,
      net_income: netIncome().trim() || null,
      total_debt: totalDebt().trim() || null,
      cash: cash().trim() || null,
    });
  }

  return (
    <div class="mx-auto max-w-7xl space-y-5">
      <div>
        <A
          href="/companies"
          class="inline-flex items-center gap-1.5 text-xs font-medium text-text-muted transition-colors hover:text-text"
        >
          <ArrowLeft size={14} />
          {t("comp.back")}
        </A>
      </div>

      <Show when={companyQuery.isPending}>
        <Card>
          <p class="text-sm text-text-muted">Chargement de la fiche entreprise...</p>
        </Card>
      </Show>

      <Show when={companyQuery.isError}>
        <Card>
          <p class="text-sm text-danger">
            Impossible de charger cette entreprise : {companyQuery.error?.message}
          </p>
        </Card>
      </Show>

      <Show when={companyQuery.isSuccess && companyQuery.data}>
        {(company) => (
          <PageShell
            title={company().name}
            description={`${formatCountry(company().country)}${company().city ? ` · ${company().city}` : ""} · ${formatSector(company().sector)}`}
            actions={
              <div class="flex flex-wrap items-center gap-2">
                <Show when={company().is_synthetic}>
                  <Badge variant="accent">{t("common.demo")}</Badge>
                </Show>
                <Badge variant={validationBadgeVariant(company().validation_status)}>
                  {formatValidationStatus(company().validation_status)}
                </Badge>
                <Show
                  when={!addedToPipeline()}
                  fallback={
                    <A
                      href="/pipeline"
                      class="inline-flex h-8 items-center gap-1.5 rounded-sm border border-success/30 bg-success-soft px-3 text-xs font-medium text-success"
                    >
                      <Check size={13} />
                      {t("comp.inPipeline")}
                    </A>
                  }
                >
                  <Button
                    variant="secondary"
                    size="sm"
                    disabled={addToPipelineMutation.isPending}
                    onClick={() => addToPipelineMutation.mutate()}
                  >
                    <Kanban size={13} />
                    {addToPipelineMutation.isPending ? "..." : t("comp.addToPipeline")}
                  </Button>
                </Show>
              </div>
            }
          >
            <div
              role="tablist"
              aria-label="Sections"
              class="flex flex-wrap gap-1 border-b border-border"
            >
              <For each={TABS}>
                {(tab) => (
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activeTab() === tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    class={`cursor-pointer border-b-2 px-4 py-2.5 text-sm font-medium transition-colors ${
                      activeTab() === tab.id
                        ? "border-accent text-text"
                        : "border-transparent text-text-muted hover:text-text"
                    }`}
                  >
                    {t(tab.labelKey)}
                  </button>
                )}
              </For>
            </div>

            <Switch>
              <Match when={activeTab() === "overview"}>
                <div class="space-y-6">
                  <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <Card title="Chiffre d'affaires">
                      <p class="text-2xl font-semibold tabular-nums">
                        {formatMoney(company().latest_revenue, company().currency)}
                      </p>
                      <p class="mt-1 text-xs text-text-muted">
                        {company().latest_fiscal_year
                          ? `Exercice ${company().latest_fiscal_year}`
                          : "Aucun exercice"}
                      </p>
                    </Card>
                    <Card title="EBITDA">
                      <p class="text-2xl font-semibold tabular-nums">
                        {formatMoney(company().latest_ebitda, company().currency)}
                      </p>
                      <p class="mt-1 text-xs text-text-muted">Dernier exercice disponible</p>
                    </Card>
                    <Card title="Marge EBITDA">
                      <p class="text-2xl font-semibold tabular-nums">
                        {formatPercent(company().ebitda_margin)}
                      </p>
                      <p class="mt-1 text-xs text-text-muted">Calcul déterministe</p>
                    </Card>
                    <Card title="Effectif">
                      <p class="text-2xl font-semibold tabular-nums">
                        {company().employee_count !== null ? company().employee_count : "—"}
                      </p>
                      <p class="mt-1 text-xs text-text-muted">
                        {company().founded_year ? `Fondée en ${company().founded_year}` : "—"}
                      </p>
                    </Card>
                  </div>

                  <div class="grid gap-6 lg:grid-cols-3">
                    <Card title="Présentation" class="lg:col-span-2">
                      <p class="text-sm leading-relaxed text-text">
                        {company().description || "Aucune description renseignée pour le moment."}
                      </p>
                      <dl class="mt-4 grid gap-3 border-t border-border pt-4 text-xs sm:grid-cols-3">
                        <div>
                          <dt class="text-text-muted">Devise</dt>
                          <dd class="mt-0.5 font-medium text-text">{company().currency}</dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Année de création</dt>
                          <dd class="mt-0.5 font-medium text-text tabular-nums">
                            {company().founded_year ?? "—"}
                          </dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Site web</dt>
                          <dd class="mt-0.5 truncate font-medium text-text">
                            {company().website ?? "—"}
                          </dd>
                        </div>
                      </dl>
                    </Card>

                    <Card title="Provenance des données">
                      <dl class="space-y-3 text-xs">
                        <div>
                          <dt class="text-text-muted">Source</dt>
                          <dd class="mt-0.5 font-medium text-text">{company().source_name}</dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Type de collecte</dt>
                          <dd class="mt-0.5 font-medium text-text">
                            {SOURCE_TYPE_LABELS[company().source_type]}
                          </dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Date de référence</dt>
                          <dd class="mt-0.5 font-medium text-text tabular-nums">
                            {company().source_date ?? "—"}
                          </dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Statut de validation</dt>
                          <dd class="mt-1">
                            <Badge variant={validationBadgeVariant(company().validation_status)}>
                              {formatValidationStatus(company().validation_status)}
                            </Badge>
                          </dd>
                        </div>
                      </dl>
                    </Card>
                  </div>
                </div>
              </Match>

              <Match when={activeTab() === "financials"}>
                <div class="space-y-4">
                  <Show when={company().financial_records.length >= 2}>
                    <Card
                      title="Évolution financière"
                      subtitle="Chiffre d'affaires, EBITDA et marge EBITDA (%) convertis dans la devise d'affichage"
                    >
                      <FinancialHistoryChart records={company().financial_records} />
                    </Card>
                  </Show>
                  <Card
                    title="Historique financier"
                    subtitle="Une cellule affichant « — » indique une donnée absente (jamais assimilée à zéro)."
                    actions={
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => setShowFinForm((prev) => !prev)}
                      >
                        <Plus size={14} />
                        Saisir un exercice
                      </Button>
                    }
                    padded={false}
                  >
                    <Show when={showFinForm()}>
                      <form
                        onSubmit={handleSaveFinancials}
                        class="space-y-3 border-b border-border bg-bg/50 p-4"
                      >
                        <Show when={finError()}>
                          <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                            {finError()}
                          </div>
                        </Show>
                        <div class="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
                          <Input
                            label="Exercice *"
                            type="number"
                            value={fiscalYear()}
                            onInput={(e) => setFiscalYear(e.currentTarget.value)}
                            required
                          />
                          <Input
                            label="Chiffre d'affaires"
                            type="number"
                            step="any"
                            value={revenue()}
                            onInput={(e) => setRevenue(e.currentTarget.value)}
                          />
                          <Input
                            label="EBITDA"
                            type="number"
                            step="any"
                            value={ebitda()}
                            onInput={(e) => setEbitda(e.currentTarget.value)}
                          />
                          <Input
                            label="Résultat net"
                            type="number"
                            step="any"
                            value={netIncome()}
                            onInput={(e) => setNetIncome(e.currentTarget.value)}
                          />
                          <Input
                            label="Dette totale"
                            type="number"
                            step="any"
                            value={totalDebt()}
                            onInput={(e) => setTotalDebt(e.currentTarget.value)}
                          />
                          <Input
                            label="Trésorerie"
                            type="number"
                            step="any"
                            value={cash()}
                            onInput={(e) => setCash(e.currentTarget.value)}
                          />
                        </div>
                        <div class="flex justify-end gap-2">
                          <Button
                            variant="secondary"
                            size="sm"
                            onClick={() => setShowFinForm(false)}
                          >
                            Annuler
                          </Button>
                          <Button type="submit" size="sm" disabled={finMutation.isPending}>
                            {finMutation.isPending ? "Enregistrement..." : "Enregistrer"}
                          </Button>
                        </div>
                      </form>
                    </Show>

                    <Show
                      when={company().financial_records.length > 0}
                      fallback={
                        <div class="p-8 text-center text-sm text-text-muted">
                          Aucun exercice financier enregistré pour cette entreprise.
                        </div>
                      }
                    >
                      <div class="overflow-x-auto">
                        <table class="w-full border-collapse text-left text-sm">
                          <thead>
                            <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                              <th class="px-4 py-3">Exercice</th>
                              <th class="px-4 py-3 text-right">Chiffre d'affaires</th>
                              <th class="px-4 py-3 text-right">EBITDA</th>
                              <th class="px-4 py-3 text-right">Résultat net</th>
                              <th class="px-4 py-3 text-right">Dette totale</th>
                              <th class="px-4 py-3 text-right">Trésorerie</th>
                              <th class="px-4 py-3 text-right">Fonds propres</th>
                              <th class="px-4 py-3">Source</th>
                            </tr>
                          </thead>
                          <tbody class="divide-y divide-border">
                            <For each={company().financial_records}>
                              {(rec) => (
                                <tr class="hover:bg-surface-subtle/50">
                                  <td class="px-4 py-3 font-semibold text-text tabular-nums">
                                    {rec.fiscal_year}
                                  </td>
                                  <td class="px-4 py-3 text-right font-medium text-text tabular-nums">
                                    {formatMoney(rec.revenue, rec.currency)}
                                  </td>
                                  <td class="px-4 py-3 text-right text-text tabular-nums">
                                    {formatMoney(rec.ebitda, rec.currency)}
                                  </td>
                                  <td class="px-4 py-3 text-right text-text tabular-nums">
                                    {formatMoney(rec.net_income, rec.currency)}
                                  </td>
                                  <td class="px-4 py-3 text-right text-text tabular-nums">
                                    {formatMoney(rec.total_debt, rec.currency)}
                                  </td>
                                  <td class="px-4 py-3 text-right text-text tabular-nums">
                                    {formatMoney(rec.cash, rec.currency)}
                                  </td>
                                  <td class="px-4 py-3 text-right text-text tabular-nums">
                                    {formatMoney(rec.equity, rec.currency)}
                                  </td>
                                  <td class="px-4 py-3 text-xs text-text-muted">
                                    {rec.source_name}
                                  </td>
                                </tr>
                              )}
                            </For>
                          </tbody>
                        </table>
                      </div>
                    </Show>
                  </Card>
                </div>
              </Match>

              <Match when={activeTab() === "documents"}>
                <Card
                  title="Documents financiers et juridiques"
                  subtitle="Rapports annuels, états financiers audités et mémos d'investissement"
                >
                  <p class="text-sm text-text-muted">
                    Aucun document associé à cette entreprise pour le moment.
                  </p>
                </Card>
              </Match>

              <Match when={activeTab() === "ai_analysis"}>
                <Card
                  title="Analyse qualitative IA"
                  subtitle="Modèle économique, positionnement concurrentiel, risques opérationnels et signaux stratégiques"
                  actions={
                    <Button
                      variant="secondary"
                      size="sm"
                      disabled={runAnalysisMutation.isPending}
                      onClick={() => runAnalysisMutation.mutate()}
                    >
                      <Sparkles size={14} />
                      {runAnalysisMutation.isPending ? "Analyse..." : "Lancer une analyse"}
                    </Button>
                  }
                >
                  <Show when={analysesQuery.isPending}>
                    <p class="text-sm text-text-muted">Chargement des analyses...</p>
                  </Show>
                  <Show when={analysesQuery.isSuccess && analysesQuery.data}>
                    {(analyses) => (
                      <Show
                        when={analyses().length > 0}
                        fallback={
                          <p class="text-sm text-text-muted">
                            Aucune analyse IA exécutée pour cette entreprise. Cliquez sur « Lancer
                            une analyse » pour générer une synthèse sourcée.
                          </p>
                        }
                      >
                        <div class="space-y-4">
                          <For each={analyses()}>
                            {(analysis) => (
                              <div class="space-y-3 rounded-sm border border-border bg-bg/50 p-4 text-xs">
                                <div class="flex items-center justify-between gap-2">
                                  <Badge variant="accent">{analysis.model_name}</Badge>
                                  <span class="text-text-muted">
                                    {new Date(analysis.created_at).toLocaleDateString("fr-FR")}
                                  </span>
                                </div>
                                <p class="text-sm leading-relaxed text-text">{analysis.summary}</p>
                                <div class="flex flex-wrap gap-1.5">
                                  <For each={analysis.sources}>
                                    {(src) => <Badge variant="neutral">{src.label}</Badge>}
                                  </For>
                                </div>
                              </div>
                            )}
                          </For>
                        </div>
                      </Show>
                    )}
                  </Show>
                </Card>
              </Match>

              <Match when={activeTab() === "screening_history"}>
                <Card
                  title="Historique des screenings"
                  subtitle="Scores historiques et positionnement selon chaque thèse évaluée"
                  padded={false}
                >
                  <Show when={screeningHistoryQuery.isPending}>
                    <div class="p-6 text-sm text-text-muted">Chargement de l'historique...</div>
                  </Show>
                  <Show when={screeningHistoryQuery.isError}>
                    <div class="p-6 text-sm text-danger">
                      Impossible de charger l'historique : {screeningHistoryQuery.error?.message}
                    </div>
                  </Show>
                  <Show when={screeningHistoryQuery.isSuccess && screeningHistoryQuery.data}>
                    {(history) => (
                      <Show
                        when={history().length > 0}
                        fallback={
                          <div class="p-6 text-sm text-text-muted">
                            Cette entreprise n'a pas encore été incluse dans un screening.
                          </div>
                        }
                      >
                        <div class="overflow-x-auto">
                          <table class="w-full border-collapse text-left text-sm">
                            <thead>
                              <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                                <th class="px-4 py-3">Screening</th>
                                <th class="px-4 py-3">Thèse</th>
                                <th class="px-4 py-3 text-right">Rang</th>
                                <th class="px-4 py-3 text-right">Score / 100</th>
                                <th class="px-4 py-3 text-right">Complétude</th>
                                <th class="px-4 py-3 text-right">Détail</th>
                              </tr>
                            </thead>
                            <tbody class="divide-y divide-border">
                              <For each={history()}>
                                {(item) => (
                                  <tr class="hover:bg-surface-subtle/50">
                                    <td class="px-4 py-3 font-medium text-text">
                                      {item.screening_name}
                                    </td>
                                    <td class="px-4 py-3 text-text-muted">{item.thesis_name}</td>
                                    <td class="px-4 py-3 text-right tabular-nums">
                                      #{item.rank} / {item.companies_evaluated}
                                    </td>
                                    <td class="px-4 py-3 text-right tabular-nums">
                                      <Badge variant="accent">
                                        {Number(item.overall_score).toFixed(1)}
                                      </Badge>
                                    </td>
                                    <td class="px-4 py-3 text-right text-xs text-text-muted tabular-nums">
                                      {Number(item.data_completeness).toFixed(0)}%
                                    </td>
                                    <td class="px-4 py-3 text-right">
                                      <A
                                        href={`/screening/${item.screening_run_id}`}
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
              </Match>
            </Switch>
          </PageShell>
        )}
      </Show>
    </div>
  );
}
