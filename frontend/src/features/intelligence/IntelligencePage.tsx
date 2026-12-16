import { PageShell } from "../../components/navigation/PageShell";
import { Card } from "../../components/ui";

export function IntelligencePage() {
  return (
    <PageShell
      title="Intelligence IA"
      description="Analyse documentaire, évaluation qualitative et assistant conversationnel adossé aux sources disponibles."
    >
      <Card
        title="Analyse qualitative & assistant d'investissement"
        subtitle="Conclusions systématiquement reliées aux documents et données vérifiées"
      >
        <p class="text-sm text-text-muted">
          Sélectionnez une entreprise ou importez un rapport annuel pour lancer une analyse
          documentaire ou interroger l'assistant.
        </p>
      </Card>
    </PageShell>
  );
}
