// ============================================================================
// THREE.JS ULTRA-FAST VIRTUAL QUANTUM LAB SCENE MANAGER (LOCKED 60 FPS)
// Zero EffectComposer/Bloom overhead, zero real-time shadow double-render,
// zero HDR PMREM IBL cost, capped DPR (<= 1.25), throttled raycast part
// picking, clickable numbered 3D anatomy pins, and live physics telemetry.
// ============================================================================

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { CSS2DRenderer, CSS2DObject } from "three/addons/renderers/CSS2DRenderer.js";
import { getOpticalBreadboardTexture, getCadGridFloorTexture } from "./materials.js";
import { escapeHtml, renderMathText, toPlainMathText } from "../ui/math-render.js";

export function createAnatomyRegistry(root, onSelectPin) {
    const parts = [];
    const pinObjects = new Map();
    const pickTargets = []; // flat array of pickable meshes for fast raycasting

    function registerPart(info, object3D, pinWorldPos) {
        const num = parts.length + 1;
        const part = {
            num,
            id: info.id,
            name: info.name,
            stage: info.stage || "",
            realWorldLook: info.realWorldLook || "",
            physics: info.physics || "",
            focusOffset: info.focusOffset || [3.0, 1.4, 4.0],
            focusTarget: info.focusTarget ? [info.focusTarget[0], info.focusTarget[1], info.focusTarget[2]] : null,
            pinPos: pinWorldPos ? [pinWorldPos[0], pinWorldPos[1], pinWorldPos[2]] : [0, 0, 0]
        };
        parts.push(part);

        if (object3D) {
            object3D.traverse(child => {
                if (child.isMesh && !child.userData?.noRaycast) {
                    child.userData.partId = part.id;
                    pickTargets.push(child);
                }
            });
        }

        if (pinWorldPos) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "lab-3d-pin";
            btn.dataset.partId = part.id;
            btn.title = `${num}. ${toPlainMathText(part.name)}`;
            btn.innerHTML = `<span class="pin-num">${num}</span><span class="pin-name math-inline">${renderMathText(part.name)}</span>`;
            btn.addEventListener("pointerdown", e => e.stopPropagation());
            btn.addEventListener("click", e => {
                e.stopPropagation();
                if (onSelectPin) onSelectPin(part.id);
            });
            const pinObj = new CSS2DObject(btn);
            pinObj.position.set(pinWorldPos[0], pinWorldPos[1], pinWorldPos[2]);
            root.add(pinObj);
            pinObjects.set(part.id, pinObj);
        }

        return part;
    }

    // Re-sync raycast targets when a scene dynamically rebuilds meshes (e.g., ion chain length change)
    function updatePartObject(partId, object3D) {
        for (let i = pickTargets.length - 1; i >= 0; i--) {
            if (pickTargets[i].userData?.partId === partId) {
                pickTargets.splice(i, 1);
            }
        }
        if (object3D) {
            object3D.traverse(child => {
                if (child.isMesh && !child.userData?.noRaycast) {
                    child.userData.partId = partId;
                    pickTargets.push(child);
                }
            });
        }
    }

    return { parts, pinObjects, pickTargets, registerPart, updatePartObject };
}

export function makeLabel3D(text, subtext = "") {
    if (typeof document === "undefined") {
        return new THREE.Object3D();
    }
    const div = document.createElement("div");
    div.className = "lab-3d-label";
    div.innerHTML = subtext
        ? `<span class="lbl-title math-inline">${renderMathText(text)}</span><span class="lbl-sub math-inline">${renderMathText(subtext)}</span>`
        : `<span class="lbl-title math-inline">${renderMathText(text)}</span>`;
    return new CSS2DObject(div);
}

export class VirtualLabManager {
    constructor(containerEl, callbacks = {}) {
        this.container = containerEl;
        this.onTelemetry = callbacks.onTelemetry || null;
        this.onPartSelect = callbacks.onPartSelect || null;
        this.onPartHover = callbacks.onPartHover || null;
        this.onPlayingChange = callbacks.onPlayingChange || null;

        this.theme = "dark";
        this.floorStyle = "cad-grid";
        this.webglAvailable = false;
        this.labelsVisible = true;
        this.playing = true;
        this.simTime = 0;
        this.activeController = null;
        this.anatomy = null;
        this.selectedPartId = null;
        this.hoveredPartId = null;
        this.clock = new THREE.Clock();
        this.camTween = null;
        this._telemetryAccum = 0;

        this.raycaster = new THREE.Raycaster();
        this.pointer = new THREE.Vector2();
        this._pointerDownPos = { x: 0, y: 0 };
        this._isDragging = false;
        this._lastHoverRaycast = 0;

        const w = containerEl.clientWidth || 960;
        const h = containerEl.clientHeight || 600;

        this.scene = new THREE.Scene();
        this.camera = new THREE.PerspectiveCamera(40, w / h, 0.1, 140);
        this.camera.position.set(6, 3, 9);

        try {
            // Single-pass WebGLRenderer capped at 1.25x DPR (cuts Retina pixel fill by ~60%)
            this.renderer = new THREE.WebGLRenderer({
                antialias: true,
                powerPreference: "high-performance",
                stencil: false
            });
            this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
            this.renderer.setSize(w, h);
            this.renderer.outputColorSpace = THREE.SRGBColorSpace;
            containerEl.appendChild(this.renderer.domElement);
            this.webglAvailable = true;

            this.renderer.domElement.addEventListener("webglcontextlost", e => {
                e.preventDefault();
                this._renderFallbackNotice("WebGL graphics context was interrupted. Reload the page or re-enable hardware acceleration to restore the 3D viewport.");
            });
        } catch (err) {
            this.renderer = null;
            this.webglAvailable = false;
            this._renderFallbackNotice("WebGL 3D rendering is unavailable in this browser/GPU environment. Physics solvers, telemetry, KaTeX Hamiltonians, and hardware specs remain active in the inspector panel.");
        }

        if (this.webglAvailable) {
            this.labelRenderer = new CSS2DRenderer();
            this.labelRenderer.setSize(w, h);
            this.labelRenderer.domElement.className = "lab-label-layer";
            containerEl.appendChild(this.labelRenderer.domElement);

            this.controls = new OrbitControls(this.camera, this.renderer.domElement);
            this.controls.enableDamping = true;
            this.controls.dampingFactor = 0.08;
            this.controls.minDistance = 2.6;
            this.controls.maxDistance = 26;
            this.controls.maxPolarAngle = Math.PI * 0.85;
            this.controls.addEventListener("start", () => {
                this.camTween = null;
            });
        }

        this.setupBaseEnvironment();
        this.applyTheme(this.theme);

        this.rootGroup = new THREE.Group();
        this.scene.add(this.rootGroup);

        // Sleek compact selection indicator ring (never obscures close-ups!)
        this.selectBeacon = new THREE.Mesh(
            new THREE.RingGeometry(0.12, 0.16, 20),
            new THREE.MeshBasicMaterial({
                color: 0x38bdf8,
                side: THREE.DoubleSide,
                transparent: true,
                opacity: 0.72,
                depthTest: false
            })
        );
        this.selectBeacon.visible = false;
        this.scene.add(this.selectBeacon);

        if (this.webglAvailable) {
            this._bindPointerPicking();
        }
        this._onResize = () => this.resize();
        window.addEventListener("resize", this._onResize);
        if (typeof ResizeObserver === "function" && this.container) {
            this._resizeObserver = new ResizeObserver(() => this.resize());
            this._resizeObserver.observe(this.container);
        }

        this._animate = this._animate.bind(this);
        this.rafId = requestAnimationFrame(this._animate);
    }

    _renderFallbackNotice(message) {
        if (!this.container) return;
        let box = this.container.querySelector(".webgl-fallback-notice");
        if (!box) {
            box = document.createElement("div");
            box.className = "webgl-fallback-notice";
            this.container.appendChild(box);
        }
        box.innerHTML = `
            <div class="panel-card-lab webgl-fallback-card">
                <div class="webgl-fallback-title">3D Viewport Fallback Mode</div>
                <p class="webgl-fallback-body">${escapeHtml(message)}</p>
            </div>
        `;
    }

    _bindPointerPicking() {
        const el = this.renderer.domElement;
        if (!el || typeof el.addEventListener !== "function") return;

        el.addEventListener("pointerdown", e => {
            this._isDragging = true;
            this._pointerDownPos = { x: e.clientX, y: e.clientY };
        });

        el.addEventListener("pointermove", e => {
            if (this._isDragging) return; // never raycast while user is orbiting!
            const now = performance.now();
            if (now - this._lastHoverRaycast < 85) return; // throttled to ~12 Hz max!
            this._lastHoverRaycast = now;

            const hitPart = this._raycastPart(e);
            const nextId = hitPart ? hitPart.id : null;
            if (nextId !== this.hoveredPartId) {
                this.hoveredPartId = nextId;
                el.classList.toggle("is-hovering-part", Boolean(nextId));
                if (this.onPartHover) this.onPartHover(hitPart);
            }
        });

        el.addEventListener("pointerup", e => {
            this._isDragging = false;
            const dist = Math.hypot(e.clientX - this._pointerDownPos.x, e.clientY - this._pointerDownPos.y);
            if (dist > 6) return;
            const hitPart = this._raycastPart(e);
            if (hitPart) {
                this.selectPart(hitPart.id, true);
            }
        });

        el.addEventListener("pointerleave", () => {
            this._isDragging = false;
            this._clearHover();
        });
    }

    _clearHover() {
        if (this.hoveredPartId !== null) {
            this.hoveredPartId = null;
            if (this.renderer?.domElement) {
                this.renderer.domElement.classList.remove("is-hovering-part");
            }
            if (this.onPartHover) this.onPartHover(null);
        }
    }

    _isObjectVisibleInTree(obj) {
        let cur = obj;
        while (cur) {
            if (!cur.visible) return false;
            cur = cur.parent;
        }
        return true;
    }

    _raycastPart(e) {
        if (!this.anatomy || !this.renderer.domElement.getBoundingClientRect) return null;
        const rect = this.renderer.domElement.getBoundingClientRect();
        if (!rect.width || !rect.height) return null;

        this.pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        this.pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        this.raycaster.setFromCamera(this.pointer, this.camera);

        const hits = this.raycaster.intersectObjects(this.anatomy.pickTargets, false);
        for (const h of hits) {
            if (!this._isObjectVisibleInTree(h.object) || h.object.userData?.noRaycast) continue;
            const pid = h.object.userData?.partId;
            if (pid) {
                return this.anatomy.parts.find(p => p.id === pid) || null;
            }
        }
        return null;
    }

    setupBaseEnvironment() {
        // Crisp 3-point CAD technical lighting (zero shadow passes, instant shading!)
        this.hemiLight = new THREE.HemisphereLight(0xf8fafc, 0x334155, 1.05);
        this.scene.add(this.hemiLight);

        this.keyLight = new THREE.DirectionalLight(0xfffdf5, 1.25);
        this.keyLight.position.set(8.0, 11.0, 9.0);
        this.scene.add(this.keyLight);

        this.fillLight = new THREE.DirectionalLight(0xbae6fd, 0.55);
        this.fillLight.position.set(-8.0, 4.5, 6.0);
        this.scene.add(this.fillLight);

        this.backLight = new THREE.DirectionalLight(0xfde68a, 0.35);
        this.backLight.position.set(0.0, 5.0, -9.0);
        this.scene.add(this.backLight);

        const benchGeo = new THREE.CircleGeometry(14.5, 32);
        benchGeo.rotateX(-Math.PI / 2);
        this.benchMat = new THREE.MeshLambertMaterial({
            map: getCadGridFloorTexture("dark")
        });
        this.opticalBench = new THREE.Mesh(benchGeo, this.benchMat);
        this.opticalBench.position.y = -2.65;
        this.scene.add(this.opticalBench);
    }

    _updateFloorTexture() {
        if (!this.benchMat) return;
        this.benchMat.map = this.floorStyle === "breadboard"
            ? getOpticalBreadboardTexture(this.theme)
            : getCadGridFloorTexture(this.theme);
        this.benchMat.needsUpdate = true;
    }

    setFloorStyle(style) {
        this.floorStyle = style === "breadboard" ? "breadboard" : "cad-grid";
        this._updateFloorTexture();
    }

    applyTheme(theme) {
        this.theme = theme === "light" ? "light" : "dark";
        if (this.theme === "light") {
            this.scene.background = new THREE.Color(0xf1f5f9);
            this.scene.fog = new THREE.FogExp2(0xf1f5f9, 0.025);
            this.hemiLight.intensity = 1.25;
            this.keyLight.intensity = 1.35;
            this.fillLight.intensity = 0.55;
        } else {
            this.scene.background = new THREE.Color(0x080c13);
            this.scene.fog = new THREE.FogExp2(0x080c13, 0.032);
            this.hemiLight.intensity = 0.95;
            this.keyLight.intensity = 1.30;
            this.fillLight.intensity = 0.65;
        }
        this._updateFloorTexture();
        if (this.activeController && typeof this.activeController.setTheme === "function") {
            this.activeController.setTheme(this.theme);
        }
    }

    setLabelsVisible(visible) {
        this.labelsVisible = Boolean(visible);
        if (this.labelRenderer?.domElement) {
            this.labelRenderer.domElement.classList.toggle("is-hidden", !this.labelsVisible);
        }
    }

    setPlaying(playing) {
        const next = Boolean(playing);
        if (this.playing === next) return;
        this.playing = next;
        this._telemetryAccum = 1;
        if (this.onPlayingChange) this.onPlayingChange(this.playing);
    }

    resetCamera(modality) {
        if (!this.controls || !modality) return;
        this._clearHover();
        const [px, py, pz] = modality.cameraPos;
        const [tx, ty, tz] = modality.cameraTarget;
        const targetVec = new THREE.Vector3(tx, ty, tz);
        const posVec = new THREE.Vector3(px, py, pz);
        // Adapt default camera distance on narrower laptop/projector/mobile aspect ratios so wide
        // side-by-side assemblies never clip horizontally at 1024x768, 1280x800, or narrow viewports.
        const aspect = this.camera?.aspect || 1.25;
        if (aspect < 1.22) {
            const offset = posVec.clone().sub(targetVec);
            const narrowT = Math.max(0, Math.min(1, (1.12 - aspect) / 0.17));
            const refAspect = 1.22 + 0.14 * narrowT;
            const zoomFactor = Math.min(1.90, refAspect / Math.max(0.58, aspect));
            offset.multiplyScalar(zoomFactor);
            if (offset.length() > this.controls.maxDistance - 0.5) {
                offset.setLength(this.controls.maxDistance - 0.5);
            }
            posVec.copy(targetVec).add(offset);
        }
        this.camTween = {
            startPos: this.camera.position.clone(),
            endPos: posVec,
            startTarget: this.controls.target.clone(),
            endTarget: targetVec,
            t: 0
        };
    }

    selectPart(partId, focusCamera = false) {
        if (!this.anatomy) return;
        this._clearHover();
        const part = this.anatomy.parts.find(p => p.id === partId) || null;
        this.selectedPartId = part ? part.id : null;

        this.anatomy.pinObjects.forEach((pinObj, id) => {
            if (pinObj.element) {
                pinObj.element.classList.toggle("pin-active", id === this.selectedPartId);
            }
        });

        if (part) {
            this.selectBeacon.visible = true;
            this.selectBeacon.position.set(part.pinPos[0], part.pinPos[1], part.pinPos[2]);
            if (focusCamera && this.controls) {
                const [tx, ty, tz] = part.focusTarget || part.pinPos;
                const [ox, oy, oz] = part.focusOffset;
                this.camTween = {
                    startPos: this.camera.position.clone(),
                    endPos: new THREE.Vector3(tx + ox, ty + oy, tz + oz),
                    startTarget: this.controls.target.clone(),
                    endTarget: new THREE.Vector3(tx, ty, tz),
                    t: 0
                };
            }
        } else {
            this.selectBeacon.visible = false;
        }

        if (this.onPartSelect) this.onPartSelect(part);
    }

    getAnatomyParts() {
        return this.anatomy ? this.anatomy.parts : [];
    }

    clearCurrentScene() {
        this.rootGroup.traverse(obj => {
            if (obj.isCSS2DObject && obj.element && obj.element.parentNode) {
                obj.element.parentNode.removeChild(obj.element);
            }
            if (obj.geometry) obj.geometry.dispose();
            if (obj.material) {
                if (Array.isArray(obj.material)) obj.material.forEach(m => m.dispose());
                else obj.material.dispose();
            }
        });
        while (this.rootGroup.children.length > 0) {
            this.rootGroup.remove(this.rootGroup.children[0]);
        }
        this.activeController = null;
        this.anatomy = null;
        this.selectedPartId = null;
        this.hoveredPartId = null;
        this.selectBeacon.visible = false;
    }

    loadScene(builderFn, modality, initialParams = {}) {
        this.clearCurrentScene();
        this.simTime = 0;
        if (!this.playing) {
            this.setPlaying(true);
        }
        this.setFloorStyle(modality?.floorStyle || "cad-grid");
        if (this.selectBeacon?.material && modality?.accent) {
            this.selectBeacon.material.color.set(modality.accent);
        }
        this.anatomy = createAnatomyRegistry(this.rootGroup, partId => this.selectPart(partId, true));
        this.activeController = builderFn(this.rootGroup, initialParams, this.anatomy);
        if (this.activeController && typeof this.activeController.setTheme === "function") {
            this.activeController.setTheme(this.theme);
        }
        this.resetCamera(modality);
        this._telemetryAccum = 1;
        return this.anatomy.parts;
    }

    updateParam(id, value) {
        if (this.activeController && typeof this.activeController.setParam === "function") {
            this.activeController.setParam(id, value);
        }
        this._telemetryAccum = 1;
    }

    triggerPulse() {
        if (!this.playing) {
            this.setPlaying(true);
        }
        if (this.activeController && typeof this.activeController.triggerGate === "function") {
            this.activeController.triggerGate();
        }
        this._telemetryAccum = 1;
    }

    resize() {
        if (!this.webglAvailable || !this.renderer || !this.container) return;
        const w = this.container.clientWidth || 960;
        const h = this.container.clientHeight || 600;
        if (w <= 0 || h <= 0) return;
        this.camera.aspect = w / h;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(w, h);
        if (this.labelRenderer) this.labelRenderer.setSize(w, h);
    }

    _animate() {
        this.rafId = requestAnimationFrame(this._animate);
        const dt = Math.min(0.05, this.clock.getDelta());

        if (this.camTween && this.controls) {
            this.camTween.t = Math.min(1, this.camTween.t + dt * 2.8);
            const ease = 1 - Math.pow(1 - this.camTween.t, 3);
            this.camera.position.lerpVectors(this.camTween.startPos, this.camTween.endPos, ease);
            this.controls.target.lerpVectors(this.camTween.startTarget, this.camTween.endTarget, ease);
            if (this.camTween.t >= 1) this.camTween = null;
        }

        if (this.selectBeacon.visible) {
            const activePin = this.selectedPartId ? this.anatomy?.pinObjects?.get(this.selectedPartId) : null;
            if (activePin) {
                this.selectBeacon.position.copy(activePin.position);
            }
            this.selectBeacon.lookAt(this.camera.position);
            const pulse = 1 + 0.14 * Math.sin(this.clock.elapsedTime * 5.0);
            this.selectBeacon.scale.setScalar(pulse);
        }

        const simDt = this.playing ? dt : 0;
        this.simTime += simDt;

        if (this.activeController && typeof this.activeController.update === "function") {
            this.activeController.update(simDt, this.simTime, this.camera);
            this._telemetryAccum += dt;
            if (this.onTelemetry && this._telemetryAccum >= 0.12 && typeof this.activeController.getTelemetry === "function") {
                this._telemetryAccum = 0;
                this.onTelemetry(this.activeController.getTelemetry());
            }
        }

        if (this.webglAvailable && this.renderer) {
            if (this.controls) this.controls.update();
            this.renderer.render(this.scene, this.camera);
            if (this.labelsVisible && this.labelRenderer) {
                this.labelRenderer.render(this.scene, this.camera);
            }
        }
    }
}
