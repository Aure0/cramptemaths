# Sources LaTeX — MathConcours (CAPES Externe & Agrégation Interne)

Toutes les ressources pédagogiques de ce dépôt sont rédigées en **LaTeX natif** (`.tex`) sous licence libre **CC BY-SA 4.0**.  
Elles constituent la **source unique de vérité** : le site web compile directement ces **111 fichiers `.tex`** dans le navigateur (avec rendu mathématique KaTeX validé automatiquement et export PDF A4 vectoriel), et chaque fichier peut également être compilé localement avec `pdflatex` ou sur Overleaf.

## Arborescence du dépôt `/latex/`

- `preamble.tex` : préambule commun (`amsmath`, `amssymb`, `amsthm`, `tcolorbox`, macros `\R`, `\N`, `\Z`, `\Q`, `\C`, `\Res`, `\diag`, `\Var`, `\Cov`, etc. et environnements `definition`, `theorem`, `proposition`, `proof`, `altproof`, `method`, `variants`, `tips`, `workedexample`, `exercise`, `hint`, `solution`, `demonstration`, `orallesson`, `counterexample`, `remark`, `jury`).
- `capes/cours/` : **24 chapitres complets** couvrant l'intégralité du programme écrit, L1–L3 et didactique/Python du CAPES externe.
- `capes/methodes/` : **55 fiches méthodes** structurées (au moins 2 par chapitre CAPES et synthèses L1–L2), enrichies de blocs `variants` (*Variantes et approches alternatives*), `tips` (*Réflexes et astuces en exercice*), exemples rédigés et points de vigilance du jury.
- `capes/exercices/` : exercices multi-niveaux (niveaux 1 à 4, écrit/oral) avec indices progressifs et corrigés rédigés.
- `agreg/cours/` : **34 chapitres complets** couvrant l'intégralité du programme de l'Agrégation interne (CPGE MP/MP*/PC + Licence L1–L3 : réduction avancée/Jordan, familles sommables, Hilbert/Banach, calcul différentiel avancé/EDP, analyse numérique, mesure de Lebesgue/$L^p$, extensions de corps, fonctions holomorphes, chaînes de Markov).
- `agreg/methodes/` : **74 fiches méthodes** approfondies (au moins 2 par chapitre Agrégation et synthèses L2–L3), avec variantes, astuces d'exercice, exemples corrigés et pièges du jury.
- `agreg/exercices/` : exercices gradués d'écrit et d'oral 2 avec indices progressifs et corrigés.
- `licence/` : **6 parcours de révision synthétiques L1, L2 et L3** (fondamentaux d'algèbre/analyse L1, géométrie/arithmétique/probas L1, linéaire/bilinéaire L2, analyse/séries/différentiel L2, structures/topologie/mesure L3, probabilités/numérique/holomorphe L3).
- `formulaires/` : **6 formulaires transversaux** (trigonométrie/complexes, DL/séries/Fourier, primitives/ED, dénombrement/probabilités, algèbre/réduction/topologie, et **réflexes transversaux, contre-exemples et astuces d'exercice**).
- `demonstrations/` : **186 démonstrations rédigées** (exigibles collège/lycée, grands théorèmes L1–L3, développements classiques d'oral).
- `oraux/` : **52 dossiers complets** CAPES Oral 1 & Oral 2 (entretien), et Agrégation interne Oral 1 (Exposés) & Oral 2 (Exemples et Exercices).

## Validation et compilation locale

```bash
# Valider le parsing et 100 % des formules KaTeX depuis la racine du dépôt
npm test

# Compiler en PDF localement (nécessite une distribution TeX Live / MiKTeX)
cd latex
make all
```

## Sources d'inspiration et références libres

- **Bibm@th** (`bibmath.net`) : architecture thématique par domaines et chapitres, méthodes et feuilles d'exercices CAPES / Agrégation interne.
- **Exo7** (`exo7.emath.fr`, `github.com/exo7math`) : cours et exercices open source L1–L3 en LaTeX.
- **Programmes et rapports de jury officiels** : `devenirenseignant.gouv.fr`, `capes-math.org`, `interne.agreg.org`, `agreg.org`, Éduscol et APMEP.
