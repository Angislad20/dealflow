import { useMutation, useQueryClient } from "@tanstack/solid-query";
import { X } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { Button, Input } from "../../components/ui";
import { createCompany, type CompanyCreatePayload, type Sector } from "../../services/companies";
import {
  COUNTRY_OPTIONS,
  SECTOR_OPTIONS,
  formatCountry,
  formatSector,
} from "../../services/format";
import { locale } from "../../stores/preferences";

export interface CreateCompanyModalProps {
  open: boolean;
  onClose: () => void;
}

export function CreateCompanyModal(props: CreateCompanyModalProps) {
  const queryClient = useQueryClient();
  const isEn = () => locale() === "en";

  const [name, setName] = createSignal("");
  const [country, setCountry] = createSignal("CI");
  const [sector, setSector] = createSignal<Sector>("agro_industry");
  const [city, setCity] = createSignal("");
  const [currency, setCurrency] = createSignal("USD");
  const [employeeCount, setEmployeeCount] = createSignal("");
  const [description, setDescription] = createSignal("");
  const [fiscalYear, setFiscalYear] = createSignal("2025");
  const [revenue, setRevenue] = createSignal("");
  const [ebitda, setEbitda] = createSignal("");
  const [error, setError] = createSignal<string | null>(null);

  const mutation = useMutation(() => ({
    mutationFn: (payload: CompanyCreatePayload) => createCompany(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["companies"] });
      resetForm();
      props.onClose();
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  }));

  function resetForm() {
    setName("");
    setCity("");
    setEmployeeCount("");
    setDescription("");
    setRevenue("");
    setEbitda("");
    setError(null);
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError(null);

    if (!name().trim()) {
      setError(isEn() ? "Company name is required." : "La raison sociale est obligatoire.");
      return;
    }

    const hasFinancials = revenue().trim() !== "" || ebitda().trim() !== "";
    const parsedYear = Number(fiscalYear());

    const payload: CompanyCreatePayload = {
      name: name().trim(),
      country: country(),
      sector: sector(),
      city: city().trim() || null,
      currency: currency().trim().toUpperCase() || "USD",
      employee_count: employeeCount().trim() ? Number(employeeCount()) : null,
      description: description().trim() || null,
      financial_records:
        hasFinancials && !Number.isNaN(parsedYear)
          ? [
              {
                fiscal_year: parsedYear,
                currency: currency().trim().toUpperCase() || "USD",
                revenue: revenue().trim() || null,
                ebitda: ebitda().trim() || null,
              },
            ]
          : [],
    };

    mutation.mutate(payload);
  }

  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-company-title"
          class="w-full max-w-lg rounded-sm border border-border bg-surface shadow-xl"
        >
          <div class="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h3 id="create-company-title" class="text-sm font-semibold text-text">
              {isEn() ? "Add company" : "Ajouter une entreprise"}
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

            <Input
              label={isEn() ? "Company name *" : "Raison sociale *"}
              placeholder={
                isEn() ? "e.g. Ivoire Cacao Processing SA" : "ex. Ivoire Cacao Processing SA"
              }
              value={name()}
              onInput={(e) => setName(e.currentTarget.value)}
              required
            />

            <div class="grid gap-3 sm:grid-cols-2">
              <div class="flex flex-col gap-1.5">
                <label for="company-country" class="text-xs font-medium text-text">
                  {isEn() ? "Country *" : "Pays *"}
                </label>
                <select
                  id="company-country"
                  value={country()}
                  onChange={(e) => setCountry(e.currentTarget.value)}
                  class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
                >
                  <For each={COUNTRY_OPTIONS}>
                    {(item) => (
                      <option value={item.code}>
                        {formatCountry(item.code)} ({item.code})
                      </option>
                    )}
                  </For>
                </select>
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="company-sector" class="text-xs font-medium text-text">
                  {isEn() ? "Sector *" : "Secteur *"}
                </label>
                <select
                  id="company-sector"
                  value={sector()}
                  onChange={(e) => setSector(e.currentTarget.value as Sector)}
                  class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
                >
                  <For each={SECTOR_OPTIONS}>
                    {(item) => <option value={item.value}>{formatSector(item.value)}</option>}
                  </For>
                </select>
              </div>
            </div>

            <div class="grid gap-3 sm:grid-cols-3">
              <Input
                label={isEn() ? "City" : "Ville"}
                placeholder="Abidjan"
                value={city()}
                onInput={(e) => setCity(e.currentTarget.value)}
              />
              <Input
                label={isEn() ? "Currency" : "Devise"}
                placeholder="USD"
                maxLength={3}
                value={currency()}
                onInput={(e) => setCurrency(e.currentTarget.value)}
              />
              <Input
                label={isEn() ? "Employees" : "Effectif"}
                type="number"
                min="0"
                placeholder="150"
                value={employeeCount()}
                onInput={(e) => setEmployeeCount(e.currentTarget.value)}
              />
            </div>

            <div class="border-t border-border pt-3">
              <p class="mb-2 text-xs font-medium text-text-muted">
                {isEn()
                  ? "Initial financial figures (optional)"
                  : "Données financières initiales (optionnel)"}
              </p>
              <div class="grid gap-3 sm:grid-cols-3">
                <Input
                  label={isEn() ? "Fiscal year" : "Exercice"}
                  type="number"
                  value={fiscalYear()}
                  onInput={(e) => setFiscalYear(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Revenue" : "Chiffre d'affaires"}
                  type="number"
                  step="any"
                  placeholder="15000000"
                  value={revenue()}
                  onInput={(e) => setRevenue(e.currentTarget.value)}
                />
                <Input
                  label="EBITDA"
                  type="number"
                  step="any"
                  placeholder="3200000"
                  value={ebitda()}
                  onInput={(e) => setEbitda(e.currentTarget.value)}
                />
              </div>
            </div>

            <div class="flex flex-col gap-1.5">
              <label for="company-description" class="text-xs font-medium text-text">
                Description
              </label>
              <textarea
                id="company-description"
                rows={2}
                value={description()}
                onInput={(e) => setDescription(e.currentTarget.value)}
                placeholder={
                  isEn()
                    ? "Core business, target markets, and positioning..."
                    : "Activité principale, marchés adressés et positionnement..."
                }
                class="w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-text placeholder:text-text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div class="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => props.onClose()}>
                {isEn() ? "Cancel" : "Annuler"}
              </Button>
              <Button type="submit" disabled={mutation.isPending}>
                {mutation.isPending
                  ? isEn()
                    ? "Saving..."
                    : "Enregistrement..."
                  : isEn()
                    ? "Create company"
                    : "Créer l'entreprise"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Show>
  );
}
