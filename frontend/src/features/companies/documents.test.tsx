import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { QueryProvider, createQueryClient } from "../../app/providers/QueryProvider";
import type { CompanyDocument, ExtractedFinancialsProposal } from "../../services/documents";
import { CompanyDocumentsTab } from "./CompanyDocumentsTab";

const MOCK_DOC: CompanyDocument = {
  id: "doc-1",
  company_id: "comp-1",
  filename: "rapport_annuel_2025.pdf",
  content_type: "application/pdf",
  file_size: 245000,
  page_count: 42,
  document_type: "annual_report",
  fiscal_year: 2025,
  text_preview: "[Page 1] Chiffre d'affaires 2025...",
  is_scanned: false,
  extraction_method: "native_text",
  created_at: "2026-01-15T00:00:00Z",
};

const MOCK_PROPOSAL: ExtractedFinancialsProposal = {
  document_id: "doc-1",
  filename: "rapport_annuel_2025.pdf",
  fiscal_year: 2025,
  currency: "USD",
  revenue: "32000000",
  ebitda: "7800000",
  net_income: "4100000",
  total_debt: "9000000",
  cash: "3500000",
  equity: null,
  page_references: ["[Page 12]", "[Page 18]"],
  notes: "Extraction IA prête pour validation.",
  provider_name: "gemini/gemini-3.5-flash-lite",
  is_scanned: false,
  ocr_used: false,
};

describe("CompanyDocumentsTab", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("lists PDF documents and opens human validation form on extract", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/extract-financials")) {
        return new Response(JSON.stringify(MOCK_PROPOSAL), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify([MOCK_DOC]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <CompanyDocumentsTab companyId="comp-1" />
      </QueryProvider>
    ));

    expect(await screen.findByText("rapport_annuel_2025.pdf")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Extraire les chiffres" }));

    expect(
      await screen.findByText("Validation des chiffres extraits — rapport_annuel_2025.pdf"),
    ).toBeInTheDocument();
    expect(screen.getByText("[Page 12]")).toBeInTheDocument();
  });
});
