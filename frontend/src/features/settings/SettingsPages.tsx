import { PageShell } from "../../components/navigation/PageShell";
import { Card } from "../../components/ui";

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
