import { PageShell } from "../../components/navigation/PageShell";
import { Card } from "../../components/ui";

export function RankingsPage() {
  return (
    <PageShell
      title="Classement des opportunités"
      description="Hiérarchisation explicable des entreprises évaluées avec scores par pilier, points forts, limites et données manquantes."
    >
      <Card title="Entreprises classées">
        <p class="text-sm text-text-muted">
          Lancez un screening pour générer le classement détaillé sur les piliers Financier,
          Opérationnel, Stratégique et Risque.
        </p>
      </Card>
    </PageShell>
  );
}

export function RankingsComparePage() {
  return (
    <PageShell
      title="Comparaison côte à côte"
      description="Comparez deux à trois entreprises selon une même thèse d'investissement."
    >
      <Card title="Matrice de comparaison">
        <p class="text-sm text-text-muted">
          Sélectionnez des entreprises depuis le classement pour comparer leurs ratios financiers et
          leurs contributions au score.
        </p>
      </Card>
    </PageShell>
  );
}
