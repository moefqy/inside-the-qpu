// ============================================================================
// SYMMETRIC BORDERLESS MONOCHROME (currentColor) ORIGINAL-DESIGN SVG LOGOS
// Canonical coordinate system for ALL 25 logos:
//   - viewBox height = 24
//   - Uniform cap-height = 13.5 units (y = 5.0 .. 18.5)
//   - Uniform baseline   = 18.5
//   - Uniform optical center = y = 11.75
//   - Zero hardcoded colors (`currentColor` only), zero rectangle borders.
// ============================================================================

const F_OUTFIT = "'Outfit', 'Inter', sans-serif";
const F_SPACE = "'Space Grotesk', 'Inter', sans-serif";
const F_INTER = "'Inter', sans-serif";
const F_SERIF = "'Cormorant Garamond', Georgia, serif";

const PLAYER_LOGOS = {
    // ── Superconducting ───────────────────────────────────────────────────────
    "Google Quantum AI": {
        fullName: "Google Quantum AI",
        query: "Google Quantum AI",
        // Official 2015 Google Product Sans wordmark scaled to cap-top y=5.0, baseline y=18.5 (descender y=22.4)
        svg: `<svg class="player-logo-svg" viewBox="0 0 132 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,4.8) scale(0.1975)">
                <path transform="scale(2.833)" d="M12.24 10.285V13.5h6.806c-.275 1.765-2.056 5.174-6.806 5.174-4.095 0-7.439-3.389-7.439-7.555s3.345-7.555 7.439-7.555c2.334 0 3.891.989 4.785 1.849l3.254-3.138C18.189 1.186 15.479 0 12.24 0 5.48 0 0 5.48 0 12.24s5.48 12.24 12.24 12.24c7.058 0 11.732-4.96 11.732-11.951 0-.829-.089-1.46-.198-2.244z"/>
                <path d="M115.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18C71.25 34.32 81.24 25 93.5 25s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44S80.99 39.2 80.99 47.18c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
                <path d="M163.75 47.18c0 12.77-9.99 22.18-22.25 22.18s-22.25-9.41-22.25-22.18c0-12.85 9.99-22.18 22.25-22.18s22.25 9.32 22.25 22.18zm-9.74 0c0-7.98-5.79-13.44-12.51-13.44s-12.51 5.46-12.51 13.44c0 7.9 5.79 13.44 12.51 13.44s12.51-5.55 12.51-13.44z"/>
                <path d="M209.75 26.34v39.82c0 16.38-9.66 23.07-21.08 23.07-10.75 0-17.22-7.19-19.66-13.07l8.48-3.53c1.51 3.61 5.21 7.87 11.17 7.87 7.31 0 11.84-4.51 11.84-13v-3.19h-.34c-2.18 2.69-6.38 5.04-11.68 5.04-11.09 0-21.25-9.66-21.25-22.09 0-12.52 10.16-22.26 21.25-22.26 5.29 0 9.49 2.35 11.68 4.96h.34v-3.61h9.25zm-8.56 20.92c0-7.81-5.21-13.52-11.84-13.52-6.72 0-12.35 5.71-12.35 13.52 0 7.73 5.63 13.36 12.35 13.36 6.63 0 11.84-5.63 11.84-13.36z"/>
                <path d="M215 3h9.5v65.5H215z"/>
                <path d="M262.08 54.45l7.73 5.14c-2.5 3.68-8.5 9.77-18.88 9.77-12.86 0-22.18-9.77-22.18-22.18 0-13.19 9.41-22.18 21.08-22.18 11.76 0 17.55 9.16 19.44 14.11l1.03 2.57-30.22 12.52c2.31 4.54 5.91 6.85 10.97 6.85s8.57-2.48 11.03-6.58zm-23.75-8.04l20.23-8.4c-1.11-2.83-4.46-4.8-8.4-4.8-5.06 0-12.08 4.46-11.83 13.2z"/>
            </g>
            <text x="58" y="18.4" font-family="${F_OUTFIT}" font-size="14" font-weight="400" letter-spacing="-0.15">Quantum AI</text>
        </svg>`
    },
    "IBM Quantum": {
        fullName: "IBM Quantum",
        query: "IBM Quantum",
        // Paul Rand 8-bar IBM scaled cleanly to y=5.2..18.5 + matched Quantum wordmark
        svg: `<svg class="player-logo-svg" viewBox="0 0 102 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,5.2) scale(0.562)">
                <path d="M0 .2h14V2H0zm0 3.1h14v1.8H0zm3.8 3.1h6.4v1.8H3.8zm0 3.1h6.4v1.8H3.8zm0 3.1h6.4v1.8H3.8zm0 3.1h6.4v1.8H3.8zM0 18.8h14v1.8H0zm0 3.1h14v1.8H0zM17 .2h15.2V2H17zm0 3.1h17.1v1.8H17zm3.2 3.1h4.6v1.8h-4.6zm9.2 0h5.1v1.8h-5.1zm-9.2 3.1h13v1.8h-13zm0 3.1h13.6v1.8H20.2zm0 3.1h4.6v1.8h-4.6zm9.4 0h5.4v1.8h-5.4zM17 18.8h17.5v1.8H17zm0 3.1h15.6v1.8H17zM38 .2h7.2V2H38zm14.8 0H60V2h-7.2zM38 3.3h8.7v1.8H38zm13.3 0H60v1.8h-8.7zM41.2 6.4H48v1.8h-6.8zm8.8 0h6.8v1.8H50zM41.2 9.5h4.2v1.8h-4.2zm4.8 0h6v1.8h-6zm6.6 0h4.2v1.8h-4.2zm-11.4 3.1h4.2v1.8h-4.2zm5.8 0h4v1.8h-4zm5.6 0h4.2v1.8h-4.2zm-11.4 3.1h4.2v1.8h-4.2zm6.6 0h2.4v1.8h-2.4zm4.8 0h4.2v1.8h-4.2zM38 18.8h7.4v1.8H38zm10.2 0h1.6v1.8h-1.6zm4.4 0H60v1.8h-7.4zM38 21.9h7.4v1.8H38zm14.6 0H60v1.8h-7.4z"/>
            </g>
            <text x="38.5" y="18.4" font-family="${F_INTER}" font-size="15.2" font-weight="400" letter-spacing="-0.15">Quantum</text>
        </svg>`
    },
    "Rigetti": {
        fullName: "Rigetti Computing",
        query: "Rigetti Computing",
        svg: `<svg class="player-logo-svg" viewBox="0 0 64 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.4" font-family="${F_SPACE}" font-size="18.8" font-weight="700" letter-spacing="0.9">rigetti</text>
        </svg>`
    },
    "IQM": {
        fullName: "IQM Quantum Computers",
        query: "IQM Quantum Computers",
        // Pure-vector IQM scaled to exact cap-height y=5.0..18.5
        svg: `<svg class="player-logo-svg" viewBox="0 0 46 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,2.4) scale(0.675)">
                <rect x="0" y="4" width="4.4" height="20"/>
                <path fill-rule="evenodd" d="M21.5 3.6a10.4 10.4 0 1 0 0 20.8 10.4 10.4 0 0 0 0-20.8zm0 4.1a6.3 6.3 0 1 1 0 12.6 6.3 6.3 0 0 1 0-12.6z"/>
                <path d="M24.2 18.4l3.3-2.6 5.5 7.4-3.3 2.5z"/>
                <path d="M40.5 24V4h4.7l6.8 11.4L58.8 4h4.7v20h-4.3V11.2L53.2 21h-2.4l-6-9.8V24z"/>
            </g>
        </svg>`
    },
    "Alice & Bob": {
        fullName: "Alice & Bob",
        query: "Alice & Bob quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 112 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,3.2) scale(0.75)" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round">
                <path d="M2.2 12.8L3 4.8l4.9 3.6a7.2 7.2 0 0 1 4.6 0l4.9-3.6.8 8a8 8 0 0 1-16 0z"/>
                <circle cx="7.3" cy="13.4" r="1.2" fill="currentColor" stroke="none"/>
                <circle cx="13.1" cy="13.4" r="1.2" fill="currentColor" stroke="none"/>
                <path d="M9.1 16.5l1.1.9 1.1-.9"/>
            </g>
            <text x="19" y="18.3" font-family="${F_SPACE}" font-size="15.2" font-weight="700" letter-spacing="0.25">ALICE &amp; BOB</text>
        </svg>`
    },

    // ── Trapped Ions ──────────────────────────────────────────────────────────
    "Quantinuum": {
        fullName: "Quantinuum",
        query: "Quantinuum quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 135 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,3) scale(0.76)" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">
                <path d="M18.4 16.6A8.2 8.2 0 1 1 19.2 11"/>
                <path d="M12.6 14.4l6.4 6.4"/>
                <circle cx="11" cy="12.6" r="2.2" fill="currentColor" stroke="none"/>
            </g>
            <text x="20" y="18.2" font-family="${F_OUTFIT}" font-size="14.6" font-weight="500" letter-spacing="1.5">QUANTINUUM</text>
        </svg>`
    },
    "IonQ (incl. Oxford Ionics)": {
        fullName: "IonQ (incl. Oxford Ionics)",
        query: "IonQ Oxford Ionics quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 131 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,2.8) scale(0.78)" fill="none" stroke="currentColor" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round">
                <polygon points="10.5,2.2 18.7,7 18.7,16.6 10.5,21.4 2.3,16.6 2.3,7"/>
                <path d="M10.5 2.2V8M18.7 7l-5 2.9M2.3 7l5 2.9M10.5 15.6v5.8"/>
                <polygon points="10.5,8 13.7,9.9 13.7,13.7 10.5,15.6 7.3,13.7 7.3,9.9" fill="currentColor" stroke="none"/>
                <path d="M14.3 15.8l4.2 4.1"/>
            </g>
            <text x="19.5" y="18.3" font-family="${F_SPACE}" font-size="16.4" font-weight="700" letter-spacing="-0.2">IonQ</text>
            <text x="58" y="18.1" font-family="${F_OUTFIT}" font-size="11.4" font-weight="400" opacity="0.72">· Oxford Ionics</text>
        </svg>`
    },
    "Alpine Quantum Tech": {
        fullName: "Alpine Quantum Technologies",
        query: "Alpine Quantum Technologies AQT",
        svg: `<svg class="player-logo-svg" viewBox="0 0 92 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,2.4) scale(0.7)">
                <path d="M0 23L9 4h4.4l9 19h-4.7l-6.5-14.2L4.7 23z"/>
                <path fill-rule="evenodd" d="M34.5 3.6a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 4a6 6 0 1 1 0 12 6 6 0 0 1 0-12z"/>
                <path d="M37 18l3-2.4 5.2 6.8-3 2.4z"/>
                <path d="M47.5 4H65v4h-6.6v15h-4.3V8h-6.6z"/>
            </g>
            <text x="50" y="11.4" font-family="${F_SPACE}" font-size="6.8" font-weight="600" letter-spacing="0.9">ALPINE</text>
            <text x="50" y="18.4" font-family="${F_SPACE}" font-size="6.8" font-weight="500" letter-spacing="0.9" opacity="0.78">QUANTUM</text>
        </svg>`
    },

    // ── Neutral Atoms ─────────────────────────────────────────────────────────
    "QuEra": {
        fullName: "QuEra Computing",
        query: "QuEra Computing",
        svg: `<svg class="player-logo-svg" viewBox="0 0 70 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,3.2) scale(0.75)" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round">
                <circle cx="10.5" cy="11.5" r="8.2"/>
                <path d="M16.2 17.2l4.4 4.4"/>
                <circle cx="8.3" cy="9.3" r="1.4" fill="currentColor" stroke="none"/>
                <circle cx="12.7" cy="9.3" r="1.4" fill="currentColor" stroke="none"/>
                <circle cx="8.3" cy="13.7" r="1.4" fill="currentColor" stroke="none"/>
                <circle cx="12.7" cy="13.7" r="1.4" fill="currentColor" stroke="none"/>
            </g>
            <text x="19.5" y="18.4" font-family="${F_SPACE}" font-size="16.8" font-weight="700" letter-spacing="0.15">QuEra</text>
        </svg>`
    },
    "Pasqal": {
        fullName: "Pasqal",
        query: "Pasqal quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 60 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.4" font-family="${F_OUTFIT}" font-size="18.2" font-weight="600" letter-spacing="0.4">Pasqal</text>
        </svg>`
    },
    "Atom Computing": {
        fullName: "Atom Computing",
        query: "Atom Computing",
        svg: `<svg class="player-logo-svg" viewBox="0 0 158 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,4.8) scale(0.72)">
                <circle cx="2.5" cy="2.5" r="2.1"/><circle cx="9.5" cy="2.5" r="2.1"/><circle cx="16.5" cy="2.5" r="2.1"/>
                <circle cx="2.5" cy="9.5" r="2.1"/><circle cx="9.5" cy="9.5" r="2.6"/><circle cx="16.5" cy="9.5" r="2.1"/>
                <circle cx="2.5" cy="16.5" r="2.1"/><circle cx="9.5" cy="16.5" r="2.1"/><circle cx="16.5" cy="16.5" r="2.1"/>
            </g>
            <text x="19" y="18.3" font-family="${F_SPACE}" font-size="15.2" font-weight="700" letter-spacing="1">ATOM</text>
            <text x="68" y="18.3" font-family="${F_OUTFIT}" font-size="13.2" font-weight="400" letter-spacing="1.1" opacity="0.82">COMPUTING</text>
        </svg>`
    },
    "Infleqtion": {
        fullName: "Infleqtion",
        query: "Infleqtion quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 92 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,3.8) scale(0.74)" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round">
                <path d="M1.5 19.5c4 0 5.4-3.3 7.2-7.8s3.2-7.8 7.2-7.8"/>
                <circle cx="8.7" cy="11.7" r="2.3" fill="currentColor" stroke="none"/>
            </g>
            <text x="16.5" y="18.4" font-family="${F_OUTFIT}" font-size="17.8" font-weight="500" letter-spacing="-0.15">infleqtion</text>
        </svg>`
    },

    // ── Photonic ──────────────────────────────────────────────────────────────
    "PsiQuantum": {
        fullName: "PsiQuantum",
        query: "PsiQuantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 112 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,3.8) scale(0.72)" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9.5 1.8v18.8"/><path d="M2.8 4.2v4.4a6.7 6.7 0 0 0 13.4 0V4.2"/><path d="M6 20.6h7"/>
            </g>
            <text x="18" y="18.4" font-family="${F_SPACE}" font-size="16.4" font-weight="700" letter-spacing="-0.3">PsiQuantum</text>
        </svg>`
    },
    "Xanadu": {
        fullName: "Xanadu Quantum Technologies",
        query: "Xanadu Quantum Technologies",
        svg: `<svg class="player-logo-svg" viewBox="0 0 88 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.3" font-family="${F_OUTFIT}" font-size="16.4" font-weight="600" letter-spacing="2.8">XANADU</text>
        </svg>`
    },
    "Quandela": {
        fullName: "Quandela",
        query: "Quandela quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 110 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,3.8) scale(0.75)" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linejoin="round">
                <polygon points="9.5,1.8 17.5,10.5 9.5,19.2 1.5,10.5"/>
                <circle cx="9.5" cy="10.5" r="2.3" fill="currentColor" stroke="none"/>
            </g>
            <text x="18.5" y="18.3" font-family="${F_SPACE}" font-size="15.2" font-weight="700" letter-spacing="1.7">QUANDELA</text>
        </svg>`
    },
    "QuiX Quantum": {
        fullName: "QuiX Quantum",
        query: "QuiX Quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 125 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.4" font-family="${F_SPACE}" font-size="16.8" font-weight="700" letter-spacing="-0.2">Qui</text>
            <g fill="none" stroke="currentColor" stroke-width="2.05" stroke-linecap="round">
                <path d="M30.5 5.4l10.6 13.1"/><path d="M41.1 5.4L30.5 18.5"/>
                <circle cx="35.8" cy="11.95" r="1.75" fill="currentColor" stroke="none"/>
            </g>
            <text x="47.5" y="18.2" font-family="${F_OUTFIT}" font-size="13.4" font-weight="400" letter-spacing="1.2" opacity="0.84">QUANTUM</text>
        </svg>`
    },
    "ORCA Computing": {
        fullName: "ORCA Computing",
        query: "ORCA Computing",
        svg: `<svg class="player-logo-svg" viewBox="0 0 142 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.3" font-family="${F_SPACE}" font-size="16.2" font-weight="700" letter-spacing="1.6">ORCA</text>
            <text x="53" y="18.2" font-family="${F_OUTFIT}" font-size="13" font-weight="400" letter-spacing="1.1" opacity="0.8">COMPUTING</text>
        </svg>`
    },

    // ── Silicon Spin ──────────────────────────────────────────────────────────
    "Intel": {
        fullName: "Intel",
        query: "Intel Quantum Computing",
        // Official 2020 Simple Icons lowercase "intel" scaled to exact canonical height (y=4.9..18.5!)
        svg: `<svg class="player-logo-svg" viewBox="0 0 34 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,-5.8) scale(1.48)">
                <path d="M20.42 7.345v9.18h1.651v-9.18zM0 7.475v1.737h1.737V7.474zm9.78.352v6.053q0 .77.13 1.292q.131.511.44.828c.203.21.475.359.803.451q.502.138 1.255.136h.216v-1.533c-.24 0-.445-.012-.593-.037a.67.67 0 0 1-.39-.173a.7.7 0 0 1-.173-.377a4 4 0 0 1-.037-.606v-2.182h1.193v-1.416h-1.193V7.827zm-3.505 2.312c-.396 0-.76.08-1.082.241q-.49.242-.822.668l-.087.117v-.902H2.658v6.256h1.639v-3.214q.025-.881.433-1.299c.29-.297.642-.445 1.044-.445c.476 0 .841.149 1.082.433c.235.284.359.686.359 1.2v3.324h1.663V12.97c.006-.89-.229-1.595-.686-2.09s-1.1-.742-1.917-.742zm10.065.006a3.25 3.25 0 0 0-2.306.946c-.29.29-.525.637-.692 1.033a3.15 3.15 0 0 0-.254 1.273q0 .679.241 1.274c.161.395.39.742.674 1.032s.637.526 1.045.693c.408.173.86.26 1.342.26c1.397 0 2.262-.637 2.782-1.23l-1.187-.904c-.248.297-.841.699-1.583.699-.464 0-.847-.105-1.138-.321a1.6 1.6 0 0 1-.593-.872l-.019-.056h4.915v-.587q-.001-.676-.235-1.267a3.4 3.4 0 0 0-.661-1.033a3 3 0 0 0-1.02-.692a3.35 3.35 0 0 0-1.311-.248m-16.297.118v6.256h1.651v-6.256zm16.278 1.286c1.132 0 1.664.797 1.664 1.255l-3.32.006c0-.458.525-1.255 1.656-1.261"/>
            </g>
        </svg>`
    },
    "Diraq": {
        fullName: "Diraq",
        query: "Diraq silicon quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 56 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.4" font-family="${F_SPACE}" font-size="17" font-weight="700" letter-spacing="1.1">DIRAQ</text>
        </svg>`
    },
    "QuTech": {
        fullName: "QuTech",
        query: "QuTech TU Delft quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 60 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.4" font-family="${F_OUTFIT}" font-size="17.6" font-weight="700" letter-spacing="-0.3">Qu<tspan font-weight="500">Tech</tspan></text>
        </svg>`
    },
    "Quantum Motion": {
        fullName: "Quantum Motion",
        query: "Quantum Motion silicon",
        svg: `<svg class="player-logo-svg" viewBox="0 0 154 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.3" font-family="${F_SPACE}" font-size="15.2" font-weight="700" letter-spacing="1">QUANTUM</text>
            <text x="85" y="18.3" font-family="${F_OUTFIT}" font-size="15.2" font-weight="400" letter-spacing="1.1" opacity="0.82">MOTION</text>
        </svg>`
    },
    "HRL": {
        fullName: "HRL Laboratories",
        query: "HRL Laboratories quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 100 24" fill="currentColor" aria-hidden="true">
            <text x="0" y="18.4" font-family="${F_INTER}" font-size="17.5" font-weight="800" letter-spacing="-0.5">HRL</text>
            <text x="38.5" y="15.2" font-family="${F_SPACE}" font-size="6.8" font-weight="600" letter-spacing="0.8" opacity="0.82">LABORATORIES</text>
            <line x1="38.5" y1="18" x2="98" y2="18" stroke="currentColor" stroke-width="1" opacity="0.45"/>
        </svg>`
    },

    // ── Topological ───────────────────────────────────────────────────────────
    "Microsoft Quantum": {
        fullName: "Microsoft Quantum",
        query: "Microsoft Quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 161 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,5.2) scale(0.65)">
                <path d="M0 0h9.6v9.6H0zM10.8 0h9.6v9.6h-9.6zM0 10.8h9.6v9.6H0zM10.8 10.8h9.6v9.6h-9.6z"/>
            </g>
            <text x="17.5" y="18.4" font-family="'Segoe UI', ${F_INTER}" font-size="15.6" font-weight="600" letter-spacing="-0.2">Microsoft</text>
            <text x="93" y="18.4" font-family="'Segoe UI', ${F_INTER}" font-size="15.2" font-weight="400" opacity="0.82">Quantum</text>
        </svg>`
    },
    "TU Delft / QuTech": {
        fullName: "TU Delft / QuTech",
        query: "TU Delft QuTech quantum",
        // Prometheus flame sits neatly above T (y=0.6..5.6) while text aligns on canonical y=18.4!
        svg: `<svg class="player-logo-svg" viewBox="0 0 128 24" fill="currentColor" aria-hidden="true">
            <path fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" d="M6.8 0.8c1.6 1.5 1.7 3 .5 4.2-.9.9-1.8.3-1.4-.9-.6.8-.8 1.9.1 2.6"/>
            <text x="0" y="18.4" font-family="${F_INTER}" font-size="15.6" font-weight="700" letter-spacing="-0.3">TU<tspan font-weight="500" dx="1.5">Delft</tspan></text>
            <text x="64" y="18" font-family="${F_OUTFIT}" font-size="14" font-weight="400" opacity="0.48">/</text>
            <text x="73" y="18.4" font-family="${F_OUTFIT}" font-size="15.6" font-weight="700" letter-spacing="-0.25">Qu<tspan font-weight="500">Tech</tspan></text>
        </svg>`
    },
    "Niels Bohr Institute": {
        fullName: "Niels Bohr Institute",
        query: "Niels Bohr Institute quantum",
        svg: `<svg class="player-logo-svg" viewBox="0 0 222 24" fill="currentColor" aria-hidden="true">
            <g transform="translate(0,4.2) scale(0.65)" fill="none" stroke="currentColor" stroke-width="1.65">
                <ellipse cx="12" cy="12" rx="9.8" ry="3.9"/>
                <ellipse cx="12" cy="12" rx="9.8" ry="3.9" transform="rotate(60 12 12)"/>
                <ellipse cx="12" cy="12" rx="9.8" ry="3.9" transform="rotate(120 12 12)"/>
                <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none"/>
            </g>
            <text x="20" y="18.2" font-family="${F_SERIF}" font-size="14.2" font-weight="700" letter-spacing="0.65">NIELS BOHR INSTITUTE</text>
        </svg>`
    }
};

function escapeAttr(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

/**
 * Render a symmetric, borderless single-color SVG wordmark for a notable player.
 * Every SVG shares the identical 24-unit canonical cap-height & baseline.
 */
export function renderPlayerLogoBadge(name, { asLink = true, compact = false } = {}) {
    const entry = PLAYER_LOGOS[name] || {
        fullName: name,
        query: `${name} quantum computing`,
        svg: `<svg class="player-logo-svg" viewBox="0 0 96 24" fill="currentColor" aria-hidden="true"><text x="0" y="18.4" font-family="${F_SPACE}" font-size="15.5" font-weight="600">${escapeAttr(name)}</text></svg>`
    };

    const fullName = entry.fullName || name;
    const heightClass = compact ? " player-logo-svg-compact" : "";
    const sizedSvg = entry.svg.replace(
        '<svg class="player-logo-svg"',
        `<svg class="player-logo-svg${heightClass}"`
    );

    if (asLink) {
        const href = `https://www.google.com/search?q=${encodeURIComponent(entry.query || fullName)}`;
        return `<a href="${href}" target="_blank" rel="noopener noreferrer" title="${escapeAttr(fullName)} — Search on Google" aria-label="${escapeAttr(fullName)}" class="player-logo-link">${sizedSvg}</a>`;
    }

    return `<span title="${escapeAttr(fullName)}" aria-label="${escapeAttr(fullName)}" class="player-logo-inline">${sizedSvg}</span>`;
}
