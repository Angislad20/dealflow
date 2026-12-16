import { A } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { ArrowDown, ArrowUp, ArrowUpDown, Plus, RotateCcw, Search, Upload } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, type BadgeVariant } from "../../components/ui";
import { t } from "../../i18n/translations";
import {
  listCompanies,
  type CompanySortField,
  type Sector,
  type SortDirection,
  type ValidationStatus,
} from "../../services/companies";
import {
  COUNTRY_OPTIONS,
  SECTOR_OPTIONS,
  formatCountry,
  formatMoney,
  formatPercent,
  formatSector,
  formatValidationStatus,
} from "../../services/format";
import { DISPLAY_CURRENCIES, locale } from "../../stores/preferences";
import { CreateCompanyModal } from "./CreateCompanyModal";
import { ImportCsvModal } from "./ImportCsvModal";

function validationBadgeVariant(status: ValidationStatus): BadgeVariant {
  if (status === "verified") return "success";
  if (status === "flagged") return "warning";
  return "neutral";
}

export function CompaniesPage() {
  const [search, setSearch] = createSignal("");
  const [country, setCountry] = createSignal("");
  const [sector, setSector] = createSignal<Sector | "">("");
  const [currency, setCurrency] = createSignal("");
  const [validationStatus, setValidationStatus] = createSignal<ValidationStatus | "">("");
  const [minMargin, setMinMargin] = createSignal("");
  const [incompleteOnly, setIncompleteOnly] = createSignal(false);
  const [sortBy, setSortBy] = createSignal<CompanySortField>("name");
  const [sortDir, setSortDir] = createSignal<SortDirection>("asc");
  const [createOpen, setCreateOpen] = createSignal(false);
  const [importOpen, setImportOpen] = createSignal(false);

  const hasActiveFilters = () =>
    Boolean(
      search().trim() ||
      country() ||
      sector() ||
      currency() ||
      validationStatus() ||
      minMargin() ||
      incompleteOnly(),
    );

  function resetFilters() {
    setSearch("");
    setCountry("");
    setSector("");
    setCurrency("");
    setValidationStatus("");
    setMinMargin("");
    setIncompleteOnly(false);
  }

  function toggleSort(field: CompanySortField) {
    if (sortBy() === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(field);
      setSortDir(field === "name" || field === "country" ? "asc" : "desc");
    }
  }

  function SortIcon(props: { field: CompanySortField }) {
    return (
      <Show when={sortBy() === props.field} fallback={<ArrowUpDown size={12} class="opacity-40" />}>
        <Show when={sortDir() === "asc"} fallback={<ArrowDown size={12} class="text-accent" />}>
          <ArrowUp size={12} class="text-accent" />
        </Show>
      </Show>
    );
  }

  const companiesQuery = useQuery(() => ({
    queryKey: [
      "companies",
      country(),
      sector(),
      currency(),
      validationStatus(),
      search(),
      minMargin(),
      incompleteOnly(),
      sortBy(),
      sortDir(),
    ],
    queryFn: () =>
      listCompanies({
        country: country() || undefined,
        sector: sector() || undefined,
        currency: currency() || undefined,
        validation_status: validationStatus() || undefined,
        search: search() || undefined,
        min_ebitda_margin: minMargin() || undefined,
        incomplete_only: incompleteOnly() || undefined,
        sort_by: sortBy(),
        sort_dir: sortDir(),
        limit: 100,
      }),
  }));

  return (
    <PageShell
      title={t("comp.title")}
      description={t("comp.subtitle")}
      actions={
        <>
          <Button variant="secondary" size="sm" onClick={() => setImportOpen(true)}>
            <Upload size={14} />
            {t("comp.import")}
          </Button>
          <Button variant="primary" size="sm" onClick={() => setCreateOpen(true)}>
            <Plus size={14} />
            {t("comp.add")}
          </Button>
        </>
      }
    >
      <Card padded={false}>
        <div class="space-y-3 border-b border-border p-4">
          <div class="flex flex-wrap items-center gap-2.5">
            <div class="relative min-w-56 flex-1 md:max-w-xs">
              <Search
                size={14}
                class="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-text-muted"
              />
              <input
                type="search"
                value={search()}
                onInput={(e) => setSearch(e.currentTarget.value)}
                placeholder={t("comp.search")}
                aria-label={t("comp.search")}
                class="h-9 w-full rounded-sm border border-border-strong bg-surface pr-3 pl-8 text-sm text-text placeholder:text-text-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <select
              aria-label={t("common.country")}
              value={country()}
              onChange={(e) => setCountry(e.currentTarget.value)}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">{t("common.allCountries")}</option>
              <For each={COUNTRY_OPTIONS}>
                {(item) => (
                  <option value={item.code}>
                    {formatCountry(item.code)} ({item.code})
                  </option>
                )}
              </For>
            </select>

            <select
              aria-label={t("common.sector")}
              value={sector()}
              onChange={(e) => setSector(e.currentTarget.value as Sector | "")}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">{t("common.allSectors")}</option>
              <For each={SECTOR_OPTIONS}>
                {(item) => <option value={item.value}>{formatSector(item.value)}</option>}
              </For>
            </select>

            <select
              aria-label={t("common.status")}
              value={validationStatus()}
              onChange={(e) => setValidationStatus(e.currentTarget.value as ValidationStatus | "")}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">{locale() === "en" ? "All statuses" : "Tous les statuts"}</option>
              <option value="verified">{formatValidationStatus("verified")}</option>
              <option value="pending">{formatValidationStatus("pending")}</option>
              <option value="flagged">{formatValidationStatus("flagged")}</option>
            </select>

            <select
              aria-label={t("common.allCurrencies")}
              value={currency()}
              onChange={(e) => setCurrency(e.currentTarget.value)}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">{t("common.allCurrencies")}</option>
              <For each={DISPLAY_CURRENCIES}>
                {(curr) => <option value={curr.code}>{curr.code}</option>}
              </For>
            </select>

            <select
              aria-label="EBITDA margin"
              value={minMargin()}
              onChange={(e) => setMinMargin(e.currentTarget.value)}
              class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
            >
              <option value="">{locale() === "en" ? "Any margin" : "Toute marge"}</option>
              <option value="15">EBITDA &gt;= 15%</option>
              <option value="20">EBITDA &gt;= 20%</option>
              <option value="25">EBITDA &gt;= 25%</option>
            </select>
          </div>

          <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setIncompleteOnly((prev) => !prev)}
                class={`cursor-pointer rounded-sm border px-2.5 py-1 font-medium transition-colors ${
                  incompleteOnly()
                    ? "border-warning bg-warning-soft text-warning"
                    : "border-border-strong bg-surface text-text-muted hover:text-text"
                }`}
              >
                {locale() === "en"
                  ? "Incomplete financials only"
                  : "Données incomplètes uniquement"}
              </button>

              <Show when={hasActiveFilters()}>
                <button
                  type="button"
                  onClick={resetFilters}
                  class="inline-flex cursor-pointer items-center gap-1 rounded-sm px-2 py-1 font-medium text-text-muted hover:text-text"
                >
                  <RotateCcw size={12} />
                  {locale() === "en" ? "Reset" : "Réinitialiser"}
                </button>
              </Show>
            </div>

            <div class="text-text-muted tabular-nums">
              <Show when={companiesQuery.data}>
                {(data) => (
                  <span>
                    {data().total} {t("common.companies")}
                  </span>
                )}
              </Show>
            </div>
          </div>
        </div>

        <Show when={companiesQuery.isPending}>
          <div class="p-8 text-center text-sm text-text-muted">{t("common.loading")}</div>
        </Show>

        <Show when={companiesQuery.isError}>
          <div class="p-8 text-center text-sm text-danger">{companiesQuery.error?.message}</div>
        </Show>

        <Show when={companiesQuery.isSuccess && companiesQuery.data}>
          {(data) => (
            <Show
              when={data().items.length > 0}
              fallback={
                <div class="p-8 text-center text-sm text-text-muted">{t("comp.empty")}</div>
              }
            >
              <div class="overflow-x-auto">
                <table class="w-full border-collapse text-left text-sm">
                  <thead>
                    <tr class="border-b border-border bg-bg/60 text-xs font-semibold tracking-wider text-text-muted uppercase">
                      <th class="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSort("name")}
                          class="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-text"
                        >
                          {t("common.company")}
                          <SortIcon field="name" />
                        </button>
                      </th>
                      <th class="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSort("country")}
                          class="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-text"
                        >
                          {t("common.country")}
                          <SortIcon field="country" />
                        </button>
                      </th>
                      <th class="px-4 py-3">{t("common.sector")}</th>
                      <th class="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort("revenue")}
                          class="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-text"
                        >
                          {t("common.revenue")}
                          <SortIcon field="revenue" />
                        </button>
                      </th>
                      <th class="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort("ebitda")}
                          class="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-text"
                        >
                          {t("common.ebitda")}
                          <SortIcon field="ebitda" />
                        </button>
                      </th>
                      <th class="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => toggleSort("ebitda_margin")}
                          class="inline-flex cursor-pointer items-center gap-1 uppercase hover:text-text"
                        >
                          {t("common.margin")}
                          <SortIcon field="ebitda_margin" />
                        </button>
                      </th>
                      <th class="px-4 py-3">{t("common.status")}</th>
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
                                <Badge variant="accent">{t("common.demo")}</Badge>
                              </Show>
                            </div>
                            <Show when={company.city}>
                              <p class="mt-0.5 text-xs text-text-muted">{company.city}</p>
                            </Show>
                          </td>
                          <td class="px-4 py-3 text-text">{formatCountry(company.country)}</td>
                          <td class="px-4 py-3 text-text-muted">{formatSector(company.sector)}</td>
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
                              {formatValidationStatus(company.validation_status)}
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
