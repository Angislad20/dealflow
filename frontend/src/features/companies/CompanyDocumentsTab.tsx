import { useMutation, useQuery, useQueryClient } from "@tanstack/solid-query";
import { Check, FileText, Sparkles, Trash2, Upload } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { Badge, Button, Card, Input } from "../../components/ui";
import { upsertFinancialRecord } from "../../services/companies";
import {
  deleteCompanyDocument,
  extractDocumentFinancials,
  listCompanyDocuments,
  uploadCompanyDocument,
  type DocumentType,
  type ExtractedFinancialsProposal,
} from "../../services/documents";
import { locale } from "../../stores/preferences";

export interface CompanyDocumentsTabProps {
  companyId: string;
}

const DOC_TYPE_LABELS_FR: Record<DocumentType, string> = {
  annual_report: "Rapport annuel",
  financial_statement: "États financiers",
  memo: "Mémo",
  other: "Autre",
};

const DOC_TYPE_LABELS_EN: Record<DocumentType, string> = {
  annual_report: "Annual Report",
  financial_statement: "Financial Statements",
  memo: "Memo",
  other: "Other",
};

function formatFileSize(bytes: number): string {
  if (bytes >= 1_000_000) return `${(bytes / 1_000_000).toFixed(1)} Mo`;
  return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

export function CompanyDocumentsTab(props: CompanyDocumentsTabProps) {
  const queryClient = useQueryClient();
  const isEn = () => locale() === "en";

  const [selectedFile, setSelectedFile] = createSignal<File | null>(null);
  const [docType, setDocType] = createSignal<DocumentType>("annual_report");
  const [uploadYear, setUploadYear] = createSignal("2025");
  const [uploadError, setUploadError] = createSignal<string | null>(null);

  const [proposal, setProposal] = createSignal<ExtractedFinancialsProposal | null>(null);
  const [pYear, setPYear] = createSignal("");
  const [pCurrency, setPCurrency] = createSignal("USD");
  const [pRevenue, setPRevenue] = createSignal("");
  const [pEbitda, setPEbitda] = createSignal("");
  const [pNetIncome, setPNetIncome] = createSignal("");
  const [pDebt, setPDebt] = createSignal("");
  const [pCash, setPCash] = createSignal("");
  const [savedNotice, setSavedNotice] = createSignal<string | null>(null);

  const docsQuery = useQuery(() => ({
    queryKey: ["company-documents", props.companyId],
    queryFn: () => listCompanyDocuments(props.companyId),
  }));

  const uploadMutation = useMutation(() => ({
    mutationFn: () => {
      const file = selectedFile();
      if (!file) throw new Error("No file selected");
      const yr = uploadYear().trim() ? Number(uploadYear()) : null;
      return uploadCompanyDocument(props.companyId, file, docType(), yr);
    },
    onSuccess: async () => {
      setSelectedFile(null);
      setUploadError(null);
      await queryClient.invalidateQueries({ queryKey: ["company-documents", props.companyId] });
    },
    onError: (err: Error) => {
      setUploadError(err.message);
    },
  }));

  const extractMutation = useMutation(() => ({
    mutationFn: (documentId: string) => extractDocumentFinancials(props.companyId, documentId),
    onSuccess: (data) => {
      setProposal(data);
      setSavedNotice(null);
      setPYear(data.fiscal_year !== null ? String(data.fiscal_year) : "2025");
      setPCurrency(data.currency || "USD");
      setPRevenue(data.revenue ?? "");
      setPEbitda(data.ebitda ?? "");
      setPNetIncome(data.net_income ?? "");
      setPDebt(data.total_debt ?? "");
      setPCash(data.cash ?? "");
    },
  }));

  const saveValidatedMutation = useMutation(() => ({
    mutationFn: () => {
      const current = proposal();
      if (!current) throw new Error("No proposal");
      return upsertFinancialRecord(props.companyId, {
        fiscal_year: Number(pYear()),
        currency: pCurrency().trim().toUpperCase() || "USD",
        revenue: pRevenue().trim() || null,
        ebitda: pEbitda().trim() || null,
        net_income: pNetIncome().trim() || null,
        total_debt: pDebt().trim() || null,
        cash: pCash().trim() || null,
        source_name: current.filename,
        source_type: "pdf_extraction",
        validation_status: "verified",
      });
    },
    onSuccess: async () => {
      setProposal(null);
      setSavedNotice(
        isEn()
          ? "Financial record validated and saved with PDF provenance."
          : "Exercice validé et enregistré dans Finances avec traçabilité PDF.",
      );
      await queryClient.invalidateQueries({ queryKey: ["company", props.companyId] });
      await queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
  }));

  const deleteMutation = useMutation(() => ({
    mutationFn: (documentId: string) => deleteCompanyDocument(props.companyId, documentId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company-documents", props.companyId] });
    },
  }));

  function handleUpload(event: SubmitEvent) {
    event.preventDefault();
    if (!selectedFile()) {
      setUploadError(isEn() ? "Select a PDF file first." : "Sélectionnez un fichier PDF.");
      return;
    }
    setUploadError(null);
    uploadMutation.mutate();
  }

  function handleValidate(event: SubmitEvent) {
    event.preventDefault();
    saveValidatedMutation.mutate();
  }

  return (
    <div class="space-y-5">
      <Card
        title={isEn() ? "Upload Corporate PDF" : "Ajouter un document PDF"}
        subtitle={
          isEn()
            ? "Annual reports, audited statements, or investment memos (max 15 MB)"
            : "Rapports annuels, états financiers audités ou mémos (15 Mo max)"
        }
      >
        <form onSubmit={handleUpload} class="space-y-4">
          <Show when={uploadError()}>
            <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
              {uploadError()}
            </div>
          </Show>

          <div class="grid gap-3 sm:grid-cols-3">
            <div class="flex flex-col gap-1.5">
              <label for="doc-type" class="text-xs font-medium text-text">
                {isEn() ? "Document type" : "Type de document"}
              </label>
              <select
                id="doc-type"
                value={docType()}
                onChange={(e) => setDocType(e.currentTarget.value as DocumentType)}
                class="h-9 rounded-sm border border-border-strong bg-surface px-3 text-sm text-text focus:border-accent focus:outline-none"
              >
                <option value="annual_report">{isEn() ? "Annual Report" : "Rapport annuel"}</option>
                <option value="financial_statement">
                  {isEn() ? "Financial Statements" : "États financiers"}
                </option>
                <option value="memo">{isEn() ? "Memo" : "Mémo"}</option>
                <option value="other">{isEn() ? "Other" : "Autre"}</option>
              </select>
            </div>

            <Input
              label={isEn() ? "Fiscal year" : "Exercice"}
              type="number"
              value={uploadYear()}
              onInput={(e) => setUploadYear(e.currentTarget.value)}
            />

            <div class="flex flex-col gap-1.5">
              <span class="text-xs font-medium text-text">
                {isEn() ? "PDF file" : "Fichier PDF"}
              </span>
              <label class="flex h-9 cursor-pointer items-center justify-center gap-2 rounded-sm border border-dashed border-border-strong bg-bg/50 px-3 text-xs font-medium text-text hover:border-accent">
                <Upload size={14} />
                <span class="truncate">
                  {selectedFile()
                    ? selectedFile()!.name
                    : isEn()
                      ? "Choose PDF..."
                      : "Choisir un PDF..."}
                </span>
                <input
                  type="file"
                  accept=".pdf,application/pdf"
                  class="hidden"
                  onChange={(e) => setSelectedFile(e.currentTarget.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          <div class="flex justify-end">
            <Button type="submit" size="sm" disabled={uploadMutation.isPending || !selectedFile()}>
              <Upload size={13} />
              {uploadMutation.isPending
                ? isEn()
                  ? "Uploading..."
                  : "Envoi en cours..."
                : isEn()
                  ? "Upload PDF"
                  : "Téléverser le PDF"}
            </Button>
          </div>
        </form>
      </Card>

      <Show when={savedNotice()}>
        <div class="flex items-center gap-2 rounded-sm border border-success/30 bg-success-soft px-4 py-2.5 text-xs font-medium text-success">
          <Check size={14} />
          {savedNotice()}
        </div>
      </Show>

      <Show when={proposal()}>
        {(prop) => (
          <Card
            title={
              isEn()
                ? `Review Extracted Financials — ${prop().filename}`
                : `Validation des chiffres extraits — ${prop().filename}`
            }
            subtitle={prop().notes}
            actions={
              <div class="flex flex-wrap gap-1">
                <Show when={prop().ocr_used}>
                  <Badge variant="success">OCR Vision</Badge>
                </Show>
                <Show when={prop().is_scanned && !prop().ocr_used}>
                  <Badge variant="warning">
                    {isEn() ? "Scanned PDF (OCR required)" : "PDF scanné (OCR requis)"}
                  </Badge>
                </Show>
                <For each={prop().page_references}>
                  {(ref) => <Badge variant="accent">{ref}</Badge>}
                </For>
              </div>
            }
          >
            <form onSubmit={handleValidate} class="space-y-4">
              <div class="grid gap-3 sm:grid-cols-3 lg:grid-cols-4">
                <Input
                  label={isEn() ? "Fiscal year *" : "Exercice *"}
                  type="number"
                  value={pYear()}
                  onInput={(e) => setPYear(e.currentTarget.value)}
                  required
                />
                <Input
                  label={isEn() ? "Currency" : "Devise"}
                  maxLength={3}
                  value={pCurrency()}
                  onInput={(e) => setPCurrency(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Revenue" : "Chiffre d'affaires"}
                  type="number"
                  step="any"
                  value={pRevenue()}
                  onInput={(e) => setPRevenue(e.currentTarget.value)}
                />
                <Input
                  label="EBITDA"
                  type="number"
                  step="any"
                  value={pEbitda()}
                  onInput={(e) => setPEbitda(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Net income" : "Résultat net"}
                  type="number"
                  step="any"
                  value={pNetIncome()}
                  onInput={(e) => setPNetIncome(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Total debt" : "Dette totale"}
                  type="number"
                  step="any"
                  value={pDebt()}
                  onInput={(e) => setPDebt(e.currentTarget.value)}
                />
                <Input
                  label={isEn() ? "Cash" : "Trésorerie"}
                  type="number"
                  step="any"
                  value={pCash()}
                  onInput={(e) => setPCash(e.currentTarget.value)}
                />
              </div>

              <div class="flex justify-end gap-2 border-t border-border pt-3">
                <Button variant="secondary" size="sm" onClick={() => setProposal(null)}>
                  {isEn() ? "Cancel" : "Annuler"}
                </Button>
                <Button type="submit" size="sm" disabled={saveValidatedMutation.isPending}>
                  <Check size={13} />
                  {saveValidatedMutation.isPending
                    ? isEn()
                      ? "Saving..."
                      : "Enregistrement..."
                    : isEn()
                      ? "Validate & Save to Financials"
                      : "Valider et enregistrer dans Finances"}
                </Button>
              </div>
            </form>
          </Card>
        )}
      </Show>

      <Card title={isEn() ? "Uploaded Documents" : "Documents associés"} padded={false}>
        <Show when={docsQuery.isPending}>
          <div class="p-6 text-sm text-text-muted">
            {isEn() ? "Loading documents..." : "Chargement des documents..."}
          </div>
        </Show>

        <Show when={docsQuery.isSuccess && docsQuery.data}>
          {(docs) => (
            <Show
              when={docs().length > 0}
              fallback={
                <div class="p-6 text-sm text-text-muted">
                  {isEn()
                    ? "No PDF documents uploaded for this company yet."
                    : "Aucun document PDF associé à cette entreprise pour le moment."}
                </div>
              }
            >
              <ul class="divide-y divide-border">
                <For each={docs()}>
                  {(doc) => (
                    <li class="flex flex-col justify-between gap-3 px-5 py-3.5 sm:flex-row sm:items-center">
                      <div class="flex items-start gap-3">
                        <FileText size={18} class="mt-0.5 shrink-0 text-accent" />
                        <div>
                          <p class="text-sm font-medium text-text">{doc.filename}</p>
                          <div class="mt-1 flex flex-wrap items-center gap-2 text-xs text-text-muted">
                            <Badge variant="neutral">
                              {isEn()
                                ? DOC_TYPE_LABELS_EN[doc.document_type]
                                : DOC_TYPE_LABELS_FR[doc.document_type]}
                            </Badge>
                            <Show when={doc.fiscal_year}>
                              <span>{doc.fiscal_year}</span>
                            </Show>
                            <span>
                              {doc.page_count} {isEn() ? "page(s)" : "page(s)"}
                            </span>
                            <span>{formatFileSize(doc.file_size)}</span>
                            <Show when={doc.extraction_method === "vision_ocr"}>
                              <Badge variant="accent">OCR Vision</Badge>
                            </Show>
                            <Show when={doc.extraction_method === "ocr_required"}>
                              <Badge variant="warning">
                                {isEn() ? "Scanned PDF (OCR required)" : "PDF scanné (OCR requis)"}
                              </Badge>
                            </Show>
                          </div>
                        </div>
                      </div>

                      <div class="flex items-center gap-2">
                        <Button
                          variant="secondary"
                          size="sm"
                          disabled={extractMutation.isPending}
                          onClick={() => extractMutation.mutate(doc.id)}
                        >
                          <Sparkles size={13} />
                          {isEn() ? "Extract figures" : "Extraire les chiffres"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Supprimer ${doc.filename}`}
                          onClick={() => deleteMutation.mutate(doc.id)}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </li>
                  )}
                </For>
              </ul>
            </Show>
          )}
        </Show>
      </Card>
    </div>
  );
}
