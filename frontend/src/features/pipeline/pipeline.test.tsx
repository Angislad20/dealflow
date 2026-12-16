import { MemoryRouter, Route, createMemoryHistory } from "@solidjs/router";
import { fireEvent, render, screen } from "@solidjs/testing-library";
import { afterEach, describe, expect, it, vi } from "vitest";

import { QueryProvider, createQueryClient } from "../../app/providers/QueryProvider";
import type { Deal } from "../../services/pipeline";
import { PipelinePage } from "./PipelinePage";

const MOCK_DEAL: Deal = {
  id: "dddddddd-dddd-dddd-dddd-dddddddddddd",
  company_id: "11111111-1111-1111-1111-111111111111",
  company_name: "Teranga Solar Grid SA",
  company_country: "SN",
  company_sector: "energy",
  screening_run_id: null,
  stage: "shortlisted",
  owner_name: "A. Koné",
  notes: "Contrats PPA long terme solides.",
  rejection_reason: null,
  created_at: "2026-01-15T00:00:00Z",
  updated_at: "2026-01-15T00:00:00Z",
  events: [
    {
      id: "e1",
      event_type: "created",
      from_stage: null,
      to_stage: "shortlisted",
      actor: "A. Koné",
      summary: "Entrée dans le pipeline (Présélectionnée).",
      created_at: "2026-01-15T00:00:00Z",
    },
  ],
};

describe("Deal Pipeline Kanban UI", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("renders deals in the 5-stage Kanban and opens detail modal with history", async () => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify([MOCK_DEAL]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );

    const history = createMemoryHistory();
    history.set({ value: "/pipeline" });

    render(() => (
      <QueryProvider client={createQueryClient()}>
        <MemoryRouter history={history}>
          <Route path="/pipeline" component={PipelinePage} />
        </MemoryRouter>
      </QueryProvider>
    ));

    const card = await screen.findByText("Teranga Solar Grid SA");
    expect(card).toBeInTheDocument();
    expect(screen.getByText("Présélectionnée")).toBeInTheDocument();

    fireEvent.click(card);

    expect(
      await screen.findByText("Entrée dans le pipeline (Présélectionnée)."),
    ).toBeInTheDocument();
  });
});
