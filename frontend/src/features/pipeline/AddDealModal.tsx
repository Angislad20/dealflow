import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { X } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { Button, Input } from "../../components/ui";
import { listCompanies } from "../../services/companies";
import {
  DEAL_STAGES,
  createDeal,
  formatDealStage,
  type DealCreatePayload,
  type DealStage,
} from "../../services/pipeline";
import { locale } from "../../stores/preferences";

export interface AddDealModalProps {
  open: boolean;
  onClose: () => void;
}

export function AddDealModal(props: AddDealModalProps) {
  const queryClient = useQueryClient();
  const isEn = () => locale() === "en";

  const [companyId, setCompanyId] = createSignal("");
  const [stage, setStage] = createSignal<DealStage>("identified");
  const [ownerName, setOwnerName] = createSignal("");
  const [notes, setNotes] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);

  const companiesQuery = useQuery(() => ({
    queryKey: ["companies", "", "", ""],
    queryFn: () => listCompanies({ limit: 200 }),
    enabled: props.open,
  }));

  const mutation = useMutation(() => ({
    mutationFn: (payload: DealCreatePayload) => createDeal(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["pipeline-deals"] });
      setCompanyId("");
      setStage("identified");
      setOwnerName("");
      setNotes("");
      setError(null);
      props.onClose();
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  }));

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    if (!companyId()) {
      setError(isEn() ? "Please select a company." : "Veuillez sélectionner une entreprise.");
      return;
    }
    setError(null);
    mutation.mutate({
      company_id: companyId(),
      stage: stage(),
      owner_name: ownerName().trim() || null,
      notes: notes().trim() || null,
    });
  }

  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-deal-title"
          class="w-full max-w-lg rounded-sm border border-border bg-surface shadow-xl"
        >
          <div class="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h3 id="add-deal-title" class="text-sm font-semibold text-text">
              {isEn() ? "Add opportunity to pipeline" : "Ajouter une opportunité au pipeline"}
            </h3>
            <button
              type="button"
              onClick={() => props.onClose()}
              class="rounded-sm p-1 text-text-muted hover:bg-surface-subtle hover:text-text"
              aria-label={isEn() ? "Close dialog" : "Fermer la fenêtre"}
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} class="space-y-4 p-5">
            <Show when={error()}>
              <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {error()}
              </div>
            </Show>

            <div class="flex flex-col gap-1.5">
              <label for="deal-company" class="text-xs font-medium text-text">
                {isEn() ? "Company *" : "Entreprise *"}
              </label>
              <select
                id="deal-company"
                value={companyId()}
                onChange={(e) => setCompanyId(e.currentTarget.value)}
                required
                class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
              >
                <option value="">
                  {isEn() ? "Select a company..." : "Sélectionner une entreprise..."}
                </option>
                <For each={companiesQuery.data?.items ?? []}>
                  {(company) => (
                    <option value={company.id}>
                      {company.name} ({company.country})
                    </option>
                  )}
                </For>
              </select>
            </div>

            <div class="grid gap-3 sm:grid-cols-2">
              <div class="flex flex-col gap-1.5">
                <label for="deal-stage" class="text-xs font-medium text-text">
                  {isEn() ? "Initial stage" : "Étape initiale"}
                </label>
                <select
                  id="deal-stage"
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
                placeholder={isEn() ? "e.g. A. Koné" : "ex. A. Koné"}
                value={ownerName()}
                onInput={(e) => setOwnerName(e.currentTarget.value)}
              />
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="deal-notes" class="text-xs font-medium text-text">
                {isEn() ? "Analysis notes" : "Notes d'analyse"}
              </label>
              <textarea
                id="deal-notes"
                rows={3}
                value={notes()}
                onInput={(e) => setNotes(e.currentTarget.value)}
                placeholder={
                  isEn()
                    ? "Entry thesis, next steps, or diligence items..."
                    : "Thèse d'entrée, prochaines étapes ou points à vérifier..."
                }
                class="w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-text focus:border-accent focus:outline-none"
              />
            </div>

            <div class="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => props.onClose()}>
                {isEn() ? "Cancel" : "Annuler"}
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending
                  ? isEn()
                    ? "Adding..."
                    : "Ajout..."
                  : isEn()
                    ? "Add to pipeline"
                    : "Ajouter au pipeline"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Show>
  );
}
