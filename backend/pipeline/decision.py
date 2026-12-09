"""Version 3 — Aide à la décision de maintenance.

DEC-01 : robustesse de la politique préventive (IC bootstrap de T* et du gain, sensibilité
         au rapport des coûts Cc / Cp)
DEC-02 : comparaison de politiques de maintenance sur la flotte de test, avec un même modèle
         de coût : corrective, préventive à âge fixe, classifieur, LSTM, modèle de dégradation
         bayésien et décision parfaite (référence)

Hypothèses (toutes simulées, comme les coûts de la version 1) :
- au dernier cycle observé de chaque moteur de test, on décide d'intervenir tout de suite ou
  d'attendre la prochaine inspection, dans H cycles ; H est le seuil de criticité (30 cycles) ;
- intervenir coûte Cp, plus la valeur de la vie sacrifiée : RUL réelle × Cp / MTTF ;
- attendre coûte Cc si le moteur défaille avant la prochaine inspection (RUL réelle ≤ H), rien sinon.
"""
import numpy as np
import pandas as pd
from scipy import integrate, optimize

from pipeline.fmds import (COST_CORRECTIVE, COST_PREVENTIVE, SEED, Weibull3,
                           echantillons_bootstrap_weibull3)

RAPPORTS_COUTS = [1.5, 2, 3, 5, 10, 20]   # valeurs de Cc / Cp étudiées (Cp = 1)
N_BOOT_FLOTTE = 2000                      # rééchantillonnages des moteurs pour les IC de coût


def _r(x, n=4):
    return None if x is None or not np.isfinite(x) else round(float(x), n)


# ============================================== DEC-01 robustesse du préventif
def age_optimal(W, cp=COST_PREVENTIVE, cc=COST_CORRECTIVE):
    """Âge T* qui minimise le coût moyen par cycle (Barlow-Proschan) et gain par rapport au correctif."""
    R = lambda t: float(W.R(t))

    def cout(T):
        return (cp * R(T) + cc * (1 - R(T))) / integrate.quad(R, 0, T)[0]

    opt = optimize.minimize_scalar(cout, bounds=(W.g + 1, 400), method="bounded",
                                   options={"xatol": 1e-3})
    c_rtf = cc / W.mttf()
    return float(opt.x), float(100 * (1 - cout(opt.x) / c_rtf))


def robustesse_preventif(life: pd.DataFrame, w3: dict):
    """IC bootstrap de T* et du gain : on réutilise les rééchantillonnages de la loi retenue
    (mêmes tirages et même graine que les IC de fiabilité de la version 2)."""
    c = life[life.status == 1]["time"].values.astype(float)
    rows = echantillons_bootstrap_weibull3(c, np.ones(len(c), int),
                                           (w3["beta"], w3["gamma"], w3["eta"]))
    res = np.array([age_optimal(Weibull3(b, g, e)) for b, g, e in rows[:, :3]])
    lo, hi = np.percentile(res, [2.5, 97.5], axis=0)
    return {"T_opt_ic": [_r(lo[0], 1), _r(hi[0], 1)], "gain_ic": [_r(lo[1], 1), _r(hi[1], 1)],
            "n_bootstrap": int(len(rows))}


def sensibilite_couts(W, rapports=RAPPORTS_COUTS):
    """T* et gain du préventif en fonction du rapport Cc / Cp (Cp = 1)."""
    out = []
    for k in rapports:
        T, g = age_optimal(W, 1.0, float(k))
        out.append({"rapport": k, "T_opt": _r(T, 1), "gain": _r(g, 1)})
    return out


# ================================================ DEC-02 politiques comparées
def politiques(tab: pd.DataFrame, mttf, T_star, H):
    """Règle d'intervention de chaque politique au dernier cycle observé (True = intervenir)."""
    seuil_bayes = COST_PREVENTIVE / COST_CORRECTIVE   # seuil de décision de Bayes, sans ajustement
    return {
        "corrective": np.zeros(len(tab), bool),
        "age_fixe": tab["cycles"].values >= T_star,
        "classifieur_05": tab["p_crit"].values >= 0.5,
        "classifieur_couts": tab["p_crit"].values >= seuil_bayes,
        "lstm": tab["lstm"].values <= H,
        "degradation_mediane": tab["deg"].values <= H,
        "degradation_p10": tab["deg_p10"].values <= H,
        "parfaite": tab["true"].values <= H,
    }


NOMS_POLITIQUES = {
    "corrective": "Corrective (aucune intervention)",
    "age_fixe": "Préventive à âge fixe (T*)",
    "classifieur_05": "Classifieur, seuil 0,5",
    "classifieur_couts": "Classifieur, seuil Cp/Cc",
    "lstm": "LSTM, RUL prédite ≤ H",
    "degradation_mediane": "Dégradation, médiane ≤ H",
    "degradation_p10": "Dégradation, quantile P10 ≤ H",
    "parfaite": "Décision parfaite (référence)",
}


def couts_par_moteur(intervient, vraie_rul, mttf, H, cp=COST_PREVENTIVE, cc=COST_CORRECTIVE):
    """Coût de chaque moteur pour une décision donnée (en unités de Cp)."""
    defaillance = (~intervient) & (vraie_rul <= H)
    gaspi = np.where(intervient, vraie_rul, 0.0)
    return np.where(intervient, cp + cp * gaspi / mttf, np.where(defaillance, cc, 0.0)), defaillance, gaspi


def comparer_politiques(tab: pd.DataFrame, mttf, T_star, H, seed=SEED):
    vraie = tab["true"].values.astype(float)
    regles = politiques(tab, mttf, T_star, H)
    rng = np.random.default_rng(seed)
    idx = rng.integers(0, len(tab), (N_BOOT_FLOTTE, len(tab)))   # mêmes tirages pour toutes les politiques
    out = []
    for cle, interv in regles.items():
        cout, defa, gaspi = couts_par_moteur(interv, vraie, mttf, H)
        boot = cout[idx].sum(axis=1)
        a_risque = vraie <= H
        out.append({
            "politique": cle, "nom": NOMS_POLITIQUES[cle],
            "interventions": int(interv.sum()), "defaillances": int(defa.sum()),
            "detectees": int((interv & a_risque).sum()), "a_risque": int(a_risque.sum()),
            "inutiles": int((interv & ~a_risque).sum()),
            "vie_sacrifiee": _r(gaspi.sum(), 0), "cout": _r(cout.sum(), 2),
            "cout_ic": [_r(np.percentile(boot, 2.5), 1), _r(np.percentile(boot, 97.5), 1)],
        })
    ref = next(p["cout"] for p in out if p["politique"] == "corrective")
    for p in out:
        p["gain_vs_corrective"] = _r(100 * (1 - p["cout"] / ref), 1)
    return out


def couts_selon_rapport(tab: pd.DataFrame, W, H, rapports=RAPPORTS_COUTS):
    """Coût total de chaque politique quand Cc / Cp varie : T* et le seuil de Bayes sont
    recalculés pour chaque rapport, les autres règles ne dépendent pas des coûts."""
    vraie = tab["true"].values.astype(float)
    mttf = W.mttf()
    out = []
    for k in rapports:
        T_k, _ = age_optimal(W, 1.0, float(k))
        ligne = {"rapport": k, "T_opt": _r(T_k, 1)}
        regles = politiques(tab, mttf, T_k, H)
        regles["classifieur_couts"] = tab["p_crit"].values >= 1.0 / k
        for cle, interv in regles.items():
            ligne[cle] = _r(couts_par_moteur(interv, vraie, mttf, H, 1.0, float(k))[0].sum(), 2)
        out.append(ligne)
    return out


def compute_decision(life: pd.DataFrame, fmds: dict, rul_table: list, H: int):
    fi, pr = fmds["fiabilite"], fmds["preventif"]
    W = Weibull3(fi["w3"]["beta"], fi["w3"]["gamma"], fi["w3"]["eta"])
    tab = pd.DataFrame(rul_table)
    comp = comparer_politiques(tab, fi["mttf"], pr["T_opt"], H)
    best = min((p for p in comp if p["politique"] != "parfaite"), key=lambda p: p["cout"])
    return {
        "hypotheses": {"horizon_H": H, "Cp": COST_PREVENTIVE, "Cc": COST_CORRECTIVE,
                       "seuil_bayes": COST_PREVENTIVE / COST_CORRECTIVE,
                       "vie_sacrifiee": "RUL réelle × Cp / MTTF", "n_moteurs": int(len(tab)),
                       "n_boot_flotte": N_BOOT_FLOTTE},
        "robustesse_preventif": robustesse_preventif(life, fi["w3"]),
        "sensibilite_couts": sensibilite_couts(W),
        "politiques": comp, "meilleure": best["politique"],
        "couts_selon_rapport": couts_selon_rapport(tab, W, H),
    }
