import { useLocation } from "@solidjs/router";
import { useQueryClient } from "@tanstack/solid-query";
import { LogOut, Menu } from "lucide-solid";
import { Show } from "solid-js";

import { t } from "../../i18n/translations";
import { authSession, clearAuthSession } from "../../stores/auth";
import { locale } from "../../stores/preferences";
import { getRouteTitle } from "./navItems";

export interface HeaderProps {
  onMenuOpen: () => void;
}

export function Header(props: HeaderProps) {
  const location = useLocation();
  const queryClient = useQueryClient();
  const title = () => getRouteTitle(location.pathname);

  function handleLogout() {
    clearAuthSession();
    queryClient.clear();
  }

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

      <Show when={authSession()}>
        {(session) => (
          <div class="flex items-center gap-2.5">
            <span class="hidden max-w-64 truncate text-xs text-text-muted sm:inline-block">
              <span class="font-medium text-text">{session().organization.name}</span>
              {" · "}
              {session().user.full_name}
            </span>
            <button
              type="button"
              onClick={handleLogout}
              class="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-sm border border-border px-2.5 text-xs font-medium text-text-muted transition-colors hover:border-danger/40 hover:bg-danger-soft hover:text-danger"
              aria-label={locale() === "en" ? "Sign out" : "Déconnexion"}
              title={locale() === "en" ? "Sign out" : "Déconnexion"}
            >
              <LogOut size={14} />
              <span class="hidden sm:inline">{locale() === "en" ? "Sign out" : "Déconnexion"}</span>
            </button>
          </div>
        )}
      </Show>
    </header>
  );
}
