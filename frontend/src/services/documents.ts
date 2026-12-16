import { apiFetch } from "./api";

export type DocumentType = "annual_report" | "financial_statement" | "memo" | "other";
export type ExtractionMethod = "native_text" | "vision_ocr" | "ocr_required";

export interface CompanyDocument {
  id: string;
  company_id: string;
  filename: string;
  content_type: string;
  file_size: number;
  page_count: number;
  document_type: DocumentType;
  fiscal_year: number | null;
  text_preview: string;
  is_scanned: boolean;
  extraction_method: ExtractionMethod;
  created_at: string;
}

export interface ExtractedFinancialsProposal {
  document_id: string;
  filename: string;
  fiscal_year: number | null;
  currency: string;
  revenue: string | null;
  ebitda: string | null;
  net_income: string | null;
  total_debt: string | null;
  cash: string | null;
  equity: string | null;
  page_references: string[];
  notes: string;
  provider_name: string;
  is_scanned: boolean;
  ocr_used: boolean;
}

export function listCompanyDocuments(companyId: string): Promise<CompanyDocument[]> {
  return apiFetch<CompanyDocument[]>(`/companies/${companyId}/documents`);
}

export function uploadCompanyDocument(
  companyId: string,
  file: File,
  documentType: DocumentType,
  fiscalYear?: number | null,
): Promise<CompanyDocument> {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("document_type", documentType);
  if (fiscalYear) {
    formData.append("fiscal_year", String(fiscalYear));
  }
  return apiFetch<CompanyDocument>(`/companies/${companyId}/documents`, {
    method: "POST",
    body: formData,
  });
}

export function extractDocumentFinancials(
  companyId: string,
  documentId: string,
): Promise<ExtractedFinancialsProposal> {
  return apiFetch<ExtractedFinancialsProposal>(
    `/companies/${companyId}/documents/${documentId}/extract-financials`,
    { method: "POST" },
  );
}

export function deleteCompanyDocument(companyId: string, documentId: string): Promise<void> {
  return apiFetch<void>(`/companies/${companyId}/documents/${documentId}`, {
    method: "DELETE",
  });
}
