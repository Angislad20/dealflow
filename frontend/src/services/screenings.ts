import { apiFetch } from "./api";
import type { Sector } from "./companies";

export interface InvestmentThesis {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  target_countries: string[];
  target_sectors: Sector[];
  min_revenue: string | null;
  max_revenue: string | null;
  min_ebitda: string | null;
  min_ebitda_margin: string | null;
  min_revenue_growth: string | null;
  max_debt_to_ebitda: string | null;
  min_employees: number | null;
  min_years_operating: number | null;
  require_verified_data: boolean;
  exclude_flagged: boolean;
  weight_financial: number;
  weight_operational: number;
  weight_strategic: number;
  weight_risk: number;
  created_at: string;
  updated_at: string;
}

export interface ThesisPayload {
  name: string;
  description?: string | null;
  is_active?: boolean;
  target_countries: string[];
  target_sectors: Sector[];
  min_revenue?: string | null;
  max_revenue?: string | null;
  min_ebitda?: string | null;
  min_ebitda_margin?: string | null;
  min_revenue_growth?: string | null;
  max_debt_to_ebitda?: string | null;
  min_employees?: number | null;
  min_years_operating?: number | null;
  require_verified_data?: boolean;
  exclude_flagged?: boolean;
  weight_financial: number;
  weight_operational: number;
  weight_strategic: number;
  weight_risk: number;
}

export interface CriterionBreakdown {
  pillar: "financial" | "operational" | "strategic" | "risk";
  key: string;
  label: string;
  status: "passed" | "failed" | "missing";
  score: string | null;
  actual_value: string | null;
  target_value: string;
  explanation: string;
}

export interface FinancialSnapshot {
  latest_fiscal_year: number | null;
  currency: string;
  revenue: string | null;
  ebitda: string | null;
  net_income: string | null;
  ebitda_margin: string | null;
  revenue_growth: string | null;
  debt_to_ebitda: string | null;
  total_debt: string | null;
  cash: string | null;
}

export type ReliabilityLevel = "high" | "medium" | "low";

export interface ScreeningResult {
  id: string;
  company_id: string;
  company_name_snapshot: string;
  country_snapshot: string;
  sector_snapshot: Sector;
  currency_snapshot: string;
  rank: number;
  overall_score: string;
  financial_score: string | null;
  operational_score: string | null;
  strategic_score: string | null;
  risk_score: string | null;
  data_completeness: string;
  reliability_level: ReliabilityLevel;
  evaluated_pillars: number;
  financial_snapshot: FinancialSnapshot;
  criteria_breakdown: CriterionBreakdown[];
  strengths: string[];
  weaknesses: string[];
  missing_data: string[];
}

export interface ScreeningRunSummary {
  id: string;
  thesis_id: string | null;
  name: string;
  thesis_name: string;
  status: string;
  companies_evaluated: number;
  average_score: string | null;
  created_at: string;
}

export interface ScreeningRunDetail extends ScreeningRunSummary {
  thesis_snapshot: Record<string, unknown>;
  results: ScreeningResult[];
}

export interface ScreeningRunCreatePayload {
  thesis_id: string;
  name?: string | null;
  company_ids?: string[] | null;
}

export interface CompanyScreeningHistoryItem {
  screening_run_id: string;
  screening_name: string;
  thesis_name: string;
  executed_at: string;
  rank: number;
  companies_evaluated: number;
  overall_score: string;
  financial_score: string | null;
  operational_score: string | null;
  strategic_score: string | null;
  risk_score: string | null;
  data_completeness: string;
  reliability_level: ReliabilityLevel;
  evaluated_pillars: number;
}

export function listTheses(): Promise<InvestmentThesis[]> {
  return apiFetch<InvestmentThesis[]>("/theses");
}

export function createThesis(payload: ThesisPayload): Promise<InvestmentThesis> {
  return apiFetch<InvestmentThesis>("/theses", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateThesis(
  id: string,
  payload: Partial<ThesisPayload>,
): Promise<InvestmentThesis> {
  return apiFetch<InvestmentThesis>(`/theses/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function duplicateThesis(id: string): Promise<InvestmentThesis> {
  return apiFetch<InvestmentThesis>(`/theses/${id}/duplicate`, {
    method: "POST",
  });
}

export function deleteThesis(id: string): Promise<void> {
  return apiFetch<void>(`/theses/${id}`, {
    method: "DELETE",
  });
}

export function runScreening(payload: ScreeningRunCreatePayload): Promise<ScreeningRunDetail> {
  return apiFetch<ScreeningRunDetail>("/screenings", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listScreenings(limit = 50): Promise<ScreeningRunSummary[]> {
  return apiFetch<ScreeningRunSummary[]>(`/screenings?limit=${limit}`);
}

export function getScreening(id: string): Promise<ScreeningRunDetail> {
  return apiFetch<ScreeningRunDetail>(`/screenings/${id}`);
}

export interface RankingsResponse {
  screening_run: ScreeningRunSummary | null;
  items: ScreeningResult[];
  total: number;
}

export interface RankingsParams {
  screening_id?: string;
  country?: string;
  sector?: Sector | "";
  min_score?: string;
  min_reliability?: ReliabilityLevel | "";
  company_ids?: string[];
}

export function listCompanyScreenings(companyId: string): Promise<CompanyScreeningHistoryItem[]> {
  return apiFetch<CompanyScreeningHistoryItem[]>(`/screenings/company/${companyId}`);
}

export function getRankings(params: RankingsParams = {}): Promise<RankingsResponse> {
  const searchParams = new URLSearchParams();
  if (params.screening_id) searchParams.set("screening_id", params.screening_id);
  if (params.country) searchParams.set("country", params.country);
  if (params.sector) searchParams.set("sector", params.sector);
  if (params.min_score) searchParams.set("min_score", params.min_score);
  if (params.min_reliability) searchParams.set("min_reliability", params.min_reliability);
  if (params.company_ids) {
    for (const id of params.company_ids) {
      searchParams.append("company_ids", id);
    }
  }
  const query = searchParams.toString();
  return apiFetch<RankingsResponse>(`/rankings${query ? `?${query}` : ""}`);
}
