import { useMutation, useQueryClient } from "@tanstack/solid-query";
import { X } from "lucide-solid";
import { For, Show, createEffect, createSignal } from "solid-js";

import { Badge, Button, Input } from "../../components/ui";
import type { Sector } from "../../services/companies";
import {
  COUNTRY_OPTIONS,
  SECTOR_OPTIONS,
  formatCountry,
  formatSector,
} from "../../services/format";
import {
  createThesis,
  updateThesis,
  type InvestmentThesis,
  type ThesisPayload,
} from "../../services/screenings";
import { locale } from "../../stores/preferences";

export interface ThesisFormModalProps {
  open: boolean;
  editing: InvestmentThesis | null;
  onClose: () => void;
}

export function ThesisFormModal(props: ThesisFormModalProps) {
  const queryClient = useQueryClient();
  const isEn = () => locale() === "en";

  const [name, setName] = createSignal("");
  const [description, setDescription] = createSignal("");
  const [countries, setCountries] = createSignal<string[]>(["CI", "SN", "GH"]);
  const [sectors, setSectors] = createSignal<Sector[]>([]);
  const [minRevenue, setMinRevenue] = createSignal("");
  const [minEbitdaMargin, setMinEbitdaMargin] = createSignal("15");
  const [minRevenueGrowth, setMinRevenueGrowth] = createSignal("10");
  const [maxDebtToEbitda, setMaxDebtToEbitda] = createSignal("3.5");
  const [minEmployees, setMinEmployees] = createSignal("");
  const [minYearsOperating, setMinYearsOperating] = createSignal("");
  const [weightFinancial, setWeightFinancial] = createSignal("35");
  const [weightOperational, setWeightOperational] = createSignal("20");
  const [weightStrategic, setWeightStrategic] = createSignal("30");
  const [weightRisk, setWeightRisk] = createSignal("15");
  const [error, setError] = createSignal<string | null>(null);

  createEffect(() => {
    if (!props.open) return;
    const item = props.editing;
    setError(null);
    if (item) {
      setName(item.name);
      setDescription(item.description ?? "");
      setCountries([...item.target_countries]);
      setSectors([...item.target_sectors]);
      setMinRevenue(item.min_revenue ?? "");
      setMinEbitdaMargin(item.min_ebitda_margin ?? "");
      setMinRevenueGrowth(item.min_revenue_growth ?? "");
      setMaxDebtToEbitda(item.max_debt_to_ebitda ?? "");
      setMinEmployees(item.min_employees !== null ? String(item.min_employees) : "");
      setMinYearsOperating(
        item.min_years_operating !== null ? String(item.min_years_operating) : "",
      );
      setWeightFinancial(String(item.weight_financial));
      setWeightOperational(String(item.weight_operational));
      setWeightStrategic(String(item.weight_strategic));
      setWeightRisk(String(item.weight_risk));
    } else {
      setName("");
      setDescription("");
      setCountries(["CI", "SN", "GH"]);
      setSectors([]);
      setMinRevenue("10000000");
      setMinEbitdaMargin("15");
      setMinRevenueGrowth("10");
      setMaxDebtToEbitda("3.5");
      setMinEmployees("50");
      setMinYearsOperating("5");
      setWeightFinancial("35");
      setWeightOperational("20");
      setWeightStrategic("30");
      setWeightRisk("15");
    }
  });

  const weightTotal = () =>
    (Number(weightFinancial()) || 0) +
    (Number(weightOperational()) || 0) +
    (Number(weightStrategic()) || 0) +
    (Number(weightRisk()) || 0);

  const mutation = useMutation(() => ({
    mutationFn: (payload: ThesisPayload) => {
      const target = props.editing;
      return target ? updateThesis(target.id, payload) : createThesis(payload);
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["theses"] });
      props.onClose();
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  }));

  function toggleCountry(code: string) {
    setCountries((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code],
    );
  }

  function toggleSector(value: Sector) {
    setSectors((prev) =>
      prev.includes(value) ? prev.filter((item) => item !== value) : [...prev, value],
    );
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    setError(null);

    if (!name().trim()) {
      setError(isEn() ? "Thesis name is required." : "Le nom de la thèse est obligatoire.");
      return;
    }
    if (weightTotal() !== 100) {
      setError(
        isEn()
          ? `Scoring weights must sum to 100% (currently ${weightTotal()}%).`
          : `La somme des pondérations doit être égale à 100 % (actuel : ${weightTotal()} %).`,
      );
      return;
    }

    mutation.mutate({
      name: name().trim(),
      description: description().trim() || null,
      target_countries: countries(),
      target_sectors: sectors(),
      min_revenue: minRevenue().trim() || null,
      min_ebitda_margin: minEbitdaMargin().trim() || null,
      min_revenue_growth: minRevenueGrowth().trim() || null,
      max_debt_to_ebitda: maxDebtToEbitda().trim() || null,
      min_employees: minEmployees().trim() ? Number(minEmployees()) : null,
      min_years_operating: minYearsOperating().trim() ? Number(minYearsOperating()) : null,
      weight_financial: Number(weightFinancial()) || 0,
      weight_operational: Number(weightOperational()) || 0,
      weight_strategic: Number(weightStrategic()) || 0,
      weight_risk: Number(weightRisk()) || 0,
    });
  }

  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="thesis-modal-title"
          class="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-sm border border-border bg-surface shadow-xl"
        >
          <div class="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h3 id="thesis-modal-title" class="text-sm font-semibold text-text">
              {props.editing
                ? isEn()
                  ? "Edit investment thesis"
                  : "Modifier la thèse d'investissement"
                : isEn()
                  ? "New investment thesis"
                  : "Nouvelle thèse d'investissement"}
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

          <form onSubmit={handleSubmit} class="space-y-5 p-5">
            <Show when={error()}>
              <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {error()}
              </div>
            </Show>

            <Input
              label={isEn() ? "Thesis name *" : "Nom de la thèse *"}
              placeholder={
                isEn()
                  ? "e.g. West Africa Mid-Market Growth"
                  : "ex. Croissance Mid-Market Afrique de l'Ouest"
              }
              value={name()}
              onInput={(e) => setName(e.currentTarget.value)}
              required
            />

            <div class="flex flex-col gap-1.5">
              <label for="thesis-desc" class="text-xs font-medium text-text">
                Description
              </label>
              <textarea
                id="thesis-desc"
                rows={2}
                value={description()}
                onInput={(e) => setDescription(e.currentTarget.value)}
                placeholder={
                  isEn()
                    ? "Investment strategy, target ticket size, and horizon..."
                    : "Stratégie d'investissement, ticket cible et horizon..."
                }
                class="w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-text focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <p class="mb-2 text-xs font-medium text-text">
                {isEn() ? "Geographic scope" : "Périmètre géographique"}
              </p>
              <div class="flex flex-wrap gap-2">
                <For each={COUNTRY_OPTIONS}>
                  {(item) => {
                    const active = () => countries().includes(item.code);
                    return (
                      <button
                        type="button"
                        onClick={() => toggleCountry(item.code)}
                        class={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active()
                            ? "border-accent bg-accent/15 text-text"
                            : "border-border-strong bg-surface text-text-muted hover:text-text"
                        }`}
                      >
                        {formatCountry(item.code)} ({item.code})
                      </button>
                    );
                  }}
                </For>
              </div>
            </div>

            <div>
              <p class="mb-2 text-xs font-medium text-text">
                {isEn()
                  ? "Priority sectors (leave empty for all sectors)"
                  : "Secteurs prioritaires (laisser vide pour tous les secteurs)"}
              </p>
              <div class="flex flex-wrap gap-2">
                <For each={SECTOR_OPTIONS}>
                  {(item) => {
                    const active = () => sectors().includes(item.value);
                    return (
                      <button
                        type="button"
                        onClick={() => toggleSector(item.value)}
                        class={`cursor-pointer rounded-sm border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active()
                            ? "border-accent bg-accent/15 text-text"
                            : "border-border-strong bg-surface text-text-muted hover:text-text"
                        }`}
                      >
                        {formatSector(item.value)}
                      </button>
                    );
                  }}
                </For>
              </div>
            </div>

            <div class="border-t border-border pt-4">
              <p class="mb-3 text-xs font-semibold tracking-wider text-text-muted uppercase">
                {isEn()
                  ? "Financial & operational criteria"
                  : "Critères financiers & opérationnels"}
              </p>
              <div class="grid gap-3 sm:grid-cols-3">
                <Input
                  label={isEn() ? "Min revenue (USD)" : "CA minimal (USD)"}
                  type="number"
                  step="any"
                  value={minRevenue()}
                  onInput={(e) => setMinRevenue(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Min EBITDA margin (%)" : "Marge EBITDA min (%)"}
                  type="number"
                  step="any"
                  value={minEbitdaMargin()}
                  onInput={(e) => setMinEbitdaMargin(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Min revenue growth (%)" : "Croissance CA min (%)"}
                  type="number"
                  step="any"
                  value={minRevenueGrowth()}
                  onInput={(e) => setMinRevenueGrowth(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Max Debt / EBITDA (x)" : "Dette / EBITDA max (x)"}
                  type="number"
                  step="any"
                  value={maxDebtToEbitda()}
                  onInput={(e) => setMaxDebtToEbitda(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Min employees" : "Effectif minimal"}
                  type="number"
                  value={minEmployees()}
                  onInput={(e) => setMinEmployees(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Min years operating" : "Ancienneté min (ans)"}
                  type="number"
                  value={minYearsOperating()}
                  onInput={(e) => setMinYearsOperating(e.currentTarget.value)}
                />
              </div>
            </div>

            <div class="border-t border-border pt-4">
              <div class="mb-3 flex items-center justify-between">
                <p class="text-xs font-semibold tracking-wider text-text-muted uppercase">
                  {isEn() ? "Scoring pillar weights" : "Pondérations du scoring"}
                </p>
                <Badge variant={weightTotal() === 100 ? "success" : "danger"}>
                  Total : {weightTotal()} %
                </Badge>
              </div>
              <div class="grid gap-3 sm:grid-cols-4">
                <Input
                  label={isEn() ? "Financial (%)" : "Financier (%)"}
                  type="number"
                  min="0"
                  max="100"
                  value={weightFinancial()}
                  onInput={(e) => setWeightFinancial(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Operational (%)" : "Opérationnel (%)"}
                  type="number"
                  min="0"
                  max="100"
                  value={weightOperational()}
                  onInput={(e) => setWeightOperational(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Strategic (%)" : "Stratégique (%)"}
                  type="number"
                  min="0"
                  max="100"
                  value={weightStrategic()}
                  onInput={(e) => setWeightStrategic(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Risk (%)" : "Risque (%)"}
                  type="number"
                  min="0"
                  max="100"
                  value={weightRisk()}
                  onInput={(e) => setWeightRisk(e.currentTarget.value)}
                />
              </div>
            </div>

            <div class="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={() => props.onClose()}>
                {isEn() ? "Cancel" : "Annuler"}
              </Button>
              <Button type="submit" disabled={mutation.isPending || weightTotal() !== 100}>
                {mutation.isPending
                  ? isEn()
                    ? "Saving..."
                    : "Enregistrement..."
                  : props.editing
                    ? isEn()
                      ? "Save"
                      : "Enregistrer"
                    : isEn()
                      ? "Create thesis"
                      : "Créer la thèse"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Show>
  );
}
