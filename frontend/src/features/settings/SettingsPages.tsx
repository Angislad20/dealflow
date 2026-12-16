import { For } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Card } from "../../components/ui";
import { t } from "../../i18n/translations";
import {
  DISPLAY_CURRENCIES,
  FX_RATES_PER_USD,
  displayCurrency,
  locale,
  setDisplayCurrency,
  setLocale,
  type Locale,
} from "../../stores/preferences";
import { setTheme, theme } from "../../stores/theme";

const LANGUAGES: { code: Locale; label: string }[] = [
  { code: "fr", label: "Français" },
  { code: "en", label: "English" },
];

export function DataSourcesPage() {
  return (
    <PageShell
      title={t("nav.dataSources")}
      description={
        locale() === "en"
          ? "Manage Excel/CSV imports, PDF reports, and authorized public registries."
          : "Gestion des imports Excel/CSV, rapports PDF et registres publics autorisés."
      }
    >
      <Card title={locale() === "en" ? "Connected Sources" : "Sources connectées"}>
        <p class="text-sm text-text-muted">
          {locale() === "en"
            ? "Every imported record retains its provenance, reference date, and validation status."
            : "Chaque donnée importée conserve sa provenance, sa date et son statut de validation."}
        </p>
      </Card>
    </PageShell>
  );
}

export function PreferencesPage() {
  return (
    <PageShell title={t("prefs.title")} description={t("prefs.subtitle")}>
      <div class="grid gap-6 lg:grid-cols-2">
        <Card title={t("prefs.languageTitle")} subtitle={t("prefs.languageSubtitle")}>
          <div class="flex gap-2.5">
            <For each={LANGUAGES}>
              {(item) => (
                <button
                  type="button"
                  onClick={() => setLocale(item.code)}
                  class={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                    locale() === item.code
                      ? "border-accent bg-accent/15 text-text"
                      : "border-border-strong bg-surface text-text-muted hover:text-text"
                  }`}
                >
                  {item.label}
                </button>
              )}
            </For>
          </div>
        </Card>

        <Card title={t("prefs.themeTitle")} subtitle={t("prefs.themeSubtitle")}>
          <div class="flex gap-2.5">
            <button
              type="button"
              onClick={() => setTheme("light")}
              class={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                theme() === "light"
                  ? "border-accent bg-accent/15 text-text"
                  : "border-border-strong bg-surface text-text-muted hover:text-text"
              }`}
            >
              {t("theme.light")}
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              class={`cursor-pointer rounded-sm border px-4 py-2 text-sm font-medium transition-colors ${
                theme() === "dark"
                  ? "border-accent bg-accent/15 text-text"
                  : "border-border-strong bg-surface text-text-muted hover:text-text"
              }`}
            >
              {t("theme.dark")}
            </button>
          </div>
        </Card>

        <Card
          title={t("prefs.currencyTitle")}
          subtitle={t("prefs.currencySubtitle")}
          class="lg:col-span-2"
        >
          <div class="space-y-4">
            <div class="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              <For each={DISPLAY_CURRENCIES}>
                {(curr) => (
                  <button
                    type="button"
                    onClick={() => setDisplayCurrency(curr.code)}
                    class={`cursor-pointer rounded-sm border px-3.5 py-2.5 text-left transition-colors ${
                      displayCurrency() === curr.code
                        ? "border-accent bg-accent/15 text-text"
                        : "border-border-strong bg-surface text-text-muted hover:text-text"
                    }`}
                  >
                    <span class="block text-sm font-semibold">{curr.code}</span>
                    <span class="mt-0.5 block text-xs opacity-80">{curr.label}</span>
                  </button>
                )}
              </For>
            </div>

            <div class="border-t border-border pt-3">
              <p class="mb-2 text-xs font-medium text-text-muted">{t("prefs.ratesTitle")}</p>
              <dl class="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                <For each={DISPLAY_CURRENCIES}>
                  {(curr) => (
                    <div class="rounded-sm border border-border bg-bg/60 px-3 py-2">
                      <dt class="text-text-muted">1 USD → {curr.code}</dt>
                      <dd class="mt-0.5 font-semibold text-text tabular-nums">
                        {FX_RATES_PER_USD[curr.code]} {curr.code}
                      </dd>
                    </div>
                  )}
                </For>
              </dl>
            </div>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
