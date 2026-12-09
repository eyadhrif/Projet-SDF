"""DEC-01 / DEC-02 (version 3) — Aide à la décision de maintenance (backend/pipeline/decision.py).

1. Cas connus calculés à la main (coûts par moteur, règles des politiques)
2. Propriétés attendues (décision parfaite optimale, monotonie de T* avec Cc / Cp, IC cohérents)
3. Cohérence avec results/decision.json, avec les autres résultats et avec l'API
"""
import json

import numpy as np
import pandas as pd
import pytest

from conftest import RESULTS
from pipeline import decision as dec
from pipeline.fmds import Weibull3, COST_CORRECTIVE, COST_PREVENTIVE


@pytest.fixture(scope="module")
def decision():
    return json.loads((RESULTS / "decision.json").read_text(encoding="utf-8"))


@pytest.fixture(scope="module")
def politiques(decision):
    return {p["politique"]: p for p in decision["politiques"]}


# ------------------------------------------------------------ 1. cas connus
def test_couts_par_moteur_cas_calcules_a_la_main():
    """MTTF = 200, H = 30, Cp = 1, Cc = 5 :
    intervenir à RUL 20 -> 1 + 20/200 = 1,1 ; attendre à RUL 10 -> défaillance, 5 ;
    attendre à RUL 50 -> 0 ; intervenir à RUL 100 -> 1 + 100/200 = 1,5."""
    interv = np.array([True, False, False, True])
    vraie = np.array([20.0, 10.0, 50.0, 100.0])
    cout, defa, gaspi = dec.couts_par_moteur(interv, vraie, 200.0, 30, 1.0, 5.0)
    assert cout == pytest.approx([1.1, 5.0, 0.0, 1.5])
    assert defa.tolist() == [False, True, False, False]
    assert gaspi == pytest.approx([20, 0, 0, 100])


def test_regles_des_politiques():
    tab = pd.DataFrame({"cycles": [100, 140], "p_crit": [0.3, 0.1], "lstm": [25.0, 60.0],
                        "deg": [40.0, 10.0], "deg_p10": [20.0, 5.0], "true": [12, 80]})
    r = dec.politiques(tab, 200.0, 131.0, 30)
    assert r["corrective"].tolist() == [False, False]
    assert r["age_fixe"].tolist() == [False, True]
    assert r["classifieur_05"].tolist() == [False, False]
    assert r["classifieur_couts"].tolist() == [True, False]        # seuil de Bayes Cp / Cc = 0,2
    assert r["lstm"].tolist() == [True, False]
    assert r["degradation_mediane"].tolist() == [False, True]
    assert r["degradation_p10"].tolist() == [True, True]
    assert r["parfaite"].tolist() == [True, False]


def test_age_optimal_identique_a_la_version_1(results):
    """age_optimal reproduit T* et le gain de fmds.remplacement_preventif (même modèle, mêmes coûts)."""
    fi, pr = results["fmds"]["fiabilite"], results["fmds"]["preventif"]
    T, g = dec.age_optimal(Weibull3(fi["w3"]["beta"], fi["w3"]["gamma"], fi["w3"]["eta"]))
    assert T == pytest.approx(pr["T_opt"], abs=0.1)
    assert g == pytest.approx(pr["saving_pct"], abs=0.1)


# ------------------------------------------------------- 2. propriétés
def test_decision_parfaite_la_moins_couteuse(politiques):
    parfaite = politiques["parfaite"]["cout"]
    assert all(p["cout"] >= parfaite for p in politiques.values())
    assert politiques["parfaite"]["defaillances"] == 0


def test_comptages_coherents(decision, politiques):
    n = decision["hypotheses"]["n_moteurs"]
    a_risque = politiques["parfaite"]["a_risque"]
    for p in politiques.values():
        assert p["detectees"] + p["defaillances"] == a_risque
        assert p["detectees"] + p["inutiles"] == p["interventions"] <= n
        assert p["cout_ic"][0] <= p["cout"] <= p["cout_ic"][1]
    assert politiques["corrective"]["cout"] == pytest.approx(a_risque * COST_CORRECTIVE)


def test_t_optimal_decroit_avec_le_rapport_des_couts(decision):
    s = decision["sensibilite_couts"]
    T = [x["T_opt"] for x in s]
    gains = [x["gain"] for x in s]
    assert T == sorted(T, reverse=True)          # défaillance plus chère -> remplacement plus tôt
    assert gains == sorted(gains)                # et préventif plus rentable
    assert all(x["T_opt"] > 0 for x in s)


def test_ic_bootstrap_de_t_optimal_encadre_la_valeur(decision, results):
    rp = decision["robustesse_preventif"]
    pr = results["fmds"]["preventif"]
    assert rp["T_opt_ic"][0] <= pr["T_opt"] <= rp["T_opt_ic"][1]
    assert rp["gain_ic"][0] <= pr["saving_pct"] <= rp["gain_ic"][1]
    assert rp["n_bootstrap"] == results["fmds"]["fiabilite"]["n_bootstrap"]


def test_couts_selon_rapport_coherents(decision, politiques):
    ligne5 = next(l for l in decision["couts_selon_rapport"] if l["rapport"] == COST_CORRECTIVE / COST_PREVENTIVE)
    for cle, p in politiques.items():
        assert ligne5[cle] == pytest.approx(p["cout"], abs=0.01), cle


# --------------------------------------------- 3. cohérence avec les résultats
def test_sortie_identique_au_json(fd001, results, decision):
    """compute_decision est déterministe : sa sortie = decision.json commité."""
    from pipeline.data import lifetime_table
    train, test, _ = fd001
    out = dec.compute_decision(lifetime_table(train, test), results["fmds"],
                               results["rul"]["table"], results["health"]["critical_rul"])
    assert json.loads(json.dumps(out)) == decision


def test_horizon_egal_au_seuil_critique(decision, results):
    assert decision["hypotheses"]["horizon_H"] == results["health"]["critical_rul"]
    assert decision["hypotheses"]["n_moteurs"] == len(results["rul"]["table"])


def test_endpoint_decision(client, decision):
    r = client.get("/api/decision")
    assert r.status_code == 200
    assert r.json() == decision


def test_non_regression_version3(decision, politiques):
    assert decision["meilleure"] == "lstm"
    assert politiques["lstm"]["cout"] == pytest.approx(43.86, abs=0.01)
    assert politiques["age_fixe"]["cout"] == pytest.approx(84.75, abs=0.01)
    assert politiques["corrective"]["defaillances"] == 25
    assert decision["robustesse_preventif"]["T_opt_ic"] == pytest.approx([127.4, 145.7], abs=0.2)
