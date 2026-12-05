// ============================================================================
// CACHED INLINE KATEX RICH-TEXT RENDERER
// Renders explicit inline `$...$` LaTeX AND automatically upgrades all physics
// equations, bra-kets, subscripts, superscripts, Greek variables, operators,
// isotopes, and chemical formulas to crisp inline KaTeX with O(1) Map caching.
// ============================================================================

const MAX_CACHE = 4096;
const _texCache = new Map();
const _richCache = new Map();

export function escapeHtml(str) {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;");
}

function getKatex() {
    if (typeof globalThis !== "undefined" && globalThis.katex && typeof globalThis.katex.renderToString === "function") {
        return globalThis.katex;
    }
    return null;
}

export function renderTex(latex, displayMode = false) {
    const key = `${displayMode ? "D:" : "I:"}${latex}`;
    if (_texCache.has(key)) return _texCache.get(key);

    const katex = getKatex();
    let html;
    if (katex) {
        try {
            html = katex.renderToString(latex, {
                throwOnError: false,
                displayMode,
                output: "html",
                strict: "ignore"
            });
        } catch (_) {
            html = `<code>${escapeHtml(latex)}</code>`;
        }
    } else {
        html = `<code>${escapeHtml(latex)}</code>`;
    }

    if (_texCache.size >= MAX_CACHE) _texCache.clear();
    _texCache.set(key, html);
    return html;
}

const SUB_MAP = {
    "₀": "0", "₁": "1", "₂": "2", "₃": "3", "₄": "4",
    "₅": "5", "₆": "6", "₇": "7", "₈": "8", "₉": "9",
    "₊": "+", "₋": "-", "ₓ": "x", "ₐ": "a", "ₑ": "e", "ₙ": "n"
};
const SUP_MAP = {
    "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4",
    "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9",
    "⁺": "+", "⁻": "-", "⁽": "(", "⁾": ")"
};
const GREEK_MAP = {
    "α": "\\alpha", "β": "\\beta", "γ": "\\gamma", "δ": "\\delta",
    "ε": "\\varepsilon", "ζ": "\\zeta", "η": "\\eta", "θ": "\\theta",
    "λ": "\\lambda", "μ": "\\mu", "µ": "\\mu", "ν": "\\nu", "ξ": "\\xi",
    "π": "\\pi", "ρ": "\\rho", "σ": "\\sigma", "τ": "\\tau",
    "φ": "\\phi", "χ": "\\chi", "ψ": "\\psi", "ω": "\\omega",
    "Γ": "\\Gamma", "Δ": "\\Delta", "Λ": "\\Lambda", "Φ": "\\Phi",
    "Ψ": "\\Psi", "Ω": "\\Omega"
};

function decodeSub(s) {
    return s.split("").map(c => SUB_MAP[c] ?? c).join("");
}
function decodeSup(s) {
    return s.split("").map(c => SUP_MAP[c] ?? c).join("");
}
function decodeKetBody(s) {
    return s
        .replace(/↑/g, "\\uparrow ")
        .replace(/↓/g, "\\downarrow ")
        .replace(/−/g, "-");
}
function toLatexAtom(s) {
    let out = s
        .replace(/∥/g, "\\parallel")
        .replace(/⊥/g, "\\perp")
        .replace(/°/g, "^\\circ")
        .replace(/−/g, "-")
        .replace(/×/g, "\\times ")
        .replace(/·/g, "\\cdot ")
        .replace(/≈/g, "\\approx ")
        .replace(/≫/g, "\\gg ")
        .replace(/≪/g, "\\ll ")
        .replace(/↔/g, "\\leftrightarrow ")
        .replace(/→/g, "\\to ")
        .replace(/≤/g, "\\le ")
        .replace(/≥/g, "\\ge ")
        .replace(/±/g, "\\pm ")
        .replace(/½/g, "\\tfrac{1}{2}");
    out = out.replace(/[αβγδεζηθλμµνξπρστυφχψωΓΔΛΦΨΩ]/g, ch => {
        const g = GREEK_MAP[ch];
        return g ? `${g} ` : ch;
    });
    return out;
}

// Ordered automatic math rules (longest / most specific first)
const AUTO_RULES = [
    // 0. Preserve literal hardware SKUs (e.g. LNF-LNC4_8C) as plain text via null return
    {
        re: /\bLNF-LNC\d+_\d+[A-Z]?\b/g,
        fn: () => null
    },
    // 1. Multi-term physics equations across modalities & 6 scenes
    {
        re: /Δ\(B\)\s*=\s*Δ₀√\(1\s*[−-]\s*B²\/B²_\{c,∥\}\)/g,
        fn: () => "\\Delta(B) = \\Delta_0\\sqrt{1 - B^2/B_{c,\\parallel}^2}"
    },
    {
        re: /V_Z\s*>\s*√\([μµ]²\s*\+\s*Δ\(B\)²\)/g,
        fn: () => "V_Z > \\sqrt{\\mu^2 + \\Delta(B)^2}"
    },
    {
        re: /V_Z\s*=\s*½\s*g\*\s*[μµ]_B\s*B_∥/g,
        fn: () => "V_Z = \\tfrac{1}{2}g^*\\mu_B B_\\parallel"
    },
    {
        re: /U_DC\(π\/4\)\s*=\s*\(1\/√2\)\[\[1,\s*i\],\s*\[i,\s*1\]\]/g,
        fn: () => "U_{\\mathrm{DC}}(\\pi/4) = \\tfrac{1}{\\sqrt{2}}\\left(\\begin{smallmatrix}1 & i \\\\ i & 1\\end{smallmatrix}\\right)"
    },
    {
        re: /P₂,₀\s*=\s*P₀,₂\s*=\s*\(\(1\+V\)\/4\)sin²φ/g,
        fn: () => "P_{2,0} = P_{0,2} = \\tfrac{1+V}{4}\\sin^2\\phi"
    },
    {
        re: /\|⟨σ⟩\|\s*=\s*√\(1\s*[−-]\s*C²\)/g,
        fn: () => "|\\langle\\boldsymbol{\\sigma}\\rangle| = \\sqrt{1 - C^2}"
    },
    {
        re: /\|↓↓⟩\s*→\s*\|\+⟩\|\+⟩/g,
        fn: () => "|{\\downarrow\\downarrow}\\rangle \\to |+\\rangle|+\\rangle"
    },
    {
        re: /\|11⟩\s*↔\s*\|02⟩/g,
        fn: () => "|11\\rangle \\leftrightarrow |02\\rangle"
    },
    {
        re: /Δk\s*=\s*[−-]2kŷ/g,
        fn: () => "\\Delta k = -2k\\hat{y}"
    },
    {
        re: /∂([A-Za-z]+)_(⊥|∥|[a-zA-Z0-9]+)\/∂([xyz])/g,
        fn: m => `\\partial ${m[1]}_{${toLatexAtom(m[2]).trim()}}/\\partial ${m[3]}`
    },
    {
        re: /ω_01\^\(1\)\s*[−-]\s*ω_01\^\(2\)\s*≈\s*α_2/g,
        fn: () => "\\omega_{01}^{(1)} - \\omega_{01}^{(2)} \\approx \\alpha_2"
    },
    {
        re: /g_eff\(t\)/g,
        fn: () => "g_{\\mathrm{eff}}(t)"
    },
    {
        re: /±χ/g,
        fn: () => "\\pm\\chi"
    },
    {
        re: /\|P\|\s*=\s*\|\(ε₂\*\s*×\s*ε₁\)·B̂₀\|\s*=\s*1/g,
        fn: () => "|P| = |(\\boldsymbol{\\varepsilon}_2^* \\times \\boldsymbol{\\varepsilon}_1)\\cdot\\hat{B}_0| = 1"
    },
    {
        re: /R_b\s*=\s*\(C₆\/ℏΩ\)¹\/⁶/g,
        fn: () => "R_b = (C_6/\\hbar\\Omega)^{1/6}"
    },
    {
        re: /V\(Δτ\)\s*=\s*V_max\s*exp\([−-]Δτ²\s*\/\s*4σ_t²\)/g,
        fn: () => "V(\\Delta\\tau) = V_{\\max}\\exp(-\\Delta\\tau^2/4\\sigma_t^2)"
    },
    {
        re: /B₀\s*∥\s*ŷ/g,
        fn: () => "B_0 \\parallel \\hat{y}"
    },
    {
        re: /B̂₀\s*=\s*ŷ/g,
        fn: () => "\\hat{B}_0 = \\hat{y}"
    },
    {
        re: /Φ₀\s*=\s*h\/2e/g,
        fn: () => "\\Phi_0 = h/2e"
    },
    {
        re: /dn_eff\/dT/g,
        fn: () => "\\mathrm{d}n_{\\mathrm{eff}}/\\mathrm{d}T"
    },
    {
        re: /η\(1[−-]η\)P₁,₁/g,
        fn: () => "\\eta(1-\\eta)P_{1,1}"
    },
    {
        re: /exp\([−-]L\/ξ_M\)/g,
        fn: () => "\\exp(-L/\\xi_M)"
    },
    {
        re: /2πΦ\/Φ₀/g,
        fn: () => "2\\pi\\Phi/\\Phi_0"
    },
    {
        re: /∝\s*T⁴/g,
        fn: () => "\\propto T^4"
    },
    {
        re: /sin²φ/g,
        fn: () => "\\sin^2\\phi"
    },
    {
        re: /cos²φ/g,
        fn: () => "\\cos^2\\phi"
    },
    {
        re: /P\(\|([^⟩]+)\⟩\)/g,
        fn: m => `P(|${decodeKetBody(m[1])}\\rangle)`
    },
    {
        re: /\|ψ₀\(x\)\|²/g,
        fn: () => "|\\psi_0(x)|^2"
    },
    {
        re: /\|ΔS₁₁\|/g,
        fn: () => "|\\Delta S_{11}|"
    },
    {
        re: /\|([uv])₀\|²/g,
        fn: m => `|${m[1]}_0|^2`
    },
    {
        re: /⟨σ_([xyz])⟩/g,
        fn: m => `\\langle\\sigma_${m[1]}\\rangle`
    },
    {
        re: /⟨([A-Za-zσ]+)⟩/g,
        fn: m => `\\langle ${toLatexAtom(m[1]).trim()}\\rangle`
    },
    {
        re: /\|([0-9A-Za-z,+\-↑↓]{1,5})⟩/g,
        fn: m => `|${decodeKetBody(m[1])}\\rangle`
    },
    // 2. QECC code notation [[n,k,d]]
    {
        re: /\[\[(\d+,\s*\d+,\s*\d+)\]\]/g,
        fn: m => `[[${m[1]}]]`
    },
    // 3. Compound ratios & parenthesized physics functions
    {
        re: /([αωΔ])\s*\/\s*2π/g,
        fn: m => `${GREEK_MAP[m[1]]}/2\\pi`
    },
    {
        re: /ω_([rz])\s*\/\s*2π/g,
        fn: m => `\\omega_${m[1]}/2\\pi`
    },
    {
        re: /ΔE_Z\s*\/\s*h/g,
        fn: () => "\\Delta E_Z/h"
    },
    {
        re: /V_vdW\s*\/\s*Ω/g,
        fn: () => "V_{\\mathrm{vdW}}/\\Omega"
    },
    {
        re: /J\(ΔV_B\)/g,
        fn: () => "J(\\Delta V_B)"
    },
    {
        re: /J\/ΔE_Z/g,
        fn: () => "J/\\Delta E_Z"
    },
    {
        re: /C₆\(n\)/g,
        fn: () => "C_6(n)"
    },
    {
        re: /V\(Δτ\)/g,
        fn: () => "V(\\Delta\\tau)"
    },
    {
        re: /P\(φ\)/g,
        fn: () => "P(\\phi)"
    },
    {
        re: /Δ\(B\)/g,
        fn: () => "\\Delta(B)"
    },
    {
        re: /λ\/([24])/g,
        fn: m => `\\lambda/${m[1]}`
    },
    {
        re: /σ⁺\/σ⁻/g,
        fn: () => "\\sigma^+/\\sigma^-"
    },
    {
        re: /σ([⁺⁻])/g,
        fn: m => `\\sigma^{${decodeSup(m[1])}}`
    },
    {
        re: /T₁\s*≫\s*T₂/g,
        fn: () => "T_1 \\gg T_2"
    },
    {
        re: /k_B\s*T_e/g,
        fn: () => "k_B T_e"
    },
    {
        re: /mW\/π/g,
        fn: () => "\\mathrm{mW}/\\pi"
    },
    {
        re: /1\/r⁶/g,
        fn: () => "1/r^6"
    },
    // 4. Chemical formulas, semiconductor alloys & isotopes (no trailing ASCII \b!)
    {
        re: /In_\{0\.845\}Al_\{0\.155\}As/g,
        fn: () => "\\mathrm{In}_{0.845}\\mathrm{Al}_{0.155}\\mathrm{As}"
    },
    {
        re: /In_\{0\.88\}Al_\{0\.12\}As/g,
        fn: () => "\\mathrm{In}_{0.88}\\mathrm{Al}_{0.12}\\mathrm{As}"
    },
    {
        re: /²⁸Si\/Si₀\.₇Ge₀\.₃/g,
        fn: () => "{}^{28}\\mathrm{Si}/\\mathrm{Si}_{0.7}\\mathrm{Ge}_{0.3}"
    },
    {
        re: /²⁸Si\/SiGe/g,
        fn: () => "{}^{28}\\mathrm{Si}/\\mathrm{SiGe}"
    },
    {
        re: /Si₀\.₇Ge₀\.₃/g,
        fn: () => "\\mathrm{Si}_{0.7}\\mathrm{Ge}_{0.3}"
    },
    {
        re: /³He\/⁴He/g,
        fn: () => "{}^{3}\\mathrm{He}/{}^{4}\\mathrm{He}"
    },
    {
        re: /([⁰¹²³⁴⁵⁶⁷⁸⁹]+)([A-Z][a-z]?)([⁺⁻]?)/g,
        fn: m => `{}^{${decodeSup(m[1])}}\\mathrm{${m[2]}}${m[3] ? `^{${decodeSup(m[3])}}` : ""}`
    },
    {
        re: /Si₃N₄/g,
        fn: () => "\\mathrm{Si}_3\\mathrm{N}_4"
    },
    {
        re: /Al₂O₃/g,
        fn: () => "\\mathrm{Al}_2\\mathrm{O}_3"
    },
    {
        re: /Bi₂Te₃/g,
        fn: () => "\\mathrm{Bi}_2\\mathrm{Te}_3"
    },
    {
        re: /TeO₂/g,
        fn: () => "\\mathrm{TeO}_2"
    },
    {
        re: /SiO₂/g,
        fn: () => "\\mathrm{SiO}_2"
    },
    {
        re: /Yb⁺/g,
        fn: () => "\\mathrm{Yb}^+"
    },
    {
        re: /(AlO|HfO)(?:_x|ₓ)/g,
        fn: m => `\\mathrm{${m[1]}}_x`
    },
    {
        re: /\b(n|[1-9]\d?)([SPDF])([₁₃₅₇₉])\/([₂])/g,
        fn: m => `${m[1]}${m[2]}_{${decodeSub(m[3])}/${decodeSub(m[4])}}`
    },
    {
        re: /²([SPDF])([₁₃₅₇₉])\/([₂])/g,
        fn: m => `^{2}${m[1]}_{${decodeSub(m[2])}/${decodeSub(m[3])}}`
    },
    {
        re: /\bn⁺⁺/g,
        fn: () => "n^{++}"
    },
    // 5. Scientific notation powers & inverse units (10⁻¹¹, 1.94×10⁻⁵ K⁻¹, µm²)
    {
        re: /(\d+(?:\.\d+)?)\s*×\s*10([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)\s*K⁻¹/g,
        fn: m => `${m[1]}\\times 10^{${decodeSup(m[2])}}\\text{ K}^{-1}`
    },
    {
        re: /10([⁻⁺]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,
        fn: m => `10^{${decodeSup(m[1])}}`
    },
    {
        re: /K⁻¹/g,
        fn: () => "\\mathrm{K}^{-1}"
    },
    {
        re: /µm²/g,
        fn: () => "\\mu\\mathrm{m}^2"
    },
    // 6. Explicit braced sub/superscripts & C_M^end
    {
        re: /C_M\^end\b/g,
        fn: () => "C_M^{\\mathrm{end}}"
    },
    {
        re: /([A-Za-zΔΦΨΩα-ω])([²³]?)\_\{([^}]+)\}/g,
        fn: m => {
            const base = GREEK_MAP[m[1]] || m[1];
            const sup = m[2] ? `^{${decodeSup(m[2])}}` : "";
            return `${base}${sup}_{${toLatexAtom(m[3])}}`;
        }
    },
    // 7. Compound underscore variables
    {
        re: /\bT₂,MM\*/g,
        fn: () => "T_{2,\\mathrm{MM}}^*"
    },
    {
        re: /\bB_c,∥/g,
        fn: () => "B_{c,\\parallel}"
    },
    {
        re: /η_180°/g,
        fn: () => "\\eta_{180^\\circ}"
    },
    {
        re: /(Δ[A-Za-zθ])_([A-Za-z0-9∥⊥π]+)/g,
        fn: m => {
            const head = toLatexAtom(m[1]).trim();
            const sub = toLatexAtom(m[2]).trim();
            return `${head}_{${sub.length > 1 && /^[A-Za-z]+$/.test(sub) ? `\\mathrm{${sub}}` : sub}}`;
        }
    },
    {
        re: /([A-Za-zαβγδεζηθλμµνξπρστυφχψωΔΛΦΨΩ])_([A-Za-z0-9∥⊥π*]+)/g,
        fn: m => {
            const base = GREEK_MAP[m[1]] || m[1];
            const rawSub = m[2];
            const sub = toLatexAtom(rawSub).trim();
            const fmtSub = rawSub.length >= 2 && /^[a-zA-Z]+$/.test(rawSub) && !/^[A-Z]{2}$/.test(rawSub)
                ? `\\mathrm{${rawSub}}`
                : sub;
            return `${base}_{${fmtSub}}`;
        }
    },
    // 8. Unicode-subscripted physics & waveguide/optical symbols (TE₁₀, TE₀, BS₁, f₀, γ₁, T₂*, P₁,₁, etc.)
    {
        re: /(TE|TM|BS|v[PB]|[A-Za-zγΔΦΨ])([₀₁₂₃₄₅₆₇₈₉]+(?:,[₀₁₂₃₄₅₆₇₈₉]+)?)(\*?)/g,
        fn: m => {
            const head = m[1].length > 1 ? `\\mathrm{${m[1]}}` : (GREEK_MAP[m[1]] || m[1]);
            const sub = decodeSub(m[2]);
            const star = m[3] ? "^*" : "";
            return `${head}_{${sub}}${star}`;
        }
    },
    // 9. Special symbols, hats, powers & standalone Greek
    {
        re: /χ⁽²⁾/g,
        fn: () => "\\chi^{(2)}"
    },
    {
        re: /n̄/g,
        fn: () => "\\bar{n}"
    },
    {
        re: /([xyz])̂/g,
        fn: m => `\\hat{${m[1]}}`
    },
    {
        re: /ŷ/g,
        fn: () => "\\hat{y}"
    },
    {
        re: /ẑ/g,
        fn: () => "\\hat{z}"
    },
    {
        re: /([A-Za-zη])([⁻]?[⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,
        fn: m => `${GREEK_MAP[m[1]] || m[1]}^{${decodeSup(m[2])}}`
    },
    {
        re: /\b([gm])\*(?![A-Za-z0-9])/g,
        fn: m => `${m[1]}^*`
    },
    {
        re: /Δ([τTkfB])/g,
        fn: m => `\\Delta ${GREEK_MAP[m[1]] || m[1]}`
    },
    {
        re: /(\d+(?:\.\d+)?)([πφ])(?![A-Za-z0-9])/g,
        fn: m => `${m[1]}${GREEK_MAP[m[2]]}`
    },
    {
        re: /±([XYZ])\b/g,
        fn: m => `\\pm ${m[1]}`
    },
    {
        re: /(?<![A-Za-z0-9])([αβγδεζηθλξπρσφψωΓΔΛΦΨ])(?![A-Za-z0-9])/g,
        fn: m => GREEK_MAP[m[1]]
    },
    {
        re: /(?<![A-Za-z0-9])([μµ])(?![A-Za-z0-9msKeVW])/g,
        fn: () => "\\mu"
    },
    {
        re: /(?<![0-9kM]\s)(?<![A-Za-z0-9])Ω(?![A-Za-z0-9])/g,
        fn: () => "\\Omega"
    }
];

function renderPlainAutoSegment(segment) {
    let out = "";
    let pos = 0;
    const len = segment.length;

    while (pos < len) {
        let bestIdx = -1;
        let bestEnd = -1;
        let bestLatex = undefined;

        for (let r = 0; r < AUTO_RULES.length; r++) {
            const rule = AUTO_RULES[r];
            rule.re.lastIndex = pos;
            const m = rule.re.exec(segment);
            if (!m) continue;
            const start = m.index;
            const end = start + m[0].length;
            if (
                bestIdx === -1 ||
                start < bestIdx ||
                (start === bestIdx && end > bestEnd)
            ) {
                bestIdx = start;
                bestEnd = end;
                bestLatex = rule.fn(m);
            }
        }

        if (bestIdx === -1) {
            out += escapeHtml(segment.slice(pos));
            break;
        }
        if (bestIdx > pos) {
            out += escapeHtml(segment.slice(pos, bestIdx));
        }
        if (bestLatex === null) {
            out += escapeHtml(segment.slice(bestIdx, bestEnd));
        } else {
            out += renderTex(bestLatex, false);
        }
        pos = bestEnd;
    }

    return out;
}

/**
 * Render rich text containing explicit inline `$...$` LaTeX AND/OR raw physics
 * tokens into safe HTML with inline KaTeX. Results are cached for O(1) 60 FPS reuse.
 */
export function renderMathText(input) {
    if (input === null || input === undefined) return "";
    const str = String(input);
    if (!str) return "";
    if (_richCache.has(str)) return _richCache.get(str);

    let html = "";
    let cursor = 0;
    const inlineRe = /\$([^$\n]+?)\$/g;
    let m;

    while ((m = inlineRe.exec(str)) !== null) {
        if (m.index > cursor) {
            html += renderPlainAutoSegment(str.slice(cursor, m.index));
        }
        html += renderTex(m[1], false);
        cursor = m.index + m[0].length;
    }
    if (cursor < str.length) {
        html += renderPlainAutoSegment(str.slice(cursor));
    }

    if (_richCache.size >= MAX_CACHE) _richCache.clear();
    _richCache.set(str, html);
    return html;
}

/**
 * Convert rich text with `$...$` delimiters into clean plain Unicode text
 * for native HTML `title` / `aria-label` attributes.
 */
export function toPlainMathText(input) {
    if (input === null || input === undefined) return "";
    return String(input).replace(/\$([^$\n]+?)\$/g, (_, expr) =>
        expr
            .replace(/\\mathrm\{([^}]+)\}/g, "$1")
            .replace(/\\text\{([^}]+)\}/g, "$1")
            .replace(/\\tfrac\{1\}\{2\}/g, "1/2")
            .replace(/\\sqrt\{([^}]+)\}/g, "√($1)")
            .replace(/\\parallel/g, "∥")
            .replace(/\\perp/g, "⊥")
            .replace(/\\leftrightarrow/g, "↔")
            .replace(/\\to/g, "→")
            .replace(/\\approx/g, "≈")
            .replace(/\\gg/g, "≫")
            .replace(/\\ll/g, "≪")
            .replace(/\\cdot/g, "·")
            .replace(/\\times/g, "×")
            .replace(/\\pm/g, "±")
            .replace(/\\langle/g, "⟨")
            .replace(/\\rangle/g, "⟩")
            .replace(/\\bar\{n\}/g, "n̄")
            .replace(/\\hat\{y\}/g, "ŷ")
            .replace(/\\Delta/g, "Δ")
            .replace(/\\Lambda/g, "Λ")
            .replace(/\\Phi/g, "Φ")
            .replace(/\\Psi/g, "Ψ")
            .replace(/\\Omega/g, "Ω")
            .replace(/\\alpha/g, "α")
            .replace(/\\gamma/g, "γ")
            .replace(/\\eta/g, "η")
            .replace(/\\theta/g, "θ")
            .replace(/\\lambda/g, "λ")
            .replace(/\\mu/g, "μ")
            .replace(/\\xi/g, "ξ")
            .replace(/\\pi/g, "π")
            .replace(/\\sigma/g, "σ")
            .replace(/\\tau/g, "τ")
            .replace(/\\phi/g, "φ")
            .replace(/\\psi/g, "ψ")
            .replace(/\\omega/g, "ω")
            .replace(/[{}]/g, "")
    );
}
