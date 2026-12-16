import { createSignal } from "solid-js";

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

/**
 * Reference FX rates expressed as units per 1 USD.
 * Used for consistent cross-border comparison across CI (XOF), SN (XOF), GH (GHS), EUR, and USD.
 */
export const FX_RATES_PER_USD: Record<string, number> = {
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

applyLocaleToDocument(initialLocale);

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
  const fromRate = FX_RATES_PER_USD[from];
  const toRate = FX_RATES_PER_USD[toCurrency];
  if (!fromRate || !toRate) return amount;
  return (amount / fromRate) * toRate;
}

export { displayCurrency, locale };
