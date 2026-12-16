import { useLocation } from "@solidjs/router";
import { Menu, Moon, Sun } from "lucide-solid";
import { Show } from "solid-js";

import { t } from "../../i18n/translations";
import { displayCurrency, locale, setLocale } from "../../stores/preferences";
import { theme, toggleTheme } from "../../stores/theme";
import { getRouteTitle } from "./navItems";

export interface HeaderProps {
  onMenuOpen: () => void;
}

export function Header(props: HeaderProps) {
  const location = useLocation();
  const title = () => getRouteTitle(location.pathname);

  return (
    <header class="flex h-14 shrink-0 items-center justify-between border-b border-border bg-surface px-4 lg:px-6">
      <div class="flex items-center gap-3">
        <button
          type="button"
          onClick={() => props.onMenuOpen()}
          class="rounded-sm p-1.5 text-text-muted hover:bg-surface-subtle hover:text-text lg:hidden"
          aria-label={t("nav.openMenu")}
        >
          <Menu size={18} />
        </button>
        <h1 class="text-sm font-semibold tracking-tight text-text">{title()}</h1>
      </div>

      <div class="flex items-center gap-2">
        <span class="hidden rounded-sm border border-border bg-bg/60 px-2 py-1 text-[11px] font-medium text-text-muted sm:inline-block">
          {displayCurrency()}
        </span>
        <button
          type="button"
          onClick={() => setLocale(locale() === "fr" ? "en" : "fr")}
          class="inline-flex h-8 cursor-pointer items-center justify-center rounded-sm border border-border px-2 text-xs font-medium text-text-muted transition-colors hover:bg-surface-subtle hover:text-text"
          aria-label="Toggle language"
        >
          {locale().toUpperCase()}
        </button>
        <button
          type="button"
          onClick={() => toggleTheme()}
          class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border text-text-muted transition-colors hover:bg-surface-subtle hover:text-text"
          aria-label={theme() === "light" ? t("theme.toDark") : t("theme.toLight")}
          title={theme() === "light" ? t("theme.dark") : t("theme.light")}
        >
          <Show when={theme() === "light"} fallback={<Sun size={15} />}>
            <Moon size={15} />
          </Show>
        </button>
      </div>
    </header>
  );
}
