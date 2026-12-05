// ============================================================================
// VIRTUAL LAB HUD, INTERACTIVE HARDWARE ANATOMY INSPECTOR, KATEX TELEMETRY
// & SIDE-BY-SIDE COMPARISON MODAL
// ============================================================================

import { MODALITIES } from "../data/modalities.js";
import { renderPlayerLogoBadge } from "./player-logos.js";
import { escapeHtml, renderTex, renderMathText, toPlainMathText } from "./math-render.js";

function sliderPercent(val, min, max) {
    const span = max - min;
    if (!Number.isFinite(span) || span <= 0) return 0;
    return Math.max(0, Math.min(100, ((val - min) / span) * 100));
}

const REF_PDF_ICON = `<svg class="ref-icon-lab" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.75 1.75h5.5L12.5 5v9.25H3.75z"/><path d="M9.25 1.75V5h3.25"/><path d="M5.75 8.75h4.5M5.75 11.25h3"/></svg>`;
const REF_EXT_ICON = `<svg class="ref-icon-lab" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9.5 2.5h4v4"/><path d="M7.5 8.5l6-6"/><path d="M12.5 9.25v3.25a1 1 0 0 1-1 1h-8a1 1 0 0 1-1-1v-8a1 1 0 0 1 1-1h3.25"/></svg>`;
const REF_SEARCH_ICON = `<svg class="ref-icon-lab" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="7" cy="7" r="4.25"/><path d="M10.25 10.25L13.5 13.5"/></svg>`;

function renderRefToken(href, iconSvg, label, titleAttr) {
    return `<span class="ref-token-lab">[<a href="${escapeHtml(href)}" target="_blank" rel="noopener noreferrer" title="${escapeHtml(titleAttr)}" class="ref-link-lab">${iconSvg}<span class="ref-link-text-lab">${escapeHtml(label)}</span></a>]</span>`;
}

function renderReferenceItem(r, idx) {
    const tokens = [];
    if (r.arxiv) {
        tokens.push(renderRefToken(`https://arxiv.org/pdf/${r.arxiv}`, REF_PDF_ICON, "PDF", `Open arXiv:${r.arxiv} PDF`));
        tokens.push(renderRefToken(`https://arxiv.org/abs/${r.arxiv}`, REF_EXT_ICON, `arXiv:${r.arxiv}`, `View arXiv:${r.arxiv} abstract`));
        if (r.url) {
            tokens.push(renderRefToken(r.url, REF_EXT_ICON, "DOI", r.doi ? `Published DOI: ${r.doi}` : "Published journal record"));
        }
    } else if (r.pdfUrl) {
        tokens.push(renderRefToken(r.pdfUrl, REF_PDF_ICON, "PDF", r.pdfSource || "Open-access public PDF"));
        if (r.url) {
            tokens.push(renderRefToken(r.url, REF_EXT_ICON, r.doi ? `DOI:${r.doi}` : "DOI", "Published journal record"));
        }
    } else {
        if (r.url) {
            tokens.push(renderRefToken(r.url, REF_EXT_ICON, r.doi ? `DOI:${r.doi}` : "DOI", "Published journal record (no public PDF)"));
        }
        const scholarQuery = encodeURIComponent(`${r.title || ""} ${r.year || ""}`.trim());
        tokens.push(renderRefToken(`https://scholar.google.com/scholar?q=${scholarQuery}`, REF_SEARCH_ICON, "Scholar", "Search full text on Google Scholar"));
    }

    const citationHtml = r.authors && r.journal
        ? `${escapeHtml(r.authors)}, &ldquo;${renderMathText(r.title)},&rdquo; <em class="ref-journal-lab">${escapeHtml(r.journal)}</em>${r.details ? `, ${escapeHtml(r.details)}` : ""}${r.year ? `, ${escapeHtml(r.year)}` : ""}.`
        : `${renderMathText(r.title || "")}.`;

    return `
        <li class="ref-item-lab">
            <span class="ref-num-lab">[${idx + 1}]</span>
            <div class="ref-body-lab">${citationHtml} <span class="ref-links-lab">${tokens.join(" ")}</span></div>
        </li>
    `;
}

export function renderModalityTabs(containerEl, activeId, onSelect) {
    containerEl.innerHTML = "";
    MODALITIES.forEach((mod, idx) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.dataset.modality = mod.id;
        btn.className = mod.id === activeId ? "mod-tab-btn active" : "mod-tab-btn";
        btn.innerHTML = `
            <span class="mod-dot"></span>
            <span>${escapeHtml(mod.name)}</span>
            <span class="mod-tab-key">${idx + 1}</span>
        `;
        btn.addEventListener("click", () => onSelect(mod.id));
        containerEl.appendChild(btn);
    });
}

export function renderSidebarInspector(
    sidebarEl,
    triggerBtnEl,
    mod,
    paramValues,
    anatomyParts,
    onParamChange,
    onPartPick
) {
    if (triggerBtnEl) {
        const labelSpan = triggerBtnEl.querySelector(".pulse-btn-label");
        if (labelSpan) labelSpan.innerHTML = renderMathText(mod.actionLabel);
    }

    const scaleBadgeEl = document.getElementById("scaleNoteBadge");
    if (scaleBadgeEl && mod.scaleNote) {
        scaleBadgeEl.innerHTML = renderMathText(mod.scaleNote);
    }

    const playersHtml = mod.players.map(p =>
        renderPlayerLogoBadge(p, { asLink: true })
    ).join("");

    const formatCtrlValue = (ctrl, val) =>
        ctrl && typeof ctrl.formatValue === "function"
            ? String(ctrl.formatValue(val))
            : `${val}${ctrl?.unit ?? ""}`;

    const ctrlById = new Map(mod.controls.map(c => [c.id, c]));

    const controlsHtml = mod.controls.map(ctrl => {
        const curVal = paramValues[ctrl.id] ?? ctrl.default;
        const formatted = formatCtrlValue(ctrl, curVal);
        return `
            <label class="control-field">
                <div class="control-label-row">
                    <span class="control-label-text math-inline">${renderMathText(ctrl.label)}</span>
                    <span id="ctrlVal-${ctrl.id}" class="control-value math-inline">${renderMathText(formatted)}</span>
                </div>
                <input
                    type="range"
                    data-ctrl-id="${ctrl.id}"
                    data-ctrl-unit="${escapeHtml(ctrl.unit)}"
                    min="${ctrl.min}"
                    max="${ctrl.max}"
                    step="${ctrl.step}"
                    value="${curVal}"
                    class="lab-slider"
                >
            </label>
        `;
    }).join("");

    const partsPillsHtml = (anatomyParts || []).map(p => `
        <button
            type="button"
            data-anatomy-id="${escapeHtml(p.id)}"
            title="${escapeHtml(toPlainMathText(p.name))}"
            class="anatomy-pill chip-lab"
        >
            <span class="anatomy-pill-num">${p.num}</span>
            <span class="anatomy-pill-name math-inline">${renderMathText(p.name)}</span>
        </button>
    `).join("");

    const refsHtml = mod.refs.map((r, idx) => renderReferenceItem(r, idx)).join("");

    sidebarEl.innerHTML = `
        <div class="sidebar-stack fade-slide-in">
            <!-- Header & Notable Players -->
            <div>
                <div class="sidebar-title-row">
                    <span class="mod-dot-md mod-dot-glow"></span>
                    <h2 class="sidebar-heading">${escapeHtml(mod.name)}</h2>
                </div>
                <p class="sidebar-subtitle math-inline">${renderMathText(mod.subtitle)}</p>
                <div class="player-logo-bar">${playersHtml}</div>
            </div>

            <!-- Interactive Hardware Anatomy Explorer -->
            <div class="panel-card-lab sidebar-card sidebar-card-accent">
                <div class="card-header-row">
                    <span class="card-kicker">Hardware Anatomy (${anatomyParts.length} Parts)</span>
                    <span class="card-meta">Click 3D Part or Pin</span>
                </div>
                <div id="selectedPartCard" class="selected-part-card is-hidden"></div>
                <div class="anatomy-list-lab">
                    ${partsPillsHtml}
                </div>
            </div>

            <!-- Physics Controls -->
            <div class="panel-card-lab sidebar-card sidebar-card-controls">
                <div class="card-header-row">
                    <span class="card-kicker">Physics Controls</span>
                    <span class="card-meta">Real-Time Solver</span>
                </div>
                ${controlsHtml}
            </div>

            <!-- Live Quantum Physics Engine & Governing Hamiltonian -->
            <div class="panel-card-lab sidebar-card">
                <div class="card-header-row">
                    <span class="card-kicker">Governing Physics</span>
                    <span class="card-meta math-inline">${renderMathText(mod.solverBadge || "Live Solver")}</span>
                </div>
                <p class="solver-caption-lab math-inline">${renderMathText(mod.solverCaption)}</p>
                <div class="lab-equation-box">
                    ${renderTex(mod.hamiltonianTex)}
                </div>
                <div id="livePhysicsTelemetry" class="telemetry-grid math-inline-tight">
                    <div class="telemetry-cell">
                        <span class="telemetry-label">—</span>
                        <strong class="telemetry-value">...</strong>
                    </div>
                    <div class="telemetry-cell">
                        <span class="telemetry-label">—</span>
                        <strong class="telemetry-value">...</strong>
                    </div>
                    <div class="telemetry-cell">
                        <span class="telemetry-label">—</span>
                        <strong class="telemetry-value">...</strong>
                    </div>
                </div>
            </div>

            <!-- Benchmark Specs Grid -->
            <div class="specs-grid math-inline">
                <div class="panel-card-lab spec-cell">
                    <span class="spec-label">Environment</span>
                    <strong class="spec-value">${renderMathText(mod.specs.temp)}</strong>
                </div>
                <div class="panel-card-lab spec-cell">
                    <span class="spec-label">Coherence (${renderTex("T_2")})</span>
                    <strong class="spec-value">${renderMathText(mod.specs.t2)}</strong>
                </div>
                <div class="panel-card-lab spec-cell">
                    <span class="spec-label">2Q Gate Speed</span>
                    <strong class="spec-value">${renderMathText(mod.specs.gateTime)}</strong>
                </div>
                <div class="panel-card-lab spec-cell">
                    <span class="spec-label">2Q Gate Fidelity</span>
                    <strong class="spec-value">${renderMathText(mod.specs.fidelity2Q)}</strong>
                </div>
            </div>

            <!-- How It Works / Advantage / Challenge / QECC -->
            <div class="panel-card-lab sidebar-card sidebar-card-prose math-inline">
                <div class="prose-section">
                    <span class="card-kicker prose-kicker">How It Works</span>
                    <p class="prose-body">${renderMathText(mod.howItWorks)}</p>
                </div>
                <div class="prose-section prose-section-divided">
                    <span class="card-kicker prose-kicker prose-kicker-advantage">Main Advantage</span>
                    <p class="prose-body">${renderMathText(mod.advantage)}</p>
                </div>
                <div class="prose-section prose-section-divided">
                    <span class="card-kicker prose-kicker prose-kicker-challenge">Main Challenge</span>
                    <p class="prose-body">${renderMathText(mod.challenge)}</p>
                </div>
                <div class="prose-section prose-section-divided">
                    <span class="card-kicker prose-kicker prose-kicker-qecc">Hardware-Tailored QECC</span>
                    <p class="prose-body">${renderMathText(mod.qeccStrategy)}</p>
                </div>
            </div>

            <!-- References -->
            <div class="panel-card-lab sidebar-card sidebar-card-refs math-inline">
                <div class="card-header-row">
                    <span class="card-kicker">References</span>
                    <span class="card-meta">${mod.refs.length} DOIs</span>
                </div>
                <ol class="ref-list-lab">${refsHtml}</ol>
            </div>

            <footer class="sidebar-footer-lab">
                <p>Keys: [1–6] Switch &bull; [Space] Pulse &bull; [R] Reset</p>
                <div class="sidebar-footer-divider"></div>
                <p>&copy; 2026 Inside the QPU by <a href="https://moefqy.com" target="_blank" rel="noopener noreferrer" class="sidebar-footer-link">moefqy.com</a>. All rights reserved.</p>
            </footer>
        </div>
    `;

    sidebarEl.querySelectorAll("input[data-ctrl-id]").forEach(input => {
        const syncTrackFill = () => {
            const min = parseFloat(input.min);
            const max = parseFloat(input.max);
            const val = parseFloat(input.value);
            input.style.setProperty("--slider-pct", `${sliderPercent(val, min, max).toFixed(2)}%`);
        };
        syncTrackFill();
        input.addEventListener("input", e => {
            const id = input.dataset.ctrlId;
            const unit = input.dataset.ctrlUnit || "";
            const numVal = parseFloat(e.target.value);
            syncTrackFill();
            const ctrl = ctrlById.get(id);
            const valLabel = document.getElementById(`ctrlVal-${id}`);
            if (valLabel) valLabel.innerHTML = renderMathText(ctrl ? formatCtrlValue(ctrl, numVal) : `${numVal}${unit}`);
            onParamChange(id, numVal);
        });
    });

    sidebarEl.querySelectorAll("button[data-anatomy-id]").forEach(btn => {
        btn.addEventListener("click", () => {
            if (onPartPick) onPartPick(btn.dataset.anatomyId);
        });
    });
}

export function renderSelectedPartCard(part, mod, onResetView) {
    const cardEl = document.getElementById("selectedPartCard");
    if (!cardEl) return;

    document.querySelectorAll("button[data-anatomy-id]").forEach(btn => {
        const active = part && btn.dataset.anatomyId === part.id;
        btn.classList.toggle("anatomy-active", Boolean(active));
    });

    if (!part) {
        cardEl.classList.add("is-hidden");
        cardEl.innerHTML = "";
        return;
    }

    cardEl.classList.remove("is-hidden");
    cardEl.innerHTML = `
        <div class="selected-part-head math-inline">
            <div>
                <div class="selected-part-title-row">
                    <span class="selected-part-badge">#${part.num}</span>
                    <strong class="selected-part-name">${renderMathText(part.name)}</strong>
                </div>
                <span class="selected-part-stage">${renderMathText(part.stage)}</span>
            </div>
            <button id="clearPartSelectionBtn" type="button" class="chip-lab selected-part-clear">Full View</button>
        </div>
        <div class="selected-part-body math-inline">
            <p class="selected-part-copy"><strong>Physical Appearance:</strong> ${renderMathText(part.realWorldLook)}</p>
            <p class="selected-part-copy"><strong class="accent-label">Physics Role:</strong> ${renderMathText(part.physics)}</p>
        </div>
    `;

    const clearBtn = document.getElementById("clearPartSelectionBtn");
    if (clearBtn && onResetView) {
        clearBtn.addEventListener("click", onResetView);
    }
}

export function updateLiveTelemetry(items) {
    const host = document.getElementById("livePhysicsTelemetry");
    if (!host || !Array.isArray(items)) return;

    const cells = host.children;
    for (let i = 0; i < items.length && i < cells.length; i++) {
        const item = items[i];
        const cell = cells[i];
        const lbl = cell.querySelector(".telemetry-label");
        const val = cell.querySelector(".telemetry-value");
        if (lbl && lbl.dataset.raw !== item.label) {
            lbl.dataset.raw = item.label;
            lbl.innerHTML = renderMathText(item.label);
        }
        if (val) {
            if (val.dataset.raw !== item.value) {
                val.dataset.raw = item.value;
                val.innerHTML = renderMathText(item.value);
            }
            val.classList.toggle("is-warn", Boolean(item.warn));
        }
    }
}

export function renderCompareTable(tbodyEl, onJumpToModality) {
    tbodyEl.innerHTML = "";
    MODALITIES.forEach(mod => {
        const tr = document.createElement("tr");
        tr.dataset.modality = mod.id;
        tr.className = "compare-row";
        tr.title = `Click to inspect ${mod.name} in 3D`;
        const playersList = mod.players.map(p =>
            renderPlayerLogoBadge(p, { asLink: false, compact: true })
        ).join("");
        tr.innerHTML = `
            <td class="compare-cell compare-cell-first math-inline">
                <div class="compare-type-row">
                    <span class="mod-dot-md"></span>
                    <strong class="compare-type-name">${escapeHtml(mod.name)}</strong>
                </div>
                <div class="compare-meta-lab">
                    <span>${renderMathText(mod.specs.gateTime)}</span>
                    <span>${renderMathText(mod.specs.fidelity2Q)}</span>
                </div>
            </td>
            <td class="compare-cell math-inline">${renderMathText(mod.howItWorks)}</td>
            <td class="compare-cell math-inline">${renderMathText(mod.advantage)}</td>
            <td class="compare-cell math-inline">${renderMathText(mod.challenge)}</td>
            <td class="compare-cell math-inline">${renderMathText(mod.qeccStrategy)}</td>
            <td class="compare-cell compare-cell-players">
                <div class="compare-players-lab">${playersList}</div>
            </td>
        `;
        tr.addEventListener("click", () => onJumpToModality(mod.id));
        tbodyEl.appendChild(tr);
    });
}
