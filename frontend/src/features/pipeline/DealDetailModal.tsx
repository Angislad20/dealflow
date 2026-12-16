import { A } from "@solidjs/router";
import { useMutation, useQueryClient } from "@tanstack/solid-query";
import { ExternalLink, Trash2, X } from "lucide-solid";
import { For, Show, createEffect, createSignal } from "solid-js";

import { Button, Input } from "../../components/ui";
import { formatCountry, formatSector } from "../../services/format";
import {
  DEAL_STAGES,
  deleteDeal,
  formatDealStage,
  updateDeal,
  type Deal,
  type DealStage,
  type DealUpdatePayload,
} from "../../services/pipeline";
import { locale } from "../../stores/preferences";

export interface DealDetailModalProps {
  deal: Deal | null;
  onClose: () => void;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(locale() === "en" ? "en-US" : "fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function DealDetailModal(props: DealDetailModalProps) {
  const queryClient = useQueryClient();
  const isEn = () => locale() === "en";

  const [stage, setStage] = createSignal<DealStage>("identified");
  const [ownerName, setOwnerName] = createSignal("");
  const [notes, setNotes] = createSignal("");
  const [rejectionReason, setRejectionReason] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);

  createEffect(() => {
    const deal = props.deal;
    if (!deal) return;
    setStage(deal.stage);
    setOwnerName(deal.owner_name ?? "");
    setNotes(deal.notes ?? "");
    setRejectionReason(deal.rejection_reason ?? "");
    setError(null);
  });

  const updateMutation = useMutation(() => ({
    mutationFn: (payload: DealUpdatePayload) => updateDeal(props.deal!.id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pipeline-deals"] });
      props.onClose();
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  }));

  const deleteMutation = useMutation(() => ({
    mutationFn: (id: string) => deleteDeal(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pipeline-deals"] });
      props.onClose();
    },
  }));

  function handleSave(event: SubmitEvent) {
    event.preventDefault();
    if (stage() === "rejected" && !rejectionReason().trim()) {
      setError(
        isEn()
          ? "Please provide a reason for rejecting this opportunity."
          : "Veuillez indiquer une justification pour le rejet de l'opportunité.",
      );
      return;
    }
    setError(null);
    updateMutation.mutate({
      stage: stage(),
      owner_name: ownerName().trim() || null,
      notes: notes().trim() || null,
      rejection_reason: rejectionReason().trim() || null,
    });
  }

  return (
    <Show when={props.deal}>
      {(deal) => (
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="deal-detail-title"
            class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-border bg-surface shadow-xl"
          >
            <div class="flex items-start justify-between border-b border-border px-5 py-4">
              <div>
                <h3 id="deal-detail-title" class="text-base font-semibold text-text">
                  {deal().company_name}
                </h3>
                <p class="mt-0.5 text-xs text-text-muted">
                  {formatCountry(deal().company_country)} · {formatSector(deal().company_sector)} ·{" "}
                  {isEn() ? "Added on" : "Entrée le"} {formatDate(deal().created_at)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => props.onClose()}
                class="rounded-sm p-1 text-text-muted hover:bg-surface-subtle hover:text-text"
                aria-label={isEn() ? "Close dialog" : "Fermer la fenêtre"}
              >
                <X size={16} />
              </button>
            </div>

            <div class="space-y-5 p-5">
              <div class="flex flex-wrap gap-3 text-xs">
                <A
                  href={`/companies/${deal().company_id}`}
                  class="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                >
                  {isEn() ? "Open company profile" : "Ouvrir la fiche entreprise"}{" "}
                  <ExternalLink size={12} />
                </A>
                <Show when={deal().screening_run_id}>
                  {(runId) => (
                    <A
                      href={`/screening/${runId()}`}
                      class="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                    >
                      {isEn() ? "View linked screening" : "Voir le screening associé"}{" "}
                      <ExternalLink size={12} />
                    </A>
                  )}
                </Show>
              </div>

              <form onSubmit={handleSave} class="space-y-4">
                <Show when={error()}>
                  <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                    {error()}
                  </div>
                </Show>

                <div class="grid gap-3 sm:grid-cols-2">
                  <div class="flex flex-col gap-1.5">
                    <label for="edit-deal-stage" class="text-xs font-medium text-text">
                      {isEn() ? "Pipeline stage" : "Étape du pipeline"}
                    </label>
                    <select
                      id="edit-deal-stage"
                      value={stage()}
                      onChange={(e) => setStage(e.currentTarget.value as DealStage)}
                      class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
                    >
                      <For each={DEAL_STAGES}>
                        {(item) => <option value={item.id}>{formatDealStage(item.id)}</option>}
                      </For>
                    </select>
                  </div>

                  <Input
                    label={isEn() ? "Owner" : "Responsable"}
                    value={ownerName()}
                    onInput={(e) => setOwnerName(e.currentTarget.value)}
                  />
                </div>

                <div class="flex flex-col gap-1.5">
                  <label for="edit-deal-notes" class="text-xs font-medium text-text">
                    {isEn() ? "Notes & comments" : "Notes et commentaires"}
                  </label>
                  <textarea
                    id="edit-deal-notes"
                    rows={3}
                    value={notes()}
                    onInput={(e) => setNotes(e.currentTarget.value)}
                    class="w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-text focus:border-accent focus:outline-none"
                  />
                </div>

                <Show when={stage() === "rejected" || rejectionReason()}>
                  <div class="flex flex-col gap-1.5">
                    <label for="edit-rejection-reason" class="text-xs font-medium text-danger">
                      {isEn() ? "Rejection reason *" : "Justification du rejet *"}
                    </label>
                    <textarea
                      id="edit-rejection-reason"
                      rows={2}
                      value={rejectionReason()}
                      onInput={(e) => setRejectionReason(e.currentTarget.value)}
                      placeholder={
                        isEn()
                          ? "Strategic fit, valuation, operational risk..."
                          : "Motif stratégique, valorisation, risque opérationnel..."
                      }
                      class="w-full rounded-sm border border-danger/40 bg-surface px-3 py-2 text-sm text-text focus:border-danger focus:outline-none"
                    />
                  </div>
                </Show>

                <div class="flex items-center justify-between border-t border-border pt-4">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => deleteMutation.mutate(deal().id)}
                    disabled={deleteMutation.isPending}
                  >
                    <Trash2 size={14} />
                    {isEn() ? "Remove from pipeline" : "Retirer du pipeline"}
                  </Button>
                  <div class="flex gap-2">
                    <Button variant="secondary" onClick={() => props.onClose()}>
                      {isEn() ? "Cancel" : "Annuler"}
                    </Button>
                    <Button type="submit" disabled={updateMutation.isPending}>
                      {updateMutation.isPending
                        ? isEn()
                          ? "Saving..."
                          : "Enregistrement..."
                        : isEn()
                          ? "Save"
                          : "Enregistrer"}
                    </Button>
                  </div>
                </div>
              </form>

              <div class="border-t border-border pt-4">
                <p class="mb-2 text-xs font-semibold tracking-wider text-text-muted uppercase">
                  {isEn() ? "Activity history" : "Historique des changements"}
                </p>
                <ul class="space-y-2">
                  <For each={deal().events}>
                    {(ev) => (
                      <li class="rounded-sm border border-border bg-bg/60 px-3 py-2 text-xs">
                        <p class="text-text">{ev.summary}</p>
                        <p class="mt-0.5 text-[11px] text-text-muted">
                          {ev.actor} · {formatDate(ev.created_at)}
                        </p>
                      </li>
                    )}
                  </For>
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}
    </Show>
  );
}
