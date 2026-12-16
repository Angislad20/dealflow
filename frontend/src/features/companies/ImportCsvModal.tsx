import { useMutation, useQueryClient } from "@tanstack/solid-query";
import { Upload, X } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { Badge, Button } from "../../components/ui";
import { importCompaniesCsv, type CSVImportResponse } from "../../services/companies";

export interface ImportCsvModalProps {
  open: boolean;
  onClose: () => void;
}

export function ImportCsvModal(props: ImportCsvModalProps) {
  const queryClient = useQueryClient();

  const [selectedFile, setSelectedFile] = createSignal<File | null>(null);
  const [result, setResult] = createSignal<CSVImportResponse | null>(null);
  const [error, setError] = createSignal<string | null>(null);

  const mutation = useMutation(() => ({
    mutationFn: (file: File) => importCompaniesCsv(file),
    onSuccess: async (data) => {
      setResult(data);
      setError(null);
      await queryClient.invalidateQueries({ queryKey: ["companies"] });
    },
    onError: (err: Error) => {
      setError(err.message);
    },
  }));

  function handleClose() {
    setSelectedFile(null);
    setResult(null);
    setError(null);
    props.onClose();
  }

  function handleSubmit(event: SubmitEvent) {
    event.preventDefault();
    const file = selectedFile();
    if (!file) {
      setError("Veuillez sélectionner un fichier .csv.");
      return;
    }
    setError(null);
    mutation.mutate(file);
  }

  return (
    <Show when={props.open}>
      <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="import-csv-title"
          class="w-full max-w-lg rounded-sm border border-border bg-surface shadow-xl"
        >
          <div class="flex items-center justify-between border-b border-border px-5 py-3.5">
            <h3 id="import-csv-title" class="text-sm font-semibold text-text">
              Importer des entreprises (CSV)
            </h3>
            <button
              type="button"
              onClick={handleClose}
              class="rounded-sm p-1 text-text-muted hover:bg-surface-subtle hover:text-text"
              aria-label="Fermer la fenêtre"
            >
              <X size={16} />
            </button>
          </div>

          <form onSubmit={handleSubmit} class="space-y-4 p-5">
            <p class="text-xs leading-relaxed text-text-muted">
              Colonnes requises : <code class="text-text">name</code>,{" "}
              <code class="text-text">country</code> (CI/SN/GH),{" "}
              <code class="text-text">sector</code>. Optionnelles :{" "}
              <code class="text-text">
                city, currency, fiscal_year, revenue, ebitda, net_income, is_synthetic
              </code>
              .
            </p>

            <Show when={error()}>
              <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {error()}
              </div>
            </Show>

            <label class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-border-strong bg-bg/50 px-4 py-6 text-center hover:border-accent">
              <Upload size={20} class="text-text-muted" />
              <span class="text-sm font-medium text-text">
                {selectedFile() ? selectedFile()!.name : "Sélectionner un fichier CSV (UTF-8)"}
              </span>
              <span class="text-xs text-text-muted">
                Validation ligne par ligne avec traçabilité de provenance
              </span>
              <input
                type="file"
                accept=".csv,text/csv"
                class="hidden"
                onChange={(e) => {
                  const file = e.currentTarget.files?.[0] ?? null;
                  setSelectedFile(file);
                  setResult(null);
                  setError(null);
                }}
              />
            </label>

            <Show when={result()}>
              {(res) => (
                <div class="space-y-2 rounded-sm border border-border bg-bg/60 p-3 text-xs">
                  <div class="flex items-center gap-2">
                    <Badge variant="success">{res().imported} importée(s)</Badge>
                    <Show when={res().skipped > 0}>
                      <Badge variant="warning">{res().skipped} ignorée(s)</Badge>
                    </Show>
                  </div>
                  <Show when={res().errors.length > 0}>
                    <ul class="max-h-32 space-y-1 overflow-y-auto pt-1 text-danger">
                      <For each={res().errors}>
                        {(item) => (
                          <li>
                            Ligne {item.row} : {item.error}
                          </li>
                        )}
                      </For>
                    </ul>
                  </Show>
                </div>
              )}
            </Show>

            <div class="flex justify-end gap-2 border-t border-border pt-4">
              <Button variant="secondary" onClick={handleClose}>
                Fermer
              </Button>
              <Button type="submit" disabled={mutation.isPending || !selectedFile()}>
                {mutation.isPending ? "Import en cours..." : "Lancer l'import"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Show>
  );
}
