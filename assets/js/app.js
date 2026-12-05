// ============================================================================
// APP.JS — INSIDE THE QPU (3D QUANTUM HARDWARE ATLAS) ENTRY POINT
// ============================================================================

import { MODALITIES, getModalityById } from "./data/modalities.js";
import { VirtualLabManager } from "./lab/scene-manager.js";
import { buildSuperconductingScene } from "./lab/scenes/superconducting.js";
import { buildTrappedIonsScene } from "./lab/scenes/trapped-ions.js";
import { buildNeutralAtomsScene } from "./lab/scenes/neutral-atoms.js";
import { buildPhotonicScene } from "./lab/scenes/photonic.js";
import { buildSiliconSpinScene } from "./lab/scenes/silicon-spin.js";
import { buildTopologicalScene } from "./lab/scenes/topological.js";
import {
    renderModalityTabs,
    renderSidebarInspector,
    renderSelectedPartCard,
    updateLiveTelemetry,
    renderCompareTable
} from "./ui/hud.js";
import { renderMathText } from "./ui/math-render.js";

const SCENE_BUILDERS = {
    "superconducting": buildSuperconductingScene,
    "trapped-ions": buildTrappedIonsScene,
    "neutral-atoms": buildNeutralAtomsScene,
    "photonic": buildPhotonicScene,
    "silicon-spin": buildSiliconSpinScene,
    "topological": buildTopologicalScene
};

function detectInitialTheme() {
    try {
        const saved = window.localStorage?.getItem("inside-the-qpu-theme") || window.localStorage?.getItem("atomic-labs-theme");
        if (saved === "light" || saved === "dark") return saved;
    } catch (_) {}
    return "dark";
}

function getInitialModalityId() {
    const params = new URLSearchParams(window.location.search);
    const type = params.get("type") || params.get("lab");
    if (type && SCENE_BUILDERS[type]) return type;
    return "superconducting";
}

window.addEventListener("DOMContentLoaded", () => {
    let currentTheme = detectInitialTheme();
    let activeModalityId = getInitialModalityId();
    let labelsVisible = true;
    let playing = true;
    const paramStore = {};

    MODALITIES.forEach(m => {
        paramStore[m.id] = {};
        m.controls.forEach(c => { paramStore[m.id][c.id] = c.default; });
    });

    const viewportEl = document.getElementById("labViewport");
    const tabsEl = document.getElementById("modalityTabs");
    const sidebarEl = document.getElementById("labSidebarContent");
    const sidebarWrapEl = document.getElementById("labSidebar");
    const triggerBtnEl = document.getElementById("triggerGateBtn");
    const togglePlayBtn = document.getElementById("togglePlayBtn");
    const hintPillEl = document.getElementById("viewportHintPill");
    const hoverPillEl = document.getElementById("hoverPartPill");
    const compareModalEl = document.getElementById("compareModal");
    const compareTbodyEl = document.getElementById("compareTableBody");
    const mobileModBtn = document.getElementById("mobileModalityBtn");
    const mobileModLabel = document.getElementById("mobileModalityLabel");
    const mobileInspectorBtn = document.getElementById("mobileInspectorBtn");
    const mobileInspectorLabel = document.getElementById("mobileInspectorLabel");
    const mobileInspectorBackdrop = document.getElementById("mobileInspectorBackdrop");
    const disclaimerWrapEl = document.getElementById("disclaimerWrap");
    const disclaimerBtnEl = document.getElementById("disclaimerBtn");
    const disclaimerPopoverEl = document.getElementById("disclaimerPopover");
    const closeDisclaimerBtnEl = document.getElementById("closeDisclaimerBtn");
    let mobileMenuOpen = false;
    let mobileInspectorOpen = false;
    let disclaimerOpen = false;

    function setDisclaimerOpen(nextOpen) {
        disclaimerOpen = Boolean(nextOpen);
        if (disclaimerOpen && mobileMenuOpen) setMobileMenuOpen(false);
        if (disclaimerOpen && disclaimerWrapEl) disclaimerWrapEl.classList.remove("is-faded");
        if (disclaimerPopoverEl) disclaimerPopoverEl.classList.toggle("is-open", disclaimerOpen);
        if (disclaimerBtnEl) disclaimerBtnEl.setAttribute("aria-expanded", String(disclaimerOpen));
    }

    function setMobileMenuOpen(nextOpen) {
        mobileMenuOpen = Boolean(nextOpen);
        if (mobileMenuOpen && disclaimerOpen) setDisclaimerOpen(false);
        if (mobileMenuOpen && mobileInspectorOpen) setMobileInspectorOpen(false);
        if (tabsEl) tabsEl.classList.toggle("mobile-open", mobileMenuOpen);
        if (mobileModBtn) mobileModBtn.setAttribute("aria-expanded", String(mobileMenuOpen));
        requestAnimationFrame(() => labManager.resize());
    }

    function setMobileInspectorOpen(nextOpen) {
        mobileInspectorOpen = Boolean(nextOpen);
        if (mobileInspectorOpen && mobileMenuOpen) setMobileMenuOpen(false);
        if (mobileInspectorOpen && disclaimerOpen) setDisclaimerOpen(false);
        if (sidebarWrapEl) sidebarWrapEl.classList.toggle("mobile-sheet-open", mobileInspectorOpen);
        if (mobileInspectorBackdrop) mobileInspectorBackdrop.classList.toggle("mobile-sheet-open", mobileInspectorOpen);
        if (mobileInspectorBtn) mobileInspectorBtn.setAttribute("aria-expanded", String(mobileInspectorOpen));
    }

    const labManager = new VirtualLabManager(viewportEl, {
        onTelemetry: updateLiveTelemetry,
        onPlayingChange: (isPlaying) => {
            playing = Boolean(isPlaying);
            if (togglePlayBtn) togglePlayBtn.textContent = playing ? "Pause" : "Play";
        },
        onPartSelect: (part) => {
            const mod = getModalityById(activeModalityId);
            renderSelectedPartCard(part, mod, () => {
                labManager.selectPart(null, false);
                labManager.resetCamera(mod);
            });
            if (part && window.innerWidth < 1024 && !mobileInspectorOpen) {
                setMobileInspectorOpen(true);
                if (sidebarEl) sidebarEl.scrollTop = 0;
            }
        },
        onPartHover: (part) => {
            if (!hoverPillEl) return;
            if (part) {
                hoverPillEl.innerHTML = renderMathText(`#${part.num} · ${part.name} — Click to inspect`);
                hoverPillEl.classList.remove("is-hidden");
            } else {
                hoverPillEl.classList.add("is-hidden");
            }
            if (hintPillEl) {
                hintPillEl.classList.toggle("is-faded", Boolean(part));
            }
            if (disclaimerWrapEl) {
                disclaimerWrapEl.classList.toggle("is-faded", Boolean(part) && !disclaimerOpen);
            }
        }
    });

    function applyTheme(theme) {
        currentTheme = theme === "light" ? "light" : "dark";
        document.documentElement.setAttribute("data-theme", currentTheme);
        labManager.applyTheme(currentTheme);
        try { window.localStorage?.setItem("inside-the-qpu-theme", currentTheme); } catch (_) {}
    }

    function selectModality(modId) {
        const mod = getModalityById(modId);
        activeModalityId = mod.id;
        document.documentElement.setAttribute("data-modality", mod.id);

        const builder = SCENE_BUILDERS[activeModalityId] || buildSuperconductingScene;
        const anatomyParts = labManager.loadScene(builder, mod, paramStore[activeModalityId]);

        renderModalityTabs(tabsEl, activeModalityId, selectModality);
        if (mobileModLabel) mobileModLabel.textContent = mod.name;
        if (mobileModBtn) {
            mobileModBtn.setAttribute("aria-label", `Switch QPU architecture (current: ${mod.name})`);
        }
        if (mobileInspectorLabel) mobileInspectorLabel.textContent = mod.name;
        if (mobileInspectorBtn) {
            mobileInspectorBtn.setAttribute("aria-label", `Toggle ${mod.name} details and controls`);
        }
        if (mobileMenuOpen) setMobileMenuOpen(false);
        renderSidebarInspector(
            sidebarEl,
            triggerBtnEl,
            mod,
            paramStore[activeModalityId],
            anatomyParts,
            (ctrlId, val) => {
                paramStore[activeModalityId][ctrlId] = val;
                labManager.updateParam(ctrlId, val);
            },
            (partId) => {
                labManager.selectPart(partId, true);
            }
        );

        if (hoverPillEl) hoverPillEl.classList.add("is-hidden");
        if (hintPillEl) hintPillEl.classList.remove("is-faded");
        if (disclaimerWrapEl) disclaimerWrapEl.classList.remove("is-faded");
        if (sidebarWrapEl) sidebarWrapEl.scrollTop = 0;
        if (sidebarEl) sidebarEl.scrollTop = 0;

        const nextQs = activeModalityId === "superconducting" ? "" : `?type=${activeModalityId}`;
        window.history.replaceState(null, "", `${window.location.pathname}${nextQs}`);
    }

    function openCompareModal() {
        if (mobileMenuOpen) setMobileMenuOpen(false);
        if (mobileInspectorOpen) setMobileInspectorOpen(false);
        if (disclaimerOpen) setDisclaimerOpen(false);
        compareModalEl.classList.add("is-open");
    }

    function closeCompareModal() {
        compareModalEl.classList.remove("is-open");
    }

    // Initial boot
    applyTheme(currentTheme);
    selectModality(activeModalityId);
    renderCompareTable(compareTbodyEl, (modId) => {
        closeCompareModal();
        selectModality(modId);
    });

    // Mobile modality drawer toggle
    if (mobileModBtn) {
        mobileModBtn.addEventListener("click", (e) => {
            e.stopPropagation();
            setMobileMenuOpen(!mobileMenuOpen);
        });
    }
    document.addEventListener("click", (e) => {
        if (mobileMenuOpen) {
            const headerEl = tabsEl?.closest("header");
            if (headerEl && !headerEl.contains(e.target)) {
                setMobileMenuOpen(false);
            }
        }
        if (disclaimerOpen && disclaimerWrapEl && !disclaimerWrapEl.contains(e.target)) {
            setDisclaimerOpen(false);
        }
    });
    if (disclaimerBtnEl) {
        disclaimerBtnEl.addEventListener("click", (e) => {
            e.stopPropagation();
            setDisclaimerOpen(!disclaimerOpen);
        });
    }
    if (closeDisclaimerBtnEl) {
        closeDisclaimerBtnEl.addEventListener("click", () => {
            setDisclaimerOpen(false);
        });
    }
    window.addEventListener("resize", () => {
        if (mobileMenuOpen && window.innerWidth >= 1024) {
            setMobileMenuOpen(false);
        }
        if (mobileInspectorOpen && window.innerWidth >= 1024) {
            setMobileInspectorOpen(false);
        }
    });

    // Mobile inspector bottom sheet controls
    if (mobileInspectorBtn) {
        mobileInspectorBtn.addEventListener("click", () => {
            setMobileInspectorOpen(!mobileInspectorOpen);
        });
    }
    if (mobileInspectorBackdrop) {
        mobileInspectorBackdrop.addEventListener("click", () => {
            setMobileInspectorOpen(false);
        });
    }

    // Viewport toolbar controls
    triggerBtnEl.addEventListener("click", () => labManager.triggerPulse());

    document.getElementById("resetCamBtn").addEventListener("click", () => {
        labManager.selectPart(null, false);
        labManager.resetCamera(getModalityById(activeModalityId));
    });

    const toggleLabelsBtn = document.getElementById("toggleLabelsBtn");
    toggleLabelsBtn.addEventListener("click", () => {
        labelsVisible = !labelsVisible;
        labManager.setLabelsVisible(labelsVisible);
        toggleLabelsBtn.classList.toggle("is-dimmed", !labelsVisible);
    });

    togglePlayBtn.addEventListener("click", () => {
        labManager.setPlaying(!playing);
    });

    const toggleSidebarBtn = document.getElementById("toggleSidebarBtn");
    if (toggleSidebarBtn) {
        toggleSidebarBtn.addEventListener("click", () => {
            sidebarWrapEl.classList.toggle("sidebar-collapsed");
        });
    }

    // Header buttons
    document.getElementById("themeToggleBtn").addEventListener("click", () => {
        applyTheme(currentTheme === "dark" ? "light" : "dark");
    });

    document.getElementById("openCompareBtn").addEventListener("click", openCompareModal);
    document.getElementById("closeCompareBtn").addEventListener("click", closeCompareModal);
    compareModalEl.addEventListener("click", e => {
        if (e.target === compareModalEl) closeCompareModal();
    });

    window.addEventListener("keydown", e => {
        if (e.target.tagName === "INPUT") return;

        const isCompareOpen = compareModalEl.classList.contains("is-open");
        if (e.key === "Escape") {
            if (isCompareOpen) {
                closeCompareModal();
                return;
            }
            if (mobileMenuOpen) {
                setMobileMenuOpen(false);
                return;
            }
            if (mobileInspectorOpen) {
                setMobileInspectorOpen(false);
                return;
            }
            if (disclaimerOpen) {
                setDisclaimerOpen(false);
                return;
            }
        }
        if (e.metaKey || e.ctrlKey || e.altKey) return;
        if (e.key.toLowerCase() === "c") {
            if (isCompareOpen) closeCompareModal();
            else openCompareModal();
            return;
        }
        if (isCompareOpen) return;

        const num = parseInt(e.key, 10);
        if (num >= 1 && num <= MODALITIES.length) {
            selectModality(MODALITIES[num - 1].id);
            return;
        }
        if (e.code === "Space") {
            e.preventDefault();
            labManager.triggerPulse();
        } else if (e.key.toLowerCase() === "l") {
            toggleLabelsBtn.click();
        } else if (e.key.toLowerCase() === "r") {
            labManager.selectPart(null, false);
            labManager.resetCamera(getModalityById(activeModalityId));
        }
    });
});
