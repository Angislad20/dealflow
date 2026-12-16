import { A, useNavigate } from "@solidjs/router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { History, Play, Scale } from "lucide-solid";
import { For, Show, createEffect, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, Input } from "../../components/ui";
import { listCompanies } from "../../services/companies";
import { SECTOR_LABELS, formatCountry, formatMoney } from "../../services/format";
import { listScreenings, listTheses, runScreening } from "../../services/screenings";

export function ScreeningPage() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [selectedThesisId, setSelectedThesisId] = createSignal("");
  const [runName, setRunName] = createSignal("");
  const [scopeMode, setScopeMode] = createSignal<"all" | "selected">("all");
  const [selectedCompanyIds, setSelectedCompanyIds] = createSignal<string[]>([]);
  const [error, setError] = createSignal<string | null>(null);

  const thesesQuery = useQuery(() => ({
    queryKey: ["theses"],
    queryFn: () => listTheses(),
  }));

  const companiesQuery = useQuery(() => ({
    queryKey: ["companies", "", "", ""],
    queryFn: () => listCompanies({ limit: 200 }),
  }));

  const recentRunsQuery = useQuery(() => ({
    queryKey: ["screenings"],
    queryFn: () => listScreenings(8),
  }));

  createEffect(() => {
    const theses = thesesQuery.data;
    if (theses && theses.length > 0 && !selectedThesisId()) {
      setSelectedThesisId(theses[0].id);
    }
  });

  const activeThesis = () =>
    thesesQuery.data?.find((item) => item.id === selectedThesisId()) ?? null;

  const runMutation = useMutation(() => ({
    mutationFn: () =>
      runScreening({
        thesis_id: selectedThesisId(),
        name: runName().trim() || null,
        company_ids: scopeMode() === "selected" ? selectedCompanyIds() : null,
      }),
    onSuccess: async (created) => {
      await queryClient.invalidateQueries({ queryKey: ["screenings"] });
      navigate(`/screening/${created.id}`);
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  }));

  function toggleCompany(id: string) {
    setSelectedCompanyIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  }

  function handleLaunch(event: SubmitEvent) {
    event.preventDefault();
    setError(null);
    if (!selectedThesisId()) {
      setError("Veuillez sélectionner une thèse d'investissement.");
      return;
    }
    if (scopeMode() === "selected" && selectedCompanyIds().length === 0) {
      setError("Sélectionnez au moins une entreprise ou choisissez tout l'univers.");
      return;
    }
    runMutation.mutate();
  }

  return (
    <PageShell
      title="Moteur de screening"
      description="Sélectionnez une thèse d'investissement et un périmètre d'entreprises pour exécuter une évaluation déterministe et explicable."
      actions={
        <>
          <A
            href="/settings/theses"
            class="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
          >
            <Scale size={14} />
            Thèses
          </A>
          <A
            href="/screening/history"
            class="inline-flex h-8 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
          >
            <History size={14} />
            Historique
          </A>
        </>
      }
    >
      <div class="grid gap-6 lg:grid-cols-3">
        <form onSubmit={handleLaunch} class="space-y-5 lg:col-span-2">
          <Show when={error()}>
            <div class="rounded-sm border border-danger/30 bg-danger-soft px-4 py-2.5 text-xs text-danger">
              {error()}
            </div>
          </Show>

          <Card
            title="1. Sélection de la thèse"
            subtitle="Les critères et pondérations seront figés dans le snapshot du screening"
          >
            <Show when={thesesQuery.isPending}>
              <p class="text-sm text-text-muted">Chargement des thèses...</p>
            </Show>

            <Show when={thesesQuery.isSuccess && thesesQuery.data}>
              {(theses) => (
                <Show
                  when={theses().length > 0}
                  fallback={
                    <p class="text-sm text-text-muted">
                      Aucune thèse disponible.{" "}
                      <A href="/settings/theses" class="font-medium text-accent underline">
                        Créer une thèse d'investissement
                      </A>
                      .
                    </p>
                  }
                >
                  <div class="grid gap-3 sm:grid-cols-2">
                    <For each={theses()}>
                      {(thesis) => {
                        const selected = () => selectedThesisId() === thesis.id;
                        return (
                          <button
                            type="button"
                            onClick={() => setSelectedThesisId(thesis.id)}
                            class={`cursor-pointer rounded-sm border p-3.5 text-left transition-colors ${
                              selected()
                                ? "border-accent bg-accent/10"
                                : "border-border bg-surface hover:bg-surface-subtle/60"
                            }`}
                          >
                            <p class="text-sm font-semibold text-text">{thesis.name}</p>
                            <div class="mt-2 flex flex-wrap gap-1">
                              <For each={thesis.target_countries}>
                                {(code) => <Badge variant="accent">{code}</Badge>}
                              </For>
                            </div>
                            <p class="mt-2 text-xs text-text-muted tabular-nums">
                              Pondérations : Fin {thesis.weight_financial}% · Ops{" "}
                              {thesis.weight_operational}% · Strat {thesis.weight_strategic}% ·
                              Risque {thesis.weight_risk}%
                            </p>
                          </button>
                        );
                      }}
                    </For>
                  </div>

                  <Show when={activeThesis()}>
                    {(thesis) => (
                      <div class="mt-4 rounded-sm border border-border bg-bg/60 p-3 text-xs text-text-muted">
                        <p class="font-medium text-text">Paramètres appliqués</p>
                        <p class="mt-1">
                          CA min : {formatMoney(thesis().min_revenue, "USD")} · Marge EBITDA :{" "}
                          {thesis().min_ebitda_margin ? `>= ${thesis().min_ebitda_margin}%` : "15%"}{" "}
                          · Croissance :{" "}
                          {thesis().min_revenue_growth
                            ? `>= ${thesis().min_revenue_growth}%`
                            : "10%"}{" "}
                          · Dette/EBITDA :{" "}
                          {thesis().max_debt_to_ebitda
                            ? `<= ${thesis().max_debt_to_ebitda}x`
                            : "3.5x"}
                        </p>
                      </div>
                    )}
                  </Show>
                </Show>
              )}
            </Show>
          </Card>

          <Card
            title="2. Périmètre d'entreprises & exécution"
            subtitle="Choisissez tout l'univers ou une sélection ciblée"
          >
            <div class="space-y-4">
              <Input
                label="Intitulé du screening (optionnel)"
                placeholder="ex. Revue trimestrielle — Afrique de l'Ouest"
                value={runName()}
                onInput={(e) => setRunName(e.currentTarget.value)}
              />

              <div class="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setScopeMode("all")}
                  class={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium ${
                    scopeMode() === "all"
                      ? "border-accent bg-accent/15 text-text"
                      : "border-border-strong bg-surface text-text-muted"
                  }`}
                >
                  Tout l'univers ({companiesQuery.data?.total ?? 0})
                </button>
                <button
                  type="button"
                  onClick={() => setScopeMode("selected")}
                  class={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium ${
                    scopeMode() === "selected"
                      ? "border-accent bg-accent/15 text-text"
                      : "border-border-strong bg-surface text-text-muted"
                  }`}
                >
                  Sélection personnalisée ({selectedCompanyIds().length})
                </button>
              </div>

              <Show when={scopeMode() === "selected" && companiesQuery.data}>
                {(data) => (
                  <div class="max-h-56 divide-y divide-border overflow-y-auto rounded-sm border border-border">
                    <For each={data().items}>
                      {(company) => {
                        const checked = () => selectedCompanyIds().includes(company.id);
                        return (
                          <label class="flex cursor-pointer items-center justify-between px-3 py-2 text-xs hover:bg-surface-subtle/50">
                            <span class="flex items-center gap-2">
                              <input
                                type="checkbox"
                                checked={checked()}
                                onChange={() => toggleCompany(company.id)}
                                class="accent-accent"
                              />
                              <span class="font-medium text-text">{company.name}</span>
                            </span>
                            <span class="text-text-muted">
                              {formatCountry(company.country)} · {SECTOR_LABELS[company.sector]}
                            </span>
                          </label>
                        );
                      }}
                    </For>
                  </div>
                )}
              </Show>

              <div class="flex justify-end border-t border-border pt-4">
                <Button type="submit" disabled={runMutation.isPending || !selectedThesisId()}>
                  <Play size={14} />
                  {runMutation.isPending ? "Exécution en cours..." : "Lancer le screening"}
                </Button>
              </div>
            </div>
          </Card>
        </form>

        <Card title="Screenings récents" subtitle="Accès direct aux derniers classements">
          <Show when={recentRunsQuery.isPending}>
            <p class="text-xs text-text-muted">Chargement...</p>
          </Show>
          <Show when={recentRunsQuery.isSuccess && recentRunsQuery.data}>
            {(runs) => (
              <Show
                when={runs().length > 0}
                fallback={
                  <p class="text-xs text-text-muted">
                    Aucun screening exécuté pour le moment. Lancez votre premier screening à gauche.
                  </p>
                }
              >
                <ul class="divide-y divide-border">
                  <For each={runs()}>
                    {(run) => (
                      <li class="py-2.5 first:pt-0 last:pb-0">
                        <A
                          href={`/screening/${run.id}`}
                          class="block rounded-sm transition-colors hover:text-accent"
                        >
                          <div class="flex items-center justify-between gap-2">
                            <span class="truncate text-sm font-medium text-text">{run.name}</span>
                            <Show when={run.average_score}>
                              <Badge variant="accent" class="tabular-nums">
                                {Number(run.average_score).toFixed(1)}
                              </Badge>
                            </Show>
                          </div>
                          <p class="mt-0.5 text-xs text-text-muted">
                            {run.thesis_name} · {run.companies_evaluated} entreprise(s)
                          </p>
                        </A>
                      </li>
                    )}
                  </For>
                </ul>
              </Show>
            )}
          </Show>
        </Card>
      </div>
    </PageShell>
  );
}
