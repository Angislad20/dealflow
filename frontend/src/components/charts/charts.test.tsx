import { render } from "@solidjs/testing-library";
import { describe, expect, it } from "vitest";

import { ComparisonRadarChart } from "./ComparisonRadarChart";
import { FinancialHistoryChart } from "./FinancialHistoryChart";

describe("ECharts components", () => {
  it("mounts FinancialHistoryChart cleanly", () => {
    const { container } = render(() => (
      <FinancialHistoryChart
        records={[
          {
            id: "1",
            company_id: "c1",
            fiscal_year: 2024,
            currency: "USD",
            revenue: "20000000",
            ebitda: "4000000",
            net_income: "2000000",
            total_assets: null,
            total_debt: null,
            cash: null,
            equity: null,
            capex: null,
            source_name: "Demo",
            source_type: "synthetic",
            source_date: null,
            validation_status: "verified",
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
          },
          {
            id: "2",
            company_id: "c1",
            fiscal_year: 2025,
            currency: "USD",
            revenue: "26000000",
            ebitda: "5800000",
            net_income: "3100000",
            total_assets: null,
            total_debt: null,
            cash: null,
            equity: null,
            capex: null,
            source_name: "Demo",
            source_type: "synthetic",
            source_date: null,
            validation_status: "verified",
            created_at: "2026-01-01T00:00:00Z",
            updated_at: "2026-01-01T00:00:00Z",
          },
        ]}
      />
    ));
    expect(container.querySelector("div")).toBeInTheDocument();
  });

  it("mounts ComparisonRadarChart cleanly", () => {
    const { container } = render(() => (
      <ComparisonRadarChart
        items={[
          {
            id: "r1",
            company_id: "c1",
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
              revenue: "48500000",
              ebitda: "11200000",
              net_income: null,
              ebitda_margin: "23.09",
              revenue_growth: "15.20",
              debt_to_ebitda: "1.03",
              total_debt: "11500000",
              cash: "5200000",
            },
            criteria_breakdown: [],
            strengths: [],
            weaknesses: [],
            missing_data: [],
          },
        ]}
      />
    ));
    expect(container.querySelector("div")).toBeInTheDocument();
  });
});
