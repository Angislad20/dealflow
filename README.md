# DEALFLOW

**Plateforme de screening et d'intelligence d'opportunités d'investissement en Private Equity.**

[![License](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/Angislad20/dealflow)](https://github.com/Angislad20/dealflow/releases)
[![CI](https://github.com/Angislad20/dealflow/actions/workflows/ci.yml/badge.svg)](https://github.com/Angislad20/dealflow/actions/workflows/ci.yml)

DEALFLOW combine un **moteur de scoring déterministe en Python (`Decimal`)**, une **isolation multi-organisations stricte**, une **traçabilité complète des sources** et une **couche IA sourcée** (compatible OpenAI, Gemini, Anthropic ou fonctionnement hors ligne).

---

## Fonctionnalités

| Module | Ce qu'il fait |
| --- | --- |
| **Tableau de bord** | KPIs en temps réel, opportunités prioritaires du dernier screening et alertes qualité. |
| **Entreprises & Finances** | Registre centralisé, filtres PE avancés, import Excel/CSV, graphiques **ECharts** et provenance par donnée. |
| **Documents PDF & OCR** | Upload de rapports PDF, détection des scans, **OCR Vision multi-fournisseurs** et validation humaine avant enregistrement. |
| **Thèses & Screening** | Scoring explicable sur 4 piliers, snapshots immuables, gestion sans pénalité des données manquantes et **indice de fiabilité** (*Élevée / Moyenne / Faible*). |
| **Classements & Comparaison** | Filtres (pays, secteur, score, fiabilité), export **Excel / CSV** et matrice comparative 2–3 entreprises avec **Radar 4 piliers**. |
| **Deal Pipeline** | Kanban 5 étapes avec glisser-déposer, responsable, notes, motif de rejet et historique chronologique. |
| **Intelligence IA** | Analyse qualitative et assistant conversationnel avec **citations inline `[S1]`, `[S2]`** et repli hors ligne sans clé API. |
| **Sécurité & Paramètres** | Authentification **JWT**, rôles (`admin`, `partner`, `analyst`), **isolation stricte par `organization_id`**, interface **FR / EN** et devises live (`USD`, `EUR`, `XOF`, `GHS`). |

---

## Démarrage rapide (local)

**Prérequis** : [Nix](https://nixos.org/) (flakes activés) et Docker.

### 1. Préparer l'environnement et la base

```bash
cp .env.example .env
nix develop --command sh -c 'just setup && just db-up && sleep 2 && just db-migrate && just db-seed'
```

> `just db-seed` injecte un jeu de démonstration identifié (**12 entreprises** CI / SN / GH + **2 thèses**) ainsi qu'un compte démo :
> **`demo@dealflow.local`** / **`dealflow-demo-2026`** (ou créez votre propre espace isolé depuis l'écran de connexion).

### 2. Lancer l'API et le frontend

```bash
# Terminal 1 — API FastAPI (http://localhost:8000/api/v1/docs)
nix develop --command just dev-backend

# Terminal 2 — Interface SolidJS (http://localhost:5173)
nix develop --command just dev-frontend
```

### 3. Activer un LLM en direct *(optionnel)*

Renseignez votre fournisseur dans `.env` (OpenAI, Gemini, Anthropic, OpenRouter ou passerelle locale compatible OpenAI) :

```env
LLM_PROVIDER=openai
LLM_API_KEY=sk-...
LLM_MODEL=gpt-4o-mini
LLM_BASE_URL=https://api.openai.com/v1
```

Sans `LLM_API_KEY`, la plateforme reste 100 % fonctionnelle grâce à son moteur de synthèse sourcé hors ligne.

---

## Déploiement production (Docker)

La production démarre sur une base propre (migrations Alembic automatiques, aucune donnée de démonstration injectée) :

```bash
cp .env.example .env
# Définir POSTGRES_PASSWORD et JWT_SECRET_KEY (openssl rand -hex 32)
docker compose -f compose.prod.yaml up --build -d
```

L'application est servie sur `http://localhost:8080`.

---

## Stack & Qualité

- **Frontend** : SolidJS, TypeScript, Vite, Tailwind CSS v4, TanStack Query, Apache ECharts, Vitest
- **Backend** : Python 3.12, FastAPI, SQLAlchemy 2 (async), Alembic, PostgreSQL 16, Pytest, Ruff, Mypy
- **Outillage** : Nix Flake, Just, Docker Compose, GitHub Actions (CI + Releases + GHCR)

```bash
nix develop --command just check   # Ruff, ESLint, Mypy, TypeScript, Pytest, Vitest
nix develop --command just fmt     # Formatage automatique backend & frontend
```

---

## Licence

Distribué sous licence **Apache 2.0** — Copyright © 2026 **Christ KOFFI**. Voir [LICENSE](LICENSE).
