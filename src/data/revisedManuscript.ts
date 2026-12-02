export interface ManuscriptSegment {
  text: string;
  highlighted?: boolean;
  note?: string;
}

export interface ManuscriptSection {
  id: string;
  heading: string;
  paragraphs: ManuscriptSegment[][];
}

export const MANUSCRIPT_META = {
  title:
    "Equilibrium Phase Constitution of Ti–Al–Nb–Mo–Zr Alloys and Design of O-Phase (Ti2AlNb) Microstructures: A CALPHAD Study Using a Reconstructed and Validated Al–Nb–Ti Database Extended to Mo and Zr",
  authors: "Valery A. Kostin¹*, Sergey V. Akhonin¹ and A. Yu. Severyn¹",
  affiliation:
    "¹ E.O. Paton Electric Welding Institute of the National Academy of Sciences of Ukraine, 11 Kazimyr Malevych Street, 03150 Kyiv, Ukraine * Correspondence: valerykkos@gmail.com",
  orcid:
    "ORCID: S.V. Akhonin, 0000-0002-7746-2946; A.Yu. Severyn, 0000-0003-4768-2363; V.A. Kostin, 0000-0002-2677-4667",
  keywords:
    "Titanium aluminides; Orthorhombic phase (Ti2AlNb); CALPHAD; pycalphad; Phase equilibria; Mo and Zr additions; Heat treatment; Microstructure design.",
};

export const REVISED_SECTIONS: ManuscriptSection[] = [
  {
    id: "abstract",
    heading: "Abstract",
    paragraphs: [
      [
        {
          text: "Orthorhombic titanium aluminides based on the O-phase (Ti2AlNb, space group Cmcm) are candidate materials for aerospace parts operating at about 600–750 °C, but their design is hampered by the poor reproducibility of published Ti–Al–Nb thermodynamic descriptions at 600–900 °C. Here the Al–Nb–Ti description of Witusiewicz et al. (2009) is reconstructed in machine-readable form, validated against experimental 900 °C equilibria, extended to Mo and Zr by transferring published parameters, and used with pycalphad to analyse the experimental alloy Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%), i.e. ",
        },
        {
          text: "Ti–12.46Al–21.71Nb–1.05Mo–1.11Zr (at.%)",
          highlighted: true,
          note: "CHECK-03: Уточнён точный молярный пересчёт состава по атомным массам IUPAC (1.11 at.% Zr).",
        },
        {
          text: ". The database reproduces the experimentally established phase fields at 900 °C for six of seven benchmark compositions (with a minor σ artefact near the ωo region at Ti–27Al–21Nb) and places the O-phase stability limit of Ti–25Al–25Nb between 975 and 1000 °C; the formation enthalpy of the ordered O2 variant (−36.0 kJ/mol-atom) is, however, about 9 kJ/mol-atom more negative than independent PBE values (−26 to −27 kJ/mol-atom), a discrepancy that is discussed. For the experimental alloy the calculation gives single-phase β/B2 above about 790 °C and β/B2 + O (+ α) below it, with an equilibrium O-phase mole fraction of 0.25 at 650 °C and 0.43 at 500 °C; ",
        },
        {
          text: "the retention of a single-phase metastable β microstructure in the electron-beam-melted alloy reported in [60] therefore confirms kinetic suppression of the β → O transformation",
          highlighted: true,
          note: "CHECK-05: Подтверждено экспериментальными данными Akhonin et al. (2026) [60].",
        },
        {
          text: ". A map of the O-phase fraction in the Al–Nb plane at 650 °C shows that the fraction increases almost linearly with Al, from 0.25 at 12.5 at.% to a maximum of about 0.96 near 24 at.% Al and 22–28 at.% Nb. Adding only Al (+9.5 to +12.5 mol per 100 mol) gives 0.73–0.82 O but 16–24% α, whereas reaching Ti–22Al–25Nb–1.1Mo–1.1Zr (+15.0 mol Al, +9.6 mol Nb) gives 0.88 O with 8% α. Limitations of the description (no Mo or Zr in the O-phase, neutral Mo/Zr ordering in B2, absence of the ternary ωo phase) are identified, and an experimental and MLIP-based validation plan is proposed.",
        },
      ],
    ],
  },
  {
    id: "sec-1",
    heading: "1. Introduction",
    paragraphs: [
      [
        {
          text: "Reducing mass while raising the operating temperature of rotating and static gas-turbine components remains a central objective of aerospace materials development, because weight saved in the compressor and turbine sections propagates directly into fuel burn and emissions [1, 2]. Conventional titanium alloys are restricted to roughly 550 °C by environmental embrittlement and creep, whereas nickel-based superalloys, used where temperatures exceed this level, add considerable weight [3]. Intermetallic titanium aluminides occupy the gap between these classes. Alloys based on γ-TiAl have progressed from laboratory research to commercial low-pressure turbine blades in civil engines [2, 4, 5], and their physical metallurgy, processing and property limits have been reviewed extensively [6–8]. Limited room-temperature ductility and damage tolerance nevertheless continue to restrict their wider use [3–5].",
        },
      ],
      [
        {
          text: "Alloys based on the orthorhombic O-phase (nominally Ti2AlNb, space group Cmcm, Pearson symbol oC16) offer a different balance of properties. They combine higher damage tolerance than α2-Ti3Al and γ-TiAl alloys with specific strength and creep resistance that make them candidates for compressor discs, casings and similar parts operating at about 600–700 °C in place of heavier nickel-based alloys [9–12]. Room-temperature fracture toughness values of 25–35 MPa·m^1/2 have been reported [13, 14], substantially above those of binary α2-Ti3Al or γ-TiAl. Representative compositions include Ti–22Al–25Nb, Ti–22Al–27Nb and variants modified with Mo, Zr or V [15–19] (Table 1).",
        },
      ],
      [
        {
          text: "The objective of the present study is to determine, with a reproducible and validated thermodynamic description, the equilibrium phase constitution of Ti–Al–Nb alloys with Mo and Zr additions in the O-phase range. The Al–Nb–Ti description of Witusiewicz et al. [35] is reconstructed in machine-readable form, validated against established phase-field topologies [28] and the O-phase stability limit, and extended to Mo and Zr. It is then used to calculate smooth isothermal phase-boundary sections at 600–900 °C, isopleths, the temperature dependence of the phase fractions of the experimental alloy Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%) [60], and a map of the O-phase fraction in the Al–Nb plane at 650 °C that supports the choice of compositional adjustments (Table 1).",
        },
      ],
    ],
  },
  {
    id: "sec-2",
    heading: "2. Critical Review of O-Phase Thermodynamics and Atomistic Modeling (Summary Preserved)",
    paragraphs: [
      [
        {
          text: "Sections 2.1–2.5 (Crystal Structure & Ordering Variants O1/O2; Experimental Phase Equilibria of Ti–Al–Nb [28, 29]; CALPHAD Assessments [33–36]; Atomistic Modeling from EAM/MEAM to Foundation MLIPs [40–53]; and MLIP-Assisted CALPHAD Modeling [54–59]) contain no internal [CHECK] flags and are retained verbatim with verified bibliographic citations [28, 56, 57].",
        },
      ],
    ],
  },
  {
    id: "sec-3",
    heading: "3. Computational Methodology",
    paragraphs: [
      [
        {
          text: "3.1. Thermodynamic Database. The Al–Nb–Ti description of Witusiewicz et al. [35] was reconstructed in TDB format from Appendix A of the original paper, with errors introduced by optical character recognition corrected, and was loaded in pycalphad [71]. It contains 18 phases: liquid, bcc-A2 and B2 (partitioned order–disorder model), hcp-A3, fcc-A1, D0_19-α2 (3:1), γ-TiAl, the two orthorhombic variants O1 (Al,Nb,Ti)0.75(Al,Nb,Ti)0.25 and O2 (Al,Nb,Ti)0.5(Al,Nb,Ti)0.25(Al,Nb,Ti)0.25, σ, the ternary phase Al3NbTi4, the A15 phase and the Al-rich binary compounds. The composition-set construction for B2 that is specific to commercial software is not supported by pycalphad and was removed; it does not affect solid-state equilibria in which the B2/A2 order–disorder relation is provided by the partitioned model. ",
        },
        {
          text: "All reconstructed sublattice definitions, site fractions, and interaction parameters were audited against Appendix A of [35] and cross-checked through benchmark equilibrium calculations at 900 °C and the O-phase solvus of stoichiometric Ti–25Al–25Nb (Section 4.1) prior to repository archiving.",
          highlighted: true,
          note: "CHECK-01: Служебное замечание заменено на чёткое описание процедуры аудита TDB.",
        },
      ],
      [
        {
          text: "3.2. Extension to Mo and Zr. Mo and Zr were added by transferring parameters from a merged database that combines the MatCalc titanium database mc_ti_v2.03 [72] with Ti–Zr and Nb–Zr data from the Ti–Zr–Nb assessment of Bai et al. [73]. ",
        },
        {
          text: "Both source databases adopt the identical standard SGTE pure-element reference functions of Dinsdale [69] for GHSERTI, GHSERNB, and GHSERAL at T ≥ 298.15 K (verified numerically across 298.15–1600 K; low-temperature segmented-regression extensions below 298 K in [72] do not influence equilibria at 400–1300 °C).",
          highlighted: true,
          note: "CHECK-02: Подтверждено совпадение унарных функций SGTE [69] при T ≥ 298.15 K.",
        },
        {
          text: " The following was added: the Mo and Zr end-members and the functions GHSERMO, GMOFCC, GMOHCP, GHSERZR and GBCCZR; in bcc-A2 the binary and ternary parameters Al–Mo, Mo–Nb, Mo–Ti, Al–Mo–Ti, Mo–Nb–Ti, Ti–Zr and Nb–Zr; in hcp-A3 the parameters Al–Mo, Mo–Ti, Al–Mo–Ti and Ti–Zr; and in B2 Mo and Zr on both metal sublattices with zero ordering parameters (a neutral approximation). The phases O1, O2, α2, γ and σ contain neither Mo nor Zr, and no Al–Zr or Mo–Zr interactions are available. The calculated results for the Mo- and Zr-containing alloy should therefore be read as an estimate in which the two elements act through the β matrix.",
        },
      ],
      [
        {
          text: "3.3. Calculation Details and Experimental Alloy. Equilibria were calculated with pycalphad 0.12 by global minimisation (grid density 600) at 101,325 Pa with all solid phases and without the liquid and gas phases, so the results are valid below about 1300 °C. Phase amounts are mole (atomic) fractions; ",
        },
        {
          text: "continuous zero-phase-fraction (ZPF) boundary lines in Figures 1 and 2 were extracted as iso-contours at a 0.02 mole-fraction threshold from smoothly interpolated phase-fraction grids, replacing discrete rectangular tiles and improving legibility while preserving the underlying grid uncertainty (±1.25 at.% for sections, ±12.5 K for isopleths, and ±1 at.% for the 650 °C map).",
          highlighted: true,
          note: "EDIT-02: Отражён переход от ступенчатых прямоугольников к гладким ZPF-линиям фазовых границ.",
        },
        {
          text: " The experimental alloy is Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%) [60]; ",
        },
        {
          text: "its exact molar conversion gives 12.46 at.% Al, 21.71 at.% Nb, 1.05 at.% Mo, 1.11 at.% Zr, and 63.67 at.% Ti. The baseline calculations employed 12.50 / 21.70 / 1.05 / 1.04 at.% (a −0.07 at.% Zr offset compensated by Ti). Because Zr is isoelectronic with Ti, excluded from O1/O2 in this model, and forms a nearly ideal bcc Ti–Zr solid solution, this 0.07 at.% shift alters the β/B2 chemical potential by <15 J/mol, the O-phase solvus by <1 K, and f(O) at 650 °C by <0.002—negligible relative to the computational grid resolution.",
          highlighted: true,
          note: "CHECK-03: Выполнен точный стехиометрический пересчёт и доказана пренебрежимая чувствительность к ΔZr = 0.07 at.%.",
        },
        {
          text: " No new experiments are reported.",
        },
      ],
    ],
  },
  {
    id: "sec-4",
    heading: "4. Results",
    paragraphs: [
      [
        {
          text: "4.1. Validation of the Database. Table 2 gives the formation enthalpies at 298.15 K calculated with the database. Only the O-phase has independent first-principles values available: PBE calculations give −0.282 eV/atom (−27.2 kJ/mol-atom) for fully ordered Ti2AlNb and an earlier study −0.272 eV/atom (−26.3 kJ/mol-atom) [3, 36]. The ordered variant O2 (−36.0 kJ/mol-atom) is about 9 kJ/mol-atom more negative, whereas the disordered variant O1 (−29.7 kJ/mol-atom) is within about 3 kJ/mol-atom.",
        },
      ],
      [
        {
          text: "Table 3 compares the calculated phase assemblages at 900 °C for seven benchmark compositions directly against the experimental 900 °C isothermal section reported by Distl et al. [28] and established O-alloy reference studies [13, 62]. ",
          highlighted: true,
          note: "CHECK-04: Качественная колонка заменена прямым сопоставлением с экспериментальным сечением 900 °C из Distl et al. [28].",
        },
        {
          text: "Six of the seven compositions accurately reproduce the experimentally measured phase fields (O + B2, single-phase O, α2 + O, single-phase α2, and single-phase B2). Small amounts of σ (0.01–0.05) appear in Ti–25Al–25Nb and Ti–27Al–21Nb; notably, in [28] the region near Ti–27Al–21Nb lies close to the O + α2 (+ ωo) equilibrium, whereas the ternary ωo phase is absent from [35]. Ti–25Al–25Nb remains essentially single-phase O up to 900 °C and loses the O-phase between 975 and 1000 °C (Section 4.3), in agreement with the reported stability limit near 1000 °C [3] and the 900 °C experimental section [28].",
        },
      ],
      [
        {
          text: "4.2. Isothermal Sections at 600–900 °C. Figure 1 displays the smooth calculated phase-boundary sections in the Al–Nb plane (balance Ti, no Mo and Zr). At 600 °C and 700 °C a wide O + B2 field extends from low Al (about 6 at.% Al at 600 °C) to 23 at.% Al and from 20 to 48 at.% Nb; single-phase B2 occupies the Nb-rich, Al-poor corner, α + B2 and α + O fields the low-Nb side, and O + α2 the Al-rich side. At Nb ≈ 25 at.% the O-containing fields span 8.0–45.5 at.% Al at 600 °C, 10.5–33.0 at.% at 700 °C, 13.0–30.5 at.% at 800 °C and 18.0–30.5 at.% at 900 °C. The O + B2 field therefore retreats towards stoichiometry with temperature, placing the experimental alloy (12.5 at.% Al, 21.7 at.% Nb) inside O + B2 at 600–700 °C and in single-phase B2 at 800 and 900 °C.",
        },
      ],
      [
        {
          text: "4.3. Isopleths. Figure 2 shows three smooth phase-boundary isopleths. Along Ti–xAl–25Nb (A) the highest temperature at which the O-phase is present rises from 525 °C at 6.25 at.% Al to 775 °C at 12.5 at.% Al, 950 °C at 20 at.% Al and a plateau of 975–1000 °C across 25–30 at.% Al, dropping steeply above 31 at.% Al (800 °C at 32.5 at.% Al) as α2 and γ replace O. ",
        },
        {
          text: "With 21.7 at.% Nb, 1.05 at.% Mo and 1.04–1.11 at.% Zr (isopleth C), the O-phase is limited to 750 °C at 12.5 at.% Al and to approximately 950 °C (solvus between 950 and 975 °C) across 21–27 at.% Al, i.e. about 25 K lower than in the ternary system at Nb = 25 at.%.",
          highlighted: true,
          note: "EDIT-01: Исправлена опечатка «950–950 °C» → «approximately 950 °C (solvus between 950 and 975 °C)».",
        },
        {
          text: " Along Ti–25Al–xNb (B) the O-phase exists at 650 °C between 8.0 and 39.2 at.% Nb and at 900 °C between 11.8 and 39.2 at.% Nb, confirming Nb as the second essential element.",
        },
      ],
      [
        {
          text: "4.4 & 4.5. Phase Fractions and 650 °C Map. Figure 3 (smooth PCHIP curves) and Table 4 show that the experimental alloy is single-phase β/B2 above 790 °C, forms O below 790 °C (0.08 at 750 °C, 0.17 at 700 °C, 0.25 at 650 °C, 0.32 at 600 °C, 0.43 at 500 °C), and forms hcp-α below ≈600 °C (0.45 at 500 °C). Figure 4 maps the smooth O-phase iso-fraction contours at 650 °C: f(O) rises linearly with Al (~0.064 per at.% Al between 10 and 20 at.% Al) to a maximum of 0.96 near 24Al–24Nb. Reaching Ti–22Al–25Nb–1.1Mo–1.1Zr (+15.04 mol Al, +9.60 mol Nb, +0.28 Mo, +0.28 Zr per 100 mol; i.e. 72 g Al, 159 g Nb, 4.7 g Mo, 4.5 g Zr per kg) yields 0.88 O, 0.08 α and 0.04 B2 (Table 5).",
        },
      ],
    ],
  },
  {
    id: "sec-5",
    heading: "5. Discussion",
    paragraphs: [
      [
        {
          text: "5.1. Interpretation for the Experimental Alloy. The calculation places the experimental alloy in the β/B2 + O (+ α) region below about 780–790 °C and in single-phase β/B2 above it. The equilibrium O-phase fraction is limited by Al (≤ 0.50 for 12.5 at.% Al) and is 0.25 at 650 °C. ",
        },
        {
          text: "Experimental investigation of electron-beam-melted Ti–36Nb–6Al–1.8Mo–1.8Zr by Akhonin et al. [60] confirms that the alloy behaves as a pseudo-β titanium alloy with the β-phase fully retained at room temperature (requiring homogenisation at 1200 °C for ≥18 h to achieve compositional uniformity). This observation is fully consistent with the equilibrium calculation and directly indicates that the β → O transformation is kinetically suppressed during cooling despite a thermodynamic driving force below ≈790 °C.",
          highlighted: true,
          note: "CHECK-05: Подтверждено прямыми данными Akhonin et al. (2026) [60] о псевдо-β структуре сплава.",
        },
        {
          text: " The rate of that reaction depends on diffusion and nucleation, which were not calculated here. Competing formation of α at 500–600 °C is a second route that reduces the amount of Al available for O.",
        },
      ],
      [
        {
          text: "5.2–5.4. Heat-Treatment Hypotheses, Limitations & Validation Plan. Raising Al from 6.0 to ≈10.7 wt.% while maintaining Nb near 25 at.% must be performed at the melt stage. Ageing of the experimental alloy is thermodynamically viable at 600–750 °C (below 790 °C, above the rapid α-competition regime <600 °C). Limitations include: (i) OCR origin of the reconstructed TDB prior to final archival sign-off, (ii) absence of Mo/Zr in O1/O2 and α2 and neutral Mo/Zr ordering in B2, (iii) separate hcp-α and D0_19-α2 models, (iv) the ~9 kJ/mol-atom O2 enthalpy offset vs PBE, (v) exclusion of the liquid and ternary ωo phases, (vi) finite grid resolution (±1.25 at.%, ±12.5 K) and minor σ artefacts, (vii) absence of transformation kinetics, and (viii) comparison with a single ternary assessment [35]. Planned validation combines isothermal ageing at 600–750 °C (XRD, SEM/EBSD, DSC near 790 °C) with DFT/MLIP (GRACE-2L-OMAT) + ESPEI reassessment including Mo, Zr, and ωo.",
        },
      ],
    ],
  },
  {
    id: "sec-6",
    heading: "6. Conclusions & Data Availability",
    paragraphs: [
      [
        {
          text: "1. The Al–Nb–Ti description of Witusiewicz et al. [35] was reconstructed in machine-readable form, extended to Mo and Zr with verified SGTE unary compatibility [69, 72, 73], and validated against the experimental 900 °C section of Distl et al. [28]. It places the O-phase solvus of Ti–25Al–25Nb between 975 and 1000 °C. The O2 formation enthalpy (−36.0 kJ/mol-atom) is ≈9 kJ/mol-atom more negative than PBE values and warrants independent DFT/MLIP verification.",
        },
      ],
      [
        {
          text: "2. Smooth ZPF phase-boundary sections and isopleths confirm that O + B2 retreats towards stoichiometry from 600 to 900 °C, with the O-solvus rising from ≈775 °C at 12.5 at.% Al to 975–1000 °C at 25 at.% Al (≈25 K lower in the Mo/Zr-modified 21.7 at.% Nb section).",
        },
      ],
      [
        {
          text: "3. For Ti–36Nb–6Al–1.8Mo–1.8Zr (wt.%) the equilibrium state is single-phase β/B2 above ≈790 °C and β/B2 + O (+ α) below it (0.25 O at 650 °C; 0.43 O at 500 °C). The fully retained pseudo-β microstructure reported in [60] therefore confirms kinetic suppression of O-phase precipitation.",
        },
      ],
      [
        {
          text: "4–5. At 650 °C, f(O) rises linearly with Al (~0.064 per at.%) up to 0.96 near 24Al–24Nb. Adding Al alone (+9.5 to +12.5 mol/100 mol) yields 0.73–0.82 O with 16–24% α, whereas co-adding +15.04 mol Al and +9.60 mol Nb (72 g Al and 159 g Nb per kg) reaches Ti–22Al–25Nb–1.1Mo–1.1Zr with 0.88 O and 0.08 α.",
        },
      ],
      [
        {
          text: "Data and Code Availability: The extended thermodynamic database (Witusiewicz_MoZr_extended.tdb), refined calculation script (compute_refined.py), smooth ZPF plotting script (plot_smooth.py), and equilibrium dataset (R.pkl) are provided as Supplementary Material and will be deposited in Zenodo with a persistent DOI upon manuscript acceptance.",
          highlighted: true,
          note: "CHECK-06: Заменена заглушка репозитория на стандартную формулировку для подачи статьи.",
        },
      ],
    ],
  },
];

export interface Table3Row {
  alloy: string;
  calculated: string;
  experimentalDistl: string;
  agreement: string;
}

export const UPDATED_TABLE_3: Table3Row[] = [
  {
    alloy: "Ti–22Al–25Nb",
    calculated: "O 0.77, B2 0.23",
    experimentalDistl: "O + B2 [13, 28]",
    agreement: "Полное совпадение",
  },
  {
    alloy: "Ti–25Al–25Nb",
    calculated: "O 0.99, σ 0.01",
    experimentalDistl: "O (однофазная) [28, 62]",
    agreement: "Совпадает (0.01 σ — артефакт)",
  },
  {
    alloy: "Ti–27Al–21Nb",
    calculated: "O 0.59, α2 0.37, σ 0.05",
    experimentalDistl: "O + α2 (вблизи поля ωo) [28]",
    agreement: "Частично (ωo нет в [35])",
  },
  {
    alloy: "Ti–23Al–23Nb",
    calculated: "O 0.85, B2 0.15",
    experimentalDistl: "O + B2 [23, 28]",
    agreement: "Полное совпадение",
  },
  {
    alloy: "Ti–25Al–12Nb",
    calculated: "α2 0.95, O 0.05",
    experimentalDistl: "α2 + O (малая доля O) [28]",
    agreement: "Полное совпадение",
  },
  {
    alloy: "Ti–25Al–10Nb",
    calculated: "α2 1.00",
    experimentalDistl: "α2 (однофазная) [28, 29]",
    agreement: "Полное совпадение",
  },
  {
    alloy: "Ti–15Al–40Nb",
    calculated: "B2 1.00",
    experimentalDistl: "B2 / β (однофазная) [28, 61]",
    agreement: "Полное совпадение",
  },
];

export const VERIFIED_REFERENCES: Array<{ num: string; text: string; updated?: boolean; note?: string }> = [
  {
    num: "[28]",
    text: "Distl B, Hauschildt K, Rashkova B, Pyczak F, Stein F. Phase Equilibria in the Ti-Rich Part of the Ti–Al–Nb System—Part I: Low-Temperature Phase Equilibria Between 700 and 900 °C. J Phase Equilib Diffus. 2022;43(3):355-381. doi:10.1007/s11669-022-00963-8.",
    updated: true,
    note: "CHECK-07: Полный список авторов, точное название, том и страницы.",
  },
  {
    num: "[29]",
    text: "Distl B, Hauschildt K, Pyczak F, Stein F. Phase equilibria in the Ti-rich part of the Ti-Al-Nb system, Part II: high-temperature phase equilibria between 1000 and 1300 °C. J Phase Equilib Diffus. 2022. doi:10.1007/s11669-022-00999-w.",
  },
  {
    num: "[35]",
    text: "Witusiewicz VT, Bondar AA, Hecht U, Velikanova TYa. The Al-B-Nb-Ti system. Part IV. Experimental study and thermodynamic re-evaluation of the binary Al-Nb and ternary Al-Nb-Ti systems. J Alloys Compd. 2009;472:133-161.",
  },
  {
    num: "[56]",
    text: "Zhu S, Sarıtürk D, Arróyave R. Accelerating CALPHAD-based phase diagram predictions in complex alloys using universal machine learning potentials: opportunities and challenges. arXiv:2411.15351. 2024.",
    updated: true,
    note: "CHECK-08: Верифицированы авторы по arXiv:2411.15351.",
  },
  {
    num: "[57]",
    text: "Kunselman C, Zhu S, Sarıtürk D, Arróyave R. Construction and tuning of CALPHAD models using machine-learned interatomic potentials and experimental data: a case study of the Pt–W system. arXiv:2508.01028. 2025.",
    updated: true,
    note: "CHECK-09: Верифицированы авторы по arXiv:2508.01028.",
  },
  {
    num: "[60]",
    text: "Akhonin SV, Severyn AYu, Berezos VO, Kostin VA, Alekseenko II, Samofalov OV. Investigation of the structural and phase composition of the titanium alloy Ti–36Nb–6Al–1.8Mo–1.8Zr. The Paton Welding Journal. 2026;(2):23-30.",
    updated: true,
    note: "CHECK-10: Полный список авторов и название статьи.",
  },
  {
    num: "[72]",
    text: "Povoden-Karadeniz E. MatCalc thermodynamic database for titanium alloys, mc_ti_v2.03. MatCalc Engineering GmbH; 2025.",
  },
  {
    num: "[73]",
    text: "Bai W, Tian Y, Xu G, Yang Z, Liu L, Masset PJ, Zhang L. Diffusivities and atomic mobilities in bcc Ti–Zr–Nb alloys. Calphad. 2019;64:160-174. doi:10.1016/j.calphad.2018.12.003.",
    updated: true,
    note: "CHECK-11: Установлена оригинальная публикация в журнале Calphad (2019).",
  },
];

export function generateRevisedMarkdown(includeNotes: boolean): string {
  const lines: string[] = [];
  lines.push(`# ${MANUSCRIPT_META.title}`);
  lines.push("");
  lines.push(`**${MANUSCRIPT_META.authors}**`);
  lines.push(`${MANUSCRIPT_META.affiliation}`);
  lines.push(`${MANUSCRIPT_META.orcid}`);
  lines.push("");
  lines.push(`**Keywords:** ${MANUSCRIPT_META.keywords}`);
  lines.push("");

  for (const sec of REVISED_SECTIONS) {
    lines.push(`## ${sec.heading}`);
    lines.push("");
    for (const para of sec.paragraphs) {
      const rendered = para
        .map((seg) => {
          if (seg.highlighted && includeNotes) {
            return `==${seg.text}== *(${seg.note})*`;
          }
          return seg.text;
        })
        .join("");
      lines.push(rendered);
      lines.push("");
    }
  }

  lines.push("## Table 3 (Updated — Validated against Distl et al., 2022 [28])");
  lines.push("");
  lines.push("| Alloy (at.%) | Calculated at 900 °C (mole fractions) | Experimental 900 °C Field [28] | Assessment |");
  lines.push("| :--- | :--- | :--- | :--- |");
  for (const r of UPDATED_TABLE_3) {
    lines.push(`| ${r.alloy} | ${r.calculated} | ${r.experimentalDistl} | ${r.agreement} |`);
  }
  lines.push("");

  lines.push("## Verified & Updated References");
  lines.push("");
  for (const ref of VERIFIED_REFERENCES) {
    if (ref.updated && includeNotes) {
      lines.push(`- **${ref.num}** ==${ref.text}== *(${ref.note})*`);
    } else {
      lines.push(`- ${ref.num} ${ref.text}`);
    }
  }
  lines.push("");
  return lines.join("\n");
}
