# Contribuer à MathConcours

Merci de votre intérêt pour **MathConcours** ! Ce projet vise une rigueur mathématique irréprochable et une expérience de révision fluide pour les candidats au **CAPES externe** et à l'**Agrégation interne** de mathématiques.

## Types de contributions bienvenues

- **Corrections mathématiques** : erreur de signe, hypothèse manquante, imprécision dans une preuve ou un contre-exemple, coquille typographique.
- **Enrichissement du corpus LaTeX** : nouvelles variantes de méthodes, astuces d'exercice, contre-exemples classiques, exercices corrigés, démonstrations alternatives ou dossiers d'oraux.
- **Améliorations techniques / UX** : accessibilité, ergonomie, performances, compilateur LaTeX/KaTeX.

---

## Rédiger ou modifier un fichier LaTeX (`/latex/`)

Tout le contenu du site est découvert **automatiquement** depuis les fichiers `.tex` du dossier `/latex/`. Il n'est pas nécessaire de déclarer un nouveau fichier dans un registre manuel.

### 1. Macros mathématiques disponibles (`latex/preamble.tex`)

Utilisez les macros standards définies dans `preamble.tex` et reconnues par KaTeX :
- Ensembles : `\N`, `\Z`, `\Q`, `\R`, `\C`, `\K`, `\F`
- Algèbre : `\M`, `\GL`, `\SL`, `\SO`, `\Orth`, `\Vect`, `\Ker`, `\Im`, `\rg`, `\tr`, `\Sp`, `\diag`, `\Id`, `\id`, `\Mat`, `\Hom`, `\End`, `\Aut`, `\pgcd`, `\ppcm`
- Analyse & Probabilités : `\P`, `\E`, `\V`, `\Var`, `\Cov`, `\Res`, `\supp`, `\ch`, `\sh`, `\th`, `\argch`, `\argsh`, `\argth`, `\eps`, `\ds`
- Évitez `\llbracket` / `\rrbracket` (utilisez `\{1, \dots, n\}`) ainsi que les commandes LaTeX non supportées par KaTeX.

### 2. Environnements pédagogiques reconnus par le compilateur

#### Dans un cours (`latex/capes/cours/`, `latex/agreg/cours/`, `latex/licence/`, `latex/formulaires/`)
- `\begin{objectives} ... \end{objectives}` (liste `\item`)
- `\begin{definition}[Titre] ... \end{definition}`
- `\begin{theorem}[Titre] ... \end{theorem}`
- `\begin{proposition}[Titre] ... \end{proposition}`
- `\begin{lemma}[Titre] ... \end{lemma}`
- `\begin{corollary}[Titre] ... \end{corollary}`
- `\begin{proof} ... \end{proof}`
- `\begin{example}[Titre] ... \end{example}`
- `\begin{counterexample}[Titre] ... \end{counterexample}`
- `\begin{remark}[Titre] ... \end{remark}`
- `\begin{jury}[Titre] ... \end{jury}`

#### Dans une fiche méthode (`latex/capes/methodes/`, `latex/agreg/methodes/`)
```latex
\begin{method}[Titre de la méthode]
\meta{id}{m-concours-identifiant-unique}
\meta{concours}{capes} % ou agreg
\meta{chapterid}{capes-ch-04-polynomes}
\meta{domain}{Algèbre}
\meta{whentouse}{Quand utiliser cette méthode en exercice.}
\meta{exercises}{ex-capes-poly-1,ex-capes-poly-2}
\begin{enumerate}
\item \textbf{Étape 1 :} ...
\end{enumerate}
\begin{variants}
\item \textbf{Approche alternative :} ...
\end{variants}
\begin{tips}
\item Réflexe rapide en exercice : ...
\end{tips}
\begin{workedexample}
Énoncé de l'exemple type.
\begin{solution}
Solution rédigée.
\end{solution}
\end{workedexample}
\begin{jury}
\item Erreur fréquente à éviter.
\end{jury}
\end{method}
```

#### Dans un exercice (`latex/capes/exercices/`, `latex/agreg/exercices/`)
- `\begin{exercise}[Titre]` avec `\meta{id}`, `\meta{concours}`, `\meta{chapterid}`, `\meta{domain}`, `\meta{level}`, `\meta{tags}`, `\begin{hint}...\end{hint}` (optionnel, plusieurs possibles), `\begin{solution}...\end{solution}`.

#### Dans une démonstration (`latex/demonstrations/`)
- `\begin{demonstration}[Titre]` avec `\meta{id}`, `\meta{concours}`, `\meta{domain}`, `\meta{category}`, `\meta{keyidea}`, `\begin{statement}...\end{statement}`, `\begin{proof}...\end{proof}`, `\begin{altproof}...\end{altproof}` (optionnel).

---

## Vérifications obligatoires avant d'ouvrir une Pull Request

```bash
npm run lint   # Vérifie TypeScript sans erreur
npm test       # Vérifie le parsing, les liens inter-ressources et le rendu KaTeX de 100 % des formules
npm run build  # Vérifie le build de production Vite + PWA
```

Toute PR doit passer l'ensemble de ces trois vérifications (également exécutées automatiquement par GitHub Actions via `.github/workflows/ci.yml`).

## Processus de Pull Request

1. Créez une branche dédiée depuis `main` (ex. `fix/signe-schwarz` ou `content/methode-polynomes`).
2. Effectuez vos modifications de manière ciblée et claire.
3. Lancez `npm run lint && npm test && npm run build`.
4. Ouvrez une Pull Request en remplissant le modèle fourni (`.github/PULL_REQUEST_TEMPLATE.md`).
