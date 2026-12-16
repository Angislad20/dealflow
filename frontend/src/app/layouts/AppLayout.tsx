import type { RouteSectionProps } from "@solidjs/router";
import { Show, createSignal, onMount } from "solid-js";

import { Header } from "../../components/navigation/Header";
import { Sidebar } from "../../components/navigation/Sidebar";
import { LoginPage } from "../../features/auth/LoginPage";
import { isAuthenticated } from "../../stores/auth";
import { refreshFxRates } from "../../stores/preferences";

export function AppLayout(props: RouteSectionProps) {
  const [mobileOpen, setMobileOpen] = createSignal(false);

  onMount(() => {
    void refreshFxRates();
  });

  return (
    <Show when={isAuthenticated()} fallback={<LoginPage />}>
      <div class="flex min-h-screen bg-bg text-text">
        <Sidebar mobileOpen={mobileOpen()} onClose={() => setMobileOpen(false)} />
        <div class="flex min-w-0 flex-1 flex-col">
          <Header onMenuOpen={() => setMobileOpen(true)} />
          <main class="flex-1 overflow-y-auto px-4 py-6 lg:px-8">{props.children}</main>
        </div>
      </div>
    </Show>
  );
}
