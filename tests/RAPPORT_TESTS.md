# Rapport de tests

- **Date :** 2026-12-09 11:40
- **Commit :** `9cf06e2 + modifications non commitées`
- **Mode :** complet (tests lents inclus : réentraînements, run_all.py complet)
- **Généré par :** `tests/generer_rapport.py` (ne pas modifier à la main)

## Synthèse

| Suite | Tests | Réussis | Échecs | Erreurs | Échecs attendus | Ignorés | Durée |
|---|---|---|---|---|---|---|---|
| pytest (backend) | 315 | 313 | 0 | 0 | 0 | 2 | 335 s |
| Playwright (dashboard) | 68 | 68 | 0 | 0 | 0 | 0 | 57 s |
| **Total** | **383** | **381** | **0** | **0** | **0** | **2** | **392 s** |

✅ **Tout est vert**

« Échec attendu » : test d'un défaut connu, qui échoue comme prévu tant que le défaut n'est pas corrigé (xfail strict pour pytest, `test.fail()` pour Playwright). Si le défaut est corrigé sans retirer le marqueur, le test devient rouge.

## Détail par fichier

| Fichier | Tests | Réussis | Échecs | Échecs attendus | Ignorés | Durée |
|---|---|---|---|---|---|---|
| `dashboard.spec.js` | 68 | 68 | 0 | 0 | 0 | 56.9 s |
| `test_api.py` | 25 | 25 | 0 | 0 | 0 | 0.7 s |
| `test_build.py` | 2 | 2 | 0 | 0 | 0 | 6.9 s |
| `test_data.py` | 19 | 19 | 0 | 0 | 0 | 0.2 s |
| `test_decision.py` | 12 | 12 | 0 | 0 | 0 | 19.7 s |
| `test_documentation.py` | 33 | 33 | 0 | 0 | 0 | 0.0 s |
| `test_environnement.py` | 12 | 12 | 0 | 0 | 0 | 0.0 s |
| `test_features.py` | 16 | 16 | 0 | 0 | 0 | 4.8 s |
| `test_fmds.py` | 41 | 41 | 0 | 0 | 0 | 20.7 s |
| `test_health.py` | 13 | 13 | 0 | 0 | 0 | 16.9 s |
| `test_metrics.py` | 12 | 12 | 0 | 0 | 0 | 0.0 s |
| `test_report.py` | 13 | 13 | 0 | 0 | 0 | 1.5 s |
| `test_report_figures.py` | 27 | 27 | 0 | 0 | 0 | 10.9 s |
| `test_report_latex.py` | 12 | 10 | 0 | 0 | 2 | 0.7 s |
| `test_report_tables.py` | 31 | 31 | 0 | 0 | 0 | 0.3 s |
| `test_results.py` | 19 | 19 | 0 | 0 | 0 | 173.2 s |
| `test_rul_degradation.py` | 17 | 17 | 0 | 0 | 0 | 3.4 s |
| `test_rul_lstm.py` | 11 | 11 | 0 | 0 | 0 | 74.8 s |

## Couverture du code Python

Objectif : **≥ 90 %** sur `backend/pipeline/` et `backend/api/`.

| Fichier | Instructions | Non couvertes | Couverture |
|---|---|---|---|
| `backend/api/main.py` | 51 | 0 | 100 % |
| `backend/pipeline/__init__.py` | 0 | 0 | 100 % |
| `backend/pipeline/data.py` | 50 | 0 | 100 % |
| `backend/pipeline/decision.py` | 70 | 0 | 100 % |
| `backend/pipeline/features.py` | 63 | 0 | 100 % |
| `backend/pipeline/fmds.py` | 195 | 3 | 98 % |
| `backend/pipeline/health.py` | 36 | 0 | 100 % |
| `backend/pipeline/rul_degradation.py` | 47 | 0 | 100 % |
| `backend/pipeline/rul_lstm.py` | 97 | 1 | 99 % |
| **Total** | **609** | **4** | **99.3 %** |

Objectif atteint ✅.

## Échecs et erreurs

Aucun.

## Échecs attendus (défauts connus)

Aucun.

## Tests ignorés

- `test_report_latex.py` — test_compilation_latex[xelatex--xelatex] : TeX Live (latexmk) indisponible dans WSL
- `test_report_latex.py` — test_compilation_latex[pdflatex--pdf] : TeX Live (latexmk) indisponible dans WSL

## Environnement

| Élément | Version |
|---|---|
| Python | 3.13.18 |
| Système | Linux 6.18.44-fc-v1422 |
| numpy | 2.5.4 |
| pandas | 2.3.3 |
| scikit-learn | 1.9.1 |
| lifelines | 0.30.3 |
| torch | 2.15.0 |
| fastapi | 0.162.2 |
| pytest | 9.2.0 |
| Playwright | 1.65.0 |

## Relancer

```bash
run_tests.bat            # Windows (tests rapides + dashboard)
run_tests.bat --slow     # suite complète (~10 min)
./run_tests.sh [--slow]  # Linux / macOS / Git Bash
```
