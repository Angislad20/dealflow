import { useParams } from "@solidjs/router";

import { PageShell } from "../../components/navigation/PageShell";
import { Badge, Card } from "../../components/ui";

export function ScreeningPage() {
  return (
    <PageShell
      title="Moteur de screening"
      description="Sélectionnez une thèse d'investissement et un périmètre d'entreprises pour lancer une évaluation déterministe et reproductible."
    >
      <Card
        title="Nouveau screening"
        subtitle="Calculs quantitatifs déterministes et scoring explicable"
      >
        <p class="text-sm text-text-muted">
          Sélectionnez une thèse d'investissement pour configurer et exécuter un nouveau screening.
        </p>
      </Card>
    </PageShell>
  );
}

export function ScreeningHistoryPage() {
  return (
    <PageShell
      title="Historique des screenings"
      description="Photographies immuables des screenings exécutés, critères appliqués, pondérations et résultats."
    >
      <Card title="Screenings archivés">
        <p class="text-sm text-text-muted">Aucun screening enregistré pour le moment.</p>
      </Card>
    </PageShell>
  );
}

export function ScreeningDetailPage() {
  const params = useParams<{ id: string }>();

  return (
    <PageShell
      title={`Screening #${params.id}`}
      description="Configuration figée, entreprises évaluées et détail explicable des scores."
      actions={<Badge variant="neutral">Réf. {params.id}</Badge>}
    >
      <Card title="Résultats du screening">
        <p class="text-sm text-text-muted">Aucun résultat disponible pour cette référence.</p>
      </Card>
    </PageShell>
  );
}
