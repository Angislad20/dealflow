import { locale, type Locale } from "../stores/preferences";

export const TRANSLATIONS = {
  fr: {
    // Navigation
    "nav.workspace": "Espace de travail",
    "nav.configuration": "Configuration",
    "nav.dashboard": "Tableau de bord",
    "nav.companies": "Entreprises",
    "nav.screening": "Screening",
    "nav.rankings": "Classements",
    "nav.intelligence": "Intelligence IA",
    "nav.pipeline": "Deal Pipeline",
    "nav.theses": "Thèses d'investissement",
    "nav.dataSources": "Sources de données",
    "nav.preferences": "Paramètres",
    "nav.fundName": "Fonds Afrique de l'Ouest I",
    "nav.mainAria": "Navigation principale",
    "nav.openMenu": "Ouvrir la navigation",
    "nav.closeMenu": "Fermer la navigation",
    "theme.toDark": "Passer au thème sombre",
    "theme.toLight": "Passer au thème clair",
    "theme.light": "Clair",
    "theme.dark": "Sombre",

    // Common
    "common.cancel": "Annuler",
    "common.close": "Fermer",
    "common.save": "Enregistrer",
    "common.saving": "Enregistrement...",
    "common.loading": "Chargement...",
    "common.allCountries": "Tous les pays",
    "common.allSectors": "Tous les secteurs",
    "common.allCurrencies": "Toutes les devises",
    "common.demo": "Démo",
    "common.country": "Pays",
    "common.sector": "Secteur",
    "common.revenue": "Chiffre d'affaires",
    "common.ebitda": "EBITDA",
    "common.margin": "Marge",
    "common.status": "Statut",
    "common.company": "Entreprise",
    "common.companies": "entreprise(s)",

    // Preferences / Settings
    "prefs.title": "Paramètres",
    "prefs.subtitle":
      "Gérez votre espace organisationnel, votre compte, la langue, la devise d'affichage et l'apparence.",
    "prefs.languageTitle": "Langue de l'interface & de l'IA",
    "prefs.languageSubtitle":
      "S'applique immédiatement à tous les écrans ainsi qu'aux réponses de l'assistant IA",
    "prefs.currencyTitle": "Devise d'affichage par défaut",
    "prefs.currencySubtitle":
      "Tous les montants financiers sont convertis de façon homogène à partir de leur devise d'origine",
    "prefs.ratesTitle": "Taux de référence appliqués (base 1 USD)",
    "prefs.themeTitle": "Apparence",
    "prefs.themeSubtitle":
      "Basculez entre le thème clair (Warm Ivory) et le thème sombre (Charcoal)",

    // Dashboard
    "dash.title": "Vue d'ensemble",
    "dash.subtitle":
      "Suivi quotidien de votre univers d'entreprises, des screenings, alertes de qualité et opportunités prioritaires.",
    "dash.runScreening": "Lancer un screening",
    "dash.kpiCompanies": "Entreprises suivies",
    "dash.kpiCompaniesSub": "Univers CI · SN · GH",
    "dash.kpiTheses": "Thèses actives",
    "dash.kpiThesesSub": "Critères configurables",
    "dash.kpiScreenings": "Screenings exécutés",
    "dash.kpiScreeningsSub": "Snapshots archivés",
    "dash.kpiPipeline": "Opportunités en pipeline",
    "dash.kpiPipelineSub": "Hors dossiers rejetés",
    "dash.topOpps": "Opportunités prioritaires",
    "dash.topOppsSub": "Meilleurs scores du dernier screening exécuté",
    "dash.fullRanking": "Classement complet →",
    "dash.noOpps": "Lancez un screening pour identifier les opportunités prioritaires.",
    "dash.alerts": "Alertes & points d'attention",
    "dash.alertsSub": "Données manquantes ou dossiers à vérifier",
    "dash.noAlerts": "Aucune alerte qualité active sur l'univers d'entreprises.",
    "dash.recentScreenings": "Screenings récents",
    "dash.seeAll": "Tout voir →",
    "dash.noScreenings": "Aucun screening exécuté pour le moment.",
    "dash.pipelineActivity": "Activité du pipeline",
    "dash.openKanban": "Ouvrir le Kanban →",
    "dash.noDeals": "Aucune opportunité enregistrée dans le pipeline.",
    "dash.unassigned": "Non assigné",

    // Companies
    "comp.title": "Univers d'entreprises",
    "comp.subtitle":
      "Registre centralisé des entreprises suivies, historiques financiers, imports et provenance des données.",
    "comp.import": "Importer",
    "comp.add": "Ajouter une entreprise",
    "comp.search": "Rechercher une entreprise...",
    "comp.empty":
      "Aucune entreprise ne correspond aux filtres sélectionnés. Ajoutez une entreprise ou importez un fichier.",
    "comp.back": "Retour aux entreprises",
    "comp.addToPipeline": "Ajouter au pipeline",
    "comp.inPipeline": "Dans le pipeline →",
    "comp.tabOverview": "Synthèse",
    "comp.tabFinancials": "Finances",
    "comp.tabDocuments": "Documents",
    "comp.tabAi": "Analyse IA",
    "comp.tabHistory": "Historique de screening",

    // Screening & Rankings
    "scr.title": "Moteur de screening",
    "scr.subtitle":
      "Sélectionnez une thèse d'investissement et un périmètre d'entreprises pour exécuter une évaluation déterministe et explicable.",
    "scr.history": "Historique",
    "scr.launch": "Lancer le screening",
    "scr.running": "Exécution en cours...",
    "rank.title": "Classement des opportunités",
    "rank.subtitle":
      "Hiérarchisation explicable des entreprises évaluées. Sélectionnez 2 ou 3 entreprises pour les comparer côte à côte.",
    "rank.compare": "Comparer",
    "rank.compareTitle": "Comparaison côte à côte",
    "rank.back": "Retour aux classements",
    "rank.follow": "Suivre",
    "rank.added": "Ajouté",
    "rank.reliability": "Fiabilité",
    "rank.reliabilityAll": "Toute fiabilité",
    "rank.reliabilityHigh": "Élevée",
    "rank.reliabilityMedium": "Moyenne",
    "rank.reliabilityLow": "Faible",
    "rank.reliabilityMinMedium": "Fiabilité >= Moyenne",
    "rank.reliabilityMinHigh": "Fiabilité Élevée",
    "rank.reliabilityLowWarn":
      "Score indicatif : données trop incomplètes ou pilier financier absent pour conclure sans vérification.",

    // Intelligence & Pipeline
    "ai.title": "Intelligence IA",
    "ai.subtitle":
      "Analyse qualitative, extraction documentaire et assistant d'investissement systématiquement reliés aux sources vérifiées.",
    "ai.analyzeBtn": "Lancer l'analyse",
    "ai.analyzing": "Analyse en cours...",
    "ai.assistantTitle": "Assistant d'investissement",
    "ai.assistantSub": "Interrogez un dossier précis ou l'ensemble de votre base d'entreprises",
    "ai.send": "Envoyer",
    "ai.clear": "Effacer",
    "pipe.title": "Deal Pipeline",
    "pipe.subtitle":
      "Suivez vos opportunités d'investissement à travers les cinq étapes : glissez-déposez les cartes ou modifiez le statut manuellement.",
    "pipe.add": "Ajouter une opportunité",
    "pipe.emptyCol": "Aucun dossier",

    // Theses
    "theses.title": "Thèses d'investissement",
    "theses.subtitle":
      "Définissez les critères géographiques, sectoriels, financiers et pondérations appliqués par le moteur de screening.",
    "theses.new": "Nouvelle thèse",
  },
  en: {
    // Navigation
    "nav.workspace": "Workspace",
    "nav.configuration": "Configuration",
    "nav.dashboard": "Dashboard",
    "nav.companies": "Companies",
    "nav.screening": "Screening",
    "nav.rankings": "Rankings",
    "nav.intelligence": "AI Intelligence",
    "nav.pipeline": "Deal Pipeline",
    "nav.theses": "Investment Theses",
    "nav.dataSources": "Data Sources",
    "nav.preferences": "Settings",
    "nav.fundName": "West Africa Fund I",
    "nav.mainAria": "Main navigation",
    "nav.openMenu": "Open navigation",
    "nav.closeMenu": "Close navigation",
    "theme.toDark": "Switch to dark theme",
    "theme.toLight": "Switch to light theme",
    "theme.light": "Light",
    "theme.dark": "Dark",

    // Common
    "common.cancel": "Cancel",
    "common.close": "Close",
    "common.save": "Save",
    "common.saving": "Saving...",
    "common.loading": "Loading...",
    "common.allCountries": "All countries",
    "common.allSectors": "All sectors",
    "common.allCurrencies": "All currencies",
    "common.demo": "Demo",
    "common.country": "Country",
    "common.sector": "Sector",
    "common.revenue": "Revenue",
    "common.ebitda": "EBITDA",
    "common.margin": "Margin",
    "common.status": "Status",
    "common.company": "Company",
    "common.companies": "company(ies)",

    // Preferences / Settings
    "prefs.title": "Settings",
    "prefs.subtitle":
      "Manage your workspace organization, account security, interface language, display currency, and theme.",
    "prefs.languageTitle": "Interface & AI Language",
    "prefs.languageSubtitle":
      "Applies immediately across all screens as well as AI assistant responses",
    "prefs.currencyTitle": "Default Display Currency",
    "prefs.currencySubtitle":
      "All financial metrics are consistently converted from their source currency",
    "prefs.ratesTitle": "Reference exchange rates (base 1 USD)",
    "prefs.themeTitle": "Appearance",
    "prefs.themeSubtitle": "Switch between Light (Warm Ivory) and Dark (Charcoal) themes",

    // Dashboard
    "dash.title": "Overview",
    "dash.subtitle":
      "Daily command center for your company universe, screening runs, data quality alerts, and priority opportunities.",
    "dash.runScreening": "Run screening",
    "dash.kpiCompanies": "Tracked companies",
    "dash.kpiCompaniesSub": "CI · SN · GH universe",
    "dash.kpiTheses": "Active theses",
    "dash.kpiThesesSub": "Configurable criteria",
    "dash.kpiScreenings": "Screenings run",
    "dash.kpiScreeningsSub": "Archived snapshots",
    "dash.kpiPipeline": "Active pipeline deals",
    "dash.kpiPipelineSub": "Excluding rejected deals",
    "dash.topOpps": "Priority opportunities",
    "dash.topOppsSub": "Highest scores from the latest screening run",
    "dash.fullRanking": "Full rankings →",
    "dash.noOpps": "Run a screening to surface priority investment opportunities.",
    "dash.alerts": "Alerts & attention items",
    "dash.alertsSub": "Missing financial data or flagged records",
    "dash.noAlerts": "No active data quality alerts across your universe.",
    "dash.recentScreenings": "Recent screenings",
    "dash.seeAll": "View all →",
    "dash.noScreenings": "No screening runs recorded yet.",
    "dash.pipelineActivity": "Pipeline activity",
    "dash.openKanban": "Open Kanban →",
    "dash.noDeals": "No opportunities tracked in the pipeline yet.",
    "dash.unassigned": "Unassigned",

    // Companies
    "comp.title": "Company Universe",
    "comp.subtitle":
      "Centralized registry of tracked companies, multi-year financials, imports, and data provenance.",
    "comp.import": "Import",
    "comp.add": "Add company",
    "comp.search": "Search companies...",
    "comp.empty": "No companies match the active filters. Add a company manually or import a file.",
    "comp.back": "Back to companies",
    "comp.addToPipeline": "Add to pipeline",
    "comp.inPipeline": "In pipeline →",
    "comp.tabOverview": "Overview",
    "comp.tabFinancials": "Financials",
    "comp.tabDocuments": "Documents",
    "comp.tabAi": "AI Analysis",
    "comp.tabHistory": "Screening History",

    // Screening & Rankings
    "scr.title": "Screening Engine",
    "scr.subtitle":
      "Select an investment thesis and company scope to run a deterministic, explainable evaluation.",
    "scr.history": "History",
    "scr.launch": "Run screening",
    "scr.running": "Running...",
    "rank.title": "Opportunity Rankings",
    "rank.subtitle":
      "Explainable ranking of evaluated companies. Select 2 or 3 companies to compare side by side.",
    "rank.compare": "Compare",
    "rank.compareTitle": "Side-by-Side Comparison",
    "rank.back": "Back to rankings",
    "rank.follow": "Track",
    "rank.added": "Added",
    "rank.reliability": "Reliability",
    "rank.reliabilityAll": "Any reliability",
    "rank.reliabilityHigh": "High",
    "rank.reliabilityMedium": "Medium",
    "rank.reliabilityLow": "Low",
    "rank.reliabilityMinMedium": "Reliability >= Medium",
    "rank.reliabilityMinHigh": "High reliability only",
    "rank.reliabilityLowWarn":
      "Indicative score: sparse data or missing financial pillar — verify before investment committee.",

    // Intelligence & Pipeline
    "ai.title": "AI Intelligence",
    "ai.subtitle":
      "Qualitative analysis, document review, and source-grounded investment assistant.",
    "ai.analyzeBtn": "Run analysis",
    "ai.analyzing": "Analyzing...",
    "ai.assistantTitle": "Investment Assistant",
    "ai.assistantSub": "Query a specific company dossier or your entire universe",
    "ai.send": "Send",
    "ai.clear": "Clear",
    "pipe.title": "Deal Pipeline",
    "pipe.subtitle":
      "Track investment opportunities across all five stages via drag-and-drop or manual status updates.",
    "pipe.add": "Add opportunity",
    "pipe.emptyCol": "No deals",

    // Theses
    "theses.title": "Investment Theses",
    "theses.subtitle":
      "Configure target geographies, priority sectors, financial thresholds, and scoring pillar weights.",
    "theses.new": "New thesis",
  },
} as const;

export type TranslationKey = keyof typeof TRANSLATIONS.fr;

export function t(key: TranslationKey, lang: Locale = locale()): string {
  return TRANSLATIONS[lang][key];
}
