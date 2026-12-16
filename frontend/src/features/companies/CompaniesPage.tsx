import { A } from "@solidjs/router";
import { useQuery } from "@tanstack/solid-query";
import { Plus, Search, Upload } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, type BadgeVariant } from "../../components/ui";
import { t } from "../../i18n/translations";
import { listCompanies, type Sector, type ValidationStatus } from "../../services/companies";
import {
  COUNTRY_OPTIONS,
  SECTOR_OPTIONS,
  formatCountry,
  formatMoney,
  formatPercent,
  formatSector,
  formatValidationStatus,
} from "../../services/format";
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
          </div>

          <div class="text-xs text-text-muted tabular-nums">
            <Show when={companiesQuery.data}>
              {(data) => (
                <span>
                  {data().total} {t("common.companies")}
                </span>
              )}
            </Show>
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
                      <th class="px-4 py-3">{t("common.company")}</th>
                      <th class="px-4 py-3">{t("common.country")}</th>
                      <th class="px-4 py-3">{t("common.sector")}</th>
                      <th class="px-4 py-3 text-right">{t("common.revenue")}</th>
                      <th class="px-4 py-3 text-right">{t("common.ebitda")}</th>
                      <th class="px-4 py-3 text-right">{t("common.margin")}</th>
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
