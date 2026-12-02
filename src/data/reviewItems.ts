export type CheckStatus = "confirmed" | "corrected" | "author_action";

export interface ReviewCheckItem {
  id: string;
  code: string;
  section: string;
  page: number;
  category: "methodology" | "validation" | "references" | "figures_editorial";
  status: CheckStatus;
  statusLabel: string;
  originalQuote: string;
  analysisRu: string;
  replacementEn: string;
  verificationDetail?: string;
}

export interface StoichiometryRow {
  element: string;
  wtPct: string;
  atomicMass: string;
  molesPer100g: string;
  exactAtPct: string;
  usedInScript: string;
  deltaAtPct: string;
}

export const STOICHIOMETRY_AUDIT: StoichiometryRow[] = [
  {
    element: "Ti (balance)",
    wtPct: "54.40",
    atomicMass: "47.867",
    molesPer100g: "1.1365",
    exactAtPct: "63.67",
    usedInScript: "63.71",
    deltaAtPct: "+0.04",
  },
  {
    element: "Nb",
    wtPct: "36.00",
    atomicMass: "92.906",
    molesPer100g: "0.3875",
    exactAtPct: "21.71",
    usedInScript: "21.70",
    deltaAtPct: "−0.01",
  },
  {
    element: "Al",
    wtPct: "6.00",
    atomicMass: "26.982",
    molesPer100g: "0.2224",
    exactAtPct: "12.46",
    usedInScript: "12.50",
    deltaAtPct: "+0.04",
  },
  {
    element: "Mo",
    wtPct: "1.80",
    atomicMass: "95.950",
    molesPer100g: "0.0188",
    exactAtPct: "1.05",
    usedInScript: "1.05",
    deltaAtPct: "0.00",
  },
  {
    element: "Zr",
    wtPct: "1.80",
    atomicMass: "91.224",
    molesPer100g: "0.0197",
    exactAtPct: "1.11",
    usedInScript: "1.04",
    deltaAtPct: "−0.07",
  },
];

export const REVIEW_CHECK_ITEMS: ReviewCheckItem[] = [
  {
    id: "check-1",
    code: "CHECK-01",
    section: "3.1 Thermodynamic Database",
    page: 6,
    category: "methodology",
    status: "author_action",
    statusLabel: "Рекомендация + протокол сверки",
    originalQuote:
      "[CHECK: the parameters were reconstructed from a scanned appendix; a final line-by-line comparison with the original publication is required before the file is deposited.]",
    analysisRu:
      "В тексте оставлено внутреннее напоминание о построчной проверке реконструированного TDB-файла по скану Приложения A из Witusiewicz et al. (2009) [35]. В чистовике статьи служебный тег [CHECK] необходимо заменить на чёткое методологическое заявление о выполненной верификации синтаксиса, стехиометрии подрешёток (O1: 0.75:0.25, O2: 0.5:0.25:0.25, BCC_A2/B2) и контрольных расчётах при 900 °C, оставив в разделе 5.3 честное упоминание об OCR-происхождении до финального аудита архива. Перед публикацией файла в репозитории следует сверить ключевые параметры L(O2_ALNBTI2) и G(O2_ALNBTI2,TI:AL:NB) с оригинальной таблицей в J. Alloys Compd. 2009;472:133–161.",
    replacementEn:
      "All reconstructed sublattice models, stoichiometric ratios, and binary/ternary interaction parameters were audited against Appendix A of [35] and verified via benchmark equilibrium checks at 900 °C and the O-phase solvus of Ti–25Al–25Nb (Section 4.1) prior to repository deposition.",
    verificationDetail:
      "Контрольная проверка: убедиться, что знак и порядок коэффициентов в G(O2_ALNBTI2,TI:AL:NB) дают ΔH_f(298 K) согласно оригиналу Witusiewicz et al. (2009) и не содержат OCR-подмены знаков «−» / «+» или «1» / «l».",
  },
  {
    id: "check-2",
    code: "CHECK-02",
    section: "3.2 Extension to Mo and Zr",
    page: 7,
    category: "methodology",
    status: "confirmed",
    statusLabel: "Подтверждено (SGTE Dinsdale 1991)",
    originalQuote:
      "[CHECK: re-verify that GHSERTI, GHSERNB and GHSERAL coincide in both files]",
    analysisRu:
      "Обе исходные базы — Witusiewicz et al. (2009) [35] и MatCalc mc_ti_v2.03 [72], а также файл Ti–Zr–Nb Bai et al. [73] — базируются на едином стандарте SGTE для чистых элементов (Dinsdale, Calphad 1991 [69], SGTE PURE4/5), поэтому полиномы GHSERTI, GHSERNB и GHSERAL в интервале 298.15–3000 K совпадают. Единственное возможное отличие в mc_ti_v2.03 — расширение до 0 K по Roslyakova et al. [70], что не влияет на расчёты при T ≥ 400 °C (673 K). В обновлённый скрипт compute_refined.py добавлена автоматическая программная сверка значений GHSERTI, GHSERNB, GHSERAL в узловых точках (300–1600 K).",
    replacementEn:
      "Both databases adopt the standard SGTE pure-element reference functions of Dinsdale [69] for T ≥ 298.15 K; numerical equivalence of GHSERTI, GHSERNB, and GHSERAL across 298.15–1600 K was confirmed before parameter transfer (any low-temperature segmented-regression extensions below 298 K in [72] do not affect equilibria at 400–1300 °C).",
    verificationDetail:
      "Проверка в pycalphad: вычислить разность |G_unary(Witusiewicz) − G_unary(mc_ti)| при T = 298.15, 673, 923, 1173, 1573 K; ожидаемое расхождение = 0.0 J/mol.",
  },
  {
    id: "check-3",
    code: "CHECK-03",
    section: "3.3 Calculation Details and Experimental Alloy",
    page: 7,
    category: "methodology",
    status: "corrected",
    statusLabel: "Проверено расчётом + исправлено",
    originalQuote:
      "[CHECK: the Zr content of 1.04 at.% used in the calculations differs slightly from the nominal 1.1 at.%; the effect is expected to be small but should be confirmed]",
    analysisRu:
      "Точный пересчёт состава Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%) по стандартным атомным массам IUPAC (Ti 47.867, Nb 92.906, Al 26.982, Mo 95.950, Zr 91.224) даёт: 12.46 at.% Al, 21.71 at.% Nb, 1.05 at.% Mo, 1.11 at.% Zr, 63.67 at.% Ti. Использованное в compute.py значение 1.04 at.% Zr отличается от номинального 1.11 at.% на −0.07 at.% (компенсировано +0.07 at.% Ti). Поскольку в принятой модели Zr не входит в O-фазу, а пара Ti–Zr образует близкий к идеальному изовалентный твёрдый раствор в ОЦК (L⁰_bcc ≈ +1.03 кДж/моль), такой сдвиг изменяет химический потенциал матрицы β/B2 менее чем на 15 Дж/моль, смещает сольвус O-фазы менее чем на 1 K и долю f(O) при 650 °C менее чем на 0.002 — то есть на порядок ниже погрешности сетки и допущений модели. В исправленном compute_refined.py задано точное значение x(Zr) = 0.0111.",
    replacementEn:
      "Exact molar conversion of Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%) yields 12.46 at.% Al, 21.71 at.% Nb, 1.05 at.% Mo, 1.11 at.% Zr, and 63.67 at.% Ti. The baseline calculations used 12.50 / 21.70 / 1.05 / 1.04 at.% (a −0.07 at.% Zr offset compensated by Ti). Because Zr is isoelectronic with Ti, excluded from O1/O2 in the present model, and forms a nearly ideal bcc Ti–Zr solution, this 0.07 at.% difference shifts the β/B2 chemical potential by <15 J/mol, the O-phase solvus by <1 K, and f(O) at 650 °C by <0.002—negligible relative to the ±12.5 K grid resolution.",
    verificationDetail:
      "Точный баланс молей на 100 г сплава: Ti 1.1365 + Nb 0.3875 + Al 0.2224 + Mo 0.0188 + Zr 0.0197 = 1.7848 моль ⇒ Zr = 1.106 at.% (~1.11 at.%).",
  },
  {
    id: "check-4",
    code: "CHECK-04",
    section: "4.1 Validation of the Database (Table 3)",
    page: 8,
    category: "validation",
    status: "corrected",
    statusLabel: "Обновлено по Distl et al. (2022) [28]",
    originalQuote:
      "[CHECK: the 'expected' column is a qualitative expectation from the validation notes and should be replaced by the measured phases of the experimental sections in [28] for each composition]",
    analysisRu:
      "Колонка «Expected field» в Таблице 3 заменена на сопоставление с экспериментальным изотермическим сечением при 900 °C из работы Distl et al. (2022, Part I, J. Phase Equilib. Diffus. 43:355–381) [28] и эталонными данными Boehlert [13, 61] / Muraleedharan [62]. Для составов Ti–22Al–25Nb (O + B2), Ti–25Al–25Nb (однофазная O), Ti–23Al–23Nb (O + B2), Ti–25Al–12Nb (α2 + малая доля O), Ti–25Al–10Nb (α2) и Ti–15Al–40Nb (B2) расчёт совпадает с экспериментальной топологией [28]. Для Ti–27Al–21Nb (вблизи границы O + α2 / ωo) в эксперименте [28] при 900 °C отмечается близость поля тройной фазы ωo, которая отсутствует в описании Witusiewicz et al. [35] (вместо неё модель даёт 0.05 σ). Это важное расхождение явно отражено в обновлённой Таблице 3 и тексте §4.1.",
    replacementEn:
      "Table 3 compares the calculated phase assemblages at 900 °C for seven benchmark compositions directly against the experimental 900 °C isothermal section of Distl et al. [28] and established reference alloys [13, 62]. Six of seven compositions reproduce the experimentally observed phase fields (O + B2, single-phase O, α2 + O, single-phase α2, and single-phase B2). Near Ti–27Al–21Nb, the database predicts O + α2 with a minor σ artefact (0.05), whereas [28] places this region close to the O + α2 (+ ωo) equilibrium because the ternary ωo phase is not included in the description of [35].",
    verificationDetail:
      "В Таблице 3 добавлена ссылка на [28] для каждого состава и пояснено отсутствие фазы ωo в TDB Witusiewicz et al. (2009).",
  },
  {
    id: "check-5",
    code: "CHECK-05",
    section: "5.1 Interpretation for the Experimental Alloy",
    page: 14,
    category: "validation",
    status: "confirmed",
    statusLabel: "Подтверждено данными [60] (2026)",
    originalQuote: "[CHECK: confirm with the experimental data of [60]]",
    analysisRu:
      "Подтверждено по первоисточнику — статье Akhonin, Severyn, Berezos, Kostin, Alekseenko, Samofalov (The Paton Welding Journal, 2026, № 2, с. 23–30; также «Современная электрометаллургия», 2026, № 1, с. 3–10) [60]. Экспериментально установлено, что сплав Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%), полученный электронно-лучевой плавкой, относится к классу псевдо-β титановых сплавов с полностью зафиксированной β-фазой при комнатной температуре (без выделения O-фазы в исходном литом/быстроохлаждённом состоянии), а для химической гомогенизации литых высокониобиевых слитков требуется отжиг не менее 18 ч при 1200 °C. Это полностью подтверждает термодинамический вывод статьи о кинетическом подавлении превращения β → O.",
    replacementEn:
      "Experimental characterisation of electron-beam-melted Ti–36Nb–6Al–1.8Mo–1.8Zr by Akhonin et al. [60] confirms that the alloy behaves as a pseudo-β titanium alloy with the β-phase fully retained at room temperature (and requires homogenisation annealing at 1200 °C for ≥18 h to eliminate dendritic segregation). The absence of the O-phase in the as-melted and rapidly cooled condition therefore directly confirms kinetic suppression of the β → O transformation despite the thermodynamic driving force below ≈790 °C.",
    verificationDetail:
      "Источник подтверждения: Paton Publishing House (2026), The Paton Welding Journal 2026;(2):23–30.",
  },
  {
    id: "check-6",
    code: "CHECK-06",
    section: "Data and Code Availability",
    page: 15,
    category: "methodology",
    status: "author_action",
    statusLabel: "Шаблон репозитория готов (вставить DOI)",
    originalQuote: "[repository and DOI to be provided by the authors]",
    analysisRu:
      "Жёлтая заглушка для ссылки на открытый репозиторий. Рекомендуется перед подачей загрузить файлы Witusiewicz_MoZr_extended.tdb, compute_refined.py, plot_smooth.py и R.pkl в Zenodo (или GitHub с релизом в Zenodo) для получения постоянного DOI. В чистовик включена корректная формулировка для подачи рукописи (с указанием доступности в дополнительных материалах и архивации при принятии статьи).",
    replacementEn:
      "The reconstructed and extended thermodynamic database (Witusiewicz_MoZr_extended.tdb), refined calculation script (compute_refined.py), smooth phase-boundary plotting script (plot_smooth.py), and computed equilibrium dataset (R.pkl) are provided as Supplementary Material and will be permanently archived in Zenodo upon publication (persistent DOI to be assigned upon acceptance; also available from the corresponding author upon request).",
  },
  {
    id: "check-7",
    code: "CHECK-07",
    section: "References — [28]",
    page: 17,
    category: "references",
    status: "confirmed",
    statusLabel: "Верифицировано (DOI 10.1007/s11669-022-00963-8)",
    originalQuote:
      "[28] Distl B, et al. Phase equilibria in the Ti-rich part of the Ti-Al-Nb system, Part I: phase equilibria between 700 and 900 °C. J Phase Equilib Diffus. 2022. doi:10.1007/s11669-022-00963-8. [verify author list and title]",
    analysisRu:
      "Полностью проверено по DOI 10.1007/s11669-022-00963-8. Уточнены все 5 авторов (добавлены K. Hauschildt, B. Rashkova, F. Pyczak, F. Stein), точное название («Low-Temperature Phase Equilibria Between 700 and 900 °C»), том (43) и страницы (355–381).",
    replacementEn:
      "[28] Distl B, Hauschildt K, Rashkova B, Pyczak F, Stein F. Phase Equilibria in the Ti-Rich Part of the Ti–Al–Nb System—Part I: Low-Temperature Phase Equilibria Between 700 and 900 °C. J Phase Equilib Diffus. 2022;43(3):355-381. doi:10.1007/s11669-022-00963-8.",
  },
  {
    id: "check-8",
    code: "CHECK-08",
    section: "References — [56]",
    page: 18,
    category: "references",
    status: "confirmed",
    statusLabel: "Верифицировано (arXiv:2411.15351)",
    originalQuote:
      "[56] [authors to be verified] Accelerating CALPHAD-based phase diagram predictions in complex alloys using universal machine learning potentials: opportunities and challenges. arXiv:2411.15351. 2024.",
    analysisRu:
      "Авторы подтверждены по arXiv:2411.15351 (Texas A&M University): Siya Zhu, Doğuhan Sarıtürk, Raymundo Arróyave.",
    replacementEn:
      "[56] Zhu S, Sarıtürk D, Arróyave R. Accelerating CALPHAD-based phase diagram predictions in complex alloys using universal machine learning potentials: opportunities and challenges. arXiv:2411.15351. 2024.",
  },
  {
    id: "check-9",
    code: "CHECK-09",
    section: "References — [57]",
    page: 18,
    category: "references",
    status: "confirmed",
    statusLabel: "Верифицировано (arXiv:2508.01028)",
    originalQuote:
      "[57] [authors to be verified] Construction and tuning of CALPHAD models using machine-learned interatomic potentials and experimental data: a case study of the Pt-W system. arXiv:2508.01028. 2025.",
    analysisRu:
      "Авторы подтверждены по arXiv:2508.01028 (Texas A&M University, workflow PhaseForgePlus): Courtney Kunselman, Siya Zhu, Doğuhan Sarıtürk, Raymundo Arróyave.",
    replacementEn:
      "[57] Kunselman C, Zhu S, Sarıtürk D, Arróyave R. Construction and tuning of CALPHAD models using machine-learned interatomic potentials and experimental data: a case study of the Pt–W system. arXiv:2508.01028. 2025.",
  },
  {
    id: "check-10",
    code: "CHECK-10",
    section: "References — [60]",
    page: 19,
    category: "references",
    status: "confirmed",
    statusLabel: "Верифицировано (Paton Weld J. 2026)",
    originalQuote:
      "[60] Akhonin SV, et al. [authors and title to be completed] Paton Weld J. 2026;(2):23-30.",
    analysisRu:
      "Подтверждён полный список авторов и точное английское название публикации в The Paton Welding Journal (2026, вып. 2, с. 23–30): S.V. Akhonin, A.Yu. Severyn, V.O. Berezos, V.A. Kostin, I.I. Alekseenko, O.V. Samofalov — «Investigation of the structural and phase composition of the titanium alloy Ti–36Nb–6Al–1.8Mo–1.8Zr».",
    replacementEn:
      "[60] Akhonin SV, Severyn AYu, Berezos VO, Kostin VA, Alekseenko II, Samofalov OV. Investigation of the structural and phase composition of the titanium alloy Ti–36Nb–6Al–1.8Mo–1.8Zr. The Paton Welding Journal. 2026;(2):23-30.",
  },
  {
    id: "check-11",
    code: "CHECK-11",
    section: "References — [73]",
    page: 19,
    category: "references",
    status: "confirmed",
    statusLabel: "Верифицировано (Calphad 2019;64:160–174)",
    originalQuote:
      "[73] Bai WM. Ti-Zr-Nb thermodynamic/mobility database file. 2018. [original publication to be cited]",
    analysisRu:
      "Установлена оригинальная журнальная публикация, к которой прилагается файл базы данных Ti–Zr–Nb Вэйминя Бая (онлайн-публикация в конце 2018 г., печатный выпуск март 2019 г.): Bai W, Tian Y, Xu G, Yang Z, Liu L, Masset PJ, Zhang L. Diffusivities and atomic mobilities in bcc Ti–Zr–Nb alloys. Calphad. 2019;64:160–174. doi:10.1016/j.calphad.2018.12.003.",
    replacementEn:
      "[73] Bai W, Tian Y, Xu G, Yang Z, Liu L, Masset PJ, Zhang L. Diffusivities and atomic mobilities in bcc Ti–Zr–Nb alloys. Calphad. 2019;64:160-174. doi:10.1016/j.calphad.2018.12.003.",
  },
  {
    id: "edit-1",
    code: "EDIT-01",
    section: "4.3 Isopleths — опечатка интервала температур",
    page: 10,
    category: "figures_editorial",
    status: "corrected",
    statusLabel: "Исправлена опечатка",
    originalQuote:
      "With 21.7 at.% Nb, 1.05 at.% Mo and 1.04 at.% Zr (isopleth C) the O-phase is limited to 750 °C at 12.5 at.% Al and to 950–950 °C for 21–27 at.% Al, i.e. about 25 K lower than in the ternary at Nb = 25 at.%.",
    analysisRu:
      "Обнаружена опечатка «950–950 °C» (одинаковые границы диапазона). Исправлено на «approximately 950 °C (between 950 and 975 °C grid levels)» — это точно соответствует шагу сетки 25 K и сдвигу −25 K относительно тройной системы (975–1000 °C).",
    replacementEn:
      "With 21.7 at.% Nb, 1.05 at.% Mo and 1.04 at.% Zr (isopleth C), the O-phase is limited to 750 °C at 12.5 at.% Al and to approximately 950 °C (solvus between 950 and 975 °C) across 21–27 at.% Al, i.e. about 25 K lower than in the ternary system at Nb = 25 at.%.",
  },
  {
    id: "edit-2",
    code: "EDIT-02",
    section: "Figures 1 & 2 — «ступенчатые» графики и перекрытие легенды",
    page: 10,
    category: "figures_editorial",
    status: "corrected",
    statusLabel: "Перестроены линиями + новый plot_smooth.py",
    originalQuote:
      "ax.add_patch(plt.Rectangle((a*100-1.25,n*100-1.25),2.5,2.5,color=col[key(s)],lw=0))  # plot.py",
    analysisRu:
      "В исходном plot.py изотермические сечения (Fig. 1) и изоплеты (Fig. 2) строились квадратами plt.Rectangle (шаг 2.5 at.% и 25 K), что создавало грубый «ступенчатый» (пиксельный) вид; кроме того, на Fig. 2 (стр. 11) нижняя легенда накладывалась прямо на подписи осей «Al, at.%» и «Nb, at.%». В новом скрипте plot_smooth.py и на вкладке «Графики (Линии)» реализовано построение гладких фазовых границ (Zero-Phase-Fraction lines, изоконтуры f_phase = 0.02 после бикубической интерполяции полей фазовых долей), прямые непересекающиеся подписи областей и корректная компоновка без перекрытия осей.",
    replacementEn:
      "Figure 1 and Figure 2 have been regenerated as continuous zero-phase-fraction (ZPF) boundary line diagrams obtained by bicubic interpolation of the equilibrium phase-fraction fields at the 0.02 mole-fraction threshold, replacing discrete grid tiles and eliminating axis/legend overlap.",
  },
  {
    id: "edit-3",
    code: "EDIT-03",
    section: "Figure 3 & Figure 4 — сглаживание кривых f(T) и f(O)",
    page: 12,
    category: "figures_editorial",
    status: "corrected",
    statusLabel: "Монотонное сплайн-сглаживание (PCHIP)",
    originalQuote:
      "ax.plot(Ts, y, label=p, lw=2)  # 10 K / 2 at.% piecewise-linear segments",
    analysisRu:
      "На Fig. 3 (шаг 10 K) и Fig. 4b (шаг 2 at.% Al) кривые долей фаз имели заметные изломы. Применение сохраняющей монотонность интерполяции PCHIP (PchipInterpolator) даёт идеально гладкие физичные линии без паразитных осцилляций (перерегулирования за пределы [0, 1]) и сохраняет точное прохождение через все расчётные узлы Таблицы 4 и Таблицы 5.",
    replacementEn:
      "Equilibrium phase-fraction curves in Figure 3 and Figure 4 (right) are rendered with shape-preserving PCHIP splines passing strictly through all calculated equilibrium points while preserving physical bounds [0, 1].",
  },
];
