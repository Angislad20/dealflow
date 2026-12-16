import { useMutation, useQueryClient } from "@tanstack/solid-query";
import { Download, FileSpreadsheet, Upload, X } from "lucide-solid";
import { For, Show, createSignal } from "solid-js";

import { Badge, Button } from "../../components/ui";
import { API_BASE_URL } from "../../services/api";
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
      setError("Veuillez sélectionner un fichier Excel (.xlsx) ou CSV.");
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
              Importer des entreprises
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
            <div class="flex flex-col justify-between gap-3 rounded-sm border border-border bg-bg/50 p-3.5 sm:flex-row sm:items-center">
              <div class="space-y-0.5">
                <p class="text-xs font-medium text-text">Modèle prêt à l'emploi</p>
                <p class="text-xs text-text-muted">
                  Nom, pays, secteur et données financières (Excel ou CSV).
                </p>
              </div>
              <a
                href={`${API_BASE_URL}/companies/import/template`}
                download="modele_entreprises_dealflow.csv"
                class="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-3 text-xs font-medium text-text hover:bg-surface-subtle"
              >
                <Download size={13} />
                Télécharger le modèle
              </a>
            </div>

            <Show when={error()}>
              <div class="rounded-sm border border-danger/30 bg-danger-soft px-3 py-2 text-xs text-danger">
                {error()}
              </div>
            </Show>

            <label class="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-border-strong bg-bg/50 px-4 py-6 text-center transition-colors hover:border-accent">
              <Show when={selectedFile()} fallback={<Upload size={20} class="text-text-muted" />}>
                <FileSpreadsheet size={20} class="text-accent" />
              </Show>
              <span class="text-sm font-medium text-text">
                {selectedFile() ? selectedFile()!.name : "Choisir un fichier Excel (.xlsx) ou CSV"}
              </span>
              <span class="text-xs text-text-muted">
                Vérification automatique des données et suivi de la source
              </span>
              <input
                type="file"
                accept=".csv,.xlsx,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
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
                    <Badge variant="success">{res().imported} entreprise(s) ajoutée(s)</Badge>
                    <Show when={res().skipped > 0}>
                      <Badge variant="warning">{res().skipped} ligne(s) ignorée(s)</Badge>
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
                {mutation.isPending ? "Import en cours..." : "Importer le fichier"}
              </Button>
            </div>
          </form>
        </div>
      </div>
    </Show>
  );
}
