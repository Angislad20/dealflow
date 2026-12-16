import { apiFetch } from "./api";
import type { Sector } from "./companies";
import type { DealStage } from "./pipeline";

export interface TopOpportunity {
  company_id: string;
  screening_run_id: string;
  company_name: string;
  country: string;
  sector: Sector;
  rank: number;
  overall_score: string;
}

export interface DashboardAlert {
  severity: "warning" | "info";
  title: string;
  detail: string;
  href: string;
}

export interface RecentScreening {
  id: string;
  name: string;
  thesis_name: string;
  companies_evaluated: number;
  average_score: string | null;
  created_at: string;
}

export interface RecentDeal {
  id: string;
  company_id: string;
  company_name: string;
  stage: DealStage;
  owner_name: string | null;
  updated_at: string;
}

export interface DashboardOverview {
  total_companies: number;
  active_theses: number;
  screenings_count: number;
  active_pipeline_deals: number;
  top_opportunities: TopOpportunity[];
  alerts: DashboardAlert[];
  recent_screenings: RecentScreening[];
  recent_deals: RecentDeal[];
}

export function getDashboardOverview(): Promise<DashboardOverview> {
  return apiFetch<DashboardOverview>("/dashboard/overview");
}
