import { PageShell } from "../../components/navigation/PageShell";
import { Card } from "../../components/ui";

export function DashboardPage() {
  return (
    <PageShell
      title="Vue d'ensemble"
      description="Suivi quotidien de votre univers d'entreprises, des screenings et des opportunités prioritaires."
    >
      <div class="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card title="Entreprises suivies">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">Univers CI · SN · GH</p>
        </Card>
        <Card title="Éligibles aux thèses">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">Critères actifs</p>
        </Card>
        <Card title="Screenings exécutés">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">Historique archivé</p>
        </Card>
        <Card title="Opportunités actives">
          <p class="text-2xl font-semibold tabular-nums">—</p>
          <p class="mt-1 text-xs text-text-muted">En cours d'analyse</p>
        </Card>
      </div>
    </PageShell>
  );
}
