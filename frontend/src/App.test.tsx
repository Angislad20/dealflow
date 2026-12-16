import { MemoryRouter, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen, within } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppLayout } from "./app/layouts/AppLayout";
import { QueryProvider, createQueryClient } from "./app/providers/QueryProvider";
import { appRoutes } from "./app/routes";
import { clearAuthSession, setAuthSession } from "./stores/auth";

describe("App navigation & layout", () => {
  beforeEach(() => {
    setAuthSession({
      access_token: "test-jwt-token",
      token_type: "bearer",
      organization: { id: "default", name: "Fonds Afrique de l'Ouest I" },
      user: {
        id: "u-1",
        organization_id: "default",
        email: "demo@dealflow.local",
        full_name: "Analyste Démo",
        role: "admin",
        is_active: true,
        created_at: "2026-01-01T00:00:00Z",
      },
    });
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/dashboard/overview")) {
        return new Response(
          JSON.stringify({
            total_companies: 12,
            active_theses: 2,
            screenings_count: 1,
            active_pipeline_deals: 3,
            top_opportunities: [],
            alerts: [],
            recent_screenings: [],
            recent_deals: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(JSON.stringify({ items: [], total: 0, limit: 100, offset: 0 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });
  });

  afterEach(() => {
    clearAuthSession();
    vi.restoreAllMocks();
  });

  it("renders Dashboard inside AppLayout with sidebar links", () => {
    const history = createMemoryHistory();
    history.set({ value: "/dashboard" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history} root={AppLayout}>
          {appRoutes}
        </MemoryRouter>
      </QueryProvider>
    ));

    const nav = screen.getByRole("navigation", { name: "Navigation principale" });
    expect(screen.getByText("DEALFLOW")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vue d'ensemble" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Entreprises" })).toBeInTheDocument();
    expect(within(nav).getByRole("link", { name: "Thèses d'investissement" })).toBeInTheDocument();
  });

  it("navigates to Companies when clicking the sidebar link", async () => {
    const history = createMemoryHistory();
    history.set({ value: "/dashboard" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history} root={AppLayout}>
          {appRoutes}
        </MemoryRouter>
      </QueryProvider>
    ));

    const nav = screen.getByRole("navigation", { name: "Navigation principale" });
    fireEvent.click(within(nav).getByRole("link", { name: "Entreprises" }));

    expect(
      await screen.findByRole("heading", { name: "Univers d'entreprises" }),
    ).toBeInTheDocument();
  });

  it("shows LoginPage when unauthenticated", () => {
    clearAuthSession();
    const history = createMemoryHistory();
    history.set({ value: "/dashboard" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history} root={AppLayout}>
          {appRoutes}
        </MemoryRouter>
      </QueryProvider>
    ));

    expect(screen.getByRole("button", { name: "Se connecter" })).toBeInTheDocument();
  });
});
