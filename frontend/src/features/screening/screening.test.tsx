import { MemoryRouter, Route, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { QueryProvider, createQueryClient } from "../../app/providers/QueryProvider";
import type { InvestmentThesis, ScreeningRunDetail } from "../../services/screenings";
import { ThesesPage } from "../settings/ThesesPage";
import { ScreeningDetailPage } from "./ScreeningDetailPage";

const MOCK_THESIS: InvestmentThesis = {
  id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
  name: "Croissance Mid-Market Afrique de l'Ouest",
  description: "PME/ETI rentables en Afrique de l'Ouest.",
  is_active: true,
  target_countries: ["CI", "SN", "GH"],
  target_sectors: ["agro_industry", "energy"],
  min_revenue: "15000000.00",
  max_revenue: null,
  min_ebitda: null,
  min_ebitda_margin: "18.00",
  min_revenue_growth: "12.00",
  max_debt_to_ebitda: "3.00",
  min_employees: 80,
  min_years_operating: 5,
  require_verified_data: false,
  exclude_flagged: true,
  weight_financial: 35,
  weight_operational: 20,
  weight_strategic: 30,
  weight_risk: 15,
  created_at: "2026-01-15T00:00:00Z",
  updated_at: "2026-01-15T00:00:00Z",
};

const MOCK_RUN: ScreeningRunDetail = {
  id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
  thesis_id: MOCK_THESIS.id,
  name: "Screening Q1 2026",
  thesis_name: MOCK_THESIS.name,
  status: "completed",
  companies_evaluated: 1,
  average_score: "88.50",
  created_at: "2026-01-15T00:00:00Z",
  thesis_snapshot: { weight_financial: 35 },
  results: [
    {
      id: "cccccccc-cccc-cccc-cccc-cccccccccccc",
      company_id: "11111111-1111-1111-1111-111111111111",
      company_name_snapshot: "Ivoire Cacao Processing SA",
      country_snapshot: "CI",
      sector_snapshot: "agro_industry",
      currency_snapshot: "USD",
      rank: 1,
      overall_score: "88.50",
      financial_score: "92.00",
      operational_score: "85.00",
      strategic_score: "100.00",
      risk_score: "75.00",
      data_completeness: "90.00",
      reliability_level: "high",
      evaluated_pillars: 4,
      financial_snapshot: {
        latest_fiscal_year: 2025,
        currency: "USD",
        revenue: "48500000.00",
        ebitda: "11200000.00",
        net_income: "6400000.00",
        ebitda_margin: "23.09",
        revenue_growth: "15.20",
        debt_to_ebitda: "1.03",
        total_debt: "11500000.00",
        cash: "5200000.00",
      },
      criteria_breakdown: [
        {
          pillar: "financial",
          key: "ebitda_margin",
          label: "Marge EBITDA",
          status: "passed",
          score: "100.00",
          actual_value: "23.1%",
          target_value: ">= 18.0%",
          explanation: "Marge EBITDA solide (23.1%).",
        },
      ],
      strengths: ["Marge EBITDA solide (23.1%)."],
      weaknesses: [],
      missing_data: ["Capex (2025)"],
    },
  ],
};

describe("Theses & Screening UI", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders Investment Theses with weights", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify([MOCK_THESIS]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const history = createMemoryHistory();
    history.set({ value: "/settings/theses" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/settings/theses" component={ThesesPage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    expect(
      await screen.findByRole("heading", { name: "Croissance Mid-Market Afrique de l'Ouest" }),
    ).toBeInTheDocument();
    expect(screen.getByText("35%")).toBeInTheDocument();
  });

  it("renders ScreeningDetailPage and expands explainable breakdown on row click", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(MOCK_RUN), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const history = createMemoryHistory();
    history.set({ value: `/screening/${MOCK_RUN.id}` });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/screening/:id" component={ScreeningDetailPage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    const companyCell = await screen.findByText("Ivoire Cacao Processing SA");
    fireEvent.click(companyCell);

    expect(await screen.findByText("Points forts")).toBeInTheDocument();
    expect(screen.getByText("• Capex (2025)")).toBeInTheDocument();
    expect(screen.getByText("Marge EBITDA")).toBeInTheDocument();
    expect(screen.getByText(/Fiabilité : Élevée/)).toBeInTheDocument();
  });
});
