import type { Sector } from "./companies";

export const COUNTRY_OPTIONS = [
  { code: "CI", label: "Côte d'Ivoire" },
  { code: "SN", label: "Sénégal" },
  { code: "GH", label: "Ghana" },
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

export const SECTOR_OPTIONS = (Object.entries(SECTOR_LABELS) as [Sector, string][]).map(
  ([value, label]) => ({ value, label }),
);

export function formatCountry(code: string): string {
  const match = COUNTRY_OPTIONS.find((item) => item.code === code.toUpperCase());
  return match ? match.label : code.toUpperCase();
}

export function formatMoney(value: string | number | null | undefined, currency = "USD"): string {
  if (value === null || value === undefined || value === "") {
    return "—";
  }
  const num = typeof value === "number" ? value : Number(value);
  if (Number.isNaN(num)) {
    return "—";
  }
  const abs = Math.abs(num);
  if (abs >= 1_000_000_000) {
    return `${(num / 1_000_000_000).toFixed(2)}B ${currency}`;
  }
  if (abs >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M ${currency}`;
  }
  if (abs >= 1_000) {
    return `${(num / 1_000).toFixed(0)}k ${currency}`;
  }
  return `${num.toFixed(0)} ${currency}`;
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
