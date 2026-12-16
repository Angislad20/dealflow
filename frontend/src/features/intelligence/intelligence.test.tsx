import { MemoryRouter, Route, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { QueryProvider, createQueryClient } from "../../app/providers/QueryProvider";
import type { AIAnalysis, ChatResponse } from "../../services/intelligence";
import { IntelligencePage } from "./IntelligencePage";

const MOCK_ANALYSIS: AIAnalysis = {
  id: "a1",
  company_id: "11111111-1111-1111-1111-111111111111",
  analysis_type: "qualitative",
  provider_name: "grounded-engine",
  model_name: "dealflow-grounded-v1",
  summary: "Lagune PayTech CI affiche une croissance solide en Côte d'Ivoire.",
  business_model: "Infrastructure B2B d'encaissement.",
  competitive_position: "Acteur bien positionné en zone UEMOA.",
  growth_opportunities: ["Expansion régionale"],
  operational_risks: ["Risque réglementaire"],
  strategic_signals: ["3 exercices historisés"],
  sources: [
    {
      id: "S1",
      label: "Fiche entreprise — Lagune PayTech CI",
      source_type: "synthetic",
      reference: "Dataset v1",
    },
  ],
  created_at: "2026-01-15T00:00:00Z",
};

const MOCK_CHAT: ChatResponse = {
  answer: "Le chiffre d'affaires 2025 s'élève à 18.4M USD.",
  citations: MOCK_ANALYSIS.sources,
  provider_name: "grounded-engine",
  model_name: "dealflow-grounded-v1",
};

describe("AI Intelligence UI", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("runs qualitative analysis and answers assistant questions with citations", async () => {
    vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes("/companies")) {
        return new Response(
          JSON.stringify({
            items: [
              {
                id: "11111111-1111-1111-1111-111111111111",
                name: "Lagune PayTech CI",
                country: "CI",
                sector: "financial_services",
              },
            ],
            total: 1,
            limit: 200,
            offset: 0,
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }
      if (url.includes("/intelligence/company/")) {
        return new Response(JSON.stringify([]), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      if (url.includes("/intelligence/analyze")) {
        return new Response(JSON.stringify(MOCK_ANALYSIS), {
          status: 201,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(MOCK_CHAT), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    });

    const history = createMemoryHistory();
    history.set({ value: "/intelligence" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/intelligence" component={IntelligencePage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    await screen.findByText("Lagune PayTech CI (CI)");
    fireEvent.click(screen.getByRole("button", { name: "Lancer l'analyse" }));

    expect(
      await screen.findByText("Lagune PayTech CI affiche une croissance solide en Côte d'Ivoire."),
    ).toBeInTheDocument();
    expect(screen.getByText("[S1]")).toBeInTheDocument();
    expect(screen.getByText("Fiche entreprise — Lagune PayTech CI")).toBeInTheDocument();

    const chatInput = screen.getByLabelText("Question pour l'assistant d'investissement");
    fireEvent.input(chatInput, { target: { value: "Quel est le CA 2025 ?" } });
    fireEvent.click(screen.getByRole("button", { name: "Envoyer" }));

    expect(
      await screen.findByText("Le chiffre d'affaires 2025 s'élève à 18.4M USD."),
    ).toBeInTheDocument();
  });
});
