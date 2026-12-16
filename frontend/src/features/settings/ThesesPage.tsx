import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { Copy, Pencil, Plus, Trash2 } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card } from "../../components/ui";
import { SECTOR_LABELS, formatMoney } from "../../services/format";
import {
  deleteThesis,
  duplicateThesis,
  listTheses,
  type InvestmentThesis,
} from "../../services/screenings";
import { ThesisFormModal } from "./ThesisFormModal";

export function ThesesPage() {
  const queryClient = useQueryClient();
  const [modalOpen, setModalOpen] = createSignal(false);
  const [editing, setEditing] = createSignal<InvestmentThesis | null>(null);

  const thesesQuery = useQuery(() => ({
    queryKey: ["theses"],
    queryFn: () => listTheses(),
  }));

  const duplicateMutation = useMutation(() => ({
    mutationFn: (id: string) => duplicateThesis(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["theses"] });
    },
  }));

  const deleteMutation = useMutation(() => ({
    mutationFn: (id: string) => deleteThesis(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["theses"] });
    },
  }));

  function openCreate() {
    setEditing(null);
    setModalOpen(true);
  }

  function openEdit(thesis: InvestmentThesis) {
    setEditing(thesis);
    setModalOpen(true);
  }

  return (
    <PageShell
      title="Thèses d'investissement"
      description="Définissez les critères géographiques, sectoriels, financiers et pondérations appliqués par le moteur de screening."
      actions={
        <Button size="sm" onClick={openCreate}>
          <Plus size={14} />
          Nouvelle thèse
        </Button>
      }
    >
      <Show when={thesesQuery.isPending}>
        <Card>
          <p class="text-sm text-text-muted">Chargement des thèses d'investissement...</p>
        </Card>
      </Show>

      <Show when={thesesQuery.isError}>
        <Card>
          <p class="text-sm text-danger">
            Impossible de charger les thèses : {thesesQuery.error?.message}
          </p>
        </Card>
      </Show>

      <Show when={thesesQuery.isSuccess && thesesQuery.data}>
        {(theses) => (
          <Show
            when={theses().length > 0}
            fallback={
              <Card title="Aucune thèse configurée">
                <p class="text-sm text-text-muted">
                  Créez votre première thèse d'investissement pour lancer des screenings
                  personnalisés.
                </p>
              </Card>
            }
          >
            <div class="grid gap-5 lg:grid-cols-2">
              <For each={theses()}>
                {(thesis) => (
                  <Card
                    title={thesis.name}
                    subtitle={thesis.description ?? undefined}
                    actions={
                      <div class="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => openEdit(thesis)}
                          aria-label={`Modifier ${thesis.name}`}
                        >
                          <Pencil size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => duplicateMutation.mutate(thesis.id)}
                          aria-label={`Dupliquer ${thesis.name}`}
                        >
                          <Copy size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteMutation.mutate(thesis.id)}
                          aria-label={`Supprimer ${thesis.name}`}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    }
                  >
                    <div class="space-y-4">
                      <div class="flex flex-wrap gap-1.5">
                        <For each={thesis.target_countries}>
                          {(code) => <Badge variant="accent">{code}</Badge>}
                        </For>
                        <For each={thesis.target_sectors}>
                          {(sec) => <Badge variant="neutral">{SECTOR_LABELS[sec]}</Badge>}
                        </For>
                      </div>

                      <dl class="grid grid-cols-2 gap-3 border-t border-border pt-3 text-xs sm:grid-cols-4">
                        <div>
                          <dt class="text-text-muted">CA min</dt>
                          <dd class="mt-0.5 font-medium text-text tabular-nums">
                            {formatMoney(thesis.min_revenue, "USD")}
                          </dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Marge EBITDA</dt>
                          <dd class="mt-0.5 font-medium text-text tabular-nums">
                            {thesis.min_ebitda_margin ? `>= ${thesis.min_ebitda_margin}%` : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Croissance</dt>
                          <dd class="mt-0.5 font-medium text-text tabular-nums">
                            {thesis.min_revenue_growth ? `>= ${thesis.min_revenue_growth}%` : "—"}
                          </dd>
                        </div>
                        <div>
                          <dt class="text-text-muted">Dette / EBITDA</dt>
                          <dd class="mt-0.5 font-medium text-text tabular-nums">
                            {thesis.max_debt_to_ebitda ? `<= ${thesis.max_debt_to_ebitda}x` : "—"}
                          </dd>
                        </div>
                      </dl>

                      <div class="grid grid-cols-4 gap-2 border-t border-border pt-3 text-center text-xs">
                        <div class="rounded-sm bg-bg/70 py-1.5">
                          <span class="block text-[10px] text-text-muted">Financier</span>
                          <span class="font-semibold tabular-nums">{thesis.weight_financial}%</span>
                        </div>
                        <div class="rounded-sm bg-bg/70 py-1.5">
                          <span class="block text-[10px] text-text-muted">Opérationnel</span>
                          <span class="font-semibold tabular-nums">
                            {thesis.weight_operational}%
                          </span>
                        </div>
                        <div class="rounded-sm bg-bg/70 py-1.5">
                          <span class="block text-[10px] text-text-muted">Stratégique</span>
                          <span class="font-semibold tabular-nums">{thesis.weight_strategic}%</span>
                        </div>
                        <div class="rounded-sm bg-bg/70 py-1.5">
                          <span class="block text-[10px] text-text-muted">Risque</span>
                          <span class="font-semibold tabular-nums">{thesis.weight_risk}%</span>
                        </div>
                      </div>
                    </div>
                  </Card>
                )}
              </For>
            </div>
          </Show>
        )}
      </Show>

      <ThesisFormModal open={modalOpen()} editing={editing()} onClose={() => setModalOpen(false)} />
    </PageShell>
  );
}
