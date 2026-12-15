# Sources LaTeX — MathConcours (CAPES Externe & Agrégation Interne)

Toutes les ressources pédagogiques de ce dépôt sont rédigées en **LaTeX natif** (`.tex`) sous licence libre **CC BY-SA 4.0**.  
Elles constituent la **source unique de vérité** : le site web compile directement ces fichiers `.tex` dans le navigateur (avec rendu mathématique KaTeX et export PDF A4 vectoriel), et chaque fichier peut également être compilé localement avec `pdflatex` ou sur Overleaf.

## Arborescence du dépôt `/latex/`

- `preamble.tex` : préambule commun (`amsmath`, `amssymb`, `amsthm`, macros `\R`, `\N`, `\Z`, `\Q`, `\C`, `\Res`, `\diag`, `\Var`, `\Cov`, environnements `definition`, `theorem`, `proposition`, `proof`, `method`, `exercise`, `hint`, `solution`, `demonstration`, `orallesson`, `jury`).
- `capes/cours/` : **22 chapitres complets** couvrant l'intégralité du programme écrit, L1–L3 et didactique/Python du CAPES externe (réforme L3 2026 & session 2025).
- `capes/methodes/` : fiches méthodes structurées sur le modèle *Méthodes* de Bibm@th, reliées aux exercices types.
- `capes/exercices/` : exercices multi-niveaux (niveaux 1 à 4, écrit/oral) avec indices progressifs et corrigés rédigés.
- `agreg/cours/` : **26 chapitres complets** couvrant l'intégralité du programme de l'Agrégation interne (CPGE MP/PC + Licence L1–L3 : analyse numérique, mesure de Lebesgue/$L^p$, extensions de corps, fonctions holomorphes).
- `agreg/methodes/` : fiches méthodes approfondies d'algèbre, géométrie, topologie, analyse, calcul numérique et probabilités.
- `agreg/exercices/` : exercices gradués d'écrit et d'oral 2 avec indices progressifs et corrigés.
- `licence/` : **6 parcours de révision synthétiques L1, L2 et L3** (fondamentaux d'algèbre/analyse L1, géométrie/arithmétique/probas L1, linéaire/bilinéaire L2, analyse/séries/différentiel L2, structures/topologie/mesure L3, probabilités/numérique/holomorphe L3).
- `demonstrations/` : **collection exhaustive de plus de 155 démonstrations** (exigibles collège/lycée, grands théorèmes L1–L3, développements classiques d'oral).
- `oraux/` : **44 dossiers complets** CAPES Oral 1 & Oral 2 (entretien), et Agrégation interne Oral 1 (Exposés 101–260) & Oral 2 (Exemples et Exercices).

## Compilation locale en PDF

```bash
cd latex
make all
```

## Sources d'inspiration et références libres

- **Bibm@th** (`bibmath.net`) : architecture thématique des chapitres, méthodes et feuilles d'exercices CAPES / Agrégation interne.
- **Exo7** (`exo7.emath.fr`, `github.com/exo7math`) : cours et exercices open source L1–L3 en LaTeX.
- **Programmes et rapports de jury officiels** : `devenirenseignant.gouv.fr`, `capes-math.org`, `interne.agreg.org`, `agreg.org`, Éduscol et APMEP.
