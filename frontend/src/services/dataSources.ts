import { apiFetch } from "./api";
import type { DataSourceType } from "./companies";

export interface DataSourceSummary {
  source_name: string;
  source_type: DataSourceType;
  companies_count: number;
  financial_records_count: number;
  documents_count: number;
  verified_count: number;
  pending_count: number;
  flagged_count: number;
  last_updated: string;
}

export function listDataSources(
  params: {
    source_type?: DataSourceType | "";
    search?: string;
  } = {},
): Promise<DataSourceSummary[]> {
  const searchParams = new URLSearchParams();
  if (params.source_type) searchParams.set("source_type", params.source_type);
  if (params.search?.trim()) searchParams.set("search", params.search.trim());
  const query = searchParams.toString();
  return apiFetch<DataSourceSummary[]>(`/data-sources${query ? `?${query}` : ""}`);
}
