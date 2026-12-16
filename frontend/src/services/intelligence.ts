import { apiFetch } from "./api";

export interface SourceCitation {
  id?: string;
  label: string;
  source_type: string;
  reference: string;
}

export interface AIAnalysis {
  id: string;
  company_id: string;
  analysis_type: string;
  provider_name: string;
  model_name: string;
  summary: string;
  business_model: string;
  competitive_position: string;
  growth_opportunities: string[];
  operational_risks: string[];
  strategic_signals: string[];
  sources: SourceCitation[];
  created_at: string;
}

export interface AnalyzeCompanyPayload {
  company_id: string;
  document_title?: string | null;
  document_excerpt?: string | null;
  language?: "fr" | "en";
}

export interface ChatPayload {
  question: string;
  company_id?: string | null;
  language?: "fr" | "en";
}

export interface ChatResponse {
  answer: string;
  citations: SourceCitation[];
  provider_name: string;
  model_name: string;
}

export function analyzeCompany(payload: AnalyzeCompanyPayload): Promise<AIAnalysis> {
  return apiFetch<AIAnalysis>("/intelligence/analyze", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function listCompanyAnalyses(companyId: string): Promise<AIAnalysis[]> {
  return apiFetch<AIAnalysis[]>(`/intelligence/company/${companyId}`);
}

export function chatInvestmentAssistant(payload: ChatPayload): Promise<ChatResponse> {
  return apiFetch<ChatResponse>("/intelligence/chat", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}
