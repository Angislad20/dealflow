import { createSignal } from "solid-js";

import { apiFetch } from "../services/api";

export type Locale = "fr" | "en";
export type DisplayCurrency = "USD" | "EUR" | "XOF" | "GHS";

const LOCALE_KEY = "dealflow-locale";
const CURRENCY_KEY = "dealflow-currency";

export const DISPLAY_CURRENCIES: { code: DisplayCurrency; label: string; symbol: string }[] = [
  { code: "USD", label: "Dollar américain (USD)", symbol: "USD" },
  { code: "EUR", label: "Euro (EUR)", symbol: "EUR" },
  { code: "XOF", label: "Franc CFA UEMOA (XOF)", symbol: "XOF" },
  { code: "GHS", label: "Cedi ghanéen (GHS)", symbol: "GHS" },
];

export const DEFAULT_FX_RATES: Record<string, number> = {
  USD: 1,
  EUR: 0.92,
  XOF: 605,
  GHS: 15.5,
};

function getInitialLocale(): Locale {
  if (typeof window === "undefined") return "fr";
  const stored = window.localStorage.getItem(LOCALE_KEY);
  return stored === "en" || stored === "fr" ? stored : "fr";
}

function getInitialCurrency(): DisplayCurrency {
  if (typeof window === "undefined") return "USD";
  const stored = window.localStorage.getItem(CURRENCY_KEY);
  if (stored === "USD" || stored === "EUR" || stored === "XOF" || stored === "GHS") {
    return stored;
  }
  return "USD";
}

function applyLocaleToDocument(next: Locale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = next;
  }
}

const initialLocale = getInitialLocale();
const [locale, setLocaleSignal] = createSignal<Locale>(initialLocale);
const [displayCurrency, setDisplayCurrencySignal] =
  createSignal<DisplayCurrency>(getInitialCurrency());
const [fxRates, setFxRates] = createSignal<Record<string, number>>(DEFAULT_FX_RATES);

applyLocaleToDocument(initialLocale);

export async function refreshFxRates(): Promise<void> {
  try {
    const res = await apiFetch<{ rates: Record<string, number> }>("/fx/rates");
    if (res && typeof res.rates === "object") {
      setFxRates({ ...DEFAULT_FX_RATES, ...res.rates });
    }
  } catch {
    // Keep current rates silently if offline
  }
}

export function setLocale(next: Locale): void {
  setLocaleSignal(next);
  applyLocaleToDocument(next);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(LOCALE_KEY, next);
  }
}

export function setDisplayCurrency(next: DisplayCurrency): void {
  setDisplayCurrencySignal(next);
  if (typeof window !== "undefined") {
    window.localStorage.setItem(CURRENCY_KEY, next);
  }
}

export function convertAmount(
  amount: number,
  fromCurrency: string,
  toCurrency: DisplayCurrency = displayCurrency(),
): number {
  const from = fromCurrency.toUpperCase();
  if (from === toCurrency) return amount;
  const rates = fxRates();
  const fromRate = rates[from];
  const toRate = rates[toCurrency];
  if (!fromRate || !toRate) return amount;
  return (amount / fromRate) * toRate;
}

export { displayCurrency, fxRates, locale };
