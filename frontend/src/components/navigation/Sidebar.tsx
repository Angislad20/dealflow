import { A } from "@solidjs/router";
import { useQueryClient } from "@tanstack/solid-query";
import { LogOut, X } from "lucide-solid";
import { For, Show } from "solid-js";
import { Dynamic } from "solid-js/web";

import { t } from "../../i18n/translations";
import { authSession, clearAuthSession } from "../../stores/auth";
import { locale } from "../../stores/preferences";
import { NAV_ITEMS, type NavItem } from "./navItems";

export interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

const WORKSPACE_ITEMS = NAV_ITEMS.filter((item) => item.section === "workspace");
const SETTINGS_ITEMS = NAV_ITEMS.filter((item) => item.section === "settings");

function NavLinkItem(props: { item: NavItem; onNavigate: () => void }) {
  return (
    <A
      href={props.item.href}
      onClick={() => props.onNavigate()}
      class="flex items-center gap-2.5 rounded-sm px-3 py-2 text-sm font-medium transition-colors"
      activeClass="bg-sidebar-surface text-sidebar-text border-l-2 border-accent pl-2.5"
      inactiveClass="text-sidebar-muted hover:bg-sidebar-surface/60 hover:text-sidebar-text"
    >
      <Dynamic component={props.item.icon} size={16} class="shrink-0" />
      <span class="truncate">{t(props.item.labelKey)}</span>
    </A>
  );
}

export function Sidebar(props: SidebarProps) {
  const queryClient = useQueryClient();

  function handleLogout() {
    props.onClose();
    clearAuthSession();
    queryClient.clear();
  }

  const content = () => (
    <div class="flex h-full flex-col bg-sidebar-bg text-sidebar-text">
      <div class="flex h-14 items-center justify-between border-b border-white/10 px-4">
        <A href="/dashboard" class="flex items-center gap-2.5" onClick={() => props.onClose()}>
          <span class="h-5 w-1 rounded-xs bg-accent" aria-hidden="true" />
          <div class="leading-tight">
            <span class="block text-sm font-semibold tracking-[0.14em] text-sidebar-text">
              DEALFLOW
            </span>
            <span class="block text-[10px] tracking-[0.1em] text-sidebar-muted uppercase">
              Private Equity
            </span>
          </div>
        </A>
        <button
          type="button"
          onClick={() => props.onClose()}
          class="rounded-sm p-1 text-sidebar-muted hover:bg-sidebar-surface hover:text-sidebar-text lg:hidden"
          aria-label={t("nav.closeMenu")}
        >
          <X size={18} />
        </button>
      </div>

      <nav class="flex-1 space-y-6 overflow-y-auto px-3 py-4" aria-label={t("nav.mainAria")}>
        <div>
          <p class="mb-2 px-3 text-[11px] font-semibold tracking-[0.12em] text-sidebar-muted/80 uppercase">
            {t("nav.workspace")}
          </p>
          <ul class="space-y-0.5">
            <For each={WORKSPACE_ITEMS}>
              {(item) => (
                <li>
                  <NavLinkItem item={item} onNavigate={props.onClose} />
                </li>
              )}
            </For>
          </ul>
        </div>

        <div>
          <p class="mb-2 px-3 text-[11px] font-semibold tracking-[0.12em] text-sidebar-muted/80 uppercase">
            {t("nav.configuration")}
          </p>
          <ul class="space-y-0.5">
            <For each={SETTINGS_ITEMS}>
              {(item) => (
                <li>
                  <NavLinkItem item={item} onNavigate={props.onClose} />
                </li>
              )}
            </For>
          </ul>
        </div>
      </nav>

      <div class="border-t border-white/10 px-3 py-3">
        <div class="mb-2 px-2 text-xs text-sidebar-muted">
          <p class="truncate font-medium text-sidebar-text">
            {authSession()?.organization.name ?? t("nav.fundName")}
          </p>
          <p class="mt-0.5 text-[11px]">CI · SN · GH</p>
        </div>
        <Show when={authSession()}>
          <button
            type="button"
            onClick={handleLogout}
            class="flex w-full cursor-pointer items-center gap-2.5 rounded-sm px-3 py-2 text-sm font-medium text-sidebar-muted transition-colors hover:bg-sidebar-surface hover:text-sidebar-text"
          >
            <LogOut size={16} class="shrink-0" />
            <span>{locale() === "en" ? "Sign out" : "Déconnexion"}</span>
          </button>
        </Show>
      </div>
    </div>
  );

  return (
    <>
      <aside class="hidden w-60 shrink-0 border-r border-border lg:block">{content()}</aside>

      <Show when={props.mobileOpen}>
        <div class="fixed inset-0 z-40 flex lg:hidden">
          <div
            class="fixed inset-0 bg-black/50"
            aria-hidden="true"
            onClick={() => props.onClose()}
          />
          <aside class="relative z-50 w-64 max-w-[80vw] shadow-xl">{content()}</aside>
        </div>
      </Show>
    </>
  );
}
