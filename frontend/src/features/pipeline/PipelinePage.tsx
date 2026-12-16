import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { Plus, User } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card } from "../../components/ui";
import { t } from "../../i18n/translations";
import { formatCountry, formatDealStage, formatSector } from "../../services/format";
import {
  DEAL_STAGES,
  listDeals,
  updateDeal,
  type Deal,
  type DealStage,
} from "../../services/pipeline";
import { AddDealModal } from "./AddDealModal";
import { DealDetailModal } from "./DealDetailModal";

export function PipelinePage() {
  const queryClient = useQueryClient();

  const [addOpen, setAddOpen] = createSignal(false);
  const [selectedDeal, setSelectedDeal] = createSignal<Deal | null>(null);
  const [draggedDealId, setDraggedDealId] = createSignal<string | null>(null);
  const [dragOverStage, setDragOverStage] = createSignal<DealStage | null>(null);

  const dealsQuery = useQuery(() => ({
    queryKey: ["pipeline-deals"],
    queryFn: () => listDeals(),
  }));

  const moveMutation = useMutation(() => ({
    mutationFn: (args: { id: string; stage: DealStage }) =>
      updateDeal(args.id, { stage: args.stage }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pipeline-deals"] });
    },
  }));

  function dealsByStage(stage: DealStage): Deal[] {
    return (dealsQuery.data ?? []).filter((deal) => deal.stage === stage);
  }

  function handleDrop(targetStage: DealStage) {
    const dealId = draggedDealId();
    setDraggedDealId(null);
    setDragOverStage(null);
    if (!dealId) return;

    const deal = (dealsQuery.data ?? []).find((item) => item.id === dealId);
    if (!deal || deal.stage === targetStage) return;

    moveMutation.mutate({ id: deal.id, stage: targetStage });
  }

  return (
    <PageShell
      title={t("pipe.title")}
      description={t("pipe.subtitle")}
      actions={
        <Button size="sm" onClick={() => setAddOpen(true)}>
          <Plus size={14} />
          {t("pipe.add")}
        </Button>
      }
    >
      <Show when={dealsQuery.isPending}>
        <Card>
          <p class="text-sm text-text-muted">Chargement du pipeline...</p>
        </Card>
      </Show>

      <Show when={dealsQuery.isError}>
        <Card>
          <p class="text-sm text-danger">
            Impossible de charger le pipeline : {dealsQuery.error?.message}
          </p>
        </Card>
      </Show>

      <Show when={dealsQuery.isSuccess}>
        <div class="grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          <For each={DEAL_STAGES}>
            {(column) => {
              const items = () => dealsByStage(column.id);
              const isOver = () => dragOverStage() === column.id;

              return (
                <section
                  aria-label={column.label}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverStage(column.id);
                  }}
                  onDragLeave={() => {
                    if (dragOverStage() === column.id) setDragOverStage(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleDrop(column.id);
                  }}
                  class={`flex min-h-80 flex-col rounded-sm border bg-surface/70 transition-colors ${
                    isOver() ? "border-accent bg-accent/5" : "border-border"
                  }`}
                >
                  <header class="flex items-center justify-between border-b border-border px-3.5 py-2.5">
                    <h3 class="text-xs font-semibold tracking-wide text-text uppercase">
                      {formatDealStage(column.id)}
                    </h3>
                    <Badge variant={column.id === "rejected" ? "neutral" : "accent"}>
                      {items().length}
                    </Badge>
                  </header>

                  <div class="flex-1 space-y-2.5 p-2.5">
                    <Show
                      when={items().length > 0}
                      fallback={
                        <p class="px-1 py-4 text-center text-xs text-text-muted">
                          {t("pipe.emptyCol")}
                        </p>
                      }
                    >
                      <For each={items()}>
                        {(deal) => (
                          <article
                            draggable={true}
                            onDragStart={() => setDraggedDealId(deal.id)}
                            onDragEnd={() => {
                              setDraggedDealId(null);
                              setDragOverStage(null);
                            }}
                            onClick={() => setSelectedDeal(deal)}
                            class="cursor-pointer rounded-sm border border-border bg-surface p-3 shadow-xs transition-colors hover:border-accent"
                          >
                            <p class="text-sm font-semibold text-text">{deal.company_name}</p>
                            <p class="mt-0.5 text-xs text-text-muted">
                              {formatCountry(deal.company_country)} ·{" "}
                              {formatSector(deal.company_sector)}
                            </p>

                            <Show when={deal.owner_name}>
                              <p class="mt-2 inline-flex items-center gap-1 text-[11px] text-text-muted">
                                <User size={11} />
                                {deal.owner_name}
                              </p>
                            </Show>

                            <Show when={deal.notes}>
                              <p class="mt-1.5 line-clamp-2 text-xs text-text-muted">
                                {deal.notes}
                              </p>
                            </Show>

                            <Show when={deal.stage === "rejected" && deal.rejection_reason}>
                              <p class="mt-1.5 line-clamp-2 text-[11px] text-danger">
                                Motif : {deal.rejection_reason}
                              </p>
                            </Show>
                          </article>
                        )}
                      </For>
                    </Show>
                  </div>
                </section>
              );
            }}
          </For>
        </div>
      </Show>

      <AddDealModal open={addOpen()} onClose={() => setAddOpen(false)} />
      <DealDetailModal deal={selectedDeal()} onClose={() => setSelectedDeal(null)} />
    </PageShell>
  );
}
