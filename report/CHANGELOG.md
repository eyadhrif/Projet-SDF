# Journal des versions du rapport

Chaque version a un tag git (`v1.0-rapport`, `v2.0-rapport`, `v3.0-rapport`). Le rapport de tests joint à chaque version est `tests/RAPPORT_TESTS.md`, à l'état du tag.

## Version 1.1 (tag `v1.1-rapport`) — version à utiliser

Mise en forme sur le modèle de rapport fourni par Eya (rapport de stage Sentinel) et bibliographie IEEE demandée par l'encadrant. Aucun chiffre ni aucune méthode ne change.

- **Structure** : page de garde aux trois logos (Université de Tunis, emblème, ENSIT), dédicaces, remerciements, table des matières, listes des figures et des tableaux, introduction générale avec la problématique encadrée, sept chapitres numérotés ouverts par une introduction et fermés par une conclusion (cadre et état de l'art, données, méthodologie, architecture, validation et résultats, discussion, perspectives), conclusion générale, bibliographie, glossaire, annexes, résumés en français, anglais et arabe.
- **Bibliographie IEEE** : références structurées (`bibliographie.json`) et mises en forme IEEE (`ieee.mjs`), sur deux colonnes.
- **Version LaTeX / Overleaf** (`node build.mjs --latex`, `Rapport_V1_Overleaf.zip`) : préambule du modèle (XeLaTeX, Times, arabe avec Amiri ; repli pdfLaTeX avec le résumé arabe en image), générée depuis les mêmes sources que le PDF, donc avec les mêmes chiffres. Compilée sans erreur, sans renvoi indéfini et sans glyphe manquant avec XeLaTeX et pdfLaTeX (TeX Live).

## Version 1.0.2 (tag `v1.0.2-rapport`)

- **Correctif :** le PDF du tag `v1.0.1-rapport` est **corrompu** (octets binaires réécrits comme du texte UTF-8 entre sa construction et le commit ; taille 4,7 Mo au lieu de 2,6 Mo, flux illisibles). Le PDF est reconstruit et validé ; son contenu est celui de la version 1.0.1.
- Test renforcé (`tests/test_report.py`) : le PDF livré doit être un binaire intact (en-tête, fin de fichier, aucune trace de réécriture en texte) ; le test vérifie lui-même qu'il rejette un PDF ainsi abîmé.

## Version 1.0.1 (tag `v1.0.1-rapport`) — PDF corrompu, utiliser 1.0.2

- Installation propre vérifiée sous Linux (Ubuntu, WSL 2) : suite de tests rapide verte ; `run_all.py` redonne les mêmes résultats qu'à Windows, sauf une prédiction LSTM intermédiaire qui diffère d'une unité d'arrondi (calcul flottant). Le test de reproduction tolère désormais cet écart pour les seules séries LSTM par cycle ; toutes les métriques restent comparées à l'identique.
- Rapport : une phrase ajoutée au chapitre 5 (reproductibilité sous Linux). Aucun chiffre modifié.

## Version 1 — « Comprendre et démontrer » (tag `v1.0-rapport`)

Première version du rapport scientifique, fondée uniquement sur les travaux réalisés, les modèles implémentés et les résultats obtenus.

### Ajouté

- Rapport complet (`Rapport_V1_FMDS_Eya_Salma.pdf`) : introduction, état de l'art, données, méthodologie, architecture, protocole, résultats, discussion, perspectives, conclusion, bibliographie et annexes.
- Chaîne de construction `build.mjs` (Markdown + KaTeX → HTML → PDF) avec vérifications : valeurs, figures, tableaux, renvois et références tous résolus et tous cités.
- Figures (`report/figures`, ticket A3) et tableaux (`report/tables`, ticket A4) générés depuis `backend/results/*.json`.
- Valeurs citées dans le texte générées depuis les résultats (`report/generated/valeurs.json`) : aucun chiffre tapé à la main.

### Modifié dans le code pour cette version (phase A)

- A1 : B50 exporté et affiché sur le dashboard.
- A2 : description du jeu de données (`results/dataset.json` et `.csv`).
- A5 : reproductibilité — LSTM de référence rechargé par défaut, graines documentées, `results/run_info.json`.
- A6 : calibration des intervalles et du biais du modèle de dégradation (sans modifier le modèle).
- Défauts corrigés avant la rédaction : D1 à D7 (API, README, versions, reproductibilité, navigation et affichage mobile du dashboard).

### Écarts de chiffres par rapport à l'état initial

- Aucun chiffre de la section 1 du prompt maître n'a changé : tous sont reproduits à l'identique par le code.
- Nouvelles valeurs : B50 = 199,9 cycles (jusque-là calculée à la main) ; couvertures empiriques de 35 %, 54 % et 59 % pour les intervalles nominaux de 50 %, 80 % et 90 %.

### Limites identifiées, à traiter dans les versions suivantes

- Biais (+13,5 cycles) et sous-couverture du modèle de dégradation.
- Loi de Weibull 3P ajustée sans les moteurs censurés.
- Temps de réparation et coûts simulés ; un seul sous-ensemble (FD001).

## Version 3 — « Consolider et industrialiser » (tag `v3.0-rapport`)

Les résultats sont traduits en décisions de maintenance, chiffrées avec un même modèle de coût. Aucun chiffre des versions 1 et 2 ne change.

- **Ajouté (`backend/pipeline/decision.py`, `results/decision.json`, `/api/decision`)** :
  - robustesse du préventif : IC bootstrap de T* (127,4 à 145,7 cycles) et du gain (66 à 71 %), avec les rééchantillonnages de la version 2 ;
  - sensibilité au rapport Cc / Cp (1,5 à 20) : T* passe de 181,5 à 126,2 cycles ;
  - comparaison de sept politiques sur les 100 moteurs de test (décision au dernier cycle observé, horizon de 30 cycles, vie sacrifiée valorisée) : corrective, âge fixe, classifieur (seuil 0,5 et seuil de Bayes Cp/Cc), LSTM, modèle de dégradation (médiane et P10), décision parfaite ; IC du coût par bootstrap des moteurs.
- **Résultat principal** : la règle LSTM est la moins coûteuse (43,9 Cp, gain de 65 % sur le correctif, 4 défaillances) contre 84,8 Cp pour le préventif à âge fixe (32 %, 33 interventions inutiles). Le seuil de Bayes améliore le classifieur et le quantile P10 améliore nettement le modèle bayésien. Les IC se recouvrent : l'avantage du prédictif sur le préventif est net, le classement entre règles prédictives reste incertain.
- **Tableau de bord** : section « Aide à la décision de maintenance » sur la vue d'ensemble.
- **Rapport** (`Rapport_FMDS_V3.pdf`) : méthode (chapitre 2), section « Aide à la décision de maintenance » avec deux figures et un tableau (chapitre 3), interprétation, limites et travaux futurs (chapitre 4), conclusion et résumés ; page de garde « Version 3 ».
- **Tests** : `tests/test_decision.py` (13 tests : cas calculés à la main, décision parfaite optimale, monotonie de T*, IC, déterminisme, API, non-régression) ; listes de figures et de tableaux mises à jour.

## Version 2 — « Approfondir et améliorer » (tag `v2.0-rapport`)

### Étape 1 : loi de fiabilité avec censure, IC bootstrap et validation externe (fait)

- **Ajouté (`backend/pipeline/fmds.py`)** : Weibull 3P par MV avec censure sur les 200 unités ; comparaison par AIC des quatre lois ajustées avec censure ; IC à 95 % par bootstrap (1 000 rééchantillonnages, graine 42) de β, γ, η, MTTF, B10 et B50 ; validation sur les durées de vie réelles des moteurs de test (dernier cycle + RUL réelle, jamais utilisées pour l'ajustement) ; test de l'indépendance entre censure et durée de vie. `run_all.py` passe désormais les RUL réelles à `compute_fmds`.
- **Résultat principal** : la censure de FD001 est **informative** (corrélation 0,65 entre l'instant de censure et la durée de vie réelle). L'ajustement avec censure surestime les durées de vie (MTTF 215,5 contre 206,5 réels, KS p = 0,026), comme l'aire sous la courbe de Kaplan-Meier (214,3). La Weibull 3P ajustée sur les 100 défaillances complètes est validée sur les durées réelles (KS p = 0,74) et **reste le modèle retenu** (`MODELE_RETENU = "complet"`).
- **Aucun chiffre de la version 1 ne change** : MTTF, B10, B50, disponibilité, T* et gain du préventif sont identiques.
- **Rapport** : nouvelle sous-section « Validation sur les durées de vie réelles » (chapitre 3), IC bootstrap dans le tableau des indicateurs, nouveau tableau `fiabilite_validation`, méthode décrite au chapitre 2 ; la limite « Weibull 3P ajustée sans censure » est remplacée par « censure informative » ; ce travail futur est retiré de la liste.
- **Tests** : neuf tests ajoutés à `tests/test_fmds.py` (cas simulé connu avec censure indépendante, cohérence avec la MV sans censure, bootstrap reproductible, validation externe, censure informative, non-régression). `test_sortie_identique_au_json` compare maintenant la sortie calculée avec les RUL réelles, comme dans `run_all.py`.

### Pistes non traitées

Modèle de dégradation exponentiel ou à processus de Wiener, intervalles recalibrés, extension à FD002 et FD004 : voir les travaux futurs du rapport.

