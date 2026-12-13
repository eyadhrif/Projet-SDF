// Assistant du projet (version 3) : répond hors ligne aux questions sur le projet.
// Ce n'est pas un modèle de langage : il reconnaît les mots-clés de la question et répond à partir
// d'une base de connaissances écrite pour le projet, dont les chiffres sont lus dans les résultats
// (results/*.json). Chaque définition est accompagnée d'un exemple concret.
import React, { useEffect, useRef, useState } from 'react'
import { get } from './api.js'

const f = (x, d = 1) => (x === null || x === undefined || Number.isNaN(x)
  ? '—' : Number(x).toLocaleString('fr-FR', { minimumFractionDigits: d, maximumFractionDigits: d }))
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ')

// Fiabilité de la loi de Weibull à trois paramètres retenue
const R3 = (w, t) => (t <= w.gamma ? 1 : Math.exp(-Math.pow((t - w.gamma) / w.eta, w.beta)))

// Base de connaissances : mots-clés (sans accents) et réponse construite à partir des résultats
const BASE = [
  { id: 'aide', k: ['aide', 'bonjour', 'salut', 'que peux', 'quoi demander', 'questions'],
    r: () => "Je réponds aux questions sur le projet : indices FMDS, loi de Weibull, MTTF et B10, censure, disponibilité, remplacement préventif, indicateur de santé, détection de l'état critique, RUL, LSTM, modèle bayésien, politiques de maintenance et versions du rapport. Vous pouvez aussi demander l'état d'un moteur, par exemple « moteur 31 »." },
  { id: 'fmds', k: ['fmds', 'surete', 'sdf'],
    r: () => "FMDS signifie Fiabilité, Maintenabilité, Disponibilité, Sécurité : les quatre indices de la sûreté de fonctionnement. Exemple : pour un turboréacteur, la fiabilité dit s'il tiendra jusqu'à la prochaine révision, la maintenabilité combien de temps dure sa réparation, la disponibilité quelle part du temps il est utilisable." },
  { id: 'fiabilite', k: ['fiabilite', 'r t', 'probabilite de fonctionner', 'survie'],
    r: (d) => { const w = d.fmds.fiabilite.w3
      return `La fiabilité R(t) est la probabilité qu'un moteur fonctionne encore après t cycles. Exemple : avec la loi retenue, R(150) = ${f(100 * R3(w, 150), 0)} % et R(200) = ${f(100 * R3(w, 200), 0)} % : à 200 cycles, environ un moteur sur deux est déjà tombé en panne.` } },
  { id: 'weibull', k: ['weibull', 'loi', 'beta', 'gamma', 'eta', 'parametre', 'kolmogorov', 'ks'],
    r: (d) => { const fi = d.fmds.fiabilite, w = fi.w3
      return `La loi retenue est une Weibull à trois paramètres : β = ${f(w.beta, 2)} (forme), η = ${f(w.eta)} cycles (échelle) et γ = ${f(w.gamma)} cycles (période sans panne). Elle est acceptée par le test de Kolmogorov-Smirnov (p = ${f(w.ks_p, 2)}). Exemple : β > 1 signifie que le risque de panne augmente avec l'âge, c'est de l'usure, et γ dit qu'aucun moteur ne tombe en panne avant environ ${f(w.gamma, 0)} cycles.` } },
  { id: 'mttf', k: ['mttf', 'b10', 'b50', 'b1 ', 'duree moyenne', 'duree de vie moyenne'],
    r: (d) => { const fi = d.fmds.fiabilite
      return `Le MTTF est la durée moyenne de fonctionnement avant panne : ${f(fi.mttf)} cycles. B10 est l'âge auquel 10 % des moteurs sont tombés en panne (${f(fi.b10)} cycles), B50 celui auquel la moitié l'est (${f(fi.b50)} cycles). Exemple : sur une flotte de 100 moteurs neufs, une dizaine seront en panne vers ${f(fi.b10, 0)} cycles.` } },
  { id: 'censure', k: ['censure', 'censur', 'kaplan', 'meier', 'en service'],
    r: (d) => `Une durée est censurée à droite quand on sait seulement que le moteur a fonctionné au moins jusqu'à un certain cycle, sans avoir vu sa panne. Exemple : le moteur de test n° 1 est observé pendant 31 cycles puis l'observation s'arrête ; on sait qu'il a vécu au moins 31 cycles. L'estimateur de Kaplan-Meier utilise ces ${d.fmds.fiabilite.n_censored} durées censurées avec les ${d.fmds.fiabilite.n_failures} pannes observées. La version 2 montre que cette censure est informative : les séries longues appartiennent aux moteurs qui vivent longtemps.` },
  { id: 'dispo', k: ['disponibilite', 'mttr', 'maintenabilite', 'reparation', 'mtbf'],
    r: (d) => { const di = d.fmds.disponibilite, ma = d.fmds.maintenabilite
      return `La disponibilité est la part du temps où le moteur peut fonctionner : ${f(100 * di.A, 2)} %. Elle dépend du MTTR, la durée moyenne de réparation, ici ${f(ma.mttr_h)} h. Ces temps de réparation sont simulés, car les données n'en contiennent pas. Exemple : sur 1 000 heures, le moteur est indisponible environ ${f(di.unavail_h_per_1000h, 0)} heures.` } },
  { id: 'preventif', k: ['preventif', 'age fixe', 't*', 't etoile', 'remplacement', 'cout par cycle'],
    r: (d) => { const p = d.fmds.preventif, rp = d.decision && d.decision.robustesse_preventif
      return `Le remplacement préventif à âge fixe remplace chaque moteur à l'âge T*, sans attendre la panne. Ici T* = ${f(p.T_opt)} cycles réduit le coût par cycle de ${f(p.saving_pct, 0)} % par rapport à la maintenance corrective, si une panne coûte cinq fois un remplacement planifié.${rp ? ` Cet âge est stable : son intervalle de confiance va de ${f(rp.T_opt_ic[0], 0)} à ${f(rp.T_opt_ic[1], 0)} cycles.` : ''} Exemple : un moteur de 140 cycles serait remplacé à la prochaine visite.` } },
  { id: 'hi', k: ['indicateur de sante', 'hi', 'sante'],
    r: (d) => `L'indicateur de santé (HI) résume en un seul nombre l'état d'un moteur, à partir de ${d.health.selected.length} capteurs : proche de 1 pour un moteur neuf, proche de 0 à la panne. Exemple : un moteur dont le HI passe de 0,9 à 0,3 en cinquante cycles se dégrade vite et doit être surveillé.` },
  { id: 'capteurs', k: ['capteur', 'sensor', 'signaux'],
    r: (d) => `Sur 21 capteurs, ${d.health.dropped.length} sont constants et écartés (${d.health.dropped.join(', ')}). Les ${d.health.selected.length} retenus suivent l'usure : ${d.health.selected.join(', ')}. Exemple : une température qui monte régulièrement au fil des vols est un bon témoin de la dégradation.` },
  { id: 'classif', k: ['classifieur', 'classification', 'critique', 'auc', 'rappel', 'precision', 'alerte', 'detection'],
    r: (d) => { const h = d.health, c = h.classifiers[h.best].test
      return `Un moteur est critique s'il lui reste au plus ${h.critical_rul} cycles. Le classifieur retenu (${h.best}) les repère avec une AUC de ${f(c.auc, 3)} et un rappel de ${f(100 * c.recall, 0)} %. Exemple : le rappel signifie que sur 100 situations réellement critiques, environ ${f(100 * c.recall, 0)} déclenchent une alerte.` } },
  { id: 'rul', k: ['rul', 'duree de vie residuelle', 'vie restante', 'pronostic'],
    r: (d) => { const m = d.rul.metrics
      return `La RUL (durée de vie résiduelle) est le nombre de cycles qu'il reste à un moteur avant la panne. Deux modèles l'estiment : le LSTM (erreur RMSE de ${f(m.lstm.rmse, 2)} cycles) et le modèle de dégradation bayésien (${f(m.deg.rmse, 2)} cycles). Exemple : une RUL de 40 cycles signifie qu'il faut planifier l'intervention dans les quarante prochains vols.` } },
  { id: 'modeles', k: ['lstm', 'bayes', 'degradation', 'reseau', 'comparaison', 'meilleur modele', 'rmse'],
    r: (d) => { const m = d.rul.metrics
      return `Le LSTM est un réseau de neurones qui lit les 30 derniers cycles des capteurs ; il est le plus précis (RMSE ${f(m.lstm.rmse, 2)}, biais ${f(m.lstm.bias)} cycles). Le modèle bayésien prolonge la courbe du HI jusqu'au seuil de panne ; il est moins précis (RMSE ${f(m.deg.rmse, 2)}) et prédit trop tard (biais +${f(m.deg.bias)} cycles), mais il donne un intervalle d'incertitude. Exemple : pour un moteur à 20 cycles de la panne, le LSTM annonce en moyenne une valeur plus proche de 20.` } },
  { id: 'limites', k: ['limite', 'calibration', 'couverture', 'intervalle', 'faiblesse'],
    r: (d) => { const c = (d.rul.deg_info.calibration || []).find((x) => x.nominal === 80)
      return `Principales limites : les temps de réparation et les coûts sont simulés, un seul sous-ensemble de données (FD001) est utilisé, et les intervalles du modèle bayésien sont trop étroits${c ? ` : l'intervalle annoncé à 80 % ne contient la vraie RUL que dans ${f(c.couverture, 0)} % des cas` : ''}. Exemple : sur 100 moteurs, la vraie RUL tombe hors de l'intervalle pour près de la moitié d'entre eux.` } },
  { id: 'decision', k: ['decision', 'politique', 'strategie', 'cout', 'economie', 'gain', 'version 3'],
    r: (d) => { if (!d.decision) return "Les résultats de l'aide à la décision ne sont pas disponibles."
      const P = Object.fromEntries(d.decision.politiques.map((p) => [p.politique, p]))
      return `La version 3 compare sept politiques sur les ${d.decision.hypotheses.n_moteurs} moteurs de test : à chaque moteur, intervenir maintenant ou attendre la prochaine inspection (${d.decision.hypotheses.horizon_H} cycles). La règle LSTM est la moins coûteuse (gain de ${f(P.lstm.gain_vs_corrective, 0)} % sur le correctif) ; le remplacement à âge fixe gagne ${f(P.age_fixe.gain_vs_corrective, 0)} % mais fait ${P.age_fixe.inutiles} interventions inutiles. Exemple : un moteur dont le LSTM prédit 25 cycles restants est révisé tout de suite.` } },
  { id: 'versions', k: ['version', 'v1', 'v2', 'v3', 'rapport'],
    r: () => "Le projet a trois versions. Version 1 : comprendre et démontrer (indices FMDS, état de santé, deux modèles de RUL). Version 2 : valider (intervalles de confiance par bootstrap, validation sur les durées de vie réelles, censure informative). Version 3 : décider (politiques de maintenance comparées, robustesse du préventif). Exemple : la loi de Weibull de la version 1 est confirmée en version 2 sur 100 moteurs qu'elle n'avait jamais vus." },
  { id: 'donnees', k: ['donnees', 'dataset', 'cmapss', 'c mapss', 'nasa', 'fd001', 'moteurs'],
    r: (d) => `Les données NASA C-MAPSS FD001 simulent des turboréacteurs jusqu'à la panne : ${d.fmds.dataset ? d.fmds.dataset.train_units : 100} moteurs d'entraînement suivis jusqu'à la panne et 100 moteurs de test arrêtés avant, avec 21 capteurs par cycle. Exemple : le moteur d'entraînement le plus robuste a tenu ${d.fmds.dataset ? d.fmds.dataset.life_max : 362} cycles.` },
]

function moteur(d, n) {
  const m = d.rul.table.find((x) => x.unit === n)
  if (!m) return `Le moteur de test n° ${n} n'existe pas : les numéros vont de 1 à ${d.rul.table.length}.`
  return `Moteur de test n° ${n} : ${m.cycles} cycles observés, état « ${m.state} ». RUL estimée : ${f(m.lstm, 0)} cycles par le LSTM, ${f(m.deg, 0)} cycles par le modèle bayésien (intervalle ${f(m.deg_p10, 0)} à ${f(m.deg_p90, 0)}). RUL réelle : ${m.true} cycles. Probabilité d'état critique : ${f(100 * m.p_crit, 0)} %.`
}

function repondre(d, q) {
  const t = ' ' + norm(q) + ' '
  const num = t.match(/moteur\D{0,6}(\d{1,3})|\bn\s?(\d{1,3})\b|\bunite\D{0,4}(\d{1,3})/)
  if (num) return moteur(d, Number(num[1] || num[2] || num[3]))
  let best = null, score = 0
  for (const e of BASE) {
    const s = e.k.reduce((a, k) => a + (t.includes(' ' + k) || t.includes(k + ' ') ? k.length : 0), 0)
    if (s > score) { score = s; best = e }
  }
  if (!best) return "Je n'ai pas trouvé de réponse à cette question. Essayez avec un mot-clé : fiabilité, Weibull, MTTF, censure, disponibilité, préventif, capteurs, RUL, LSTM, politique, versions, ou « moteur 31 »."
  return best.r(d)
}

const SUGGESTIONS = ["Qu'est-ce que la fiabilité ?", 'Pourquoi une loi de Weibull ?', 'Que vaut le MTTF ?',
  'Quelle politique de maintenance choisir ?', 'Moteur 31', 'Quelles sont les limites ?']

export default function Chatbot() {
  const [ouvert, setOuvert] = useState(false)
  const [data, setData] = useState(null)
  const [msgs, setMsgs] = useState([{ de: 'bot', t: "Bonjour, je suis l'assistant du projet. Posez une question sur la fiabilité, la RUL ou la maintenance, ou choisissez une suggestion." }])
  const [q, setQ] = useState('')
  const fil = useRef(null)
  useEffect(() => {
    if (!ouvert || data) return
    Promise.all(['/fmds', '/health', '/rul', '/decision'].map((p) => get(p).catch(() => null)))
      .then(([fmds, health, rul, decision]) => setData({ fmds, health, rul, decision }))
  }, [ouvert, data])
  useEffect(() => { if (fil.current) fil.current.scrollTop = fil.current.scrollHeight }, [msgs, ouvert])
  const envoyer = (texte) => {
    const t = (texte ?? q).trim()
    if (!t) return
    const r = data && data.fmds && data.rul && data.health ? repondre(data, t) : 'Chargement des résultats…'
    setMsgs((m) => [...m, { de: 'moi', t }, { de: 'bot', t: r }]); setQ('')
  }
  return (
    <div className="chat">
      {ouvert && (
        <div className="chat-panel" role="dialog" aria-label="Assistant du projet">
          <div className="chat-tete"><b>Assistant du projet</b><span>Réponses hors ligne, tirées des résultats</span>
            <button className="chat-x" onClick={() => setOuvert(false)} aria-label="Fermer">×</button></div>
          <div className="chat-fil" ref={fil}>
            {msgs.map((m, i) => <div key={i} className={`chat-msg ${m.de}`}>{m.t}</div>)}
          </div>
          <div className="chat-sugg">{SUGGESTIONS.map((s) => <button key={s} onClick={() => envoyer(s)}>{s}</button>)}</div>
          <form className="chat-saisie" onSubmit={(e) => { e.preventDefault(); envoyer() }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Votre question…" aria-label="Votre question" />
            <button type="submit">Envoyer</button>
          </form>
        </div>
      )}
      <button className="chat-bouton" onClick={() => setOuvert((o) => !o)} aria-label="Assistant du projet">
        {ouvert ? '×' : 'Assistant'}
      </button>
    </div>
  )
}
