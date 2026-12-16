import { MemoryRouter, Route, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { QueryProvider, createQueryClient } from "../../app/providers/QueryProvider";
import type { CompanyDetail, CompanyListResponse } from "../../services/companies";
import { CompaniesPage } from "./CompaniesPage";
import { CompanyDetailPage } from "./CompanyDetailPage";

const MOCK_COMPANY: CompanyDetail = {
  id: "11111111-1111-1111-1111-111111111111",
  name: "Ivoire Cacao Processing SA",
  country: "CI",
  sector: "agro_industry",
  city: "San-Pédro",
  website: "https://ivoire-cacao-demo.example",
  description: "Transformation intégrée du cacao.",
  founded_year: 2014,
  employee_count: 410,
  currency: "USD",
  source_name: "DEALFLOW Synthetic Demo Dataset v1",
  source_type: "synthetic",
  source_date: "2026-01-15",
  validation_status: "verified",
  is_synthetic: true,
  created_at: "2026-01-15T00:00:00Z",
  updated_at: "2026-01-15T00:00:00Z",
  latest_fiscal_year: 2025,
  latest_revenue: "48500000.00",
  latest_ebitda: "11200000.00",
  ebitda_margin: "23.09",
  financial_records: [
    {
      id: "22222222-2222-2222-2222-222222222222",
      company_id: "11111111-1111-1111-1111-111111111111",
      fiscal_year: 2025,
      currency: "USD",
      revenue: "48500000.00",
      ebitda: "11200000.00",
      net_income: null,
      total_assets: "39000000.00",
      total_debt: "11500000.00",
      cash: "5200000.00",
      equity: "21000000.00",
      capex: "3100000.00",
      source_name: "DEALFLOW Synthetic Demo Dataset v1",
      source_type: "synthetic",
      source_date: "2026-01-15",
      validation_status: "verified",
      created_at: "2026-01-15T00:00:00Z",
      updated_at: "2026-01-15T00:00:00Z",
    },
  ],
};

describe("Companies feature", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders companies list with formatted financial metrics", async () => {
    const payload: CompanyListResponse = {
      items: [MOCK_COMPANY],
      total: 1,
      limit: 100,
      offset: 0,
    };

    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(payload), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const history = createMemoryHistory();
    history.set({ value: "/companies" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/companies" component={CompaniesPage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    expect(await screen.findByText("Ivoire Cacao Processing SA")).toBeInTheDocument();
    expect(screen.getByText("48.5M USD")).toBeInTheDocument();
    expect(screen.getByText("23.1%")).toBeInTheDocument();
    expect(screen.getByText("Démo")).toBeInTheDocument();
  });

  it("renders CompanyDetailPage and switches to Financials tab", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(MOCK_COMPANY), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const history = createMemoryHistory();
    history.set({ value: `/companies/${MOCK_COMPANY.id}` });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/companies/:id" component={CompanyDetailPage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    expect(
      await screen.findByRole("heading", { name: "Ivoire Cacao Processing SA" }),
    ).toBeInTheDocument();
    expect(screen.getByText("DEALFLOW Synthetic Demo Dataset v1")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("tab", { name: "Finances" }));

    expect(
      await screen.findByRole("heading", { name: "Historique financier" }),
    ).toBeInTheDocument();
    expect(screen.getByText("2025")).toBeInTheDocument();
  });
});
