import { apiFetch } from "./api";

export type Sector =
  | "agro_industry"
  | "tech_telecom"
  | "manufacturing"
  | "energy"
  | "healthcare"
  | "financial_services"
  | "logistics_transport";

export type DataSourceType =
  | "manual"
  | "csv_import"
  | "excel_import"
  | "pdf_extraction"
  | "public_api"
  | "public_registry"
  | "synthetic";

export type ValidationStatus = "pending" | "verified" | "flagged";

export interface FinancialRecord {
  id: string;
  company_id: string;
  fiscal_year: number;
  currency: string;
  revenue: string | null;
  ebitda: string | null;
  net_income: string | null;
  total_assets: string | null;
  total_debt: string | null;
  cash: string | null;
  equity: string | null;
  capex: string | null;
  source_name: string;
  source_type: DataSourceType;
  source_date: string | null;
  validation_status: ValidationStatus;
  created_at: string;
  updated_at: string;
}

export interface CompanySummary {
  id: string;
  name: string;
  country: string;
  sector: Sector;
  city: string | null;
  website: string | null;
  description: string | null;
  founded_year: number | null;
  employee_count: number | null;
  currency: string;
  source_name: string;
  source_type: DataSourceType;
  source_date: string | null;
  validation_status: ValidationStatus;
  is_synthetic: boolean;
  created_at: string;
  updated_at: string;
  latest_fiscal_year: number | null;
  latest_revenue: string | null;
  latest_ebitda: string | null;
  ebitda_margin: string | null;
}

export interface CompanyDetail extends CompanySummary {
  financial_records: FinancialRecord[];
}

export interface CompanyListResponse {
  items: CompanySummary[];
  total: number;
  limit: number;
  offset: number;
}

export type CompanySortField = "name" | "country" | "revenue" | "ebitda" | "ebitda_margin";
export type SortDirection = "asc" | "desc";

export interface CompanyListParams {
  country?: string;
  sector?: Sector | "";
  currency?: string;
  validation_status?: ValidationStatus | "";
  search?: string;
  min_ebitda_margin?: string;
  incomplete_only?: boolean;
  sort_by?: CompanySortField;
  sort_dir?: SortDirection;
  limit?: number;
  offset?: number;
}

export interface FinancialRecordPayload {
  fiscal_year: number;
  currency: string;
  revenue?: string | null;
  ebitda?: string | null;
  net_income?: string | null;
  total_assets?: string | null;
  total_debt?: string | null;
  cash?: string | null;
  equity?: string | null;
  capex?: string | null;
  source_name?: string;
  source_type?: DataSourceType;
  validation_status?: ValidationStatus;
}

export interface CompanyCreatePayload {
  name: string;
  country: string;
  sector: Sector;
  city?: string | null;
  website?: string | null;
  description?: string | null;
  founded_year?: number | null;
  employee_count?: number | null;
  currency?: string;
  source_name?: string;
  source_type?: DataSourceType;
  is_synthetic?: boolean;
  financial_records?: FinancialRecordPayload[];
}

export interface CSVImportRowError {
  row: number;
  error: string;
}

export interface CSVImportResponse {
  imported: number;
  skipped: number;
  errors: CSVImportRowError[];
}

export function listCompanies(params: CompanyListParams = {}): Promise<CompanyListResponse> {
  const searchParams = new URLSearchParams();
  if (params.country) searchParams.set("country", params.country);
  if (params.sector) searchParams.set("sector", params.sector);
  if (params.currency) searchParams.set("currency", params.currency);
  if (params.validation_status) searchParams.set("validation_status", params.validation_status);
  if (params.search?.trim()) searchParams.set("search", params.search.trim());
  if (params.min_ebitda_margin) searchParams.set("min_ebitda_margin", params.min_ebitda_margin);
  if (params.incomplete_only) searchParams.set("incomplete_only", "true");
  if (params.sort_by) searchParams.set("sort_by", params.sort_by);
  if (params.sort_dir) searchParams.set("sort_dir", params.sort_dir);
  if (params.limit !== undefined) searchParams.set("limit", String(params.limit));
  if (params.offset !== undefined) searchParams.set("offset", String(params.offset));

  const query = searchParams.toString();
  return apiFetch<CompanyListResponse>(`/companies${query ? `?${query}` : ""}`);
}

export function getCompany(id: string): Promise<CompanyDetail> {
  return apiFetch<CompanyDetail>(`/companies/${id}`);
}

export function createCompany(payload: CompanyCreatePayload): Promise<CompanyDetail> {
  return apiFetch<CompanyDetail>("/companies", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function upsertFinancialRecord(
  companyId: string,
  payload: FinancialRecordPayload,
): Promise<FinancialRecord> {
  return apiFetch<FinancialRecord>(`/companies/${companyId}/financials`, {
    method: "PUT",
    body: JSON.stringify(payload),
  });
}

export function importCompaniesCsv(file: File): Promise<CSVImportResponse> {
  const formData = new FormData();
  formData.append("file", file);
  return apiFetch<CSVImportResponse>("/companies/import", {
    method: "POST",
    body: formData,
  });
}
