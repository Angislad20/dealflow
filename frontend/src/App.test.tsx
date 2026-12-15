import { MemoryRouter, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";

import { AppLayout } from "./app/layouts/AppLayout";
import { appRoutes } from "./app/routes";

describe("App navigation & layout", () => {
  it("renders Dashboard inside AppLayout with sidebar links", () => {
    const history = createMemoryHistory();
    history.set({ value: "/dashboard" });

    render(() => (
      <MemoryRouter history={history} root={AppLayout}>
        {appRoutes}
      </MemoryRouter>
    ));

    expect(screen.getByText("DEALFLOW")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Investment Overview" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Companies" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Investment Theses" })).toBeInTheDocument();
  });

  it("navigates to Companies when clicking the sidebar link", async () => {
    const history = createMemoryHistory();
    history.set({ value: "/dashboard" });

    render(() => (
      <MemoryRouter history={history} root={AppLayout}>
        {appRoutes}
      </MemoryRouter>
    ));

    fireEvent.click(screen.getByRole("link", { name: "Companies" }));

    expect(await screen.findByRole("heading", { name: "Company Universe" })).toBeInTheDocument();
  });
});
