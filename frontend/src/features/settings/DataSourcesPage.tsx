import { useQuery } from "@tanstack/solid-query";
import { Search } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";
import { t } from "../../i18n/translations";
import type { DataSourceType } from "../../services/companies";
import { listDataSources } from "../../services/dataSources";
import { locale } from "../../stores/preferences";

const SOURCE_LABELS_FR: Record<DataSourceType, string> = {
  manual: "Saisie manuelle",
  csv_import: "Import CSV",
  excel_import: "Import Excel",
  pdf_extraction: "Document PDF",
  public_api: "API publique",
  public_registry: "Registre public",
  synthetic: "Jeu de démonstration",
};

const SOURCE_LABELS_EN: Record<DataSourceType, string> = {
  manual: "Manual entry",
  csv_import: "CSV import",
  excel_import: "Excel import",
  pdf_extraction: "PDF document",
  public_api: "Public API",
  public_registry: "Public registry",
  synthetic: "Demo dataset",
};

const SOURCE_TYPES: DataSourceType[] = [
  "excel_import",
  "csv_import",
  "pdf_extraction",
  "manual",
  "synthetic",
  "public_api",
  "public_registry",
];

export function DataSourcesPage() {
  const isEn = () => locale() === "en";
  const [sourceType, setSourceType] = createSignal<DataSourceType | "">("");
  const [search, setSearch] = createSignal("");

  const sourcesQuery = useQuery(() => ({
    queryKey: ["data-sources", sourceType(), search()],
    queryFn: () =>
      listDataSources({
        source_type: sourceType() || undefined,
        search: search() || undefined,
      }),
  }));

  function typeLabel(type: DataSourceType): string {
    return isEn() ? SOURCE_LABELS_EN[type] : SOURCE_LABELS_FR[type];
  }

  return (
    <PageShell
      title={t("nav.dataSources")}
      description={
        isEn()
          ? "Traceability registry of all Excel/CSV files, PDF reports, manual entries, and datasets feeding DEALFLOW."
          : "Registre de traçabilité des fichiers Excel/CSV, rapports PDF, saisies manuelles et jeux de données alimentant DEALFLOW."
      }
    >
      <Card padded={false}>
        <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4">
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
                placeholder={isEn() ? "Search a source..." : "Rechercher une source..."}
                aria-label={isEn() ? "Search a source" : "Rechercher une source"}
                class="h-9 w-full rounded-sm border border-border-strong bg-surface pr-3 pl-8 text-sm text-text placeholder:text-text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <select
              aria-label={isEn() ? "Source type" : "Type de source"}
              value={sourceType()}
              onChange={(e) => setSourceType(e.currentTarget.value as DataSourceType | "")}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">{isEn() ? "All source types" : "Tous les types"}</option>
              <For each={SOURCE_TYPES}>
                {(item) => <option value={item}>{typeLabel(item)}</option>}
              </For>
            </select>
          </div>

          <Show when={sourcesQuery.data}>
            {(items) => (
              <span class="text-xs text-text-muted tabular-nums">
                {items().length} {isEn() ? "source(s)" : "source(s)"}
              </span>
            )}
          </Show>
        </div>

        <Show when={sourcesQuery.isPending}>
          <div class="p-8 text-center text-sm text-text-muted">{t("common.loading")}</div>
        </Show>

        <Show when={sourcesQuery.isError}>
          <div class="p-8 text-center text-sm text-danger">{sourcesQuery.error?.message}</div>
        </Show>

        <Show when={sourcesQuery.isSuccess && sourcesQuery.data}>
          {(items) => (
            <Show
              when={items().length > 0}
              fallback={
                <div class="p-8 text-center text-sm text-text-muted">
                  {isEn()
                    ? "No data sources match the current filters."
                    : "Aucune source ne correspond aux filtres sélectionnés."}
                </div>
              }
            >
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                      <th class="px-4 py-3">Source</th>
                      <th class="px-4 py-3">Type</th>
                      <th class="px-4 py-3 text-right">{isEn() ? "Companies" : "Entreprises"}</th>
                      <th class="px-4 py-3 text-right">{isEn() ? "Financials" : "Exercices"}</th>
                      <th class="px-4 py-3 text-right">PDF</th>
                      <th class="px-4 py-3">{isEn() ? "Validation" : "Validation"}</th>
                      <th class="px-4 py-3 text-right">
                        {isEn() ? "Last updated" : "Dernière maj"}
                      </th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-border">
                    <For each={items()}>
                      {(src) => (
                        <tr class="hover:bg-surface-subtle/50">
                          <td class="px-4 py-3 font-medium text-text">{src.source_name}</td>
                          <td class="px-4 py-3">
                            <Badge variant={src.source_type === "synthetic" ? "accent" : "neutral"}>
                              {typeLabel(src.source_type)}
                            </Badge>
                          </td>
                          <td class="px-4 py-3 text-right tabular-nums">{src.companies_count}</td>
                          <td class="px-4 py-3 text-right tabular-nums">
                            {src.financial_records_count}
                          </td>
                          <td class="px-4 py-3 text-right tabular-nums">{src.documents_count}</td>
                          <td class="px-4 py-3">
                            <div class="flex flex-wrap gap-1">
                              <Show when={src.verified_count > 0}>
                                <Badge variant="success">{src.verified_count} ✓</Badge>
                              </Show>
                              <Show when={src.pending_count > 0}>
                                <Badge variant="neutral">{src.pending_count} ⋯</Badge>
                              </Show>
                              <Show when={src.flagged_count > 0}>
                                <Badge variant="warning">{src.flagged_count} !</Badge>
                              </Show>
                            </div>
                          </td>
                          <td class="px-4 py-3 text-right text-xs text-text-muted tabular-nums">
                            {new Date(src.last_updated).toLocaleDateString(
                              isEn() ? "en-US" : "fr-FR",
                            )}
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
    </PageShell>
  );
}
