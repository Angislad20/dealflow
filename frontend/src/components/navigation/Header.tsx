import { useLocation } from "@solidjs/router";
import { Menu, Moon, Sun } from "lucide-solid";
import { Show } from "solid-js";

import { t } from "../../i18n/translations";
import { authSession } from "../../stores/auth";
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

      <div class="flex items-center gap-2.5">
        <Show when={authSession()}>
          {(session) => (
            <span class="hidden max-w-64 truncate text-xs text-text-muted sm:inline-block">
              <span class="font-medium text-text">{session().organization.name}</span>
              {" · "}
              {session().user.full_name}
            </span>
          )}
        </Show>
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
