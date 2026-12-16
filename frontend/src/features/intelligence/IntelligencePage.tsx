import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { FileText, Send, Sparkles } from "lucide-solid";
import { For, Show, createEffect, createSignal } from "solid-js";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Button, Card, Input } from "../../components/ui";
import { listCompanies } from "../../services/companies";
import {
  analyzeCompany,
  chatInvestmentAssistant,
  listCompanyAnalyses,
  type AIAnalysis,
  type SourceCitation,
} from "../../services/intelligence";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  citations?: SourceCitation[];
}

export function IntelligencePage() {
  const queryClient = useQueryClient();

  const [selectedCompanyId, setSelectedCompanyId] = createSignal("");
  const [documentTitle, setDocumentTitle] = createSignal("");
  const [documentExcerpt, setDocumentExcerpt] = createSignal("");
  const [latestAnalysis, setLatestAnalysis] = createSignal<AIAnalysis | null>(null);
  const [analysisError, setAnalysisError] = createSignal<string | null>(null);

  const [chatScope, setChatScope] = createSignal<"company" | "universe">("company");
  const [question, setQuestion] = createSignal("");
  const [messages, setMessages] = createSignal<ChatMessage[]>([]);
  const [chatError, setChatError] = createSignal<string | null>(null);

  const companiesQuery = useQuery(() => ({
    queryKey: ["companies", "", "", ""],
    queryFn: () => listCompanies({ limit: 200 }),
  }));

  createEffect(() => {
    const items = companiesQuery.data?.items;
    if (items && items.length > 0 && !selectedCompanyId()) {
      setSelectedCompanyId(items[0].id);
    }
  });

  const companyAnalysesQuery = useQuery(() => ({
    queryKey: ["company-analyses", selectedCompanyId()],
    queryFn: () => listCompanyAnalyses(selectedCompanyId()),
    enabled: Boolean(selectedCompanyId()),
  }));

  const displayedAnalysis = () => {
    const current = latestAnalysis();
    if (current && current.company_id === selectedCompanyId()) {
      return current;
    }
    return companyAnalysesQuery.data?.[0] ?? null;
  };

  const analyzeMutation = useMutation(() => ({
    mutationFn: () =>
      analyzeCompany({
        company_id: selectedCompanyId(),
        document_title: documentTitle().trim() || null,
        document_excerpt: documentExcerpt().trim() || null,
      }),
    onSuccess: async (analysis) => {
      setLatestAnalysis(analysis);
      setAnalysisError(null);
      await queryClient.invalidateQueries({
        queryKey: ["company-analyses", selectedCompanyId()],
      });
    },
    onError: (err: Error) => {
      setAnalysisError(err.message);
    },
  }));

  const chatMutation = useMutation(() => ({
    mutationFn: (prompt: string) =>
      chatInvestmentAssistant({
        question: prompt,
        company_id: chatScope() === "company" && selectedCompanyId() ? selectedCompanyId() : null,
      }),
    onSuccess: (response) => {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: response.answer,
          citations: response.citations,
        },
      ]);
      setChatError(null);
    },
    onError: (err: Error) => {
      setChatError(err.message);
    },
  }));

  function handleAnalyze(event: SubmitEvent) {
    event.preventDefault();
    if (!selectedCompanyId()) {
      setAnalysisError("Sélectionnez une entreprise à analyser.");
      return;
    }
    setAnalysisError(null);
    analyzeMutation.mutate();
  }

  function handleAsk(event: SubmitEvent) {
    event.preventDefault();
    const prompt = question().trim();
    if (!prompt) return;
    setMessages((prev) => [...prev, { role: "user", content: prompt }]);
    setQuestion("");
    setChatError(null);
    chatMutation.mutate(prompt);
  }

  return (
    <PageShell
      title="Intelligence IA"
      description="Analyse qualitative, extraction documentaire et assistant d'investissement systématiquement reliés aux sources vérifiées."
    >
      <div class="grid gap-6 xl:grid-cols-5">
        <div class="space-y-5 xl:col-span-3">
          <Card
            title="Analyse qualitative & documentaire"
            subtitle="Les conclusions s'appuient sur la fiche entreprise, les états financiers et tout extrait de rapport fourni"
          >
            <form onSubmit={handleAnalyze} class="space-y-4">
              <Show when={analysisError()}>
                <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                  {analysisError()}
                </div>
              </Show>

              <div class="grid gap-3 sm:grid-cols-2">
                <div class="flex flex-col gap-1.5">
                  <label for="ai-company" class="text-xs font-medium text-text">
                    Entreprise cible
                  </label>
                  <select
                    id="ai-company"
                    value={selectedCompanyId()}
                    onChange={(e) => {
                      setSelectedCompanyId(e.currentTarget.value);
                      setLatestAnalysis(null);
                    }}
                    class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
                  >
                    <For each={companiesQuery.data?.items ?? []}>
                      {(company) => (
                        <option value={company.id}>
                          {company.name} ({company.country})
                        </option>
                      )}
                    </For>
                  </select>
                </div>

                <Input
                  label="Titre du document (optionnel)"
                  placeholder="ex. Rapport annuel 2025"
                  value={documentTitle()}
                  onInput={(e) => setDocumentTitle(e.currentTarget.value)}
                />
              </div>

              <div class="flex flex-col gap-1.5">
                <label for="ai-excerpt" class="text-xs font-medium text-text">
                  Extrait de rapport ou note documentaire (optionnel)
                </label>
                <textarea
                  id="ai-excerpt"
                  rows={3}
                  value={documentExcerpt()}
                  onInput={(e) => setDocumentExcerpt(e.currentTarget.value)}
                  placeholder="Collez un extrait de rapport annuel, de mémo ou de présentation managériale..."
                  class="w-full rounded-sm border border-border-strong bg-surface px-3 py-2 text-sm text-text placeholder:text-text-muted/70 focus:border-accent focus:outline-none"
                />
              </div>

              <div class="flex justify-end">
                <Button type="submit" disabled={analyzeMutation.isPending || !selectedCompanyId()}>
                  <Sparkles size={14} />
                  {analyzeMutation.isPending ? "Analyse en cours..." : "Lancer l'analyse"}
                </Button>
              </div>
            </form>
          </Card>

          <Show when={displayedAnalysis()}>
            {(analysis) => (
              <Card
                title="Synthèse d'analyse"
                subtitle={`Moteur : ${analysis().model_name}`}
                actions={
                  <Badge variant="accent">
                    {analysis().analysis_type === "document"
                      ? "Analyse documentaire"
                      : "Analyse qualitative"}
                  </Badge>
                }
              >
                <div class="space-y-4 text-sm">
                  <p class="leading-relaxed text-text">{analysis().summary}</p>

                  <div class="grid gap-4 border-t border-border pt-4 sm:grid-cols-2">
                    <div>
                      <h3 class="text-xs font-semibold tracking-wider text-text-muted uppercase">
                        Modèle économique
                      </h3>
                      <p class="mt-1.5 text-xs leading-relaxed text-text">
                        {analysis().business_model}
                      </p>
                    </div>
                    <div>
                      <h3 class="text-xs font-semibold tracking-wider text-text-muted uppercase">
                        Positionnement concurrentiel
                      </h3>
                      <p class="mt-1.5 text-xs leading-relaxed text-text">
                        {analysis().competitive_position}
                      </p>
                    </div>
                  </div>

                  <div class="grid gap-4 border-t border-border pt-4 sm:grid-cols-3">
                    <div>
                      <h3 class="text-xs font-semibold text-success">Opportunités</h3>
                      <ul class="mt-1.5 space-y-1 text-xs text-text">
                        <For each={analysis().growth_opportunities}>
                          {(item) => <li>• {item}</li>}
                        </For>
                      </ul>
                    </div>
                    <div>
                      <h3 class="text-xs font-semibold text-danger">Risques opérationnels</h3>
                      <ul class="mt-1.5 space-y-1 text-xs text-text">
                        <For each={analysis().operational_risks}>{(item) => <li>• {item}</li>}</For>
                      </ul>
                    </div>
                    <div>
                      <h3 class="text-xs font-semibold text-text-muted">Signaux stratégiques</h3>
                      <ul class="mt-1.5 space-y-1 text-xs text-text">
                        <For each={analysis().strategic_signals}>{(item) => <li>• {item}</li>}</For>
                      </ul>
                    </div>
                  </div>

                  <div class="border-t border-border pt-3">
                    <p class="mb-2 flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                      <FileText size={13} />
                      Sources citées
                    </p>
                    <div class="flex flex-wrap gap-1.5">
                      <For each={analysis().sources}>
                        {(src) => (
                          <Badge variant="neutral" title={src.reference}>
                            {src.label}
                          </Badge>
                        )}
                      </For>
                    </div>
                  </div>
                </div>
              </Card>
            )}
          </Show>
        </div>

        <Card
          title="Assistant d'investissement"
          subtitle="Interrogez les données financières et analyses sans extrapolation"
          class="flex flex-col xl:col-span-2"
        >
          <div class="flex h-full flex-col gap-4">
            <div class="flex gap-2">
              <button
                type="button"
                onClick={() => setChatScope("company")}
                class={`cursor-pointer rounded-sm border px-2.5 py-1 text-xs font-medium ${
                  chatScope() === "company"
                    ? "border-accent bg-accent/15 text-text"
                    : "border-border-strong bg-surface text-text-muted"
                }`}
              >
                Entreprise sélectionnée
              </button>
              <button
                type="button"
                onClick={() => setChatScope("universe")}
                class={`cursor-pointer rounded-sm border px-2.5 py-1 text-xs font-medium ${
                  chatScope() === "universe"
                    ? "border-accent bg-accent/15 text-text"
                    : "border-border-strong bg-surface text-text-muted"
                }`}
              >
                Tout l'univers
              </button>
            </div>

            <div class="min-h-72 flex-1 space-y-3 overflow-y-auto rounded-sm border border-border bg-bg/50 p-3">
              <Show
                when={messages().length > 0}
                fallback={
                  <p class="text-xs text-text-muted">
                    Posez une question sur les performances financières, la dette, la croissance ou
                    le positionnement d'une entreprise.
                  </p>
                }
              >
                <For each={messages()}>
                  {(msg) => (
                    <div
                      class={`rounded-sm p-3 text-xs ${
                        msg.role === "user"
                          ? "ml-6 bg-[#242424] text-[#F4F1EB] dark:bg-accent dark:text-[#242424]"
                          : "mr-4 border border-border bg-surface text-text"
                      }`}
                    >
                      <p class="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                      <Show when={msg.citations && msg.citations.length > 0}>
                        <div class="mt-2 flex flex-wrap gap-1 border-t border-border pt-2">
                          <For each={msg.citations}>
                            {(cit) => <Badge variant="neutral">{cit.label}</Badge>}
                          </For>
                        </div>
                      </Show>
                    </div>
                  )}
                </For>
              </Show>
            </div>

            <Show when={chatError()}>
              <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {chatError()}
              </div>
            </Show>

            <form onSubmit={handleAsk} class="flex gap-2">
              <input
                type="text"
                value={question()}
                onInput={(e) => setQuestion(e.currentTarget.value)}
                placeholder="Poser une question à l'assistant..."
                aria-label="Question pour l'assistant d'investissement"
                class="h-9 flex-1 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text placeholder:text-text-muted/70 focus:border-accent focus:outline-none"
              />
              <Button
                type="submit"
                size="md"
                disabled={chatMutation.isPending || !question().trim()}
              >
                <Send size={14} />
              </Button>
            </form>
          </div>
        </Card>
      </div>
    </PageShell>
  );
}
