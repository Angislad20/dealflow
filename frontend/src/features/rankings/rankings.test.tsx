import { MemoryRouter, Route, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { QueryProvider, createQueryClient } from "../../app/providers/QueryProvider";
import type { RankingsResponse } from "../../services/screenings";
import { RankingsComparePage } from "./RankingsComparePage";
import { RankingsPage } from "./RankingsPage";

const MOCK_RANKINGS: RankingsResponse = {
  screening_run: {
    id: "bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb",
    thesis_id: "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa",
    name: "Screening Q1 2026",
    thesis_name: "Croissance Mid-Market",
    status: "completed",
    companies_evaluated: 2,
    average_score: "84.00",
    created_at: "2026-01-15T00:00:00Z",
  },
  total: 2,
  items: [
    {
      id: "r1",
      company_id: "11111111-1111-1111-1111-111111111111",
      company_name_snapshot: "Ivoire Cacao SA",
      country_snapshot: "CI",
      sector_snapshot: "agro_industry",
      currency_snapshot: "USD",
      rank: 1,
      overall_score: "90.00",
      financial_score: "95.00",
      operational_score: "85.00",
      strategic_score: "100.00",
      risk_score: "80.00",
      data_completeness: "100.00",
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
      criteria_breakdown: [],
      strengths: ["Marge EBITDA solide (23.1%)."],
      weaknesses: [],
      missing_data: [],
    },
    {
      id: "r2",
      company_id: "22222222-2222-2222-2222-222222222222",
      company_name_snapshot: "Dakar Solar Grid",
      country_snapshot: "SN",
      sector_snapshot: "energy",
      currency_snapshot: "USD",
      rank: 2,
      overall_score: "78.00",
      financial_score: "80.00",
      operational_score: "75.00",
      strategic_score: "100.00",
      risk_score: "60.00",
      data_completeness: "90.00",
      reliability_level: "high",
      evaluated_pillars: 4,
      financial_snapshot: {
        latest_fiscal_year: 2025,
        currency: "USD",
        revenue: "29500000.00",
        ebitda: "12400000.00",
        net_income: "5900000.00",
        ebitda_margin: "42.03",
        revenue_growth: "22.40",
        debt_to_ebitda: "2.50",
        total_debt: "31000000.00",
        cash: "7400000.00",
      },
      criteria_breakdown: [],
      strengths: ["Croissance soutenue."],
      weaknesses: ["Endettement modéré."],
      missing_data: [],
    },
  ],
};

describe("Rankings & Comparison UI", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("enables Compare button when 2 companies are selected", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/screenings")) {
        return new Response(JSON.stringify([MOCK_RANKINGS.screening_run]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(MOCK_RANKINGS), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const history = createMemoryHistory();
    history.set({ value: "/rankings" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/rankings" component={RankingsPage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    const cb1 = await screen.findByLabelText("Sélectionner Ivoire Cacao SA pour comparaison");
    const cb2 = screen.getByLabelText("Sélectionner Dakar Solar Grid pour comparaison");
    const compareBtn = screen.getByRole("button", { name: /Comparer/ });

    expect(compareBtn).toBeDisabled();

    fireEvent.click(cb1);
    fireEvent.click(cb2);

    expect(compareBtn).not.toBeDisabled();
    expect(compareBtn).toHaveTextContent("Comparer (2/3)");
    expect(screen.getAllByText("Élevée").length).toBeGreaterThanOrEqual(2);
  });

  it("renders side-by-side comparison matrix for selected companies", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify(MOCK_RANKINGS), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const history = createMemoryHistory();
    history.set({
      value:
        "/rankings/compare?screening=bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb&companies=11111111-1111-1111-1111-111111111111,22222222-2222-2222-2222-222222222222",
    });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/rankings/compare" component={RankingsComparePage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    expect(await screen.findByText("Matrice scores & ratios")).toBeInTheDocument();
    expect(screen.getAllByText("Ivoire Cacao SA").length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText("Dakar Solar Grid").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText("42.0%")).toBeInTheDocument();
  });
});
