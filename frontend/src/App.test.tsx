import { MemoryRouter, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AppLayout } from "./app/layouts/AppLayout";
import { QueryProvider, createQueryClient } from "./app/providers/QueryProvider";
import { appRoutes } from "./app/routes";

describe("App navigation & layout", () => {
  beforeEach(() => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ items: [], total: 0, limit: 100, offset: 0 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
  });

  afterEach(() => {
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

    expect(screen.getByText("DEALFLOW")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Vue d'ensemble" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Entreprises" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Thèses d'investissement" })).toBeInTheDocument();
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

    fireEvent.click(screen.getByRole("link", { name: "Entreprises" }));

    expect(
      await screen.findByRole("heading", { name: "Univers d'entreprises" }),
    ).toBeInTheDocument();
  });
});
