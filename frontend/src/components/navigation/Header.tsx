import { useLocation } from "@solidjs/router";
import { Menu, Moon, Sun } from "lucide-solid";
import { Show } from "solid-js";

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
          aria-label="Ouvrir la navigation"
        >
          <Menu size={18} />
        </button>
        <h1 class="text-sm font-semibold tracking-tight text-text">{title()}</h1>
      </div>

      <div class="flex items-center gap-2">
        <button
          type="button"
          onClick={() => toggleTheme()}
          class="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-sm border border-border text-text-muted transition-colors hover:bg-surface-subtle hover:text-text"
          aria-label={theme() === "light" ? "Passer au thème sombre" : "Passer au thème clair"}
          title={theme() === "light" ? "Thème sombre" : "Thème clair"}
        >
          <Show when={theme() === "light"} fallback={<Sun size={15} />}>
            <Moon size={15} />
          </Show>
        </button>
      </div>
    </header>
  );
}
