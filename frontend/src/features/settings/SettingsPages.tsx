import { PageShell } from "../../components/navigation/PageShell";
import { Card } from "../../components/ui";

export function ThesesPage() {
  return (
    <PageShell
      title="Thèses d'investissement"
      description="Paramétrez les géographies cibles, secteurs prioritaires, critères financiers et pondérations du scoring."
    >
      <Card title="Pondérations par défaut" subtitle="Personnalisables pour chaque thèse">
        <dl class="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Performance financière</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">35 %</dd>
          </div>
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Qualité opérationnelle</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">20 %</dd>
          </div>
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Adéquation stratégique</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">30 %</dd>
          </div>
          <div class="rounded-sm border border-border p-3">
            <dt class="text-xs text-text-muted">Profil de risque</dt>
            <dd class="mt-1 text-lg font-semibold tabular-nums">15 %</dd>
          </div>
        </dl>
      </Card>
    </PageShell>
  );
}

export function DataSourcesPage() {
  return (
    <PageShell
      title="Sources de données"
      description="Gestion des imports manuels (CSV, Excel, PDF) et des registres publics autorisés."
    >
      <Card title="Sources connectées">
        <p class="text-sm text-text-muted">
          Chaque donnée importée conserve sa provenance, sa date et son statut de validation.
        </p>
      </Card>
    </PageShell>
  );
}

export function PreferencesPage() {
  return (
    <PageShell
      title="Préférences"
      description="Paramètres d'affichage de l'espace de travail, devise par défaut et préférences analytiques."
    >
      <Card title="Apparence">
        <p class="text-sm text-text-muted">
          Utilisez le bouton dans l'en-tête pour basculer entre le thème clair et le thème sombre.
        </p>
      </Card>
    </PageShell>
  );
}
