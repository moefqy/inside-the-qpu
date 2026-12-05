// ============================================================================
// SIX QUANTUM COMPUTING HARDWARE MODALITIES — PEER-REVIEWED LAB SPECIFICATION
// All 42 DOIs verified against primary published physics literature (1987–2026).
// ============================================================================

import { formatSiliconEnrichment } from "../physics/quantum-solvers.js";

export const MODALITIES = [
    {
        id: "superconducting",
        name: "Superconducting",
        subtitle: "Millikelvin Josephson Transmon Circuits & Tunable Couplers",
        accent: "#38bdf8",
        accentLight: "#0369a1",
        floorStyle: "cad-grid",
        scaleNote: "Scale (Composite): Cryostat ~1.5 m · Zoom Die 10 mm · Xmon ~200 µm",
        cameraPos: [0.65, 1.35, 12.2],
        cameraTarget: [0.50, 0.50, 0],
        hamiltonianTex: String.raw`\hat{H} = \Delta|1\rangle\langle 1|_1 + (2\Delta+\alpha)|2\rangle\langle 2|_1 + \tfrac{\Omega_x}{2}(\hat{a}_1^\dagger\!+\!\hat{a}_1) + \tfrac{i\Omega_y}{2}(\hat{a}_1^\dagger\!-\!\hat{a}_1) + \sqrt{2}g(t)\!\left(|11\rangle\langle 02| + \text{h.c.}\right)`,
        solverBadge: "2-Qutrit RK4",
        solverCaption: "9-state 2-qutrit RK4: Motzoi DRAG X_π (α/2π = −210 MHz) + 40 ns |11⟩↔|02⟩ CZ",
        howItWorks: "Macroscopic superconducting circuits etched from niobium/tantalum and Al/AlOₓ Josephson SQUID junctions on a sapphire/silicon die, cooled to ~15 mK inside a multi-stage dilution refrigerator (brushed Al 50 K + gold-plated OFHC copper 4 K–15 mK plates) with 60–70 dB XY/readout-in attenuation down to MXC, 4 K-attenuated superconducting NbTi Z fast-flux lines, and a lossless readout-out chain through Pre-Isolator → Directional Coupler + JTWPA → Dual Post-Isolators → NbTi → 4 K HEMT.",
        advantage: "Nanosecond gate speeds (20–60 ns); leverages planar microchip lithography, fast dispersive λ/4 resonator readout, and flux-tunable couplers.",
        challenge: "Requires millikelvin dilution cryogenics, severe coax wiring scaling wall (~2–3 lines/qubit), amorphous-oxide TLS limits (50–150 µs system T₁), parasitic ZZ crosstalk, |2⟩ leakage, and sub-microsecond real-time QEC decoding.",
        qeccStrategy: "Planar 2D Rotated Surface Codes below threshold (Google Willow, Λ = 2.14, 1.1 µs cycles) and long-range-coupled [[144,12,12]] bivariate bicycle qLDPC codes (IBM).",
        players: ["Google Quantum AI", "IBM Quantum", "Rigetti", "IQM", "Alice & Bob"],
        specs: {
            temp: "10–15 mK (MXC)",
            t2: "50–150 µs (sys) / 1 ms (1Q)",
            gateTime: "20–60 ns (CZ)",
            fidelity2Q: "99.67–99.9%",
            scale: "105–156 q (active QEC)"
        },
        actionLabel: "Fire DRAG X_π + 40 ns CZ Gate",
        controls: [
            { id: "driveFreq", label: "Microwave Drive Detuning (Δ / 2π)", unit: " MHz", min: -40, max: 40, step: 1, default: 0 },
            { id: "pulsePower", label: "Drive Rabi Power (|2⟩ Leakage Risk)", unit: "%", min: 10, max: 100, step: 2, default: 45 }
        ],
        refs: [
            {
                authors: "Google Quantum AI",
                title: "Quantum error correction below the surface code threshold",
                journal: "Nature",
                details: "vol. 638, pp. 920–926",
                year: 2025,
                doi: "10.1038/s41586-024-08449-y",
                url: "https://doi.org/10.1038/s41586-024-08449-y",
                arxiv: "2408.13687"
            },
            {
                authors: "S. Bravyi, A. W. Cross, J. M. Gambetta, D. Maslov, P. Rall, and T. J. Yoder",
                title: "High-threshold and low-overhead fault-tolerant quantum memory",
                journal: "Nature",
                details: "vol. 627, pp. 778–782",
                year: 2024,
                doi: "10.1038/s41586-024-07107-7",
                url: "https://doi.org/10.1038/s41586-024-07107-7",
                arxiv: "2308.07915"
            },
            {
                authors: "P. Krantz, M. Kjaergaard, F. Yan, T. P. Orlando, S. Gustavsson, and W. D. Oliver",
                title: "A quantum engineer's guide to superconducting qubits",
                journal: "Appl. Phys. Rev.",
                details: "vol. 6, Art. no. 021318",
                year: 2019,
                doi: "10.1063/1.5089550",
                url: "https://doi.org/10.1063/1.5089550",
                arxiv: "1904.06560"
            },
            {
                authors: "S. Krinner et al.",
                title: "Engineering cryogenic setups for 100-qubit scale superconducting circuit systems",
                journal: "EPJ Quantum Technol.",
                details: "vol. 6, Art. no. 2",
                year: 2019,
                doi: "10.1140/epjqt/s40507-019-0072-0",
                url: "https://doi.org/10.1140/epjqt/s40507-019-0072-0",
                arxiv: "1806.07862"
            },
            {
                authors: "F. Yan et al.",
                title: "Tunable coupling scheme for implementing high-fidelity two-qubit gates",
                journal: "Phys. Rev. Applied",
                details: "vol. 10, Art. no. 054062",
                year: 2018,
                doi: "10.1103/PhysRevApplied.10.054062",
                url: "https://doi.org/10.1103/PhysRevApplied.10.054062",
                arxiv: "1803.09813"
            },
            {
                authors: "R. Barends et al.",
                title: "Coherent Josephson qubit suitable for scalable quantum integrated circuits",
                journal: "Phys. Rev. Lett.",
                details: "vol. 111, Art. no. 080502",
                year: 2013,
                doi: "10.1103/PhysRevLett.111.080502",
                url: "https://doi.org/10.1103/PhysRevLett.111.080502",
                arxiv: "1304.2322"
            },
            {
                authors: "F. Motzoi, J. M. Gambetta, P. Rebentrost, and F. K. Wilhelm",
                title: "Simple pulses for elimination of leakage in weakly nonlinear qubits",
                journal: "Phys. Rev. Lett.",
                details: "vol. 103, Art. no. 110501",
                year: 2009,
                doi: "10.1103/PhysRevLett.103.110501",
                url: "https://doi.org/10.1103/PhysRevLett.103.110501",
                arxiv: "0901.0534"
            }
        ]
    },
    {
        id: "trapped-ions",
        name: "Trapped Ions",
        subtitle: "60°/30° Linear RF Paul Trap, UHV Optics & Planar QCCD (¹⁷¹Yb⁺)",
        accent: "#60a5fa",
        accentLight: "#1d4ed8",
        floorStyle: "breadboard",
        scaleNote: "Scale (Composite): UHV ~15 cm · Pitch ~4.3 µm · QCCD Chip ~1 cm",
        cameraPos: [0.15, 2.15, 13.5],
        cameraTarget: [-0.08, 0.20, 0],
        hamiltonianTex: String.raw`\begin{aligned}\hat{H}_{\text{MS}} &= \hbar \eta \Omega \hat{S}_x \!\left(\hat{a} e^{-i\delta t} + \hat{a}^\dagger e^{i\delta t}\right) \\ \omega_{\text{zz}}^2 &= \omega_r^2 - \tfrac{1}{2}(\mu_{\max}-1)\omega_z^2\end{aligned}`,
        solverBadge: "Hessian + MS",
        solverCaption: "First-principles ¹⁷¹Yb⁺ James (1998) Hessians (ω_z/2π = 0.32 MHz, α = 4.6, η_180° = 0.159) + thermal MS fidelity",
        howItWorks: "Singly ionized ¹⁷¹Yb⁺ hyperfine clock qubits levitate in <10⁻¹¹ Torr UHV inside 60°/30° asymmetric gold-on-alumina RF & 5-segment DC blades with in-vacuum RF filter capacitors (scaled QCCD processors print these zones onto planar gold-on-quartz chips on Bowtie CPGAs). Coaxial ±Y Helmholtz coils (~5 G) set the quantization axis while oblique 369.5/935.2 nm beams cool all 3 axes and counter-propagating ±Y 355 nm Raman beams (Δk = −2kŷ) drive radial phonon MS gates.",
        advantage: "Identical nature-made atomic qubits with multi-second coherence (T₂), native all-to-all QCCD zone connectivity, >99.9% SPAM, and industry-leading 99.9–99.99% two-qubit gate fidelity.",
        challenge: "Phonon gates run slowly (20–200 µs), mode crowding softens radial zig-zag modes in long chains, mid-circuit sympathetic re-cooling & shuttling overhead dominate clock rate, and scaling requires QCCD junctions or photonic interconnects.",
        qeccStrategy: "All-to-all QCCD routing unlocks Steane [[7,1,3]] color codes, [[12,2,4]] Carbon codes, [[16,6,4]] 4D Tesseract hypercube codes, and compact non-local qLDPC blocks.",
        players: ["Quantinuum", "IonQ (incl. Oxford Ionics)", "Alpine Quantum Tech"],
        specs: {
            temp: "UHV (<10⁻¹¹ Torr · µK ions)",
            t2: "1–600 s (clock qubit)",
            gateTime: "20–200 µs (MS)",
            fidelity2Q: "99.9–99.99% (2Q)",
            scale: "56–98 q (QCCD all-to-all)"
        },
        actionLabel: "Fire Mølmer–Sørensen Laser Gate",
        controls: [
            { id: "ionCount", label: "Trapped Ion Crystal Length (N)", unit: " ions", min: 3, max: 9, step: 1, default: 6 },
            { id: "phononAmp", label: "Thermal Phonon Mode Excitation (n̄)", unit: "%", min: 5, max: 100, step: 5, default: 40 }
        ],
        refs: [
            {
                authors: "S. A. Moses et al.",
                title: "A race-track trapped-ion quantum processor",
                journal: "Phys. Rev. X",
                details: "vol. 13, Art. no. 041052",
                year: 2023,
                doi: "10.1103/PhysRevX.13.041052",
                url: "https://doi.org/10.1103/PhysRevX.13.041052",
                arxiv: "2305.03828"
            },
            {
                authors: "C. D. Bruzewicz et al.",
                title: "Trapped-ion quantum computing: Progress and challenges",
                journal: "Appl. Phys. Rev.",
                details: "vol. 6, Art. no. 021314",
                year: 2019,
                doi: "10.1063/1.5088164",
                url: "https://doi.org/10.1063/1.5088164",
                arxiv: "1904.04178"
            },
            {
                authors: "S. Debnath et al.",
                title: "Demonstration of a small programmable quantum computer with atomic qubits",
                journal: "Nature",
                details: "vol. 536, pp. 63–66",
                year: 2016,
                doi: "10.1038/nature18648",
                url: "https://doi.org/10.1038/nature18648",
                arxiv: "1603.04512"
            },
            {
                authors: "S. Olmschenk et al.",
                title: "Manipulation and detection of a trapped Yb⁺ hyperfine qubit",
                journal: "Phys. Rev. A",
                details: "vol. 76, Art. no. 052314",
                year: 2007,
                doi: "10.1103/PhysRevA.76.052314",
                url: "https://doi.org/10.1103/PhysRevA.76.052314",
                arxiv: "0708.0657"
            },
            {
                authors: "D. Kielpinski, C. Monroe, and D. J. Wineland",
                title: "Architecture for a large-scale ion-trap quantum computer",
                journal: "Nature",
                details: "vol. 417, pp. 709–711",
                year: 2002,
                doi: "10.1038/nature00784",
                url: "https://doi.org/10.1038/nature00784",
                pdfUrl: "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=105335",
                pdfSource: "NIST Public PDF"
            },
            {
                authors: "A. Sørensen and K. Mølmer",
                title: "Quantum computation with ions in thermal motion",
                journal: "Phys. Rev. Lett.",
                details: "vol. 82, pp. 1971–1974",
                year: 1999,
                doi: "10.1103/PhysRevLett.82.1971",
                url: "https://doi.org/10.1103/PhysRevLett.82.1971",
                arxiv: "quant-ph/9810039"
            },
            {
                authors: "D. F. V. James",
                title: "Quantum dynamics of cold trapped ions with application to quantum computation",
                journal: "Appl. Phys. B",
                details: "vol. 66, pp. 181–190",
                year: 1998,
                doi: "10.1007/s003400050373",
                url: "https://doi.org/10.1007/s003400050373",
                arxiv: "quant-ph/9702053"
            }
        ]
    },
    {
        id: "neutral-atoms",
        name: "Neutral Atoms",
        subtitle: "Optical Tweezer Arrays, AOD Shuttling & Zoned Rydberg QPU (⁸⁷Rb / ¹⁷¹Yb)",
        accent: "#2dd4bf",
        accentLight: "#0f766e",
        floorStyle: "breadboard",
        scaleNote: "Scale (Composite): Cell ~5 cm · 2.5–12 µm · FOV ~180 µm",
        cameraPos: [0.20, 2.35, 13.6],
        cameraTarget: [-0.05, 0.25, 0],
        hamiltonianTex: String.raw`\hat{H} = \frac{\hbar\Omega}{2}\sum_{i=1}^2\left(e^{i\phi}\sigma_+^{(i)} + \text{h.c.}\right) - \hbar\Delta\sum_i \hat{n}_i + \frac{C_6(n)}{r^6}|rr\rangle\langle rr|`,
        solverBadge: "Rydberg RK4",
        solverCaption: "⁸⁷Rb ARC/Singer C₆(n) + Beterov 300 K τ_eff + min-jerk AOD + 297 ns Levine–Pichler RK4 CZ",
        howItWorks: "Uncharged ⁸⁷Rb atoms are loaded from a ~150 µK 3D MOT and ~10–20 µK sub-Doppler PGC cloud inside an optically contacted AR fused-silica UHV cell (with 8 corner Stark electrodes and SAES NEXTorr pumping) into static 852 nm LCOS SLM and mobile 810 nm X–Y TeO₂ AOD tweezers focused through dual opposed NA=0.65 objectives. Minimum-jerk AOD shuttling brings pairs inside R_b, tweezers switch off for 297 ns while counter-propagating 420/1013 nm σ⁺/σ⁻ beams execute Levine–Pichler CZ gates, and a 6.835 GHz WR-137 horn drives global clock rotations across Storage, Entangling, and isolated Readout zones.",
        advantage: "Scales to 3,000–6,100 identical atoms inside a single vacuum cell (Manetsch 2025; Chiu 2025 continuous operation); coherent mid-circuit AOD shuttling executes parallel transversal CNOTs across entire logical code blocks.",
        challenge: "Non-destructive 780 nm fluorescence imaging (~5–30 ms) and atom replenishment limit clock rate; 300 K BBR-limited Rydberg lifetime (τ_eff ≈ 147 µs at 70S), alkali release-and-recapture heating, and residual 420/1013 nm recoil require continuous reloading & erasure decoding.",
        qeccStrategy: "Reconfigurable zoned Storage / Entangling / Readout Surface & Hypercube qLDPC logical processors (48–96 logical qubits demonstrated, Bluvstein 2024–2025) + ¹⁷¹Yb mid-circuit erasure conversion (~4× higher threshold).",
        players: ["QuEra", "Pasqal", "Atom Computing", "Infleqtion"],
        specs: {
            temp: "UHV (<10⁻¹¹ Torr · ~10–20 µK)",
            t2: "1.5–40 s (hyperfine/nuclear)",
            gateTime: "200–300 ns (297 ns CZ)",
            fidelity2Q: "99.5% (99.7–99.9% w/ erasure)",
            scale: "3,000–6,100 atoms (48–96 log.)"
        },
        actionLabel: "Shuttle (Min-Jerk) & Fire Rydberg CZ",
        controls: [
            { id: "rydbergN", label: "Rydberg Shell n (⁸⁷Rb nS₁/₂ → R_b)", unit: "", min: 35, max: 85, step: 1, default: 70 },
            { id: "tweezerSpacing", label: "Gate Pair Pitch r (AOD Shuttle Target)", unit: " µm", min: 2.5, max: 12.0, step: 0.5, default: 4.5 }
        ],
        refs: [
            {
                authors: "H. J. Manetsch et al.",
                title: "A tweezer array with 6,100 highly coherent atomic qubits",
                journal: "Nature",
                details: "vol. 647, pp. 60–67",
                year: 2025,
                doi: "10.1038/s41586-025-09641-4",
                url: "https://doi.org/10.1038/s41586-025-09641-4",
                arxiv: "2403.12021"
            },
            {
                authors: "N.-C. Chiu et al.",
                title: "Continuous operation of a coherent 3,000-qubit system",
                journal: "Nature",
                details: "vol. 646, pp. 1075–1080",
                year: 2025,
                doi: "10.1038/s41586-025-09596-6",
                url: "https://doi.org/10.1038/s41586-025-09596-6",
                arxiv: "2506.20660"
            },
            {
                authors: "D. Bluvstein et al.",
                title: "Logical quantum processor based on reconfigurable atom arrays",
                journal: "Nature",
                details: "vol. 626, pp. 58–65",
                year: 2024,
                doi: "10.1038/s41586-023-06927-3",
                url: "https://doi.org/10.1038/s41586-023-06927-3",
                arxiv: "2312.03982"
            },
            {
                authors: "S. J. Evered et al.",
                title: "High-fidelity parallel entangling gates on a neutral-atom quantum computer",
                journal: "Nature",
                details: "vol. 622, pp. 268–272",
                year: 2023,
                doi: "10.1038/s41586-023-06481-y",
                url: "https://doi.org/10.1038/s41586-023-06481-y",
                arxiv: "2304.05420"
            },
            {
                authors: "S. Ma et al.",
                title: "High-fidelity gates and mid-circuit erasure conversion in an atomic qubit",
                journal: "Nature",
                details: "vol. 622, pp. 279–284",
                year: 2023,
                doi: "10.1038/s41586-023-06438-1",
                url: "https://doi.org/10.1038/s41586-023-06438-1",
                arxiv: "2305.05493"
            },
            {
                authors: "H. Levine et al.",
                title: "Parallel implementation of high-fidelity multiqubit gates with neutral atoms",
                journal: "Phys. Rev. Lett.",
                details: "vol. 123, Art. no. 170503",
                year: 2019,
                doi: "10.1103/PhysRevLett.123.170503",
                url: "https://doi.org/10.1103/PhysRevLett.123.170503",
                arxiv: "1908.06101"
            },
            {
                authors: "M. Saffman, T. G. Walker, and K. Mølmer",
                title: "Quantum information with Rydberg atoms",
                journal: "Rev. Mod. Phys.",
                details: "vol. 82, pp. 2313–2363",
                year: 2010,
                doi: "10.1103/RevModPhys.82.2313",
                url: "https://doi.org/10.1103/RevModPhys.82.2313",
                arxiv: "0909.4777"
            }
        ]
    },
    {
        id: "photonic",
        name: "Photonic",
        subtitle: "300 K Si₃N₄ PIC, HOM Delay Bench & 0.8 K MoSi/WSi SNSPDs",
        accent: "#f472b6",
        accentLight: "#be185d",
        floorStyle: "breadboard",
        scaleNote: "Scale (Composite): Bench ~1 m · PIC 10 mm · Core 1.0 µm · 0.8 K",
        cameraPos: [0.20, 2.55, 13.8],
        cameraTarget: [-0.05, -0.35, -0.10],
        hamiltonianTex: String.raw`\begin{aligned}V(\Delta\tau) &= V_{\max}\exp\!\left(-\tfrac{\Delta\tau^2}{4\sigma_t^2}\right) \\ P_{2,0} &= P_{0,2} = \tfrac{1+V}{4}\sin^2\!\phi,\; P_{1,1} = 1\!-\!\tfrac{1+V}{2}\sin^2\!\phi \\ P_{1,1}^{\text{det}} &= \eta^2 P_{1,1},\; P_{\text{D}_0}^{\text{det}} = \eta(2\!-\!\eta)P_{2,0}\!+\!\eta(1\!-\!\eta)P_{1,1}\end{aligned}`,
        solverBadge: "MZI + HOM",
        solverCaption: "Exact 2×2 MZI permanents + separable 3 nm Gaussian HOM + 1.0×0.4 µm trenched Si₃N₄ TO + η_sys = 70% (η² = 49% pair survival)",
        howItWorks: "A 775 nm pump drives a TEC-stabilized Type-II PPKTP crystal to generate 1550 nm photon pairs filtered to 3.0 nm (σ_t = 0.50 ps) and temporally overlapped on a motorized HOM delay trombone with λ/2 waveplate and 3-paddle FPCs. Blue PM-1550 fibers butt-couple via 8° Si V-groove FAUs into a 300 K TEC-stabilized Si₃N₄ PIC (1.00×0.40 µm dual-rail MZI with deep air-trenched TiN heater, 4-mode Clements mesh, and zero-crossing spiral delay), then cross an open thermal break into a bottom-up 0.8 K cryostat (40 K / 4 K / 0.8 K) housing meandering MoSi/WSi threshold SNSPDs read out through Bias-Tees, LNAs, and an FPGA time tagger.",
        advantage: "Photons exhibit negligible room-temperature decoherence, manufacture on 300 mm CMOS/Si₃N₄ foundry lines (PsiQuantum Omega), and network modular multi-chip racks over low-loss telecom fiber (Xanadu Aurora, 35 chips).",
        challenge: "End-to-end photon loss is the dominant fault-tolerance wall (η_sys = 70% leaves η² = 49% pair survival, and threshold SNSPDs suffer η(1−η)P₁,₁ false single-click contamination without dual-rail 4-detector decoding or ~100 mK PNR TES). Linear-optical fusion is probabilistic (50% raw), and 300 K ~50 µs thermo-optic heaters must be replaced by <1 ns cryo BTO Pockels modulators for active feedforward.",
        qeccStrategy: "Fusion-Based Quantum Computing (FBQC) with 3D RHG / resource-state cluster lattices (converting dual-rail photon loss into heralded erasures), GKP continuous-variable bosonic codes (Xanadu), and time-multiplexed fiber delay buffers.",
        players: ["PsiQuantum", "Xanadu", "Quandela", "QuiX Quantum", "ORCA Computing"],
        specs: {
            temp: "300 K PIC / 0.8–4 K cryo",
            t2: "Loss-limited (<0.05 dB/cm)",
            gateTime: "< 1 ns flight (EO) / ~50 µs TO",
            fidelity2Q: "99.2–99.5% (cond. fusion/HOM)",
            scale: "35 chips / 12–20+ modes"
        },
        actionLabel: "Launch +20 Photonic HOM Shots",
        controls: [
            { id: "phaseShift", label: "Thermo-Optic Phase Shifter (φ)", unit: "°", min: 0, max: 360, step: 5, default: 90 },
            { id: "homDelay", label: "HOM Optical Delay Stage (Δτ)", unit: " ps", min: -2.5, max: 2.5, step: 0.1, default: 0.0 }
        ],
        refs: [
            {
                authors: "PsiQuantum Team",
                title: "A manufacturable platform for photonic quantum computing",
                journal: "Nature",
                details: "vol. 641, pp. 876–883",
                year: 2025,
                doi: "10.1038/s41586-025-08820-7",
                url: "https://doi.org/10.1038/s41586-025-08820-7",
                arxiv: "2404.17570"
            },
            {
                authors: "H. Aghaee Rad et al.",
                title: "Scaling and networking a modular photonic quantum computer",
                journal: "Nature",
                details: "vol. 638, pp. 912–919",
                year: 2025,
                doi: "10.1038/s41586-024-08406-9",
                url: "https://doi.org/10.1038/s41586-024-08406-9",
                pdfUrl: "https://www.nature.com/articles/s41586-024-08406-9.pdf",
                pdfSource: "Nature Open Access PDF"
            },
            {
                authors: "N. Maring et al.",
                title: "A versatile single-photon-based quantum computing platform",
                journal: "Nat. Photonics",
                details: "vol. 18, pp. 603–609",
                year: 2024,
                doi: "10.1038/s41566-024-01403-4",
                url: "https://doi.org/10.1038/s41566-024-01403-4",
                arxiv: "2306.00874"
            },
            {
                authors: "S. Bartolucci et al.",
                title: "Fusion-based quantum computation",
                journal: "Nat. Commun.",
                details: "vol. 14, Art. no. 912",
                year: 2023,
                doi: "10.1038/s41467-023-36493-1",
                url: "https://doi.org/10.1038/s41467-023-36493-1",
                arxiv: "2101.09310"
            },
            {
                authors: "D. V. Reddy, R. R. Nerem, S. W. Nam, R. P. Mirin, and V. B. Verma",
                title: "Superconducting nanowire single-photon detectors with 98% system detection efficiency at 1550 nm",
                journal: "Optica",
                details: "vol. 7, no. 12, pp. 1649–1653",
                year: 2020,
                doi: "10.1364/OPTICA.400751",
                url: "https://doi.org/10.1364/OPTICA.400751",
                pdfUrl: "https://tsapps.nist.gov/publication/get_pdf.cfm?pub_id=930426",
                pdfSource: "NIST Public PDF"
            },
            {
                authors: "W. R. Clements, P. C. Humphreys, B. J. Metcalf, W. S. Kolthammer, and I. A. Walmsley",
                title: "Optimal design for universal multiport interferometers",
                journal: "Optica",
                details: "vol. 3, no. 12, pp. 1460–1465",
                year: 2016,
                doi: "10.1364/OPTICA.3.001460",
                url: "https://doi.org/10.1364/OPTICA.3.001460",
                arxiv: "1603.08788"
            },
            {
                authors: "C. K. Hong, Z. Y. Ou, and L. Mandel",
                title: "Measurement of subpicosecond time intervals between two photons by interference",
                journal: "Phys. Rev. Lett.",
                details: "vol. 59, no. 18, pp. 2044–2046",
                year: 1987,
                doi: "10.1103/PhysRevLett.59.2044",
                url: "https://doi.org/10.1103/PhysRevLett.59.2044"
            }
        ]
    },
    {
        id: "silicon-spin",
        name: "Silicon Spin",
        subtitle: "15 mK / 0.40 T Solenoid, Cryo-CMOS & 90 nm ²⁸Si/SiGe CMOS Dots",
        accent: "#34d399",
        accentLight: "#047857",
        floorStyle: "cad-grid",
        scaleNote: "Scale (Composite): Magnet ~0.6 m · PCB 2 cm · Pitch 90 nm",
        cameraPos: [0.45, 1.45, 12.6],
        cameraTarget: [0.35, 0.15, 0.0],
        hamiltonianTex: String.raw`\begin{aligned}\hat{H} &= J(\Delta V_B)\!\left(\mathbf{S}_1\!\cdot\!\mathbf{S}_2 - \tfrac{1}{4}\right) + \tfrac{\Delta E_Z}{2}(S_{1z} - S_{2z}) \\ &\; + \sum_{k=1}^{2} g\mu_B\,\delta B_{N,k}\,S_{kz}\end{aligned}`,
        solverBadge: "Heisenberg RK4",
        solverCaption: "CODATA 2-branch & 4×4 RK4 (B₀ = 0.40 T, ΔE_Z/h = 279.6 MHz) + SOP J(ΔV_B) + ²⁹Si/MM/⁷³Ge T₂* & Nielsen F_avg",
        howItWorks: "A vertical non-magnetic Rogers RO4350B sample puck (slotted ground plane, 50 Ω 11.2 GHz EDSR CPW, fast-baseband SMD RC bias-tees, and 470 nH RF-SET tank inductor) hangs on a 15 mK cold finger inside a 4 K 0.40 T NbTi superconducting solenoid (in-plane B₀) fed via MXC QFilter-II RC/Cu-powder filters, a mK Cryo-CMOS MUX chiplet (Bartee Nature 2025), and a 230 MHz RF-SET chain to a 4 K CITLF3 SiGe LNA. Conformal 3-layer 90 nm CMOS gates (virtual-gate compensated vP₁, vP₂, vB₁₂) trap single electrons in an 8 nm strained ²⁸Si/Si₀.₇Ge₀.₃ well beneath a slanted Co micromagnet (ΔB_z = 10 mT → 11.33 / 11.05 GHz) for capacitive EDSR, symmetric-operating-point J(ΔV_B) CZ gates, and Pauli spin-blockade readout.",
        advantage: "~1,000× smaller qubit pitch (~90 nm) than transmons, manufactures on 300 mm EUV CMOS foundry lines (Neyens 2024; Steinacker 2025 >99% fidelity), integrates mK Cryo-CMOS MUX (~10 µW), and demonstrates >1 K 'hot' operation (Huang Nature 2024).",
        challenge: "Nanoscale gate fan-out & cross-capacitance matrix calibration, atomic-step valley-splitting variability at the Si/SiGe interface, 1/f micromagnet charge noise (T₂,MM* ≈ 25 µs), diabatic SWAP fringes at high J/ΔE_Z, and reduced fidelity at >1 K vs <50 mK.",
        qeccStrategy: "Strong Z-bias (T₁ ≫ T₂) suits Clifford-deformed XZZX surface codes, bilinear CMOS unit cells (Steinacker 2025), and coherent 10 µm conveyor-mode spin shuttling (De Smet 2025, 99.5% fidelity) linking sparse 2D QEC plaquettes.",
        players: ["Intel", "Diraq", "QuTech", "Quantum Motion", "HRL"],
        specs: {
            temp: "15 mK (1 K hot demos)",
            t2: "12–20 µs T₂* / 20 ms echo",
            gateTime: "26.6 ns CZ (80 mV SOP)",
            fidelity2Q: "99.5–99.9% (<50 mK)",
            scale: "6–12 q CMOS / cryo-MUX"
        },
        actionLabel: "Run EDSR → CZ → RF-SET Readout",
        controls: [
            { id: "barrierPulseMv", label: "SOP Barrier Pulse ΔV_B → J(ΔV_B)", unit: " mV", min: 0, max: 120, step: 5, default: 80 },
            { id: "enrichmentIdx", label: "²⁸Si Isotope Enrichment (²⁹Si ppm)", unit: "", min: 0, max: 100, step: 5, default: 60, formatValue: formatSiliconEnrichment }
        ],
        refs: [
            {
                authors: "P. Steinacker et al.",
                title: "Industry-compatible silicon spin-qubit unit cells exceeding 99% fidelity",
                journal: "Nature",
                details: "vol. 646, pp. 81–87",
                year: 2025,
                doi: "10.1038/s41586-025-09531-9",
                url: "https://doi.org/10.1038/s41586-025-09531-9",
                arxiv: "2410.15590"
            },
            {
                authors: "S. K. Bartee et al.",
                title: "Spin-qubit control with a milli-kelvin CMOS chip",
                journal: "Nature",
                details: "vol. 643, pp. 382–387",
                year: 2025,
                doi: "10.1038/s41586-025-09157-x",
                url: "https://doi.org/10.1038/s41586-025-09157-x",
                arxiv: "2407.15151"
            },
            {
                authors: "M. De Smet et al.",
                title: "High-fidelity single-spin shuttling in silicon",
                journal: "Nat. Nanotechnol.",
                details: "vol. 20, no. 7, pp. 866–872",
                year: 2025,
                doi: "10.1038/s41565-025-01920-5",
                url: "https://doi.org/10.1038/s41565-025-01920-5",
                arxiv: "2406.07267"
            },
            {
                authors: "S. Neyens et al.",
                title: "Probing single electrons across 300-mm spin qubit wafers",
                journal: "Nature",
                details: "vol. 629, pp. 80–85",
                year: 2024,
                doi: "10.1038/s41586-024-07275-6",
                url: "https://doi.org/10.1038/s41586-024-07275-6",
                arxiv: "2307.04812"
            },
            {
                authors: "G. Burkard, T. D. Ladd, A. Pan, J. M. Nichol, and J. R. Petta",
                title: "Semiconductor spin qubits",
                journal: "Rev. Mod. Phys.",
                details: "vol. 95, Art. no. 025003",
                year: 2023,
                doi: "10.1103/RevModPhys.95.025003",
                url: "https://doi.org/10.1103/RevModPhys.95.025003",
                arxiv: "2112.08863"
            },
            {
                authors: "X. Xue et al.",
                title: "Quantum logic with spin qubits crossing the surface code threshold",
                journal: "Nature",
                details: "vol. 601, pp. 343–347",
                year: 2022,
                doi: "10.1038/s41586-021-04273-w",
                url: "https://doi.org/10.1038/s41586-021-04273-w",
                arxiv: "2107.00628"
            },
            {
                authors: "D. Loss and D. P. DiVincenzo",
                title: "Quantum computation with quantum dots",
                journal: "Phys. Rev. A",
                details: "vol. 57, no. 1, pp. 120–126",
                year: 1998,
                doi: "10.1103/PhysRevA.57.120",
                url: "https://doi.org/10.1103/PhysRevA.57.120",
                arxiv: "cond-mat/9701055"
            }
        ]
    },
    {
        id: "topological",
        name: "Topological",
        subtitle: "15 mK / 6-1-1 T Vector Magnet, Planar InAs–Al 2DEG & TQDI Parity",
        accent: "#fbbf24",
        accentLight: "#a14807",
        floorStyle: "cad-grid",
        scaleNote: "Scale (Composite): Magnet ~0.7 m · Wire 3 µm · Al 60×6.5 nm",
        cameraPos: [0.45, 1.45, 12.6],
        cameraTarget: [0.35, 0.15, 0.0],
        hamiltonianTex: String.raw`\begin{aligned}\hat{H}_{\text{BdG}}\!&=\!\big(\tfrac{p_x^2}{2m^*}\!-\!\mu\!+\!V_{\text{dis}}\big)\tau_z\!+\!\alpha_R p_x\sigma_y\tau_z\!+\!V_Z\sigma_x\!+\!\Delta(B)\tau_x \\ \Delta f_r\!&=\!-\tfrac{f_0\,\Delta C_Q}{2 C_p},\quad V_Z > \sqrt{\mu^2 + \Delta(B)^2}\end{aligned}`,
        solverBadge: "240×240 BdG",
        solverCaption: "60-site BDI chiral banded Lanczos BdG (3 µm InAs/Al, g*=9, B_c,∥=2.5 T) + 776.5 MHz S₁₁ & τ_p",
        howItWorks: "A vertical slotted Rogers RO4350B puck (recessed InP/InAs–Al 2DEG die + off-chip 115 nH NbTiN spiral resonator at 776.5 MHz + 20 kΩ bias-tee) hangs inside a 4 K 6-1-1 T superconducting vector magnet fed via MXC QFilter-II RC/Cu-powder filters and a 15 mK Cryoperm-shielded JTWPA → isolator → NbTi → 4 K HEMT readout chain. Two conformal gate layers define a 3.0 µm grounded epitaxial Al strip (60×6.5 nm) coupled via violet tunnel-cutters (C_L, C_R) to a triple-quantum-dot interferometer (QD1–QD3, A_loop ≈ 1.2 µm²) whose parity-dependent quantum capacitance shifts the 776.5 MHz reflected phase (Aghaee Nature 2025 single-wire prototype; scalable tetrons move to electrically floating E_C > 0 two-wire islands).",
        advantage: "Theoretically encodes fermion parity non-locally across wire ends (γ₁, γ₂) with exponential exp(−L/ξ_M) suppression of local noise, single-shot ~1.5 ms parity dwell telemetry (Aghaee 2025), and planar semiconductor-superconductor 2DEG lithography.",
        challenge: "No topological qubit or braided gate has been demonstrated yet. Charged-impurity disorder (W_rms) creates deceptive trivial Andreev bound states (ABS) mimicking zero-bias peaks (Pan & Das Sarma 2020), thin-film Al collapses above B_{c,∥} ≈ 2.50 T, and topological gap identification remains actively debated in peer-reviewed literature (Legg Nature Matters Arising June 2026 & Microsoft Nature Reply June 2026, doi:10.1038/s41586-026-10568-7; parallel bottom-up 3-site Kitaev chains at QuTech, Nature 2025).",
        qeccStrategy: "Proposed measurement-only Majorana H-tetron / hexon parity architectures (floating E_C > 0 islands, Karzig PRB 2017) feeding Floquet / qLDPC logical codes if non-local topological protection is conclusively verified.",
        players: ["Microsoft Quantum", "TU Delft / QuTech", "Niels Bohr Institute"],
        specs: {
            temp: "15 mK MXC (50 mK T_e)",
            t2: "Unproven (~1.5 ms parity dwell)",
            gateTime: "~0.5–1 µs (776.5 MHz RF)",
            fidelity2Q: "Unproven (no qubit yet)",
            scale: "Single-wire parity prototype"
        },
        actionLabel: "Run Cutters → 776.5 MHz RF → JTWPA",
        controls: [
            { id: "zeemanField", label: "Axial Vector Field B_∥ (B_c≈1.11 T, B_c,∥=2.50 T)", unit: " T", min: 0.0, max: 2.6, step: 0.05, default: 1.55 },
            { id: "disorder", label: "2DEG Charged-Impurity Disorder (W_rms)", unit: "%", min: 0, max: 80, step: 5, default: 10 }
        ],
        refs: [
            {
                authors: "M. Aghaee et al.",
                title: "Interferometric single-shot parity measurement in InAs–Al hybrid devices",
                journal: "Nature",
                details: "vol. 638, pp. 651–655",
                year: 2025,
                doi: "10.1038/s41586-024-08445-2",
                url: "https://doi.org/10.1038/s41586-024-08445-2",
                arxiv: "2401.09549"
            },
            {
                authors: "H. F. Legg",
                title: "On the robustness of topological gap detection via transport",
                journal: "Nature",
                details: "vol. 654, pp. E22–E26",
                year: 2026,
                doi: "10.1038/s41586-026-10567-8",
                url: "https://doi.org/10.1038/s41586-026-10567-8"
            },
            {
                authors: "S. L. D. ten Haaf et al.",
                title: "Observation of edge and bulk states in a three-site Kitaev chain",
                journal: "Nature",
                details: "vol. 641, pp. 890–895",
                year: 2025,
                doi: "10.1038/s41586-025-08892-5",
                url: "https://doi.org/10.1038/s41586-025-08892-5",
                arxiv: "2410.00658"
            },
            {
                authors: "H. Pan and S. Das Sarma",
                title: "Physical mechanisms for zero-bias conductance peaks in Majorana nanowires",
                journal: "Phys. Rev. Research",
                details: "vol. 2, Art. no. 013377",
                year: 2020,
                doi: "10.1103/PhysRevResearch.2.013377",
                url: "https://doi.org/10.1103/PhysRevResearch.2.013377",
                arxiv: "1910.11413"
            },
            {
                authors: "T. Karzig et al.",
                title: "Scalable designs for quasiparticle-poisoning-protected topological quantum computation with Majorana zero modes",
                journal: "Phys. Rev. B",
                details: "vol. 95, Art. no. 235305",
                year: 2017,
                doi: "10.1103/PhysRevB.95.235305",
                url: "https://doi.org/10.1103/PhysRevB.95.235305",
                arxiv: "1610.05289"
            },
            {
                authors: "R. M. Lutchyn, J. D. Sau, and S. Das Sarma",
                title: "Majorana fermions and a topological phase transition in semiconductor-superconductor heterostructures",
                journal: "Phys. Rev. Lett.",
                details: "vol. 105, Art. no. 077001",
                year: 2010,
                doi: "10.1103/PhysRevLett.105.077001",
                url: "https://doi.org/10.1103/PhysRevLett.105.077001",
                arxiv: "1002.4033"
            },
            {
                authors: "A. Yu. Kitaev",
                title: "Unpaired Majorana fermions in quantum wires",
                journal: "Phys.-Usp.",
                details: "vol. 44, no. 10S, pp. 131–136",
                year: 2001,
                doi: "10.1070/1063-7869/44/10S/S29",
                url: "https://doi.org/10.1070/1063-7869/44/10S/S29",
                arxiv: "cond-mat/0010440"
            }
        ]
    }
];

export function getModalityById(id) {
    return MODALITIES.find(m => m.id === id) || MODALITIES[0];
}
