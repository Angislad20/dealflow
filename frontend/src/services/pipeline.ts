import { locale } from "../stores/preferences";
import { apiFetch } from "./api";
import type { Sector } from "./companies";

export type DealStage = "identified" | "to_review" | "shortlisted" | "deep_dive" | "rejected";

export const DEAL_STAGES: { id: DealStage; label: string; labelEn: string }[] = [
  { id: "identified", label: "Identifiée", labelEn: "Identified" },
  { id: "to_review", label: "À examiner", labelEn: "To Review" },
  { id: "shortlisted", label: "Présélectionnée", labelEn: "Shortlisted" },
  { id: "deep_dive", label: "En analyse approfondie", labelEn: "Deep Dive" },
  { id: "rejected", label: "Rejetée", labelEn: "Rejected" },
];

export function formatDealStage(stage: DealStage): string {
  const found = DEAL_STAGES.find((item) => item.id === stage);
  if (!found) return stage;
  return locale() === "en" ? found.labelEn : found.label;
}

export interface DealEvent {
  id: string;
  event_type: string;
  from_stage: string | null;
  to_stage: string | null;
  actor: string;
  summary: string;
  created_at: string;
}

export interface Deal {
  id: string;
  company_id: string;
  company_name: string;
  company_country: string;
  company_sector: Sector;
  screening_run_id: string | null;
  stage: DealStage;
  owner_name: string | null;
  notes: string | null;
  rejection_reason: string | null;
  created_at: string;
  updated_at: string;
  events: DealEvent[];
}

export interface DealCreatePayload {
  company_id: string;
  screening_run_id?: string | null;
  stage?: DealStage;
  owner_name?: string | null;
  notes?: string | null;
  rejection_reason?: string | null;
}

export interface DealUpdatePayload {
  stage?: DealStage;
  owner_name?: string | null;
  notes?: string | null;
  rejection_reason?: string | null;
  actor?: string;
}

export function listDeals(stage?: DealStage): Promise<Deal[]> {
  const query = stage ? `?stage=${stage}` : "";
  return apiFetch<Deal[]>(`/pipeline/deals${query}`);
}

export function createDeal(payload: DealCreatePayload): Promise<Deal> {
  return apiFetch<Deal>("/pipeline/deals", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export function updateDeal(id: string, payload: DealUpdatePayload): Promise<Deal> {
  return apiFetch<Deal>(`/pipeline/deals/${id}`, {
    method: "PATCH",
    body: JSON.stringify(payload),
  });
}

export function deleteDeal(id: string): Promise<void> {
  return apiFetch<void>(`/pipeline/deals/${id}`, {
    method: "DELETE",
  });
}
