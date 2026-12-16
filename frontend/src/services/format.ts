import type { Sector, ValidationStatus } from "./companies";
import type { DealStage } from "./pipeline";
import { convertAmount, displayCurrency, locale } from "../stores/preferences";

export const COUNTRY_OPTIONS = [
  { code: "CI", label: "Côte d'Ivoire", labelEn: "Côte d'Ivoire" },
  { code: "SN", label: "Sénégal", labelEn: "Senegal" },
  { code: "GH", label: "Ghana", labelEn: "Ghana" },
] as const;

export const SECTOR_LABELS: Record<Sector, string> = {
  agro_industry: "Agro-industrie",
  tech_telecom: "Tech & Télécoms",
  manufacturing: "Industrie & Manufacturing",
  energy: "Énergie",
  healthcare: "Santé",
  financial_services: "Services financiers",
  logistics_transport: "Logistique & Transport",
};

const SECTOR_LABELS_EN: Record<Sector, string> = {
  agro_industry: "Agro-industry",
  tech_telecom: "Tech & Telecom",
  manufacturing: "Manufacturing",
  energy: "Energy",
  healthcare: "Healthcare",
  financial_services: "Financial Services",
  logistics_transport: "Logistics & Transport",
};

const VALIDATION_LABELS_FR: Record<ValidationStatus, string> = {
  verified: "Vérifiée",
  pending: "En attente",
  flagged: "À vérifier",
};

const VALIDATION_LABELS_EN: Record<ValidationStatus, string> = {
  verified: "Verified",
  pending: "Pending",
  flagged: "Flagged",
};

const STAGE_LABELS_FR: Record<DealStage, string> = {
  identified: "Identifiée",
  to_review: "À examiner",
  shortlisted: "Présélectionnée",
  deep_dive: "En analyse approfondie",
  rejected: "Rejetée",
};

const STAGE_LABELS_EN: Record<DealStage, string> = {
  identified: "Identified",
  to_review: "To Review",
  shortlisted: "Shortlisted",
  deep_dive: "Deep Dive",
  rejected: "Rejected",
};

export const SECTOR_OPTIONS = (Object.entries(SECTOR_LABELS) as [Sector, string][]).map(
  ([value, label]) => ({ value, label }),
);

export function formatSector(sector: Sector): string {
  return locale() === "en" ? SECTOR_LABELS_EN[sector] : SECTOR_LABELS[sector];
}

export function formatValidationStatus(status: ValidationStatus): string {
  return locale() === "en" ? VALIDATION_LABELS_EN[status] : VALIDATION_LABELS_FR[status];
}

export function formatDealStage(stage: DealStage): string {
  return locale() === "en" ? STAGE_LABELS_EN[stage] : STAGE_LABELS_FR[stage];
}

export function formatCountry(code: string): string {
  const match = COUNTRY_OPTIONS.find((item) => item.code === code.toUpperCase());
  if (!match) return code.toUpperCase();
  return locale() === "en" ? match.labelEn : match.label;
}

export function formatMoney(
  value: string | number | null | undefined,
  sourceCurrency = "USD",
): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const raw = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(raw)) {
    return "—";
  }
  const targetCurrency = displayCurrency();
  const num = convertAmount(raw, sourceCurrency, targetCurrency);
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2)}B ${targetCurrency}`;
  }
  if (abs >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M ${targetCurrency}`;
  }
  if (abs >= 1_000) {
    return `${(num / 1_000).toFixed(0)}k ${targetCurrency}`;
  }
  return `${num.toFixed(0)} ${targetCurrency}`;
}

export function formatPercent(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const num = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(num)) {
    return "—";
  }
  return `${num.toFixed(1)}%`;
}
