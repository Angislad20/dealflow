import { A, useParams } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { Plus, Search, Upload } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, type BadgeVariant } from "../../components/ui";
import { listCompanies, type Sector, type ValidationStatus } from "../../services/companies";
import {
  COUNTRY_OPTIONS,
  SECTOR_LABELS,
  SECTOR_OPTIONS,
  formatCountry,
  formatMoney,
  formatPercent,
} from "../../services/format";
import { CreateCompanyModal } from "./CreateCompanyModal";
import { ImportCsvModal } from "./ImportCsvModal";

const VALIDATION_LABELS: Record<ValidationStatus, string> = {
  verified: "Vérifiée",
  pending: "En attente",
  flagged: "À vérifier",
};

function validationBadgeVariant(status: ValidationStatus): BadgeVariant {
  if (status === "verified") return "success";
  if (status === "flagged") return "warning";
  return "neutral";
}

export function CompaniesPage() {
  const [search, setSearch] = createSignal("");
  const [country, setCountry] = createSignal("");
  const [sector, setSector] = createSignal<Sector | "">("");
  const [createOpen, setCreateOpen] = createSignal(false);
  const [importOpen, setImportOpen] = createSignal(false);

  const companiesQuery = useQuery(() => ({
    queryKey: ["companies", country(), sector(), search()],
    queryFn: () =>
      listCompanies({
        country: country() || undefined,
        sector: sector() || undefined,
        search: search() || undefined,
        limit: 100,
      }),
  }));

  return (
    <PageShell
      title="Univers d'entreprises"
      description="Registre centralisé des entreprises suivies, historiques financiers, imports et provenance des données."
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <Upload size={14} />
            Importer CSV
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} />
            Ajouter une entreprise
          </Button>
        </>
      }
    >
      <Card padded={false}>
        <div class="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
          <div class="flex flex-1 flex-wrap items-center gap-2.5">
            <div class="relative min-w-56 flex-1 md:max-w-xs">
              <Search
                size={14}
                class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted"
              />
              <input
                type="search"
                value={search()}
                onInput={(e) => setSearch(e.currentTarget.value)}
                placeholder="Rechercher une entreprise..."
                aria-label="Rechercher une entreprise"
                class="h-9 w-full rounded-sm border border-border-strong bg-surface pr-3 pl-8 text-sm text-text placeholder:text-text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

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
          </div>

          <div class="text-xs text-text-muted tabular-nums">
            <Show when={companiesQuery.data}>
              {(data) => <span>{data().total} entreprise(s)</span>}
            </Show>
          </div>
        </div>

        <Show when={companiesQuery.isPending}>
          <div class="p-8 text-center text-sm text-text-muted">Chargement des entreprises...</div>
        </Show>

        <Show when={companiesQuery.isError}>
          <div class="p-8 text-center text-sm text-danger">
            Impossible de charger les entreprises : {companiesQuery.error?.message}
          </div>
        </Show>

        <Show when={companiesQuery.isSuccess && companiesQuery.data}>
          {(data) => (
            <Show
              when={data().items.length > 0}
              fallback={
                <div class="p-8 text-center text-sm text-text-muted">
                  Aucune entreprise ne correspond aux filtres sélectionnés. Ajoutez une entreprise
                  ou importez un fichier CSV.
                </div>
              }
            >
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                      <th class="px-4 py-3">Entreprise</th>
                      <th class="px-4 py-3">Pays</th>
                      <th class="px-4 py-3">Secteur</th>
                      <th class="px-4 py-3 text-right">Chiffre d'affaires</th>
                      <th class="px-4 py-3 text-right">EBITDA</th>
                      <th class="px-4 py-3 text-right">Marge</th>
                      <th class="px-4 py-3">Statut</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border">
                    <For each={data().items}>
                      {(company) => (
                        <tr class="transition-colors hover:bg-surface-subtle/50">
                          <td class="px-4 py-3">
                            <div class="flex items-center gap-2">
                              <A
                                href={`/companies/${company.id}`}
                                class="font-medium text-text hover:text-accent hover:underline"
                              >
                                {company.name}
                              </A>
                              <Show when={company.is_synthetic}>
                                <Badge variant="accent">Démo</Badge>
                              </Show>
                            </div>
                            <Show when={company.city}>
                              <p class="mt-0.5 text-xs text-text-muted">{company.city}</p>
                            </Show>
                          </td>
                          <td class="px-4 py-3 text-text">{formatCountry(company.country)}</td>
                          <td class="px-4 py-3 text-text-muted">{SECTOR_LABELS[company.sector]}</td>
                          <td class="px-4 py-3 text-right font-medium text-text tabular-nums">
                            {formatMoney(company.latest_revenue, company.currency)}
                          </td>
                          <td class="px-4 py-3 text-right text-text tabular-nums">
                            {formatMoney(company.latest_ebitda, company.currency)}
                          </td>
                          <td class="px-4 py-3 text-right text-text tabular-nums">
                            {formatPercent(company.ebitda_margin)}
                          </td>
                          <td class="px-4 py-3">
                            <Badge variant={validationBadgeVariant(company.validation_status)}>
                              {VALIDATION_LABELS[company.validation_status]}
                            </Badge>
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

      <CreateCompanyModal open={createOpen()} onClose={() => setCreateOpen(false)} />
      <ImportCsvModal open={importOpen()} onClose={() => setImportOpen(false)} />
    </PageShell>
  );
}

export function CompanyDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <PageShell
      title={`Entreprise #${params.id}`}
      description="Synthèse, données financières, documents, analyse IA et historique de screening."
      actions={<Badge variant="neutral">Réf. {params.id}</Badge>}
    >
      <Card title="Fiche entreprise">
        <p class="text-sm text-text-muted">Chargement de la fiche détaillée...</p>
      </Card>
    </PageShell>
  );
}
