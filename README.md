# DEALFLOW

**Investment Screening & Opportunity Intelligence Platform**

DEALFLOW est une plateforme d'analyse et de présélection d'opportunités d'investissement en Private Equity (marchés initiaux : Côte d'Ivoire, Sénégal, Ghana ; 7 secteurs prioritaires). Elle combine un **moteur quantitatif déterministe en Python**, une **traçabilité complète de provenance des données** et une **couche d'intelligence artificielle sourcée**.

---

## Fonctionnalités principales

- **Tableau de bord orienté action (`/dashboard`)** : KPIs en temps réel, opportunités prioritaires du dernier screening, alertes sur les données manquantes ou signalées, activité récente.
- **Univers d'entreprises (`/companies`, `/companies/:id`)** : registre centralisé, filtres PE avancés (pays, secteur, statut, devise, marge EBITDA, données incomplètes) et tri dynamique, ajout manuel, import Excel (`.xlsx`) & CSV avec modèle téléchargeable, historique financier multi-exercices avec graphiques **Apache ECharts**, upload & extraction de vrais rapports **PDF** (avec validation humaine avant enregistrement), et fiche entreprise à 5 onglets (*Synthèse*, *Finances*, *Documents*, *Analyse IA*, *Historique de screening*).
- **Thèses d'investissement (`/settings/theses`)** : création, modification, duplication et suppression de thèses avec validation stricte des pondérations (somme = 100 %).
- **Moteur de screening déterministe (`/screening`, `/screening/history`, `/screening/:id`)** : scoring explicable sur 4 piliers (*Performance financière*, *Qualité opérationnelle*, *Adéquation stratégique*, *Profil de risque*), snapshots immuables et traitement rigoureux des données manquantes (une donnée absente n'est jamais assimilée à zéro).
- **Classements, comparaison & exports (`/rankings`, `/rankings/compare`)** : filtrage multi-critères, export **Excel (`.xlsx`) / CSV**, matrice comparative de 2 à 3 entreprises avec graphique **Radar 4 piliers ECharts** et suivi direct vers le pipeline.
- **Intelligence IA (`/intelligence`)** : abstraction fournisseur LLM côté backend (compatible Gemini / OpenAI / Groq / Mistral / OpenRouter, avec moteur sourcé de repli sans clé API), analyse qualitative & documentaire persistée et assistant conversationnel avec citations explicites.
- **Deal Pipeline (`/pipeline`)** : suivi Kanban 5 étapes (*Identifiée*, *À examiner*, *Présélectionnée*, *En analyse approfondie*, *Rejetée*) avec glisser-déposer, responsable, notes, justification de rejet et historique chronologique.
- **Préférences (`/settings/preferences`)** : multilingue complet **Français / Anglais** (interface + réponses IA), thème clair/sombre et devise d'affichage (`USD`, `EUR`, `XOF`, `GHS`) avec conversion homogène.

---

## Stack technique

| Couche | Technologies |
| --- | --- |
| **Frontend** | SolidJS, TypeScript, Vite, Solid Router, Tailwind CSS v4, TanStack Query, Lucide, Vitest |
| **Backend** | Python 3.12, FastAPI, SQLAlchemy 2 (async), Alembic, PostgreSQL 16, Pytest, Ruff, Mypy |
| **Outillage & CI** | Nix Flake (`flake.nix`), Just (`justfile`), Docker Compose (`compose.yaml`), GitHub Actions |

---

## Démarrage rapide

### Prérequis
- [Nix](https://nixos.org/) (avec flakes activés)
- Docker & Docker Compose

### 1. Configuration locale

```bash
cp .env.example .env
```

### 2. Installation des dépendances & base de données

```bash
nix develop --command sh -c 'just setup && just db-up && sleep 2 && just db-migrate && just db-seed'
```

`just db-seed` injecte de manière idempotente un jeu de démonstration synthétique clairement identifié (**12 entreprises** en Côte d'Ivoire, au Sénégal et au Ghana sur les 7 secteurs prioritaires + **2 thèses d'investissement**).

### 3. Lancer l'application

Terminal 1 (API FastAPI sur `http://localhost:8000`) :

```bash
nix develop --command just dev-backend
```

Terminal 2 (Frontend SolidJS sur `http://localhost:5173`) :

```bash
nix develop --command just dev-frontend
```

- **Interface web** : `http://localhost:5173`
- **Documentation OpenAPI** : `http://localhost:8000/api/v1/docs`

### 4. Activer un LLM en direct (optionnel)

Renseignez dans `.env` côté backend :

```env
LLM_PROVIDER=openai
LLM_API_KEY=sk-...
LLM_MODEL=gpt-4o-mini
LLM_BASE_URL=https://api.openai.com/v1
```

Sans `LLM_API_KEY`, la plateforme bascule automatiquement sur le moteur de synthèse sourcé (`dealflow-grounded-v1`) afin de rester 100 % démontrable hors ligne.

---

## Qualité & vérifications

```bash
# Lister toutes les commandes disponibles
nix develop --command just

# Vérification complète (Ruff, ESLint, Mypy, TypeScript, Pytest, Vitest)
nix develop --command just check

# Formatage automatique
nix develop --command just fmt
```

---

## Déploiement production (Docker Compose)

```bash
cp .env.example .env
# Renseigner les identifiants PostgreSQL et LLM_API_KEY dans .env
docker compose -f compose.prod.yaml up --build -d
```

L'application complète (Nginx + SPA SolidJS + proxy `/api/v1` vers FastAPI + PostgreSQL 16 + migrations Alembic automatiques au démarrage) est servie sur `http://localhost:8080`.

---

## Licence

Distribué sous licence **Apache 2.0** — Copyright © 2026 **Christ KOFFI**. Voir le fichier [LICENSE](LICENSE) pour plus de détails.
