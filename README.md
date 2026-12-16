# MathConcours — Préparation au CAPES Externe & à l'Agrégation Interne de Mathématiques

[![CI](https://github.com/cramptemaths/cramptemaths/actions/workflows/ci.yml/badge.svg)](https://github.com/cramptemaths/cramptemaths/actions/workflows/ci.yml)
[![Déploiement GitHub Pages](https://github.com/cramptemaths/cramptemaths/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/cramptemaths/cramptemaths/actions/workflows/deploy-pages.yml)
[![Licence Code : MIT](https://img.shields.io/badge/Code-MIT-1E3A8A.svg)](LICENSE)
[![Licence Contenu : CC BY-SA 4.0](https://img.shields.io/badge/Contenu%20LaTeX-CC%20BY--SA%204.0-0F766E.svg)](LICENSE)

**MathConcours** est une plateforme web libre, statique et installable hors ligne (PWA) dédiée à la préparation complète du **CAPES externe** et de l'**Agrégation interne** de mathématiques.

L'ensemble du corpus mathématique est rédigé en **LaTeX natif** dans `/latex/` — unique source de vérité compilée à la volée avec rendu vectoriel **KaTeX** dans le navigateur et exportable en PDF A4 imprimable.

---

## Contenu du corpus

| Ressource | Volume | Description |
| :--- | :---: | :--- |
| **Chapitres de cours** | **64** | 27 chapitres CAPES (dont 3 synthèses Licence L1–L2) et 37 chapitres Agrégation (dont 3 synthèses Licence L2–L3), groupés par grands domaines |
| **Fiches express** | **64** | 1 fiche de révision synthétique par chapitre (définitions, théorèmes, contre-exemples, réflexes jury) |
| **Formulaires transversaux** | **6** | Trigonométrie, DL/Séries/Fourier, Primitives/ED, Probabilités, Algèbre/Topologie, **Réflexes, contre-exemples et astuces d'exercice** |
| **Fiches méthodes** | **129** | 55 CAPES + 74 Agrégation — **au moins 2 méthodes par chapitre** avec *Variantes et approches alternatives*, *Réflexes et astuces en exercice*, exemples rédigés et pièges du jury |
| **Exercices corrigés** | **142** | Exercices gradués (niveaux 1 à 4, écrit/oral) avec indices progressifs dépliables et corrigés complets |
| **Démonstrations** | **186** | Preuves exigibles du secondaire, grands théorèmes L1–L3 et développements d'oral |
| **Dossiers d'oraux** | **52** | CAPES Oral 1 (leçons) & Oral 2 (entretien), Agrégation interne Oral 1 (Exposés) & Oral 2 (Exemples et Exercices) |
| **Fichiers sources `.tex`** | **111** | Compilables en local avec `pdflatex` ou sur Overleaf |

---

## Fonctionnalités clés

- **Navigation par concours et par chapitre (architecture inspirée de Bibm@th)** :
  - Page sommaire dédiée par concours (CAPES / Agrégation) regroupant les chapitres par grands domaines avec filtres, recherche et progression.
  - **Page d'accueil dédiée pour chaque chapitre** avec onglets structurés : *Accueil*, *Cours*, *Fiche express*, *Méthodes*, *Exercices*, *Démonstrations* et *Oraux*.
  - Accès transversal aux banques globales (Fiches express, Méthodes, Exercices, Démonstrations, Oraux, Formulaires).
- **Rendu mathématique irréprochable** : compilation directe du LaTeX via **KaTeX**, validée automatiquement par la suite de tests unitaires (0 erreur KaTeX sur l'ensemble du corpus).
- **Outils d'entraînement aux concours** :
  - Mode **tirage aléatoire** (conditions jury) d'exercices et de démonstrations.
  - Mode **auto-évaluation** (masquage des preuves et corrigés, indices progressifs).
  - **Chronomètre de préparation** intégré pour les oraux et entraînements minutés.
  - **Suivi de progression local** (*À revoir*, *En cours*, *Maîtrisé*, *Favoris*) avec export/import JSON et reprise rapide sur l'accueil.
- **Confort de lecture** : thème clair/sombre, typographie éditoriale (*Fraunces*, *Plus Jakarta Sans*, *IBM Plex Mono*), export PDF A4 propre (`@media print`), mode hors ligne PWA.

---

## Démarrage rapide

### Prérequis

- **Node.js** $\ge 20$ (recommandé : Node 22)
- **npm** $\ge 10$

### Installation et lancement local

```bash
git clone https://github.com/cramptemaths/cramptemaths.git
cd cramptemaths
npm install
npm run dev
```

L'application est disponible sur `http://localhost:3000`.

### Scripts disponibles

| Commande | Action |
| :--- | :--- |
| `npm run dev` | Lance le serveur de développement Vite sur le port `3000` |
| `npm run lint` | Vérifie le typage strict TypeScript (`tsc --noEmit`) |
| `npm test` | Exécute les tests unitaires (`node:test`) : parsing LaTeX, intégrité du corpus, couverture des méthodes et validation KaTeX de 100 % des formules |
| `npm run build` | Construit le bundle statique de production dans `/dist` (PWA incluse) |
| `npm run preview` | Prévisualise localement le build de production |

---

## Architecture du dépôt

```text
.
├── .github/
│   ├── workflows/
│   │   ├── ci.yml                # Lint TypeScript + tests (dont validation KaTeX) + build
│   │   ├── deploy-pages.yml      # Vérification et déploiement automatique sur GitHub Pages
│   │   └── build-latex-pdfs.yml  # Compilation PDF optionnelle des sources LaTeX
│   ├── ISSUE_TEMPLATE/           # Formulaires : erreur mathématique, proposition de contenu, bug UI
│   ├── PULL_REQUEST_TEMPLATE.md  # Checklist mathématique et technique des PR
│   └── dependabot.yml            # Mises à jour automatiques npm et GitHub Actions
├── latex/                        # Source unique de vérité (111 fichiers .tex, licence CC BY-SA 4.0)
│   ├── preamble.tex              # Macros mathématiques et environnements pédagogiques
│   ├── capes/                    # Cours, méthodes et exercices CAPES externe
│   ├── agreg/                    # Cours, méthodes et exercices Agrégation interne
│   ├── licence/                  # 6 synthèses de révision Licence L1, L2 et L3
│   ├── formulaires/              # 6 formulaires transversaux (dont réflexes & contre-exemples)
│   ├── demonstrations/           # 186 démonstrations rédigées
│   └── oraux/                    # 52 dossiers d'oraux CAPES & Agrégation
├── src/
│   ├── components/               # Interface React (accueil, sommaire, hub chapitre, cartes, modales)
│   ├── data/                     # Chargement automatique des .tex (import.meta.glob) et métadonnées
│   ├── types/                    # Types TypeScript du corpus et du routage
│   └── utils/                    # Compilateur LaTeX, constructeur de corpus, recherche, tests unitaires
└── public/                       # Icônes PWA et ressources statiques
```

---

## Déploiement sur GitHub Pages

Le workflow `.github/workflows/deploy-pages.yml` vérifie automatiquement le typage, les tests mathématiques/KaTeX et le build à chaque `push` sur `main`, puis déploie `./dist` sur GitHub Pages.

Pour l'activer sur votre fork ou dépôt :
1. Ouvrez **Settings → Pages** dans votre dépôt GitHub.
2. Sous **Build and deployment → Source**, sélectionnez **GitHub Actions**.
3. Poussez sur `main` (ou lancez manuellement le workflow depuis l'onglet **Actions**).

---

## Contribuer

Les contributions sont chaleureusement bienvenues : signalement d'une coquille ou erreur mathématique, ajout d'un contre-exemple, d'une variante de méthode, d'un exercice ou d'une amélioration d'interface.

Consultez [CONTRIBUTING.md](CONTRIBUTING.md) pour le guide complet des environnements LaTeX supportés et les conventions de contribution, ainsi que notre [Code de conduite](CODE_OF_CONDUCT.md).

---

## Licences

- **Code source de l'application web** (`src/`, configuration, scripts) : licence **MIT** (voir [LICENSE](LICENSE)).
- **Contenus pédagogiques et sources LaTeX** (`/latex/`) : licence **Creative Commons Attribution — Partage dans les Mêmes Conditions 4.0 International (CC BY-SA 4.0)**.
