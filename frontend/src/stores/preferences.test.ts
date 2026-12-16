import { beforeEach, describe, expect, it } from "vitest";

import { t } from "../i18n/translations";
import { formatCountry, formatMoney, formatSector } from "../services/format";
import {
  convertAmount,
  displayCurrency,
  locale,
  setDisplayCurrency,
  setLocale,
} from "./preferences";

describe("Preferences store (i18n & currency)", () => {
  beforeEach(() => {
    window.localStorage.clear();
    setLocale("fr");
    setDisplayCurrency("USD");
  });

  it("switches locale between French and English and translates labels", () => {
    expect(locale()).toBe("fr");
    expect(t("nav.dashboard")).toBe("Tableau de bord");
    expect(formatSector("energy")).toBe("Énergie");
    expect(formatCountry("SN")).toBe("Sénégal");

    setLocale("en");

    expect(locale()).toBe("en");
    expect(document.documentElement.lang).toBe("en");
    expect(t("nav.dashboard")).toBe("Dashboard");
    expect(formatSector("energy")).toBe("Energy");
    expect(formatCountry("SN")).toBe("Senegal");
  });

  it("converts and formats amounts across USD, EUR, XOF and GHS", () => {
    expect(displayCurrency()).toBe("USD");
    expect(formatMoney("10000000", "USD")).toBe("10.0M USD");

    setDisplayCurrency("XOF");
    expect(convertAmount(1_000_000, "USD", "XOF")).toBe(605_000_000);
    expect(formatMoney("1000000", "USD")).toBe("605.0M XOF");

    setDisplayCurrency("EUR");
    expect(formatMoney("10000000", "USD")).toBe("9.2M EUR");
  });
});
