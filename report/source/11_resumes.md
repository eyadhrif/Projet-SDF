# Résumé {-}

:::resumes
## Résumé {-}

Ce rapport présente une étude de sûreté de fonctionnement et de maintenance prédictive menée sur le jeu de données public NASA C-MAPSS FD001, qui simule la dégradation de turboréacteurs jusqu'à la défaillance. L'analyse de fiabilité traite {{n_moteurs_test}} moteurs encore en service comme des durées censurées à droite et retient une loi de Weibull à trois paramètres, validée par le test de Kolmogorov-Smirnov : le MTTF vaut {{mttf}} cycles. Sous des hypothèses de réparation explicitement signalées, la disponibilité intrinsèque atteint {{dispo}} % et un remplacement préventif à {{t_opt_arrondi}} cycles réduit le coût par cycle de {{gain_preventif}} %. Une chaîne de maintenance prédictive construit un indicateur de santé à partir de {{n_retenus}} capteurs, détecte l'état critique avec une AUC de {{gb_auc}} et estime la durée de vie résiduelle avec un modèle de dégradation bayésien (RMSE {{deg_rmse}} cycles) et un réseau LSTM (RMSE {{lstm_rmse}} cycles). Une règle d'intervention fondée sur le LSTM réduit le coût de maintenance de {{dec_lstm_gain}} % par rapport au correctif, contre {{dec_age_fixe_gain}} % pour le préventif à âge fixe.

**Mots-clés :** fiabilité, censure à droite, loi de Weibull, disponibilité, maintenance prédictive, durée de vie résiduelle, LSTM.

## Abstract {-}

This report presents a dependability and predictive maintenance study of the public NASA C-MAPSS FD001 dataset, which simulates the run-to-failure degradation of turbofan engines. The reliability analysis treats {{n_moteurs_test}} engines still in service as right-censored lifetimes and retains a three-parameter Weibull distribution, accepted by the Kolmogorov-Smirnov test, with a mean time to failure of {{mttf}} cycles. Under explicitly stated repair assumptions, the inherent availability reaches {{dispo}} %, and an age replacement policy at {{t_opt_arrondi}} cycles cuts the cost per cycle by {{gain_preventif}} %. A predictive maintenance pipeline builds a health indicator from {{n_retenus}} sensors, detects the critical state with an AUC of {{gb_auc}}, and estimates the remaining useful life with a Bayesian degradation model (RMSE {{deg_rmse}} cycles) and an LSTM network (RMSE {{lstm_rmse}} cycles). An LSTM-based intervention rule cuts the maintenance cost by {{dec_lstm_gain}} % compared with corrective maintenance, against {{dec_age_fixe_gain}} % for age replacement.

**Keywords:** reliability, right censoring, Weibull distribution, availability, predictive maintenance, remaining useful life, LSTM.
:::

:::arabe
## ملخص {-}

يقدّم هذا التقرير دراسة في سلامة التشغيل والصيانة التنبّؤية أُجريت على مجموعة البيانات العمومية NASA C-MAPSS FD001، التي تحاكي تدهور المحرّكات التوربينية النفّاثة حتى العطل. يعالج تحليل الموثوقية {{n_moteurs_test}} محرّكًا ما زالت في الخدمة باعتبارها مُدَدًا مبتورة من اليمين، ويعتمد قانون فايبل ذا المعاملات الثلاثة الذي قَبِله اختبار كولموغوروف-سميرنوف، ويبلغ متوسّط مدّة التشغيل قبل العطل {{mttf}} دورة. ووفق فرضيات إصلاح مُصرَّح بها، تبلغ الإتاحة الذاتية {{dispo}} %، ويُخفّض الاستبدال الوقائي عند عمر {{t_opt_arrondi}} دورة كلفة الدورة بنسبة {{gain_preventif}} %. وتبني سلسلة الصيانة التنبّؤية مؤشّرًا للحالة الصحّية انطلاقًا من {{n_retenus}} حسّاسًا، وتكشف الحالة الحرجة بمساحة تحت المنحنى قدرها {{gb_auc}}، وتقدّر العمر المتبقّي بنموذج تدهور بايزي (RMSE {{deg_rmse}} دورة) وبشبكة LSTM (RMSE {{lstm_rmse}} دورة). وتُخفّض قاعدةُ تدخّلٍ مبنيّة على شبكة LSTM كلفةَ الصيانة بنسبة {{dec_lstm_gain}} % مقارنةً بالصيانة التصحيحية، مقابل {{dec_age_fixe_gain}} % للاستبدال الوقائي عند عمر ثابت.

**الكلمات المفاتيح:** الموثوقية، البتر من اليمين، قانون فايبل، الإتاحة، الصيانة التنبّؤية، العمر المتبقّي.
:::
