// ============================================================================
// 3D SCENE 6: TOPOLOGICAL / MAJORANA-CANDIDATE HYBRID InAs–Al 2DEG LAB (12 PARTS)
// Grounded 300 K -> 15 mK cryostat + 4 K 6-1-1 T 3-axis superconducting vector
// magnet + vertical slotted Rogers RO4350B sample puck (InP/InAs–Al die + off-chip
// 115 nH NbTiN spiral resonator + 20 kΩ bias-tee) + MXC QFilter-II (no Cryo-CMOS)
// + 776.5 MHz reflectometry / 15 mK Cryoperm JTWPA / isolator / 4 K HEMT chain
// + dead-level symmetric right-hand Micro-Zoom planar InAs/Al 2DEG TQDI device:
//   1. Open-front 3-post grounded lab gantry (supporting ONLY 300 K flange — zero
//      300 K->4 K thermal short!) + 4 K / 0.8 K / 15 mK OFHC gold plates
//   2. 4 K-anchored cutaway 6-1-1 T 3-axis vector magnet (Sample Bore -> 1 T X-
//      saddle -> 90° 1 T Y-saddle -> outer 6 T Z-solenoid + stray-field comp coil)
//   3. 300 K Fischer -> amber Kapton DC loom -> bolted gold 15 mK MXC QFilter-II
//      cutaway (RC + Cu-powder GHz absorber; NO Cryo-CMOS MUX) -> Puck Nano-D
//   4. Fast-baseband cutter coax + 776.5 MHz RF-IN -> MXC 20 dB coupler -> puck
//      SMP -> Pump Coupler -> elevated 15 mK Cryoperm JTWPA -> MXC isolator ->
//      lossless ice-cyan NbTi coax (15 mK->4 K ONLY!) -> 4 K HEMT -> 300 K IQ
//   5. 15 mK gold OFHC cold finger inside magnet bore across clear vacuum gap +
//      cutaway RF/IR box + vertical slotted Rogers RO4350B sample puck
//   6. Flush MBE InP / graded InAlAs / 25 nm lower barrier / 9.1 nm InAs 2DEG
//      well / 6 nm top barrier / Dielectric 1 (AlO_x + HfO_x) cutaway stack
//   7. Mirror-bright in-situ 60 nm × 6.5 nm × 3.0 µm grounded epitaxial Al strip
//      + rear grounded Al pad + ±X normal 2DEG ohmic contacts (TGP) + B_∥ arrow
//   8. Planar gold Gate Layer 1 (wire depletion & QD1–QD3 plungers) + Dielectric 2
//   9. Violet conformal step-over Gate Layer 2 (C_L/C_R cutters & t_12/t_23)
//  10. Triple-Quantum-Dot Interferometer (QD1–QD2–QD3, A_loop ≈ 1.2 µm²) + B_⊥
//  11. Side-docked off-chip 115 nH NbTiN spiral resonator chiplet (776.5 MHz)
//      wirebonded to QD2 plunger + 20 kΩ SMD bias-tee & 50 Ω CPW launch
//  12. Single 60-instance InstancedMesh exact BdG |ψ₀(x)|² visualizer + 2 chiral
//      end envelopes (|u₀|² left γ₁, |v₀|² right γ₂) powered by 240×240->120×120
//      BDI chiral banded Lanczos solver!
// ============================================================================

import * as THREE from "three";
import {
    cadMat,
    getGoldPlateDiskTexture,
    TOPOLOGICAL_PUCK_LAYOUT,
    getTopologicalPcbPuckTexture,
    createQuantumShellMaterial,
    applyQuantumShellTheme,
    createVolumetricLaserMaterial,
    applyLaserTheme,
    createGlowingParticle
} from "../materials.js";
import { makeLabel3D } from "../scene-manager.js";
import {
    solveMajoranaBdG,
    sampleMajoranaParity
} from "../../physics/quantum-solvers.js";

function formatDwellTime(bdg) {
    if (bdg.phaseCode === "al_collapsed") return "No Gap";
    if (bdg.phaseCode === "trivial") return "0fF";
    if (bdg.tauPoisonMs >= 0.95) return `${bdg.tauPoisonMs.toFixed(1)}ms`;
    if (bdg.tauPoisonUs >= 100) return `${(bdg.tauPoisonUs / 1000).toFixed(2)}ms`;
    if (bdg.tauPoisonUs >= 10) return `${bdg.tauPoisonUs.toFixed(0)}µs`;
    return `${bdg.tauPoisonUs.toFixed(1)}µs`;
}

export function buildTopologicalScene(root, initialParams = {}, anatomy = null) {
    const initB = Number.isFinite(initialParams.zeemanField) ? initialParams.zeemanField : 1.55;
    const initW = Number.isFinite(initialParams.disorder) ? initialParams.disorder : 10;
    const initBdg = solveMajoranaBdG(initB, initW);

    const state = {
        zeemanField: initB,
        disorder: initW,
        bdg: initBdg,
        lastShot: sampleMajoranaParity(initBdg),
        // 3-Stage Auto-Demo Timeline:
        //   Stage 1 [0.00..0.32]: Cutters (C_L, C_R pulse opens γ₁/γ₂ -> QD1/QD3 tunneling)
        //   Stage 2 [0.32..0.66]: RF Probe (776.5 MHz carrier -> 115 nH NbTiN -> TQDI loop)
        //   Stage 3 [0.66..1.00]: JTWPA (Reflected S₁₁ -> 15 mK JTWPA -> Isolator -> NbTi -> 4 K HEMT)
        cycleProgress: 0.0,
        cycleRunning: true,
        shotLockedForCycle: false,
        isPaused: false,
        lastElapsed: 0.0,
        isLight: false
    };

    const reg = (info, obj, pinPos) => anatomy?.registerPart(info, obj, pinPos);

    const FLOOR_Y = -2.65;
    const CRYO_X = -2.05;
    const CRYO_Z = 0.0;
    const PUCK = TOPOLOGICAL_PUCK_LAYOUT;

    // =========================================================================
    // HIGH-CONTRAST LIGHT STUDIO & DARK LAB CAD MATERIAL PALETTE
    // =========================================================================
    const solidGoldMat = cadMat(0xeab324, { shininess: 48, specular: 0xfff3c4 });
    const plateTopGoldMat = cadMat(0xffffff, { map: getGoldPlateDiskTexture(), shininess: 42, specular: 0xfff3c4 });
    const plateSideGoldMat = cadMat(0xcf9416, { shininess: 46, specular: 0xffe699 });
    const brassMat = cadMat(0xdca724, { shininess: 48, specular: 0xfff0b8 });
    const copperMat = cadMat(0xc96634, { shininess: 46, specular: 0xffd5b8 });
    const zSolenoidMat = cadMat(0xb85c28, { shininess: 44, specular: 0xffd2b3, side: THREE.DoubleSide });
    const xSaddleMat = cadMat(0x14b8a6, { shininess: 50, specular: 0xccfbf1, side: THREE.DoubleSide });
    const ySaddleMat = cadMat(0xd97706, { shininess: 50, specular: 0xfef3c7, side: THREE.DoubleSide });
    const compCoilMat = cadMat(0x7c3aed, { shininess: 44, specular: 0xddd6fe, side: THREE.DoubleSide });
    const stainlessMat = cadMat(0xb8c4d4, { shininess: 54, specular: 0xf1f5f9, side: THREE.DoubleSide });
    const darkSteelMat = cadMat(0x526175, { shininess: 46, specular: 0xcbd5e1, side: THREE.DoubleSide });
    const cryopermMat = cadMat(0x64748b, { shininess: 56, specular: 0xe2e8f0, side: THREE.DoubleSide });
    const anodizedMat = cadMat(0x232d3d, { shininess: 32, specular: 0x64748b });
    const g10Mat = cadMat(0x6d8c5a, { shininess: 24, specular: 0xa7c495 });
    const coaxCuNiMat = cadMat(0x8e9fb3, { shininess: 44, specular: 0xe2e8f0 });
    const nbtiCoaxMat = cadMat(0x06b6d4, { emissive: 0x0891b2, emissiveIntensity: 0.24, shininess: 56, specular: 0xcffafe });
    const kaptonMat = cadMat(0xd97706, { shininess: 28, specular: 0xfde68a });
    const hemtBlueMat = cadMat(0x2563eb, { emissive: 0x1d4ed8, emissiveIntensity: 0.14, shininess: 54, specular: 0xbfdbfe });
    const pcbSideMat = cadMat(0x192622, { shininess: 24 });
    const cuPowderMat = cadMat(0x2d1b14, { shininess: 18 });
    const eccosorbMat = cadMat(0x161b24, { shininess: 16 });
    const inpSubMat = cadMat(0x27354d, { shininess: 34, specular: 0x64748b });
    const alMirrorMat = cadMat(0xe2e8f0, { shininess: 72, specular: 0xffffff });
    const ohmicCyanMat = cadMat(0x0ea5e9, { emissive: 0x0369a1, emissiveIntensity: 0.22, shininess: 46, specular: 0xbae6fd });
    const layer1GoldMat = cadMat(0xf2c138, { emissive: 0xb45309, emissiveIntensity: 0.14, shininess: 54, specular: 0xfff3c4 });
    const layer2VioletMat = cadMat(0x8b5cf6, { emissive: 0x6d28d9, emissiveIntensity: 0.22, shininess: 52, specular: 0xede9fe });
    const cutterActiveMat = cadMat(0xa855f7, { emissive: 0x7e22ce, emissiveIntensity: 0.28, shininess: 56, specular: 0xf5d0fe });
    const nbtinSpiralMat = cadMat(0xcbd5e1, { emissive: 0x38bdf8, emissiveIntensity: 0.20, shininess: 62, specular: 0xffffff });
    const chipletSubMat = cadMat(0x182138, { shininess: 36, specular: 0x64748b });
    const pickInvisibleMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false, colorWrite: false });

    const goldPlateMats = [plateSideGoldMat, plateTopGoldMat, plateSideGoldMat];

    // =========================================================================
    // LEFT MACRO ASSEMBLY: GROUNDED 3-POST GANTRY, CRYOSTAT & 6-1-1 T MAGNET
    // =========================================================================
    const cryoGroup = new THREE.Group();
    cryoGroup.position.set(CRYO_X, 0, CRYO_Z);
    root.add(cryoGroup);

    const ST300 = { label: "300 K", y: 2.85, r: 1.66, h: 0.13 };
    const ST4   = { label: "4 K",   y: 1.72, r: 1.38, h: 0.10 };
    const ST08  = { label: "0.8 K", y: 0.86, r: 1.06, h: 0.085 };
    const STMXC = { label: "15 mK", y: 0.04, r: 1.04, h: 0.11 };
    const mxcTopY = STMXC.y + STMXC.h * 0.5; // +0.095
    const mxcBotY = STMXC.y - STMXC.h * 0.5; // -0.015
    const st4TopY = ST4.y + ST4.h * 0.5;     // +1.77
    const st4BotY = ST4.y - ST4.h * 0.5;     // +1.67
    const st08TopY = ST08.y + ST08.h * 0.5;  // +0.9025

    // =========================================================================
    // PART 1: OPEN-FRONT 3-POST GROUNDED LAB GANTRY & CRYOSTAT PLATES
    //         Supports ONLY the 300 K vacuum flange (zero 300 K->4 K short!)
    // =========================================================================
    const gantryStagesGroup = new THREE.Group();

    const topFlange = new THREE.Mesh(new THREE.CylinderGeometry(ST300.r, ST300.r, ST300.h, 32), stainlessMat);
    topFlange.position.y = ST300.y;
    const topBezel = new THREE.Mesh(new THREE.CylinderGeometry(ST300.r + 0.05, ST300.r + 0.05, 0.055, 32), darkSteelMat);
    topBezel.position.y = ST300.y - 0.025;
    const vacPort = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.24, 16), stainlessMat);
    vacPort.position.set(-0.32, ST300.y + 0.18, -0.66);
    const vacCap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 16), darkSteelMat);
    vacCap.position.set(-0.32, ST300.y + 0.31, -0.66);
    gantryStagesGroup.add(topFlange, topBezel, vacPort, vacCap);

    // Open-Front 3-Post Brushed-Steel Gantry grounded squarely at FLOOR_Y = -2.65
    const gantryPosts = [
        [-1.68,  0.22],
        [ 1.68,  0.22],
        [ 0.00, -1.72]
    ];
    const postTopY = ST300.y - 0.02;
    const postBotY = FLOOR_Y + 0.08;
    const postH = postTopY - postBotY;

    gantryPosts.forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, postH, 12), stainlessMat);
        col.position.set(px, postBotY + postH * 0.5, pz);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.42), darkSteelMat);
        foot.position.set(px, FLOOR_Y + 0.0375, pz);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.36), anodizedMat);
        pad.position.set(px, FLOOR_Y + 0.082, pz);
        const dirToCenter = new THREE.Vector2(-px, -pz).normalize();
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.11, 0.24), darkSteelMat);
        ear.position.set(px + dirToCenter.x * 0.14, ST300.y - 0.03, pz + dirToCenter.y * 0.14);
        ear.rotation.y = -Math.atan2(dirToCenter.y, dirToCenter.x);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.06, 12), darkSteelMat);
        cap.position.set(px, ST300.y + 0.04, pz);
        gantryStagesGroup.add(col, foot, pad, ear, cap);
    });

    [
        [gantryPosts[0], gantryPosts[2]],
        [gantryPosts[1], gantryPosts[2]]
    ].forEach(([a, b]) => {
        const pA = new THREE.Vector3(a[0], FLOOR_Y + 0.055, a[1]);
        const pB = new THREE.Vector3(b[0], FLOOR_Y + 0.055, b[1]);
        const diff = pB.clone().sub(pA);
        const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.065, diff.length()), darkSteelMat);
        bar.position.copy(pA).addScaledVector(diff, 0.5);
        bar.rotation.y = Math.atan2(diff.x, diff.z);
        gantryStagesGroup.add(bar);
    });

    // Gold-plated OFHC Copper Cryogenic Plates (4 K, 0.8 K Still, 15 mK MXC)
    [ST4, ST08, STMXC].forEach(st => {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(st.r, st.r, st.h, 32), goldPlateMats);
        plate.position.y = st.y;
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(st.r + 0.032, st.r + 0.032, 0.028, 32), plateSideGoldMat);
        rim.position.y = st.y - st.h * 0.5 + 0.018;
        gantryStagesGroup.add(plate, rim);
    });

    // Thin-walled Stainless Support Struts (300 K -> 4 K ONLY!)
    [20 * Math.PI / 180, 160 * Math.PI / 180, 270 * Math.PI / 180].forEach(ang => {
        const ux = Math.cos(ang) * 1.18;
        const uz = Math.sin(ang) * 1.18;
        const yHi = ST300.y - ST300.h * 0.5;
        const yLo = st4TopY;
        const h = yHi - yLo;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, h, 10), stainlessMat);
        tube.position.set(ux, (yHi + yLo) * 0.5, uz);
        const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.045, 10), darkSteelMat);
        cTop.position.set(ux, yHi - 0.022, uz);
        const cBot = cTop.clone();
        cBot.position.y = yLo + 0.022;
        gantryStagesGroup.add(tube, cTop, cBot);
    });

    // Olive-Sage G-10CR Fiberglass Tripod Struts (4 K -> 0.8 K Still -> 15 mK MXC)
    [24 * Math.PI / 180, 156 * Math.PI / 180, 270 * Math.PI / 180].forEach(ang => {
        const lx = Math.cos(ang) * 0.88;
        const lz = Math.sin(ang) * 0.88;
        [
            [st4BotY, st08TopY],
            [ST08.y - ST08.h * 0.5, mxcTopY]
        ].forEach(([yHi, yLo]) => {
            const h = yHi - yLo;
            const g10 = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, h, 10), g10Mat);
            g10.position.set(lx, (yHi + yLo) * 0.5, lz);
            const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.045, 10), brassMat);
            cTop.position.set(lx, yHi - 0.022, lz);
            const cBot = cTop.clone();
            cBot.position.y = yLo + 0.022;
            gantryStagesGroup.add(g10, cTop, cBot);
        });
    });

    cryoGroup.add(gantryStagesGroup);
    reg({
        id: "topo-cryo-gantry",
        name: "3-Post Lab Gantry & Dilution Cryostat (300 K → 15 mK)",
        stage: "Low-Vibration Dry Dilution Fridge (15 mK MXC · 50 mK T_e)",
        realWorldLook: "Open-front 3-post brushed-steel lab gantry bolted to the floor supporting ONLY the 300 K vacuum flange (zero 300 K→4 K thermal short). Thin-walled stainless struts suspend the 4 K OFHC plate; olive-sage G-10CR fiberglass tripod struts isolate the 0.8 K Still and 15 mK MXC decks.",
        physics: "Stepped cryogenic anchoring cools the hybrid InAs–Al 2DEG to ~15 mK lattice / ~50 mK electron temperature (k_B T_e ≈ 4.31 µeV ≪ E₁ ≈ 90 µeV), exponentially suppressing thermal quasiparticle poisoning (τ_p ≈ 1.50 ms in the clean MZM window).",
        focusOffset: [2.8, 0.9, 4.6]
    }, gantryStagesGroup, [CRYO_X - 1.38, 2.68, 0.92]);

    // Compact right-rim stage temperature badges
    if (typeof document !== "undefined") {
        [ST300, ST4, ST08, STMXC].forEach(st => {
            const lbl = makeLabel3D(st.label);
            if (lbl.element) lbl.element.classList.add("lab-temp-label");
            lbl.position.set(CRYO_X + st.r + 0.20, st.y, 0.34);
            root.add(lbl);
        });
    }

    // =========================================================================
    // PART 2: 4 K-ANCHORED 6-1-1 T 3-AXIS SUPERCONDUCTING VECTOR MAGNET
    //         Suspended ONLY from 4 K outer rim (r = 1.28), clearing 0.8 K &
    //         15 mK plates and floating cleanly above FLOOR_Y = -2.65!
    //         Concentric cutaway: Bore -> 1 T X-Saddle -> 90° 1 T Y-Saddle ->
    //         thick outer 6 T Z-Solenoid + upper stray-field compensation coil!
    // =========================================================================
    const vectorMagGroup = new THREE.Group();
    const MAG_TOP_Y = -0.52;
    const MAG_BOT_Y = -2.18;
    const MAG_H = MAG_TOP_Y - MAG_BOT_Y; // 1.66
    const MAG_MID_Y = (MAG_TOP_Y + MAG_BOT_Y) * 0.5; // -1.35
    const MAG_R_BORE = 0.62;
    const MAG_R_OUT = 1.20;
    const MAG_FLANGE_R = 1.34;

    // 4 heavy brass/copper thermal tie-rods descending strictly from 4 K outer perimeter (r = 1.28)
    const tieAngles = [18 * Math.PI / 180, 162 * Math.PI / 180, 216 * Math.PI / 180, 324 * Math.PI / 180];
    const tieH = st4BotY - (MAG_TOP_Y + 0.24);
    tieAngles.forEach(ang => {
        const tx = Math.cos(ang) * 1.28;
        const tz = Math.sin(ang) * 1.28;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, tieH, 10), brassMat);
        rod.position.set(tx, (st4BotY + MAG_TOP_Y + 0.24) * 0.5, tz);
        const topLug = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 10), copperMat);
        topLug.position.set(tx, st4BotY - 0.028, tz);
        const botLug = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 10), copperMat);
        botLug.position.set(tx, MAG_TOP_Y + 0.24, tz);
        vectorMagGroup.add(rod, topLug, botLug);
    });

    // Front cutaway sector: open θ ∈ [-55°, +55°] centered directly on +Z!
    const cutStart = 0.96; // +55°
    const cutLen = Math.PI * 2 - cutStart * 2;
    const cutEnd = cutStart + cutLen;

    function addCutawayShell(target, rOut, rIn, h, yCenter, mat) {
        const outer = new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, h, 36, 1, true, cutStart, cutLen), mat);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, h, 36, 1, true, cutStart, cutLen), mat);
        outer.position.y = yCenter;
        inner.position.y = yCenter;
        target.add(outer, inner);

        const wallW = Math.max(0.018, rOut - rIn);
        const rMid = (rOut + rIn) * 0.5;
        [cutStart, cutEnd].forEach(ang => {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(wallW, h, 0.022), mat);
            wall.position.set(Math.sin(ang) * rMid, yCenter, Math.cos(ang) * rMid);
            wall.rotation.y = ang + Math.PI * 0.5;
            target.add(wall);
        });
    }

    function buildCutawayAnnularFlange(rOut, rIn, thickness) {
        const shape = new THREE.Shape();
        const segs = 36;
        for (let i = 0; i <= segs; i++) {
            const th = cutStart + (cutLen * i) / segs;
            const px = Math.sin(th) * rOut;
            const py = -Math.cos(th) * rOut;
            if (i === 0) shape.moveTo(px, py);
            else shape.lineTo(px, py);
        }
        for (let i = segs; i >= 0; i--) {
            const th = cutStart + (cutLen * i) / segs;
            shape.lineTo(Math.sin(th) * rIn, -Math.cos(th) * rIn);
        }
        shape.closePath();
        const geo = new THREE.ExtrudeGeometry(shape, { depth: thickness, bevelEnabled: false });
        geo.rotateX(-Math.PI / 2);
        return geo;
    }

    // 2a) Innermost Bore Mandrel (r = 0.62..0.635, subtle dark inner liner)
    addCutawayShell(vectorMagGroup, MAG_R_BORE + 0.015, MAG_R_BORE, MAG_H - 0.14, MAG_MID_Y, darkSteelMat);

    // 2b) Innermost 1 T X-Saddle Split-Pair (r = 0.645..0.725, vivid teal racetrack split-pair!)
    //     Two opposing saddle windows along ±X with curved end-turns + crisp cutaway cross-section walls!
    const xSaddleR = 0.685;
    const xSaddleH = MAG_H - 0.24;
    addCutawayShell(vectorMagGroup, 0.725, 0.645, xSaddleH, MAG_MID_Y, xSaddleMat);
    [Math.PI * 0.5, Math.PI * 1.5].forEach(centerAz => {
        const span = 0.80;
        const sStart = centerAz - span * 0.5;
        [MAG_MID_Y + xSaddleH * 0.44, MAG_MID_Y - xSaddleH * 0.44].forEach(ay => {
            const arc = new THREE.Mesh(
                new THREE.CylinderGeometry(xSaddleR + 0.044, xSaddleR + 0.044, 0.085, 16, 1, true, sStart, span),
                xSaddleMat
            );
            arc.position.y = ay;
            vectorMagGroup.add(arc);
        });
    });

    // 2c) 90°-Rotated 1 T Y-Saddle Split-Pair (r = 0.745..0.825, distinct warm-amber concentric split-pair!)
    const ySaddleH = MAG_H - 0.18;
    addCutawayShell(vectorMagGroup, 0.825, 0.745, ySaddleH, MAG_MID_Y, ySaddleMat);

    // 2d) Thick Outer 6 T Z-Solenoid (r = 0.86..1.20) + stainless clamping bands + wound NbTi turns
    addCutawayShell(vectorMagGroup, MAG_R_OUT + 0.045, MAG_R_OUT, 0.22, MAG_TOP_Y - 0.18, stainlessMat);
    addCutawayShell(vectorMagGroup, MAG_R_OUT + 0.045, MAG_R_OUT, 0.22, MAG_BOT_Y + 0.18, stainlessMat);
    addCutawayShell(vectorMagGroup, MAG_R_OUT - 0.004, 0.86, MAG_H - 0.14, MAG_MID_Y, zSolenoidMat);

    const zCutW = (MAG_R_OUT - 0.004) - 0.86;
    const zCutMidR = ((MAG_R_OUT - 0.004) + 0.86) * 0.5;
    for (let k = 0; k < 13; k++) {
        const wy = MAG_BOT_Y + 0.14 + k * ((MAG_H - 0.28) / 12);
        const turnMat = k % 2 === 0 ? copperMat : brassMat;
        if (k >= 2 && k <= 10) {
            const band = new THREE.Mesh(
                new THREE.CylinderGeometry(MAG_R_OUT + 0.012, MAG_R_OUT + 0.012, 0.052, 32, 1, true, cutStart, cutLen),
                turnMat
            );
            band.position.y = wy;
            vectorMagGroup.add(band);
        }
        [cutStart, cutEnd].forEach(ang => {
            const rib = new THREE.Mesh(new THREE.BoxGeometry(zCutW - 0.014, 0.042, 0.032), turnMat);
            rib.position.set(Math.sin(ang) * zCutMidR, wy, Math.cos(ang) * zCutMidR);
            rib.rotation.y = ang + Math.PI * 0.5;
            vectorMagGroup.add(rib);
        });
    }

    // Hollow annular gold 4 K end-flanges (leaving sample bore 100% open!)
    const magFlangeGeo = buildCutawayAnnularFlange(MAG_FLANGE_R, MAG_R_BORE, 0.082);
    const topMagFlange = new THREE.Mesh(magFlangeGeo, solidGoldMat);
    topMagFlange.position.y = MAG_TOP_Y - 0.082;
    const botMagFlange = new THREE.Mesh(magFlangeGeo, solidGoldMat);
    botMagFlange.position.y = MAG_BOT_Y;
    vectorMagGroup.add(topMagFlange, botMagFlange);

    // 2e) Upper Stray-Field Compensation Collar (cancels 6 T fringe field across 15 mK MXC / JTWPA!)
    addCutawayShell(vectorMagGroup, 1.24, 0.88, 0.19, MAG_TOP_Y + 0.135, compCoilMat);
    const compTopFlange = new THREE.Mesh(buildCutawayAnnularFlange(MAG_FLANGE_R, 0.86, 0.045), brassMat);
    compTopFlange.position.y = MAG_TOP_Y + 0.22;
    vectorMagGroup.add(compTopFlange);

    // 2f) 3 Pairs of 4 K Current Leads (6 T Z-main, 1 T X-saddle, 1 T Y-saddle)
    const leadPairs = [
        { x: -1.14, z: -0.56, mat: copperMat },
        { x: -1.16, z: -0.44, mat: xSaddleMat },
        { x: -1.12, z: -0.32, mat: ySaddleMat }
    ];
    leadPairs.forEach((lp) => {
        [-0.025, 0.025].forEach(dz => {
            const c = new THREE.CatmullRomCurve3([
                new THREE.Vector3(lp.x, ST300.y, lp.z + dz),
                new THREE.Vector3(lp.x - 0.03, st4TopY + 0.04, lp.z + dz),
                new THREE.Vector3(lp.x - 0.04, ST08.y, lp.z + dz),
                new THREE.Vector3(lp.x + 0.02, MAG_TOP_Y + 0.25, lp.z + dz)
            ]);
            vectorMagGroup.add(new THREE.Mesh(new THREE.TubeGeometry(c, 18, 0.016, 5, false), lp.mat));
        });
    });
    const leadTerm4K = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.36), copperMat);
    leadTerm4K.position.set(-1.14, st4TopY + 0.05, -0.44);
    const leadTermMag = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.36), brassMat);
    leadTermMag.position.set(-1.10, MAG_TOP_Y + 0.27, -0.44);
    vectorMagGroup.add(leadTerm4K, leadTermMag);

    // 2g) Live Scaled Vertical B_∥ (6 T Z-Solenoid) Arrows inside bore (noRaycast = true!)
    const macroBFieldMat = cadMat(0x38bdf8, {
        emissive: 0x0284c7,
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.80
    });
    const macroBArrows = [];
    [[-0.44, 0.14], [0.44, 0.14], [-0.40, -0.24], [0.40, -0.24]].forEach(([bx, bz]) => {
        const ag = new THREE.Group();
        ag.position.set(bx, MAG_MID_Y, bz);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.00, 8), macroBFieldMat);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.12, 10), macroBFieldMat);
        head.position.y = 0.54;
        shaft.userData.noRaycast = true;
        head.userData.noRaycast = true;
        ag.add(shaft, head);
        vectorMagGroup.add(ag);
        macroBArrows.push(ag);
    });

    cryoGroup.add(vectorMagGroup);
    reg({
        id: "vector-magnet",
        name: "4 K 6-1-1 T 3-Axis Superconducting Vector Magnet",
        stage: "6 T Z-Solenoid (B_∥) · 1 T X/Y Saddles (B_⊥) · Stray-Field Comp",
        realWorldLook: "Front-cutaway concentric 3-axis superconducting magnet suspended strictly from the 4 K outer rim (clearing 0.8 K & 15 mK plates): inner sample bore → teal 1 T X-saddle split-pair → 90° amber 1 T Y-saddle split-pair → heavy copper outer 6 T Z-solenoid + upper violet stray-field compensation collar and 3 pairs of 4 K current leads.",
        physics: "The vertical 6 T Z-solenoid drives Zeeman splitting V_Z = ½ g* μ_B B_∥ strictly along the vertical 3.0 µm Al strip on the puck (B_c ≈ 1.11 T, Al collapse at B_{c,∥} = 2.50 T), while 1 T X/Y saddles fine-align B_∥ and thread mT flux B_⊥ through the TQDI loop. (Note: the right-hand Micro-Zoom die is rotated flat so B_∥ runs along +X and B_⊥ along +Y.)",
        focusOffset: [2.4, 0.3, 3.8]
    }, vectorMagGroup, [CRYO_X - 1.24, -1.52, 0.78]);

    // =========================================================================
    // PART 3: AMBER KAPTON DC LOOM & 15 mK MXC QFILTER-II (NO CRYO-CMOS MUX!)
    // =========================================================================
    const dcFilterGroup = new THREE.Group();

    const fischerFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.15, 12), darkSteelMat);
    fischerFlange.position.set(-0.56, ST300.y + 0.11, 0.50);
    const fischerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 10), kaptonMat);
    fischerCap.position.set(-0.56, ST300.y + 0.21, 0.50);
    dcFilterGroup.add(fischerFlange, fischerCap);

    const dcLoomUpper = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.56, ST300.y, 0.50),
        new THREE.Vector3(-0.58, ST4.y + 0.12, 0.52),
        new THREE.Vector3(-0.56, ST4.y, 0.50),
        new THREE.Vector3(-0.52, ST08.y + 0.06, 0.48),
        new THREE.Vector3(-0.48, ST08.y, 0.46),
        new THREE.Vector3(-0.48, mxcTopY + 0.10, 0.42)
    ]);
    dcFilterGroup.add(new THREE.Mesh(new THREE.TubeGeometry(dcLoomUpper, 28, 0.022, 6, false), kaptonMat));

    [[ST4.y + 0.11, -0.57, 0.51], [ST08.y + 0.08, -0.50, 0.47]].forEach(([by, bx, bz]) => {
        const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 12), solidGoldMat);
        bobbin.position.set(bx, by, bz);
        dcFilterGroup.add(bobbin);
    });

    // Bolted Gold 15 mK MXC QFilter-II Cutaway (RC low-pass + Cu-powder GHz absorber; NO Cryo-CMOS MUX!)
    const qfX = -0.48;
    const qfZ = 0.42;
    const qfHousing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.18, 0.30), solidGoldMat);
    qfHousing.position.set(qfX, mxcTopY + 0.09, qfZ);
    const qfCuPowder = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.032), cuPowderMat);
    qfCuPowder.position.set(qfX - 0.10, mxcTopY + 0.09, qfZ + 0.146);
    const qfRcBoard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.032), pcbSideMat);
    qfRcBoard.position.set(qfX + 0.10, mxcTopY + 0.09, qfZ + 0.146);
    const qfLid = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.024, 0.32), brassMat);
    qfLid.position.set(qfX, mxcTopY + 0.19, qfZ);
    dcFilterGroup.add(qfHousing, qfCuPowder, qfRcBoard, qfLid);

    // Dark pass-through grommet on MXC plate + Kapton DC flex routed behind cold finger into Puck Nano-D!
    const dcFeedGrommet = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.036, 10), darkSteelMat);
    dcFeedGrommet.position.set(-0.22, mxcTopY + 0.014, 0.24);
    dcFilterGroup.add(dcFeedGrommet);

    const dcDownColdFinger = new THREE.CatmullRomCurve3([
        new THREE.Vector3(qfX + 0.18, mxcTopY + 0.05, qfZ - 0.08),
        new THREE.Vector3(-0.22, mxcTopY + 0.02, 0.24),
        new THREE.Vector3(-0.08, mxcBotY - 0.12, -0.175),
        new THREE.Vector3(-0.06, -0.80, -0.175),
        new THREE.Vector3(-0.04, -1.60, -0.165),
        new THREE.Vector3(-0.01, MAG_MID_Y + PUCK.nanoDY + 0.015, -0.115),
        new THREE.Vector3(0.00, MAG_MID_Y + PUCK.nanoDY, 0.020)
    ]);
    dcFilterGroup.add(new THREE.Mesh(new THREE.TubeGeometry(dcDownColdFinger, 36, 0.016, 5, false), kaptonMat));

    cryoGroup.add(dcFilterGroup);
    reg({
        id: "dc-filter-loom",
        name: "DC Kapton Loom & 15 mK MXC QFilter-II Bank",
        stage: "Ultra-Low-Noise Analog Gate Filtering (RC + Cu-Powder)",
        realWorldLook: "300 K Fischer feedthrough → amber Kapton twisted-pair loom thermalized at 4 K & 0.8 K gold bobbins → bolted gold 15 mK MXC QFilter-II cutaway showing dark Cu-powder GHz absorber & RC board (deliberately no Cryo-CMOS MUX), routed cleanly behind the cold finger into the puck bottom Nano-D.",
        physics: "Heavy RC + copper-powder filtering blocks >90 GHz pair-breaking IR radiation and 300 K Johnson noise from reaching the InAs–Al wire plungers and TQDI dots—preserving ultra-quiet sub-µV gate stability needed to avoid false disorder-mimic states.",
        focusOffset: [1.8, 1.0, 3.0]
    }, dcFilterGroup, [CRYO_X - 0.58, 0.42, 0.96]);

    // =========================================================================
    // PART 4: FAST-BASEBAND CUTTER COAX & 776.5 MHz RF REFLECTOMETRY CHAIN
    //         RF-IN -> 15 mK MXC 20 dB Directional Coupler -> Puck SMP ->
    //         Reflected signal -> Pump Coupler -> Elevated 15 mK Cryoperm JTWPA
    //         -> MXC Isolator -> Lossless Ice-Cyan NbTi (15 mK->4 K ONLY!) ->
    //         4 K HEMT LNA -> CuNi -> 300 K IQ Demodulator!
    // =========================================================================
    const rfChainGroup = new THREE.Group();
    const hexAttenGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.16, 6);
    const smaFlangeGeo = new THREE.CylinderGeometry(0.040, 0.040, 0.14, 6);

    // 4a) Fast-Baseband Cutter-Pulse Coax (C_L, C_R -> Puck Top-Left SMP!)
    const cutX = -0.84;
    const cutZ = 0.14;
    const cutSmaTop = new THREE.Mesh(smaFlangeGeo, brassMat);
    cutSmaTop.position.set(cutX, ST300.y + 0.11, cutZ);
    rfChainGroup.add(cutSmaTop);

    const cutterCoaxCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(cutX, ST300.y, cutZ),
        new THREE.Vector3(cutX - 0.04, (ST300.y + ST4.y) * 0.5, cutZ + 0.03),
        new THREE.Vector3(cutX, ST4.y, cutZ),
        new THREE.Vector3(cutX + 0.03, (ST4.y + ST08.y) * 0.5, cutZ),
        new THREE.Vector3(cutX, ST08.y, cutZ),
        new THREE.Vector3(cutX, STMXC.y, cutZ),
        new THREE.Vector3(cutX, mxcBotY - 0.14, cutZ),
        new THREE.Vector3(-0.34, -0.34, 0.08),
        new THREE.Vector3(-0.20, -0.68, 0.05),
        new THREE.Vector3(PUCK.smpCutterX, MAG_MID_Y + PUCK.puckH * 0.5 + 0.06, 0.04)
    ]);
    rfChainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(cutterCoaxCurve, 44, 0.016, 5, false), coaxCuNiMat));

    [ST4.y - 0.09, mxcTopY + 0.06].forEach(ay => {
        const att = new THREE.Mesh(hexAttenGeo, brassMat);
        att.scale.set(0.88, 0.85, 0.88);
        att.position.set(cutX, ay, cutZ);
        rfChainGroup.add(att);
    });

    // 4b) 776.5 MHz RF-IN + 15 mK MXC 20 dB Directional Coupler + Pump Coupler +
    //     Elevated Cryoperm-Shielded 15 mK JTWPA + Isolator + Ice-Cyan NbTi + 4 K HEMT!
    const rfInX = 0.84;
    const rfInZ = 0.10;
    const dc20X = 0.60;
    const dc20Y = mxcTopY + 0.095;
    const dc20Z = 0.18;
    const pumpCoupX = 0.28;
    const pumpCoupY = mxcTopY + 0.090;
    const pumpCoupZ = 0.58;
    const jtwpaX = -0.02;
    const jtwpaY = mxcTopY + 0.28; // Perched high on OFHC Cu pedestal far above compensated 6 T magnet bore!
    const jtwpaZ = 0.56;
    const isoX = 0.54;
    const isoY = mxcTopY + 0.145;
    const isoZ = 0.58;
    const hemtX = 0.54;
    const hemtY = st4TopY + 0.18;
    const hemtZ = 0.50;
    const pumpInX = 0.78;
    const pumpInZ = -0.34;

    [
        [rfInX, rfInZ],
        [hemtX, hemtZ],
        [pumpInX, pumpInZ]
    ].forEach(([sx, sz]) => {
        const sma = new THREE.Mesh(smaFlangeGeo, brassMat);
        sma.position.set(sx, ST300.y + 0.11, sz);
        rfChainGroup.add(sma);
    });

    // 15 mK MXC 20 dB Reflectometry Directional Coupler (right-mid MXC + cold 50 Ω terminator)
    const dc20Foot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.026, 0.18), copperMat);
    dc20Foot.position.set(dc20X, mxcTopY + 0.013, dc20Z);
    const dc20Mat = solidGoldMat.clone();
    const dc20Body = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.14), dc20Mat);
    dc20Body.position.set(dc20X, dc20Y, dc20Z);
    const dc20Term = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.075, 6), eccosorbMat);
    dc20Term.rotation.z = Math.PI / 2;
    dc20Term.position.set(dc20X - 0.145, dc20Y, dc20Z);
    rfChainGroup.add(dc20Foot, dc20Body, dc20Term);

    // 15 mK JTWPA Pump Directional Coupler (front-center-right MXC)
    const pumpFoot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.026, 0.16), copperMat);
    pumpFoot.position.set(pumpCoupX, mxcTopY + 0.013, pumpCoupZ);
    const pumpCoupBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.12), brassMat);
    pumpCoupBody.position.set(pumpCoupX, pumpCoupY, pumpCoupZ);
    const pumpTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.06, 6), eccosorbMat);
    pumpTerm.rotation.x = Math.PI / 2;
    pumpTerm.position.set(pumpCoupX, pumpCoupY, pumpCoupZ + 0.085);
    rfChainGroup.add(pumpFoot, pumpCoupBody, pumpTerm);

    // Elevated Cryoperm-Shielded 15 mK JTWPA (mounted high on gold/Cu pedestal far above magnet bore!)
    const jtwpaPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.11, 0.17, 12), copperMat);
    jtwpaPedestal.position.set(jtwpaX, mxcTopY + 0.085, jtwpaZ);
    const jtwpaPlate = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.028, 0.20), solidGoldMat);
    jtwpaPlate.position.set(jtwpaX, mxcTopY + 0.18, jtwpaZ);
    const jtwpaShieldMat = cryopermMat.clone();
    const jtwpaShield = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.17, 0.18), jtwpaShieldMat);
    jtwpaShield.position.set(jtwpaX, jtwpaY, jtwpaZ);
    // Front cutaway window revealing internal copper JTWPA cavity & superconducting chip
    const jtwpaCoreMat = cadMat(0xf59e0b, { emissive: 0xd97706, emissiveIntensity: 0.25, shininess: 54, specular: 0xfef3c7 });
    const jtwpaCore = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.085, 0.026), jtwpaCoreMat);
    jtwpaCore.position.set(jtwpaX, jtwpaY, jtwpaZ + 0.084);
    rfChainGroup.add(jtwpaPedestal, jtwpaPlate, jtwpaShield, jtwpaCore);

    // 15 mK Cryogenic Ferrite Isolator / Circulator (front-right MXC + black Port-3 50 Ω terminator!)
    const isoFoot = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.030, 0.18), solidGoldMat);
    isoFoot.position.set(isoX, mxcTopY + 0.015, isoZ);
    const isoBody = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.18, 0.14), brassMat);
    isoBody.position.set(isoX, isoY, isoZ);
    const isoCover = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.022), solidGoldMat);
    isoCover.position.set(isoX, isoY, isoZ + 0.072);
    const isoTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.072, 6), eccosorbMat);
    isoTerm.rotation.x = Math.PI / 2;
    isoTerm.position.set(isoX, isoY, isoZ + 0.115);
    rfChainGroup.add(isoFoot, isoBody, isoCover, isoTerm);

    // 4 K Cryogenic HEMT LNA (bolted flush on 4 K plate with OFHC Cu L-bracket!)
    const hemtMat = hemtBlueMat.clone();
    const hemtFlange = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.044, 0.22), solidGoldMat);
    hemtFlange.position.set(hemtX, st4TopY + 0.022, hemtZ);
    const hemtBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.16), hemtMat);
    hemtBody.position.set(hemtX, hemtY, hemtZ);
    const hemtBias = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.08, 0.06), brassMat);
    hemtBias.position.set(hemtX + 0.17, hemtY, hemtZ);
    const hemtOutSma = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.055, 6), brassMat);
    hemtOutSma.position.set(hemtX, hemtY + 0.15, hemtZ);
    rfChainGroup.add(hemtFlange, hemtBody, hemtBias, hemtOutSma);

    // RF-IN curve (300 K -> 4 K & 0.8 K attens -> 15 mK 20 dB Directional Coupler -> Puck top-right SMP!)
    const rfInCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(rfInX, ST300.y, rfInZ),
        new THREE.Vector3(rfInX + 0.04, (ST300.y + ST4.y) * 0.5, rfInZ),
        new THREE.Vector3(rfInX, ST4.y, rfInZ),
        new THREE.Vector3(rfInX - 0.03, (ST4.y + ST08.y) * 0.5, rfInZ + 0.03),
        new THREE.Vector3(rfInX, ST08.y, rfInZ),
        new THREE.Vector3(rfInX - 0.06, mxcTopY + 0.14, 0.16),
        new THREE.Vector3(dc20X + 0.11, dc20Y, dc20Z),
        new THREE.Vector3(dc20X, dc20Y - 0.06, dc20Z),
        new THREE.Vector3(0.46, mxcBotY - 0.16, 0.14),
        new THREE.Vector3(0.22, -0.66, 0.06),
        new THREE.Vector3(PUCK.smpRfResX, MAG_MID_Y + PUCK.puckH * 0.5 + 0.06, 0.04)
    ]);
    rfChainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rfInCurve, 48, 0.016, 5, false), coaxCuNiMat));

    [ST4.y - 0.09, ST08.y - 0.08].forEach(ay => {
        const att = new THREE.Mesh(hexAttenGeo, brassMat);
        att.position.set(rfInX, ay, rfInZ);
        rfChainGroup.add(att);
    });

    // JTWPA Pump Coax (300 K rear-right -> 4 K / Still / MXC attens -> Pump Directional Coupler!)
    const pumpCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(pumpInX, ST300.y, pumpInZ),
        new THREE.Vector3(pumpInX, ST4.y, pumpInZ),
        new THREE.Vector3(pumpInX, ST08.y, pumpInZ),
        new THREE.Vector3(pumpInX, mxcTopY + 0.08, pumpInZ),
        new THREE.Vector3(0.42, mxcTopY + 0.08, 0.02),
        new THREE.Vector3(pumpCoupX, pumpCoupY, pumpCoupZ - 0.06)
    ]);
    rfChainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(pumpCurve, 32, 0.013, 5, false), coaxCuNiMat));
    [ST4.y - 0.09, ST08.y - 0.08].forEach(ay => {
        const pAtt = new THREE.Mesh(hexAttenGeo, brassMat);
        pAtt.scale.set(0.78, 0.80, 0.78);
        pAtt.position.set(pumpInX, ay, pumpInZ);
        rfChainGroup.add(pAtt);
    });

    // Reflected 776.5 MHz Return Chain (Puck SMP -> 20 dB Coupler -> Pump Coupler ->
    // Elevated 15 mK Cryoperm JTWPA -> MXC Isolator -> Lossless Ice-Cyan NbTi STRICTLY 15 mK->4 K!)
    const rfOutNbtiMxcPts = [
        new THREE.Vector3(dc20X, dc20Y + 0.065, dc20Z + 0.05),
        new THREE.Vector3(0.46, mxcTopY + 0.14, 0.36),
        new THREE.Vector3(pumpCoupX + 0.08, pumpCoupY + 0.02, pumpCoupZ),
        new THREE.Vector3(pumpCoupX - 0.08, pumpCoupY + 0.08, pumpCoupZ),
        new THREE.Vector3(jtwpaX + 0.13, jtwpaY, jtwpaZ),
        new THREE.Vector3(jtwpaX - 0.13, jtwpaY + 0.02, jtwpaZ),
        new THREE.Vector3(jtwpaX - 0.16, jtwpaY + 0.12, jtwpaZ - 0.10),
        new THREE.Vector3(0.24, jtwpaY + 0.13, 0.42),
        new THREE.Vector3(isoX - 0.09, isoY + 0.04, isoZ),
        new THREE.Vector3(isoX, isoY + 0.095, isoZ),
        new THREE.Vector3(isoX + 0.02, (ST08.y + STMXC.y) * 0.5, isoZ - 0.02),
        new THREE.Vector3(isoX, ST08.y, isoZ - 0.04),
        new THREE.Vector3(hemtX - 0.03, (ST4.y + ST08.y) * 0.5, hemtZ + 0.02),
        new THREE.Vector3(hemtX, st4TopY + 0.07, hemtZ)
    ];
    rfChainGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rfOutNbtiMxcPts), 46, 0.018, 6, false),
        nbtiCoaxMat
    ));

    // Upper RF-OUT segment (4 K HEMT -> 300 K IQ Demodulator): switches to silver CuNi/SS (NbTi T_c ≈ 9.2 K!)
    const rfOutUpperPts = [
        new THREE.Vector3(hemtX, hemtY + 0.14, hemtZ),
        new THREE.Vector3(hemtX + 0.03, (ST300.y + ST4.y) * 0.5, hemtZ),
        new THREE.Vector3(hemtX, ST300.y, hemtZ)
    ];
    rfChainGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rfOutUpperPts), 16, 0.017, 6, false),
        coaxCuNiMat
    ));

    // Full reflected path for Stage 3 readout orb + exact JTWPA & 4 K HEMT u-thresholds!
    const rfOutFullCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(PUCK.smpRfResX, MAG_MID_Y + PUCK.puckH * 0.5 + 0.06, 0.04),
        new THREE.Vector3(0.22, -0.66, 0.06),
        new THREE.Vector3(0.46, mxcBotY - 0.16, 0.14),
        ...rfOutNbtiMxcPts,
        ...rfOutUpperPts
    ]);

    function findCurveParamNear(curve, targetPos) {
        let bestU = 0.5;
        let bestD = Infinity;
        for (let i = 0; i <= 140; i++) {
            const u = i / 140;
            const d = curve.getPointAt(u).distanceTo(targetPos);
            if (d < bestD) { bestD = d; bestU = u; }
        }
        return bestU;
    }
    const uJtwpaGain = findCurveParamNear(rfOutFullCurve, new THREE.Vector3(jtwpaX, jtwpaY, jtwpaZ));
    const uHemtGain = findCurveParamNear(rfOutFullCurve, new THREE.Vector3(hemtX, hemtY, hemtZ));

    cryoGroup.add(rfChainGroup);
    reg({
        id: "rf-reflectometry-chain",
        name: "776.5 MHz RF Reflectometry, 15 mK JTWPA & 4 K HEMT",
        stage: "20 dB Coupler → Cryoperm JTWPA → Isolator → NbTi → 4 K HEMT",
        realWorldLook: "Left fast-baseband cutter-pulse coax + right attenuated 776.5 MHz RF-IN coax feeding a 15 mK 20 dB directional coupler; reflected carrier routes via pump coupler into an elevated Cryoperm-shielded 15 mK JTWPA (perched high above the compensated magnet bore) → cryogenic isolator → lossless ice-cyan NbTi coax (15 mK→4 K ONLY!) → 4 K HEMT LNA → CuNi coax to 300 K IQ demodulator.",
        physics: "Single-port overcoupled reflectometry (Q_L = 48.5) resolves ΔC_Q ≈ 1.02 fF (Δf_r = −1.082 MHz, Δθ_RF = 16.83°, |ΔS₁₁| = 0.249) with quantum-limited SNR in sub-microsecond single-shot integration.",
        focusOffset: [2.2, 0.8, 3.6]
    }, rfChainGroup, [CRYO_X + 0.64, 1.98, 0.78]);

    // =========================================================================
    // PART 5: 15 mK COLD FINGER & VERTICAL SLOTTED ROGERS RO4350B SAMPLE PUCK
    //         Descends axially inside 6-1-1 T magnet bore across clear vacuum
    //         gap (r_bore = 0.62 — zero 4 K short!), holding vertical InP/InAs-Al
    //         die + off-chip 115 nH NbTiN spiral chiplet + 20 kΩ SMD bias-tee!
    // =========================================================================
    const coldFingerGroup = new THREE.Group();

    const cfCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.09, 18), solidGoldMat);
    cfCollar.position.set(0, mxcBotY - 0.045, -0.10);
    const cfShaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.90, 0.10), solidGoldMat);
    cfShaft.position.set(0, mxcBotY - 0.49, -0.10);
    coldFingerGroup.add(cfCollar, cfShaft);

    const encW = PUCK.puckW + 0.12;
    const encH = PUCK.puckH + 0.12;
    const encBack = new THREE.Mesh(new THREE.BoxGeometry(encW, encH, 0.065), solidGoldMat);
    encBack.position.set(0, MAG_MID_Y, -0.075);
    const encTop = new THREE.Mesh(new THREE.BoxGeometry(encW, 0.045, 0.18), brassMat);
    encTop.position.set(0, MAG_MID_Y + encH * 0.5 - 0.02, -0.01);
    const encBot = new THREE.Mesh(new THREE.BoxGeometry(encW, 0.045, 0.18), brassMat);
    encBot.position.set(0, MAG_MID_Y - encH * 0.5 + 0.02, -0.01);
    const encSideL = new THREE.Mesh(new THREE.BoxGeometry(0.045, encH, 0.16), brassMat);
    encSideL.position.set(-encW * 0.5 + 0.022, MAG_MID_Y, -0.02);
    const encSideR = encSideL.clone();
    encSideR.position.x = +encW * 0.5 - 0.022;
    coldFingerGroup.add(encBack, encTop, encBot, encSideL, encSideR);

    // Vertical Slotted Rogers RO4350B Sample Puck (+Z Facing!)
    const puckFrontMat = cadMat(0xffffff, {
        map: getTopologicalPcbPuckTexture(),
        shininess: 36,
        specular: 0x64748b
    });
    const puckMesh = new THREE.Mesh(
        new THREE.BoxGeometry(PUCK.puckW, PUCK.puckH, 0.044),
        [pcbSideMat, pcbSideMat, pcbSideMat, pcbSideMat, puckFrontMat, pcbSideMat]
    );
    puckMesh.position.set(0, MAG_MID_Y, 0.005);
    coldFingerGroup.add(puckMesh);

    // 4 Corner Non-Magnetic BeCu / Ti Mounting Screws
    PUCK.screwCoords.forEach(([sx, sy]) => {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.028, 10), brassMat);
        sc.rotation.x = Math.PI / 2;
        sc.position.set(sx, MAG_MID_Y + sy, 0.032);
        coldFingerGroup.add(sc);
    });

    // 2 Top Non-Magnetic SMP Launchers (Cutter & 776.5 MHz RF Reflectometry)
    [PUCK.smpCutterX, PUCK.smpRfResX].forEach(sx => {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.10, 8), solidGoldMat);
        barrel.position.set(sx, MAG_MID_Y + PUCK.puckH * 0.5 + 0.04, 0.035);
        coldFingerGroup.add(barrel);
    });

    // 3D Micro-Relief Recessed Vertical InP/InAs–Al Die + Vertical Al Strip + Grounded Stub + Mini TQDI + Off-Chip 115 nH NbTiN Chiplet + SMDs!
    const miniInpDie = new THREE.Mesh(
        new THREE.BoxGeometry(PUCK.dieW * 0.94, PUCK.dieH * 0.94, 0.016),
        inpSubMat
    );
    miniInpDie.position.set(PUCK.dieCx, MAG_MID_Y + PUCK.dieCy, 0.030);
    const miniAlStrip = new THREE.Mesh(new THREE.BoxGeometry(0.016, PUCK.dieH * 0.72, 0.008), alMirrorMat);
    miniAlStrip.position.set(PUCK.dieCx - 0.020, MAG_MID_Y + PUCK.dieCy, 0.040);
    const miniAlGndStub = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.018, 0.007), alMirrorMat);
    miniAlGndStub.position.set(PUCK.dieCx - 0.052, MAG_MID_Y + PUCK.dieCy, 0.040);
    const miniTqdiCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(PUCK.dieCx - 0.012, MAG_MID_Y + PUCK.dieH * 0.30, 0.041),
        new THREE.Vector3(PUCK.dieCx + 0.032, MAG_MID_Y + PUCK.dieH * 0.16, 0.041),
        new THREE.Vector3(PUCK.dieCx + 0.046, MAG_MID_Y, 0.041),
        new THREE.Vector3(PUCK.dieCx + 0.032, MAG_MID_Y - PUCK.dieH * 0.16, 0.041),
        new THREE.Vector3(PUCK.dieCx - 0.012, MAG_MID_Y - PUCK.dieH * 0.30, 0.041)
    ]);
    const miniTqdiLoop = new THREE.Mesh(new THREE.TubeGeometry(miniTqdiCurve, 18, 0.0042, 4, false), ohmicCyanMat);
    const miniQd2Pad = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.024, 0.008), solidGoldMat);
    miniQd2Pad.position.set(PUCK.dieCx + PUCK.dieW * 0.40, MAG_MID_Y + PUCK.dieCy, 0.040);
    const miniEndDotTop = new THREE.Mesh(new THREE.SphereGeometry(0.010, 6, 6), layer1GoldMat);
    miniEndDotTop.position.set(PUCK.dieCx - 0.020, MAG_MID_Y + PUCK.dieH * 0.32, 0.043);
    const miniEndDotBot = miniEndDotTop.clone();
    miniEndDotBot.position.y = MAG_MID_Y - PUCK.dieH * 0.32;
    coldFingerGroup.add(miniAlGndStub, miniTqdiLoop, miniQd2Pad, miniEndDotTop, miniEndDotBot);

    const miniSpiralChiplet = new THREE.Mesh(
        new THREE.BoxGeometry(PUCK.spiralW * 0.92, PUCK.spiralH * 0.92, 0.018),
        chipletSubMat
    );
    miniSpiralChiplet.position.set(PUCK.spiralPos[0], MAG_MID_Y + PUCK.spiralPos[1], 0.031);

    // Crisp 3D miniature 5-turn silver NbTiN spiral relief right on the front face of the puck chiplet!
    const puckSpiralPts = [];
    for (let i = 0; i <= 72; i++) {
        const u = i / 72;
        const ang = u * Math.PI * 2 * 4.5;
        const rx = 0.008 + u * (PUCK.spiralW * 0.36);
        const ry = 0.008 + u * (PUCK.spiralH * 0.36);
        puckSpiralPts.push(new THREE.Vector3(
            PUCK.spiralPos[0] + Math.cos(ang) * rx,
            MAG_MID_Y + PUCK.spiralPos[1] + Math.sin(ang) * ry,
            0.042
        ));
    }
    const puckSpiralMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(puckSpiralPts), 64, 0.0032, 4, false),
        nbtinSpiralMat
    );
    coldFingerGroup.add(puckSpiralMesh);

    // Tiny 3D gold wirebond bridging vertical InP die QD2 pad -> adjacent 115 nH NbTiN spiral chiplet!
    const puckQd2Bond = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(PUCK.dieCx + PUCK.dieW * 0.44, MAG_MID_Y + PUCK.dieCy, 0.038),
        new THREE.Vector3(0.055, MAG_MID_Y + 0.01, 0.068),
        new THREE.Vector3(PUCK.spiralPos[0] - PUCK.spiralW * 0.42, MAG_MID_Y + PUCK.spiralPos[1], 0.038)
    );
    const puckQd2BondMesh = new THREE.Mesh(new THREE.TubeGeometry(puckQd2Bond, 8, 0.0045, 4, false), solidGoldMat);

    // 20 kΩ SMD bias-tee resistor & NP0 coupling cap + Bottom Nano-D DC Header
    const puckBiasR = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.048, 0.022), anodizedMat);
    puckBiasR.position.set(PUCK.biasTeeR[0], MAG_MID_Y + PUCK.biasTeeR[1], 0.035);
    const puckBiasC = new THREE.Mesh(new THREE.BoxGeometry(0.030, 0.044, 0.022), copperMat);
    puckBiasC.position.set(PUCK.biasTeeC[0], MAG_MID_Y + PUCK.biasTeeC[1], 0.035);
    const nanoDBody = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.055, 0.045), darkSteelMat);
    nanoDBody.position.set(0, MAG_MID_Y + PUCK.nanoDY, 0.042);

    coldFingerGroup.add(miniInpDie, miniAlStrip, miniSpiralChiplet, puckQd2BondMesh, puckBiasR, puckBiasC, nanoDBody);

    // Perimeter wirebond arcs on top/bottom/left of vertical InP die
    [-0.05, 0.0, 0.05].forEach(off => {
        const wbTop = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(PUCK.dieCx + off, MAG_MID_Y + 0.11, 0.038),
            new THREE.Vector3(PUCK.dieCx + off, MAG_MID_Y + 0.145, 0.060),
            new THREE.Vector3(PUCK.dieCx + off, MAG_MID_Y + 0.165, 0.030)
        );
        const wbBot = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(PUCK.dieCx + off, MAG_MID_Y - 0.11, 0.038),
            new THREE.Vector3(PUCK.dieCx + off, MAG_MID_Y - 0.145, 0.060),
            new THREE.Vector3(PUCK.dieCx + off, MAG_MID_Y - 0.165, 0.030)
        );
        coldFingerGroup.add(
            new THREE.Mesh(new THREE.TubeGeometry(wbTop, 6, 0.004, 4, false), solidGoldMat),
            new THREE.Mesh(new THREE.TubeGeometry(wbBot, 6, 0.004, 4, false), solidGoldMat)
        );
    });

    // Dedicated front pick volume over vertical puck so clicking #5 inside magnet bore is effortless!
    const puckPickBox = new THREE.Mesh(new THREE.BoxGeometry(PUCK.puckW + 0.06, PUCK.puckH + 0.06, 0.18), pickInvisibleMat);
    puckPickBox.position.set(0, MAG_MID_Y, 0.05);
    coldFingerGroup.add(puckPickBox);

    cryoGroup.add(coldFingerGroup);
    reg({
        id: "cold-finger-pcb-resonator",
        name: "15 mK Cold Finger & Vertical Rogers RO4350B Puck",
        stage: "Vertical InP/InAs–Al Die · Off-Chip 115 nH NbTiN · 20 kΩ Bias-Tee",
        realWorldLook: "Gold OFHC copper 15 mK cold finger inside the 6-1-1 T magnet bore across a clear vacuum gap, mounting a cutaway RF/IR box and vertical slotted Rogers RO4350B puck with recessed InP/InAs–Al die (3.0 µm Al strip oriented VERTICALLY along the 6 T Z-solenoid axis), adjacent off-chip 115 nH NbTiN spiral resonator chiplet (776.5 MHz), 20 kΩ SMD bias-tee, top SMPs, bottom Nano-D, and BeCu/Ti screws.",
        physics: "Vertical mounting aligns the 3.0 µm Al strip strictly with the 6 T Z-solenoid while radial ENIG ground-plane slots suppress eddy-current heating during B_∥ sweeps. (The right-hand Micro-Zoom die is rotated flat so the same 3.0 µm strip runs horizontally along ±X with B_∥ along +X and B_⊥ along +Y.)",
        focusTarget: [CRYO_X, MAG_MID_Y, 0.05],
        focusOffset: [0.35, 0.25, 2.35]
    }, coldFingerGroup, [CRYO_X + 0.14, -0.82, 0.48]);

    // =========================================================================
    // RIGHT-HAND DEAD-LEVEL SYMMETRIC MICRO-ZOOM PLANAR InAs/Al 2DEG INTERFEROMETER
    //   pos = (2.92, -0.96, 0.25), rotation.set(0.45, 0, 0) (pure X-pitch!)
    //   Die rotated flat: 3.0 µm Al strip runs horizontally (±X), B_∥ along +X, B_⊥ along +Y!
    // =========================================================================
    const zoomGroup = new THREE.Group();
    zoomGroup.position.set(2.92, -0.96, 0.25);
    zoomGroup.rotation.set(0.45, 0, 0);
    root.add(zoomGroup);
    zoomGroup.updateMatrixWorld(true);

    // Amber dashed zoomLine connecting vertical puck inside magnet bore -> Micro-Zoom left edge!
    const zoomLeftAnchor = zoomGroup.localToWorld(new THREE.Vector3(-1.72, -0.10, 0.0));
    const zoomLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(CRYO_X + 0.32, MAG_MID_Y, 0.05),
        zoomLeftAnchor
    ]);
    const zoomLineMat = new THREE.LineDashedMaterial({
        color: 0xfbbf24,
        dashSize: 0.13,
        gapSize: 0.08,
        transparent: true,
        opacity: 0.88
    });
    const zoomLine = new THREE.Line(zoomLineGeo, zoomLineMat);
    zoomLine.computeLineDistances();
    root.add(zoomLine);

    // Front-hemisphere auto-hiding Micro-Zoom Title Badge (centered cleanly over die + NbTiN chiplet for 1440px, 1024px & 390px!)
    const microBadge = makeLabel3D(
        "Planar InAs/Al 2DEG Parity Interferometer",
        "3.0 µm Grounded Al · TQDI (QD1–QD3) · 776.5 MHz"
    );
    microBadge.position.set(0.22, 1.00, -1.56);
    zoomGroup.add(microBadge);

    // Shared Micro-Zoom Epitaxial Stack & Planar Device Constants
    const DIE_W = 2.94;
    const DIE_D = 2.24;
    const Y_WELL = -0.14;  // Center of 9.1 nm InAs 2DEG well ([-0.22 .. -0.06])
    const Y_D1 = 0.060;    // Exact top surface of Dielectric 1 (~2 nm AlO_x + 10 nm HfO_x)
    const WIRE_Z = -0.34;  // 3.0 µm epitaxial Al strip axis
    const WIRE_LEN = 2.28; // [-1.14 .. +1.14] => exact 3.00 µm (60 sites at a = 50 nm!)
    const QD1_POS = [-0.84, Y_WELL, 0.30];
    const QD2_POS = [ 0.00, Y_WELL, 0.50];
    const QD3_POS = [ 0.84, Y_WELL, 0.30];

    // =========================================================================
    // PART 6: FLUSH MBE InP / InAlAs / 9.1 nm InAs 2DEG / DIELECTRIC 1 STACK
    //         Upper translucent layers strictly noRaycast = true so internal
    //         60-site BdG & TQDI dots are never blocked!
    // =========================================================================
    const heteroGroup = new THREE.Group();

    // Machined carrier tray cradling the InP/InAs–Al die flush
    const carrierBase = new THREE.Mesh(new THREE.BoxGeometry(DIE_W + 0.28, 0.13, DIE_D + 0.28), anodizedMat);
    carrierBase.position.y = -0.585;
    const carrierRim = new THREE.Mesh(new THREE.BoxGeometry(DIE_W + 0.24, 0.06, DIE_D + 0.24), darkSteelMat);
    carrierRim.position.y = -0.50;
    heteroGroup.add(carrierBase, carrierRim);
    [[-1.56, -1.16], [1.56, -1.16], [-1.56, 1.16], [1.56, 1.16]].forEach(([sx, sz]) => {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 10), stainlessMat);
        sc.position.set(sx, -0.49, sz);
        heteroGroup.add(sc);
    });

    // Layer A: Semi-insulating InP + graded InAlAs + 25 nm In_{0.845}Al_{0.155}As lower barrier (y ∈ [-0.52 .. -0.22])
    const inpLower = new THREE.Mesh(new THREE.BoxGeometry(DIE_W, 0.30, DIE_D), inpSubMat);
    inpLower.position.y = -0.37;
    const inpEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(DIE_W, 0.30, DIE_D)),
        new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.44 })
    );
    inpEdges.position.y = -0.37;
    inpEdges.userData.noRaycast = true;

    // Layer B: Translucent 9.1 nm InAs 2DEG Quantum Well (y ∈ [-0.22 .. -0.06], noRaycast = true!)
    const inasWellMat = cadMat(0x0284c7, { transparent: true, opacity: 0.24, depthWrite: false });
    const inasWell = new THREE.Mesh(new THREE.BoxGeometry(DIE_W + 0.008, 0.16, DIE_D + 0.008), inasWellMat);
    inasWell.position.y = Y_WELL;
    inasWell.userData.noRaycast = true;
    const wellEdgesMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.56 });
    const wellEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(DIE_W + 0.008, 0.16, DIE_D + 0.008)),
        wellEdgesMat
    );
    wellEdges.position.y = Y_WELL;
    wellEdges.userData.noRaycast = true;

    // Layer C: Translucent 6 nm In_{0.88}Al_{0.12}As Top Barrier (y ∈ [-0.06 .. +0.01], noRaycast = true!)
    const topBarrier = new THREE.Mesh(
        new THREE.BoxGeometry(DIE_W, 0.07, DIE_D),
        cadMat(0x475569, { transparent: true, opacity: 0.24, depthWrite: false })
    );
    topBarrier.position.y = -0.025;
    topBarrier.userData.noRaycast = true;

    // Layer D: Dielectric 1 (~2 nm AlO_x + 10 nm HfO_x, y ∈ [+0.01 .. +0.060], noRaycast = true!)
    const dielectric1 = new THREE.Mesh(
        new THREE.BoxGeometry(DIE_W, 0.05, DIE_D),
        cadMat(0x93c5fd, { transparent: true, opacity: 0.24, depthWrite: false })
    );
    dielectric1.position.y = 0.035;
    dielectric1.userData.noRaycast = true;

    // Front cutaway pick strip along layered cross-section so clicking the stack face hits #6 cleanly!
    const stackFrontPick = new THREE.Mesh(new THREE.BoxGeometry(DIE_W, 0.56, 0.16), pickInvisibleMat);
    stackFrontPick.position.set(0, -0.24, DIE_D * 0.5 - 0.04);

    heteroGroup.add(inpLower, inpEdges, inasWell, wellEdges, topBarrier, dielectric1, stackFrontPick);
    zoomGroup.add(heteroGroup);

    zoomGroup.updateMatrixWorld(true);
    const pin6World = zoomGroup.localToWorld(new THREE.Vector3(-1.38, -0.20, 1.06));
    reg({
        id: "inp-inas-2deg-stack",
        name: "InP / InAlAs / 9.1 nm InAs 2DEG & Dielectric 1",
        stage: "Flush MBE Heterostructure Cutaway (AlO_x + HfO_x)",
        realWorldLook: "Flush MBE epitaxial stack cradled in a machined carrier: semi-insulating InP + graded InAlAs + 25 nm In_{0.845}Al_{0.155}As lower barrier, translucent 9.1 nm InAs 2DEG quantum well, 6 nm In_{0.88}Al_{0.12}As top barrier, and ALD Dielectric 1 (~2 nm AlO_x + 10 nm HfO_x).",
        physics: "Shallow 9.1 nm InAs 2DEG combines strong Rashba spin-orbit coupling (α_R = 18 meV·nm), light effective mass (m* = 0.023 m_e), and hybridized g* = 9.0, while remote ionized donor disorder ($\\ell_c \\approx 65$ nm) limits topological gap uniformity.",
        focusOffset: [0.25, 2.35, 4.15]
    }, heteroGroup, [pin6World.x, pin6World.y, pin6World.z]);

    // =========================================================================
    // PART 7: MIRROR-BRIGHT IN-SITU 3.0 µm GROUNDED EPITAXIAL Al STRIP,
    //         ±X NORMAL 2DEG OHMICS (TGP) & HORIZONTAL B_∥ VECTOR ARROW
    // =========================================================================
    const alStripGroup = new THREE.Group();
    const AL_STRIP_Z = WIRE_Z - 0.035; // Sleek 60 nm strip seated just behind illuminated 2DEG BdG density trace

    // Mirror-bright 60 nm × 6.5 nm × 3.0 µm epitaxial Al strip directly atop top barrier (y ∈ [0.012 .. 0.064])
    const alStripMat = alMirrorMat.clone();
    const alStripMesh = new THREE.Mesh(new THREE.BoxGeometry(WIRE_LEN, 0.052, 0.105), alStripMat);
    alStripMesh.position.set(0, 0.038, AL_STRIP_Z);

    // Rear center grounded Al superconducting contact stem & pad (Aghaee Nature 2025 single-wire prototype!)
    const alGndStem = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.052, 0.44), alStripMat);
    alGndStem.position.set(0, 0.040, AL_STRIP_Z - 0.25);
    const alGndPad = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.056, 0.26), alStripMat);
    alGndPad.position.set(0, 0.042, -0.92);
    // Grounding via plugs anchoring rear Al pad cleanly to substrate ground
    [-0.18, 0.18].forEach(vx => {
        const via = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.085, 8), solidGoldMat);
        via.position.set(vx, 0.060, -0.92);
        alStripGroup.add(via);
    });
    // Snug invisible pick volumes along Al strip & grounded contact pad so clicking #7 hits reliably!
    const alStripPick = new THREE.Mesh(new THREE.BoxGeometry(WIRE_LEN * 0.72, 0.12, 0.16), pickInvisibleMat);
    alStripPick.position.set(0, 0.06, AL_STRIP_Z);
    const alGndPick = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.16, 0.66), pickInvisibleMat);
    alGndPick.position.set(0, 0.07, -0.74);
    alStripGroup.add(alStripMesh, alGndStem, alGndPad, alStripPick, alGndPick);

    // Left & Right Normal 2DEG Ohmic Contacts at ±X wire ends (3-terminal TGP spectroscopy G_LL, G_RR, G_LR, G_RL!)
    [-1, 1].forEach(side => {
        const ox = side * 1.36;
        const nWell = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.30), ohmicCyanMat);
        nWell.position.set(ox, -0.09, WIRE_Z);
        [-0.07, 0.07].forEach(vz => {
            const via = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.09, 8), copperMat);
            via.position.set(ox, 0.065, WIRE_Z + vz);
            alStripGroup.add(via);
        });
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.034, 0.28), ohmicCyanMat);
        cap.position.set(ox, Y_D1 + 0.024, WIRE_Z);
        alStripGroup.add(nWell, cap);
    });

    // Horizontal B_∥ Vector Arrow along +X (Micro-Zoom die is rotated flat; noRaycast = true!)
    const microBParMat = cadMat(0x38bdf8, {
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        transparent: true,
        opacity: 0.85
    });
    const microBParGroup = new THREE.Group();
    microBParGroup.position.set(-0.95, 0.38, -0.78);
    const bParShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.0, 8), microBParMat);
    bParShaft.rotation.z = -Math.PI / 2;
    bParShaft.position.x = 0.50;
    const bParHead = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.14, 10), microBParMat);
    bParHead.rotation.z = -Math.PI / 2;
    bParHead.position.x = 1.06;
    bParShaft.userData.noRaycast = true;
    bParHead.userData.noRaycast = true;
    microBParGroup.add(bParShaft, bParHead);
    alStripGroup.add(microBParGroup);

    zoomGroup.add(alStripGroup);
    const pin7World = zoomGroup.localToWorld(new THREE.Vector3(0.00, 0.11, -0.88));
    reg({
        id: "epitaxial-al-strip",
        name: "3.0 µm Grounded Epitaxial Al Strip & ±X TGP Ohmics",
        stage: "In-Situ 60×6.5 nm Al · Δ(B) = Δ₀√(1 − B²/B²_{c,∥})",
        realWorldLook: "Mirror-bright 60 nm × 6.5 nm × 3.0 µm epitaxial Al strip grown in-situ atop the InAs/InAlAs barrier, linked at rear center to a grounded Al superconducting pad (Aghaee Nature 2025 single-wire prototype) and flanked at ±X ends by cyan normal 2DEG ohmic contacts (3-terminal TGP conductance G_LL, G_RR, G_LR, G_RL) plus the horizontal B_∥ vector arrow.",
        physics: "Thin 6.5 nm Al withstands B_{c,∥} = 2.50 T before Pauli/orbital pair-breaking collapses Δ(B) → 0. While this single-wire prototype grounds the Al strip, scalable topological qubits (Karzig PRB 2017; two-wire H-Tetron) float the Al island (E_C > 0) so charging energy blocks external quasiparticles. (Note: die is rotated flat here so B_∥ points along +X.)",
        focusOffset: [0.0, 2.05, 3.45]
    }, alStripGroup, [pin7World.x, pin7World.y, pin7World.z]);

    // =========================================================================
    // PART 8: PLANAR GOLD GATE LAYER 1 (WIRE DEPLETION & QD1–QD3 PLUNGERS) +
    //         TRANSLUCENT DIELECTRIC 2 (15 nm AlO_x)
    //         Zero Layer-1 short circuits! QD1 routes cleanly leftward under
    //         cutter C_L, QD3 routes cleanly rightward under cutter C_R, and
    //         QD2 routes forward then rightward under barrier t_23 & C_R!
    // =========================================================================
    const layer1Group = new THREE.Group();
    const L1_H = 0.040;
    const L1_Y = Y_D1 + L1_H * 0.5; // 0.080

    // Rear wire-depletion / chemical-potential plunger comb fingers (WP1–WP4 flanking grounded Al stem!)
    [-0.90, -0.46, 0.46, 0.90].forEach(wx => {
        const finger = new THREE.Mesh(new THREE.BoxGeometry(0.24, L1_H, 0.52), layer1GoldMat);
        finger.position.set(wx, L1_Y, -0.75);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.26, L1_H * 0.85, 0.14), layer1GoldMat);
        pad.position.set(wx, L1_Y - 0.002, -1.03);
        layer1Group.add(finger, pad);
    });

    // Front QD1, QD2, QD3 Golden Plunger Fingers atop Dielectric 1 (100% electrically isolated in Layer 1!)
    // QD1 plunger (-0.84, z = 0.30) -> routes cleanly leftward to x = -1.36 (passing UNDER violet Layer-2 C_L!)
    const qd1Head = new THREE.Mesh(new THREE.BoxGeometry(0.22, L1_H, 0.18), layer1GoldMat);
    qd1Head.position.set(QD1_POS[0], L1_Y, QD1_POS[2]);
    const qd1Lead = new THREE.Mesh(new THREE.BoxGeometry(0.56, L1_H, 0.12), layer1GoldMat);
    qd1Lead.position.set(-1.10, L1_Y, QD1_POS[2]);
    const qd1Pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, L1_H + 0.006, 0.20), solidGoldMat);
    qd1Pad.position.set(-1.36, L1_Y + 0.003, QD1_POS[2]);

    // QD3 plunger (+0.84, z = 0.30) -> routes cleanly rightward to x = +1.36 (passing UNDER violet Layer-2 C_R!)
    const qd3Head = new THREE.Mesh(new THREE.BoxGeometry(0.22, L1_H, 0.18), layer1GoldMat);
    qd3Head.position.set(QD3_POS[0], L1_Y, QD3_POS[2]);
    const qd3Lead = new THREE.Mesh(new THREE.BoxGeometry(0.56, L1_H, 0.12), layer1GoldMat);
    qd3Lead.position.set(+1.10, L1_Y, QD3_POS[2]);
    const qd3Pad = new THREE.Mesh(new THREE.BoxGeometry(0.16, L1_H + 0.006, 0.20), solidGoldMat);
    qd3Pad.position.set(+1.36, L1_Y + 0.003, QD3_POS[2]);

    // QD2 central large readout dot plunger (0.00, z = 0.50) -> forward stem to z = 0.80 -> horizontal RF branch to right bond pad (x = +1.35, z = 0.80) passing cleanly UNDER t_23 & C_R!
    const qd2PadHead = new THREE.Mesh(new THREE.BoxGeometry(0.32, L1_H, 0.22), layer1GoldMat);
    qd2PadHead.position.set(QD2_POS[0], L1_Y, QD2_POS[2]);
    const qd2Stem = new THREE.Mesh(new THREE.BoxGeometry(0.16, L1_H, 0.38), layer1GoldMat);
    qd2Stem.position.set(QD2_POS[0], L1_Y, 0.67);
    const qd2RfBranch = new THREE.Mesh(new THREE.BoxGeometry(1.38, L1_H, 0.12), layer1GoldMat);
    qd2RfBranch.position.set(0.66, L1_Y, 0.80);
    const qd2BondPad = new THREE.Mesh(new THREE.BoxGeometry(0.18, L1_H + 0.008, 0.22), solidGoldMat);
    qd2BondPad.position.set(1.35, L1_Y + 0.004, 0.80);

    // Translucent Dielectric 2 (15 nm AlO_x) blanket insulating ALL Layer-1/Layer-2 crossings! (noRaycast = true!)
    const dielectric2 = new THREE.Mesh(
        new THREE.BoxGeometry(2.76, 0.022, 0.82),
        cadMat(0xbae6fd, { transparent: true, opacity: 0.30, depthWrite: false })
    );
    dielectric2.position.set(0, Y_D1 + L1_H + 0.011, 0.55);
    dielectric2.userData.noRaycast = true;

    layer1Group.add(qd1Head, qd1Lead, qd1Pad, qd3Head, qd3Lead, qd3Pad, qd2PadHead, qd2Stem, qd2RfBranch, qd2BondPad, dielectric2);
    zoomGroup.add(layer1Group);

    const pin8World = zoomGroup.localToWorld(new THREE.Vector3(-0.88, 0.16, -0.96));
    reg({
        id: "layer1-plunger-gates",
        name: "Layer-1 Gold Plunger & Depletion Gates + Dielectric 2",
        stage: "Ti(2)/Au(15)/Ti(2)/Al(10 nm) · 15 nm AlO_x Inter-Layer",
        realWorldLook: "Electrically isolated planar gold Gate Layer 1 atop Dielectric 1: rear wire-depletion / µ-tuning fingers flanking the grounded Al stem, side-routed QD1 & QD3 DC plungers passing cleanly beneath Layer-2 cutters, and QD2's front-right RF bus to the wirebond pad, all insulated beneath translucent 15 nm AlO_x Dielectric 2.",
        physics: "Rear depletion gates confine the 2DEG strictly beneath the 3.0 µm Al strip and tune µ ≈ 220 µeV into the topological window, while isolated QD1–QD3 plungers independently tune dot occupancies and couple QD2's quantum capacitance to the 776.5 MHz resonator.",
        focusOffset: [-0.25, 2.05, 3.35]
    }, layer1Group, [pin8World.x, pin8World.y, pin8World.z]);

    // =========================================================================
    // PART 9: VIOLET CONFORMAL STEP-OVER GATE LAYER 2 (C_L, C_R, t_12, t_23)
    //         Climbs cleanly OVER Dielectric 2 (y = 0.130) above QD1/QD3/QD2
    //         leads & dips flush onto Y_D1 in open tunnel gaps — zero shorting!
    // =========================================================================
    const layer2Group = new THREE.Group();
    const L2_H = 0.042;
    const L2_BRIDGE_Y = Y_D1 + L1_H + 0.030; // 0.130 (clears Dielectric 2 top 0.122 cleanly!)

    function buildStepOverGate(xPos, width, zTip, zBridgeStart, zBridgeEnd, zRearEnd, mat) {
        const g = new THREE.Group();
        const tipLen = Math.max(0.14, zBridgeStart - zTip);
        const tip = new THREE.Mesh(new THREE.BoxGeometry(width, L2_H, tipLen), mat);
        tip.position.set(xPos, Y_D1 + L2_H * 0.5, zTip + tipLen * 0.5);

        const riserH = (L2_BRIDGE_Y + L2_H) - Y_D1;
        const riserA = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, riserH, 0.044), mat);
        riserA.position.set(xPos, Y_D1 + riserH * 0.5, zBridgeStart);

        const bridgeLen = Math.max(0.12, zBridgeEnd - zBridgeStart);
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, L2_H, bridgeLen + 0.044), mat);
        bridge.position.set(xPos, L2_BRIDGE_Y + L2_H * 0.5, (zBridgeStart + zBridgeEnd) * 0.5);

        const riserB = new THREE.Mesh(new THREE.BoxGeometry(width * 0.92, riserH, 0.044), mat);
        riserB.position.set(xPos, Y_D1 + riserH * 0.5, zBridgeEnd);

        const leadLen = Math.max(0.10, zRearEnd - zBridgeEnd);
        const lead = new THREE.Mesh(new THREE.BoxGeometry(width * 0.86, L2_H * 0.9, leadLen), mat);
        lead.position.set(xPos, Y_D1 + L2_H * 0.45, zBridgeEnd + leadLen * 0.5);

        g.add(tip, riserA, bridge, riserB, lead);
        return g;
    }

    // Outer Tunnel-Cutter Gates C_L (-1.10) & C_R (+1.10) stepping cleanly over QD1 lead (left) and QD3 + QD2 RF bus (right)!
    const cutterL = buildStepOverGate(-1.10, 0.16, -0.14, 0.15, 0.94, 1.09, cutterActiveMat);
    const cutterR = buildStepOverGate(+1.10, 0.16, -0.14, 0.15, 0.94, 1.09, cutterActiveMat);

    // Inter-dot barrier gates t_12 (-0.44) & t_23 (+0.44) dipping cleanly between dots & stepping over Dielectric 2 / QD2 RF bus!
    const barrier12 = buildStepOverGate(-0.44, 0.13, 0.22, 0.64, 0.94, 1.09, layer2VioletMat);
    const barrier23 = buildStepOverGate(+0.44, 0.13, 0.22, 0.64, 0.94, 1.09, layer2VioletMat);

    // Translucent volumetric violet tunnel-field columns beneath C_L & C_R (pulse during Stage 1 Cutters!)
    const cutterFieldMat = createVolumetricLaserMaterial(0xa855f7, 0.14, 8.0);
    const cutterFieldL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.28, 12, 1, true), cutterFieldMat);
    cutterFieldL.position.set(-1.10, -0.06, -0.04);
    cutterFieldL.userData.noRaycast = true;
    const cutterFieldR = cutterFieldL.clone();
    cutterFieldR.position.x = +1.10;
    cutterFieldR.userData.noRaycast = true;

    layer2Group.add(cutterL, cutterR, barrier12, barrier23, cutterFieldL, cutterFieldR);
    zoomGroup.add(layer2Group);

    const pin9World = zoomGroup.localToWorld(new THREE.Vector3(-1.12, 0.24, 0.52));
    reg({
        id: "layer2-cutter-gates",
        name: "Layer-2 Violet Conformal Cutter & Barrier Gates",
        stage: "Ti(10)/Au(60 nm) · C_L/C_R (t_{m1}, t_{m2}) & t_{12}, t_{23}",
        realWorldLook: "Conformal violet Gate Layer 2 stepping cleanly over 15 nm AlO_x Dielectric 2 without shorting Layer-1 plungers: outer tunnel-cutter gates C_L & C_R bridging the wire-to-TQDI junctions plus inter-dot barriers t_{12} & t_{23}.",
        physics: "Fast baseband pulses on tunnel cutters C_L & C_R switch coherent Majorana-to-dot tunneling (t_{m1}, t_{m2}) on for Stage 1 interferometric parity measurement and off to isolate the wire between shots.",
        focusOffset: [-0.25, 2.0, 3.25]
    }, layer2Group, [pin9World.x, pin9World.y, pin9World.z]);

    // =========================================================================
    // PART 10: TRIPLE-QUANTUM-DOT INTERFEROMETER (QD1–QD2–QD3, A_loop ≈ 1.2 µm²)
    //          + VERTICAL B_⊥ FLUX ARROWS (ΔB_⊥ ≈ 1.7 mT per Φ₀ = h/2e)
    // =========================================================================
    const tqdiGroup = new THREE.Group();

    const qdSmallMat = createQuantumShellMaterial(0x38bdf8, 0.62);
    const qd2BigMat = createQuantumShellMaterial(0xfbbf24, 0.68);

    const qd1Mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), qdSmallMat);
    qd1Mesh.scale.set(1.15, 0.42, 0.95);
    qd1Mesh.position.set(QD1_POS[0], QD1_POS[1], QD1_POS[2]);
    qd1Mesh.userData.noRaycast = true;

    const qd2Mesh = new THREE.Mesh(new THREE.SphereGeometry(0.21, 16, 14), qd2BigMat);
    qd2Mesh.scale.set(1.22, 0.42, 0.96);
    qd2Mesh.position.set(QD2_POS[0], QD2_POS[1], QD2_POS[2]);
    qd2Mesh.userData.noRaycast = true;

    const qd3Mesh = new THREE.Mesh(new THREE.SphereGeometry(0.14, 14, 12), qdSmallMat);
    qd3Mesh.scale.set(1.15, 0.42, 0.95);
    qd3Mesh.position.set(QD3_POS[0], QD3_POS[1], QD3_POS[2]);
    qd3Mesh.userData.noRaycast = true;

    // Luminous 2DEG Interferometric Tunnel Loop closing A_loop ≈ 1.2 µm² between wire ends & QD1–QD2–QD3!
    const tqdiLoopCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.08, Y_WELL, WIRE_Z),
        new THREE.Vector3(-1.04, Y_WELL, 0.04),
        new THREE.Vector3(QD1_POS[0], Y_WELL, QD1_POS[2]),
        new THREE.Vector3(-0.44, Y_WELL, 0.44),
        new THREE.Vector3(QD2_POS[0], Y_WELL, QD2_POS[2]),
        new THREE.Vector3(0.44, Y_WELL, 0.44),
        new THREE.Vector3(QD3_POS[0], Y_WELL, QD3_POS[2]),
        new THREE.Vector3(1.04, Y_WELL, 0.04),
        new THREE.Vector3(1.08, Y_WELL, WIRE_Z)
    ]);
    const tqdiArmMat = cadMat(0x38bdf8, {
        emissive: 0x0284c7,
        emissiveIntensity: 0.46,
        transparent: true,
        opacity: 0.78
    });
    const tqdiArmMesh = new THREE.Mesh(new THREE.TubeGeometry(tqdiLoopCurve, 56, 0.026, 6, false), tqdiArmMat);

    // Subtle glowing loop area tint showing enclosed interferometric flux A_loop ≈ 1.2 µm²
    const loopShape = new THREE.Shape();
    loopShape.moveTo(-1.06, -WIRE_Z);
    loopShape.lineTo(1.06, -WIRE_Z);
    loopShape.lineTo(0.84, -0.30);
    loopShape.lineTo(0.00, -0.50);
    loopShape.lineTo(-0.84, -0.30);
    loopShape.closePath();
    const loopAreaGeo = new THREE.ShapeGeometry(loopShape);
    loopAreaGeo.rotateX(-Math.PI / 2);
    const loopAreaMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.10,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const loopAreaMesh = new THREE.Mesh(loopAreaGeo, loopAreaMat);
    loopAreaMesh.position.y = Y_WELL + 0.01;
    loopAreaMesh.userData.noRaycast = true;

    // 3 Vertical B_⊥ Flux Arrows piercing the enclosed loop (ΔB_⊥ ≈ 1.7 mT per Φ₀ = h/2e; noRaycast = true!)
    const bPerpMat = cadMat(0x34d399, {
        emissive: 0x059669,
        emissiveIntensity: 0.40,
        transparent: true,
        opacity: 0.80
    });
    [-0.30, 0.00, 0.30].forEach(fx => {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.44, 6), bPerpMat);
        shaft.position.set(fx, 0.06, 0.08);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.09, 8), bPerpMat);
        cone.position.set(fx, 0.31, 0.08);
        shaft.userData.noRaycast = true;
        cone.userData.noRaycast = true;
        tqdiGroup.add(shaft, cone);
    });

    // Dedicated clean pick spheres right on QD1, QD2, QD3 & loop center so clicking #10 hits effortlessly!
    [
        [QD1_POS[0], Y_WELL + 0.04, QD1_POS[2], 0.22],
        [QD2_POS[0], Y_WELL + 0.04, QD2_POS[2], 0.28],
        [QD3_POS[0], Y_WELL + 0.04, QD3_POS[2], 0.22],
        [0.00, 0.04, 0.08, 0.26]
    ].forEach(([px, py, pz, pr]) => {
        const p = new THREE.Mesh(new THREE.SphereGeometry(pr, 10, 8), pickInvisibleMat);
        p.position.set(px, py, pz);
        tqdiGroup.add(p);
    });

    tqdiGroup.add(qd1Mesh, qd2Mesh, qd3Mesh, tqdiArmMesh, loopAreaMesh);
    zoomGroup.add(tqdiGroup);

    const pin10World = zoomGroup.localToWorld(new THREE.Vector3(0.00, 0.28, 0.44));
    reg({
        id: "tqdi-loop-dots",
        name: "Triple-Quantum-Dot Interferometer (QD1–QD2–QD3)",
        stage: "A_loop ≈ 1.2 µm² · B_⊥ Flux (ΔB_⊥ ≈ 1.7 mT / Φ₀)",
        realWorldLook: "Three gate-defined 2DEG quantum dots in front of the Al strip closing an A_loop ≈ 1.2 µm² interferometric loop: compact outer coupler dots QD1 & QD3 (E_{C1} ≈ 180 µeV), larger central readout dot QD2 (E_{C2} ≈ 45–60 µeV), and vertical emerald B_⊥ flux arrows piercing the loop.",
        physics: "Coherent electron transmission through the two arms (via QD1–QD2–QD3 vs. through the topological wire) interferes with phase 2πΦ/Φ₀ (Φ₀ = h/2e, ΔB_⊥ ≈ 1.7 mT), shifting QD2's quantum capacitance by ±ΔC_Q ≈ 1.02 fF strictly with non-local parity iγ₁γ₂ = ±1.",
        focusOffset: [0.0, 1.95, 3.15]
    }, tqdiGroup, [pin10World.x, pin10World.y, pin10World.z]);

    // =========================================================================
    // PART 11: SIDE-DOCKED OFF-CHIP 115 nH NbTiN SPIRAL RESONATOR CHIPLET
    //          (776.5 MHz, C_p = 365.3 fF, Z_r = 561 Ω, Q_L = 48.5)
    //          Wirebonded directly to QD2's plunger + 20 kΩ SMD bias-tee & 50 Ω CPW!
    // =========================================================================
    const resonatorGroup = new THREE.Group();
    const RES_CX = 1.78;
    const RES_CZ = 0.44;

    // Side-docked Rogers/gold interposer shelf cleanly abutting right carrier rim (x ∈ [1.49 .. 2.07])
    const shelfBase = new THREE.Mesh(new THREE.BoxGeometry(0.60, 0.13, 1.18), anodizedMat);
    shelfBase.position.set(RES_CX, -0.585, RES_CZ);
    const shelfPcb = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 1.12), pcbSideMat);
    shelfPcb.position.set(RES_CX, -0.29, RES_CZ);
    const shelfGoldRim = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 1.12), solidGoldMat);
    shelfGoldRim.position.set(RES_CX, -0.05, RES_CZ);
    resonatorGroup.add(shelfBase, shelfPcb, shelfGoldRim);

    // Off-chip sapphire/Si NbTiN resonator chiplet mounted on shelf
    const chipletBody = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.08, 0.56), chipletSubMat);
    chipletBody.position.set(RES_CX, 0.00, RES_CZ);
    resonatorGroup.add(chipletBody);

    // 3D Multi-Turn 115 nH NbTiN Planar Spiral Inductor (5 turns, metallic silver-cyan!)
    const spiralPts = [];
    const spiralTurns = 4.75;
    const spiralSegs = 110;
    for (let i = 0; i <= spiralSegs; i++) {
        const u = i / spiralSegs;
        const ang = u * Math.PI * 2 * spiralTurns;
        const rx = 0.026 + u * 0.152;
        const rz = 0.028 + u * 0.190;
        spiralPts.push(new THREE.Vector3(RES_CX + Math.cos(ang) * rx, 0.056, RES_CZ + Math.sin(ang) * rz));
    }
    const spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    const spiralMat = nbtinSpiralMat.clone();
    const spiralMesh = new THREE.Mesh(new THREE.TubeGeometry(spiralCurve, 96, 0.011, 5, false), spiralMat);
    const spiralCenterPad = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.024, 0.08), solidGoldMat);
    spiralCenterPad.position.set(RES_CX - 0.155, 0.052, RES_CZ + 0.18);
    // Clean metallic feed traces connecting bond pad -> spiral outer turn -> 20 kΩ bias-tee & coupling cap!
    const padToSpiralLead = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.014, 0.026), spiralMat);
    padToSpiralLead.position.set(RES_CX - 0.105, 0.052, RES_CZ + 0.18);
    const spiralToBiasLead = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.22), solidGoldMat);
    spiralToBiasLead.position.set(RES_CX - 0.10, 0.018, RES_CZ + 0.30);
    const spiralToCapLead = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.014, 0.20), spiralMat);
    spiralToCapLead.position.set(RES_CX + 0.10, 0.018, RES_CZ - 0.29);
    resonatorGroup.add(spiralMesh, spiralCenterPad, padToSpiralLead, spiralToBiasLead, spiralToCapLead);

    // Crisp Gold Wirebond Arc leaping from QD2 plunger right bond pad (1.35, 0.80) -> NbTiN spiral input pad!
    const qd2WirebondCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.35, Y_D1 + L1_H + 0.01, 0.80),
        new THREE.Vector3(1.49, 0.28, 0.72),
        new THREE.Vector3(RES_CX - 0.155, 0.065, RES_CZ + 0.18)
    ]);
    const qd2Wirebond = new THREE.Mesh(new THREE.TubeGeometry(qd2WirebondCurve, 18, 0.008, 5, false), solidGoldMat);
    resonatorGroup.add(qd2Wirebond);

    // 20 kΩ SMD Bias-Tee Resistor + Coupling Cap + 50 Ω CPW Launch on shelf!
    const smdRes20k = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.10), anodizedMat);
    smdRes20k.position.set(RES_CX - 0.10, 0.00, RES_CZ + 0.42);
    const smdCap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.052, 0.09), copperMat);
    smdCap.position.set(RES_CX + 0.10, 0.00, RES_CZ - 0.40);
    const cpwLaunch = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.024, 0.24), solidGoldMat);
    cpwLaunch.position.set(RES_CX + 0.10, -0.026, RES_CZ - 0.48);
    resonatorGroup.add(smdRes20k, smdCap, cpwLaunch);

    // Generous pick box over the off-chip 115 nH NbTiN chiplet + wirebond
    const resPickBox = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.44, 1.18), pickInvisibleMat);
    resPickBox.position.set(RES_CX, 0.02, RES_CZ);
    resonatorGroup.add(resPickBox);

    zoomGroup.add(resonatorGroup);
    const pin11World = zoomGroup.localToWorld(new THREE.Vector3(RES_CX + 0.14, 0.24, RES_CZ + 0.42));
    reg({
        id: "gate-sense-resonator",
        name: "Off-Chip 115 nH NbTiN Spiral Resonator (776.5 MHz)",
        stage: "Gate-Dispersive Readout (C_p = 365.3 fF · Z_r = 561 Ω)",
        realWorldLook: "Side-docked sapphire/Si chiplet carrying a high-kinetic-inductance 115 nH NbTiN planar spiral inductor wirebonded directly to QD2's plunger gate, paired with a 20 kΩ SMD bias-tee and 50 Ω CPW launch (contrasting sharply with Silicon Spin's 470 nH ceramic SMD tank on an SET ohmic drain).",
        physics: "High-impedance NbTiN (Z_r = 561 Ω, Q_L = 48.5) maximizes dispersive gate-sensing sensitivity: ΔC_Q = 1.02 fF shifts f₀ = 776.5 MHz by Δf_r = −1.082 MHz, yielding Δθ_RF = 16.83° and |ΔS₁₁| = 0.249 in single-shot readout.",
        focusOffset: [0.35, 1.85, 2.95]
    }, resonatorGroup, [pin11World.x, pin11World.y, pin11World.z]);

    // =========================================================================
    // PART 12: LIVE 60-SITE (240×240 -> 120×120 CHIRAL) BdG WAVEFUNCTION &
    //          SEPARATE CHIRAL END ENVELOPES (|u₀|² left γ₁, |v₀|² right γ₂)
    //          Uses SINGLE 60-instance THREE.InstancedMesh (1 draw call!)
    // =========================================================================
    const bdgGroup = new THREE.Group();
    const N_SITES = 60;
    const BDG_BAR_Z = WIRE_Z + 0.052; // Cleanly along front edge of 2DEG nanowire channel (zero solid Al bar clipping!)
    const siteBarGeo = new THREE.CylinderGeometry(0.018, 0.020, 0.22, 8);
    const siteBarMat = new THREE.MeshPhongMaterial({
        color: 0xffffff, // White base so per-instance setColorAt renders exact phase colors!
        shininess: 54,
        specular: 0xffffff,
        transparent: true,
        opacity: 0.94
    });
    const bdgInstanced = new THREE.InstancedMesh(siteBarGeo, siteBarMat, N_SITES);
    bdgInstanced.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    bdgGroup.add(bdgInstanced);

    // 2 Separate Chiral End Envelopes (|u₀|² left γ₁, |v₀|² right γ₂) — strictly noRaycast = true!
    function makeChiralEndEnvelope(xEnd) {
        const g = new THREE.Group();
        g.position.set(xEnd, Y_WELL + 0.16, BDG_BAR_Z);
        const shellMat = createQuantumShellMaterial(0xfbbf24, 0.65);
        const shell = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 14), shellMat);
        shell.scale.set(1.35, 0.78, 0.85);
        shell.userData.noRaycast = true;

        const core = createGlowingParticle(0xfbbf24, 0.068, 0.42);
        core.group.traverse(c => { c.userData.noRaycast = true; });

        g.add(shell, core.group);
        bdgGroup.add(g);
        return { group: g, shell, shellMat, core };
    }
    const gammaLeft = makeChiralEndEnvelope(-1.02);
    const gammaRight = makeChiralEndEnvelope(+1.02);

    // Compact elevated pick spheres directly at γ₁/γ₂ peaks (clearing Al strip & Layer-1/2 gates!)
    [-1.02, 0.00, 1.02].forEach((px, idx) => {
        const pick = new THREE.Mesh(new THREE.SphereGeometry(idx === 1 ? 0.14 : 0.22, 10, 8), pickInvisibleMat);
        pick.position.set(px, 0.24, BDG_BAR_Z);
        bdgGroup.add(pick);
    });

    zoomGroup.add(bdgGroup);
    const wireCenterWorld = zoomGroup.localToWorld(new THREE.Vector3(0.00, 0.06, BDG_BAR_Z));
    const pin12World = zoomGroup.localToWorld(new THREE.Vector3(1.06, 0.42, BDG_BAR_Z));
    reg({
        id: "bdg-mzm-visualizer",
        name: "Live 60-Site BdG |ψ₀(x)|² & Chiral End Modes (γ₁, γ₂)",
        stage: "240×240 → 120×120 BDI Chiral Lanczos + C_M^end",
        realWorldLook: "60-site instanced quasiparticle density bars along the 3.0 µm InAs 2DEG channel + separate left/right chiral end envelopes (|u₀|² left γ₁, |v₀|² right γ₂): twin golden peaks in the clean MZM window, sky-blue delocalization at B_c = 1.11 T, crimson bulk/asymmetric ABS puddles under disorder, and dim slate normal metal above 2.50 T.",
        physics: "Diagonalizes the exact 60-site Lutchyn–Oreg BdG Hamiltonian via BDI chiral banded Cholesky shift-invert Lanczos (<1e-10 µeV error). End-resolved chiral Majorana polarization C_M^end = max(0, −4 P_L P_R) rejects both mid-wire puddles and left-only partially separated ABS (scoring 0) while reaching ≥0.85 for separated end modes.",
        focusTarget: [wireCenterWorld.x, wireCenterWorld.y, wireCenterWorld.z],
        focusOffset: [0.0, 2.05, 3.65]
    }, bdgGroup, [pin12World.x, pin12World.y, pin12World.z]);

    // =========================================================================
    // STAGE-DISTINCT PULSE VISUALIZATION ORBS (STAGES 1, 2 & 3!)
    // =========================================================================
    const cutterOrb = createGlowingParticle(0xa855f7, 0.048, 0.38);
    cutterOrb.group.visible = false;
    cutterOrb.group.traverse(c => { c.userData.noRaycast = true; });
    cryoGroup.add(cutterOrb.group);

    const rfInOrb = createGlowingParticle(0x38bdf8, 0.046, 0.36);
    rfInOrb.group.visible = false;
    rfInOrb.group.traverse(c => { c.userData.noRaycast = true; });
    cryoGroup.add(rfInOrb.group);

    const rfOutOrb = createGlowingParticle(0xfbbf24, 0.052, 0.44);
    rfOutOrb.group.visible = false;
    rfOutOrb.group.traverse(c => { c.userData.noRaycast = true; });
    cryoGroup.add(rfOutOrb.group);

    const chipLoopOrb = createGlowingParticle(0x38bdf8, 0.044, 0.34);
    chipLoopOrb.group.visible = false;
    chipLoopOrb.group.traverse(c => { c.userData.noRaycast = true; });
    zoomGroup.add(chipLoopOrb.group);

    const chipSpiralOrb = createGlowingParticle(0xfbbf24, 0.042, 0.32);
    chipSpiralOrb.group.visible = false;
    chipSpiralOrb.group.traverse(c => { c.userData.noRaycast = true; });
    zoomGroup.add(chipSpiralOrb.group);

    const orbThemeConfigs = [
        { orb: cutterOrb,     darkHalo: 0xa855f7, lightHalo: 0x7e22ce, lightCore: 0x9333ea },
        { orb: rfInOrb,       darkHalo: 0x38bdf8, lightHalo: 0x0284c7, lightCore: 0x0ea5e9 },
        { orb: rfOutOrb,      darkHalo: 0xfbbf24, lightHalo: 0xb45309, lightCore: 0xd97706 },
        { orb: chipLoopOrb,   darkHalo: 0x38bdf8, lightHalo: 0x0284c7, lightCore: 0x0ea5e9 },
        { orb: chipSpiralOrb, darkHalo: 0xfbbf24, lightHalo: 0xb45309, lightCore: 0xd97706 }
    ];

    function getPhasePalette(phaseCode, isLight) {
        if (phaseCode === "mzm") {
            return {
                barHex: isLight ? 0xd97706 : 0xfbbf24,
                shellDark: 0xfbbf24,
                shellLight: 0xb45309,
                coreDark: 0xfef08a,
                coreLight: 0xd97706
            };
        }
        if (phaseCode === "abs") {
            return {
                barHex: isLight ? 0xdc2626 : 0xf43f5e,
                shellDark: 0xf43f5e,
                shellLight: 0xbe123c,
                coreDark: 0xfda4af,
                coreLight: 0xe11d48
            };
        }
        if (phaseCode === "gap_closing" || phaseCode === "weak_gap") {
            return {
                barHex: isLight ? 0x0284c7 : 0x38bdf8,
                shellDark: 0x38bdf8,
                shellLight: 0x0369a1,
                coreDark: 0xbae6fd,
                coreLight: 0x0284c7
            };
        }
        if (phaseCode === "al_collapsed") {
            return {
                barHex: isLight ? 0x475569 : 0x94a3b8,
                shellDark: 0x94a3b8,
                shellLight: 0x475569,
                coreDark: 0xcbd5e1,
                coreLight: 0x64748b
            };
        }
        // trivial gapped
        return {
            barHex: isLight ? 0x2563eb : 0x60a5fa,
            shellDark: 0x60a5fa,
            shellLight: 0x1d4ed8,
            coreDark: 0xbfdbfe,
            coreLight: 0x2563eb
        };
    }

    const _dummy = new THREE.Object3D();
    const _barColor = new THREE.Color();
    const _baseBarColor = new THREE.Color();
    const _peakTintColor = new THREE.Color();

    function syncStaticBdGVisuals(elapsed) {
        const b = state.bdg;
        const isL = state.isLight;
        const pal = getPhasePalette(b.phaseCode, isL);

        // Scale vertical B_∥ magnet arrows & horizontal Micro-Zoom B_∥ arrow using sanitized field b.zeemanFieldT
        const fieldT = b.zeemanFieldT;
        const bNorm = Math.min(1.0, fieldT / 2.6);
        const macroScaleY = Math.max(0.18, bNorm * 1.12);
        for (let i = 0; i < macroBArrows.length; i++) {
            macroBArrows[i].visible = fieldT > 0.02;
            macroBArrows[i].scale.set(1, macroScaleY, 1);
        }
        microBParGroup.visible = fieldT > 0.02;
        microBParGroup.scale.set(Math.max(0.25, 0.35 + bNorm * 1.45), 1, 1);

        // Dim mirror-bright Al strip slightly when superconductivity collapses above 2.50 T
        alStripMat.color.setHex(b.isAlCollapsed ? (isL ? 0x7c8a9d : 0x8b99ac) : 0xe2e8f0);

        // Update 60-instance InstancedMesh for |ψ₀(x)|² along the illuminated 3.0 µm InAs 2DEG channel!
        // Seated cleanly in front of the sleek 60 nm Al strip (BDG_BAR_Z) so the full exponential decay
        // & disorder puddle profile are crystal clear with zero solid-metal interpenetration!
        _baseBarColor.setHex(pal.barHex);
        _peakTintColor.setHex(isL ? 0x92400e : 0xffffff);
        const heightGain = b.phaseCode === "al_collapsed" ? 0.52 : (b.phaseCode === "trivial" ? 0.72 : 1.18);
        for (let j = 0; j < N_SITES; j++) {
            const d = b.psiDensity[j] ?? 0;
            const xPos = -1.11 + (j / (N_SITES - 1)) * 2.22;
            const ripple = 1.0 + 0.05 * Math.sin(elapsed * 3.4 + j * 0.24);
            const hScale = Math.max(0.12, (0.14 + Math.pow(d, 0.58) * heightGain) * ripple);
            const rScale = 0.72 + Math.pow(d, 0.60) * 0.58;
            _dummy.position.set(xPos, Y_WELL + 0.06 + hScale * 0.11, BDG_BAR_Z);
            _dummy.scale.set(rScale, hScale, rScale);
            _dummy.updateMatrix();
            bdgInstanced.setMatrixAt(j, _dummy.matrix);

            _barColor.copy(_baseBarColor);
            if (b.phaseCode === "mzm" && d > 0.40) {
                _barColor.lerp(_peakTintColor, (d - 0.40) * 0.44);
            } else if (d < 0.14) {
                _barColor.multiplyScalar(isL ? 0.78 : 0.48);
            }
            bdgInstanced.setColorAt(j, _barColor);
        }
        bdgInstanced.instanceMatrix.needsUpdate = true;
        if (bdgInstanced.instanceColor) bdgInstanced.instanceColor.needsUpdate = true;

        // Update 2 Separate Chiral End Envelopes driven directly by chiral |u₀|² (left γ₁) & |v₀|² (right γ₂)!
        const lEnd = 15;
        let leftChiralSum = 0.0;
        let rightChiralSum = 0.0;
        for (let j = 0; j < lEnd; j++) {
            leftChiralSum += b.leftChiralDensity[j] ?? 0;
            rightChiralSum += b.rightChiralDensity[N_SITES - 1 - j] ?? 0;
        }
        const breathe = 1.0 + 0.08 * Math.sin(elapsed * 3.1);
        const chiralEndWeights = [leftChiralSum, rightChiralSum];
        const totalEndWeights = [b.wEndL, b.wEndR];
        const absPols = [Math.abs(b.pEndL), Math.abs(b.pEndR)];
        [gammaLeft, gammaRight].forEach((env, idx) => {
            const cEnd = chiralEndWeights[idx] ?? 0;
            const wEnd = totalEndWeights[idx] ?? 0;
            const pAbs = absPols[idx] ?? 0;
            let strength = 0.0;
            if (b.phaseCode === "mzm") {
                // Genuine chiral end-mode envelope: requires BOTH end chiral density & opposite-chirality polarization!
                strength = Math.min(1.0, Math.sqrt(Math.max(0, b.cMEnd)) * Math.min(1.0, (cEnd + pAbs * 0.5) * 1.05));
            } else if (b.phaseCode === "abs") {
                // Show crimson local ABS glow only on an end where a non-chiral puddle actually accumulates
                strength = Math.max(0.0, (wEnd - 0.16) * 1.45);
            } else if (b.phaseCode === "weak_gap") {
                strength = Math.min(0.55, Math.min(cEnd, wEnd * 2.0) * 0.85);
            }
            applyQuantumShellTheme(env.shellMat, isL, pal.shellDark, pal.shellLight);
            env.shellMat.uniforms.uTime.value = elapsed;
            env.shellMat.uniforms.uOpacity.value = strength * (isL ? 0.56 : 0.66);
            env.shell.visible = strength > 0.04;
            env.shell.scale.set(
                Math.max(0.05, 1.28 * strength * breathe),
                Math.max(0.05, 0.74 * strength * breathe),
                Math.max(0.05, 0.82 * strength * breathe)
            );
            env.core.group.visible = strength > 0.06;
            env.core.group.scale.setScalar(Math.max(0.01, strength));
            env.core.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
            env.core.spriteMat.color.setHex(isL ? pal.shellLight : pal.shellDark);
            env.core.coreMat.color.setHex(isL ? pal.coreLight : pal.coreDark);
        });
    }

    function applySceneTheme(theme) {
        state.isLight = theme === "light";
        const isL = state.isLight;

        orbThemeConfigs.forEach(({ orb, darkHalo, lightHalo, lightCore }) => {
            orb.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
            orb.spriteMat.color.setHex(isL ? lightHalo : darkHalo);
            orb.spriteMat.opacity = isL ? 0.94 : 0.90;
            orb.spriteMat.needsUpdate = true;
            orb.coreMat.color.setHex(isL ? lightCore : 0xffffff);
        });

        applyQuantumShellTheme(qdSmallMat, isL, 0x38bdf8, 0x0284c7);
        applyQuantumShellTheme(qd2BigMat, isL, 0xfbbf24, 0xb45309);
        applyLaserTheme(cutterFieldMat, isL, 0xa855f7, 0x7e22ce);

        zoomLineMat.color.setHex(isL ? 0xb45309 : 0xfbbf24);
        zoomLineMat.opacity = isL ? 0.92 : 0.88;

        inasWellMat.opacity = isL ? 0.30 : 0.24;
        wellEdgesMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        tqdiArmMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        tqdiArmMat.emissive.setHex(isL ? 0x0369a1 : 0x0284c7);
        loopAreaMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        loopAreaMat.opacity = isL ? 0.14 : 0.10;
        bPerpMat.color.setHex(isL ? 0x059669 : 0x34d399);
        bPerpMat.emissive.setHex(isL ? 0x047857 : 0x059669);
        macroBFieldMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        macroBFieldMat.opacity = isL ? 0.86 : 0.80;
        microBParMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        microBParMat.opacity = isL ? 0.90 : 0.85;
        siteBarMat.opacity = isL ? 0.96 : 0.92;

        syncStaticBdGVisuals(state.lastElapsed);
    }

    const _camToStage = new THREE.Vector3();
    const _stageFrontNormal = new THREE.Vector3(0, Math.cos(0.45), Math.sin(0.45));

    // Stage boundaries along normalized progress u ∈ [0, 1]
    const U_CUTTERS_END = 0.32;
    const U_RF_END = 0.66;

    function recomputeBdG() {
        state.bdg = solveMajoranaBdG(state.zeemanField, state.disorder);
        // Preserve parity sign cleanly when staying in MZM window so paused slider drags feel cohesive
        if (state.bdg.isTopological && state.lastShot && state.lastShot.valid) {
            const p = state.lastShot.parity || 1;
            const signedCQ = state.bdg.deltaCQfF * p;
            state.lastShot = {
                valid: true,
                parity: p,
                deltaCQfF: signedCQ,
                deltaFrMHz: state.bdg.deltaFrMHz * p,
                deltaThetaDeg: state.bdg.deltaThetaDeg,
                deltaS11Mag: state.bdg.deltaS11Mag,
                label: p > 0 ? "P = +1 (Even)" : "P = −1 (Odd)",
                detail: `${signedCQ >= 0 ? "+" : ""}${signedCQ.toFixed(2)} fF`
            };
        } else {
            state.lastShot = sampleMajoranaParity(state.bdg);
        }
    }

    function restartSequence() {
        state.bdg = solveMajoranaBdG(state.zeemanField, state.disorder);
        state.cycleProgress = 0.0;
        state.cycleRunning = true;
        state.shotLockedForCycle = false;
    }

    // Initialize static visuals cleanly on frame 0
    syncStaticBdGVisuals(0);

    return {
        setTheme(theme) {
            applySceneTheme(theme);
        },
        setParam(id, val) {
            state[id] = val;
            recomputeBdG();
            // Do NOT blank or reset frozen Stage 1/2/3 orbs or snap wave phase when paused!
            syncStaticBdGVisuals(state.lastElapsed);
        },
        triggerGate() {
            state.isPaused = false;
            restartSequence();
        },
        getTelemetry() {
            const b = state.bdg;
            const stageTag = state.cycleRunning
                ? (state.cycleProgress < U_CUTTERS_END
                    ? "Cut"
                    : (state.cycleProgress < U_RF_END ? "RF" : "TWPA"))
                : "Idle";
            const e0Str = b.e0UeV < 10 ? b.e0UeV.toFixed(1) : b.e0UeV.toFixed(0);
            const e1Str = b.bulkGapUeV < 10 ? b.bulkGapUeV.toFixed(1) : b.bulkGapUeV.toFixed(0);

            let rfVal = "";
            let rfWarn = !b.isTopological;
            if (b.phaseCode === "mzm") {
                const pSign = (state.lastShot && state.lastShot.parity < 0) ? "−1" : "+1";
                rfVal = `P=${pSign} · ${formatDwellTime(b)}`;
                rfWarn = false;
            } else if (b.phaseCode === "abs") {
                rfVal = `ABS · ${formatDwellTime(b)}`;
            } else if (b.phaseCode === "gap_closing") {
                rfVal = `Gap0 · ${formatDwellTime(b)}`;
            } else if (b.phaseCode === "weak_gap") {
                rfVal = `Weak · ${formatDwellTime(b)}`;
            } else if (b.phaseCode === "al_collapsed") {
                rfVal = "No Gap";
            } else {
                rfVal = "Triv · 0fF";
            }

            return [
                {
                    label: `E₀ / E₁ [${stageTag}]`,
                    value: `${e0Str} / ${e1Str} µeV`,
                    warn: !b.isTopological
                },
                {
                    label: "C_M · Δ(B)",
                    value: `${b.cMEnd.toFixed(2)} · ${b.deltaIndUeV.toFixed(0)} µeV`,
                    warn: b.cMEnd < 0.50 || b.isAlCollapsed
                },
                {
                    label: "776.5MHz · τ_p",
                    value: rfVal,
                    warn: rfWarn
                }
            ];
        },
        update(dt, elapsed, camera) {
            state.isPaused = !(dt > 0);
            state.lastElapsed = elapsed;
            const b = state.bdg;

            // 1. Advance 3-Stage Auto-Demo Timeline ONLY when dt > 0 (true Pause freeze!)
            if (dt > 0 && state.cycleRunning) {
                const nextU = Math.min(1.0, state.cycleProgress + dt * 0.22);
                state.cycleProgress = nextU;
                if (nextU >= U_RF_END && !state.shotLockedForCycle) {
                    state.lastShot = sampleMajoranaParity(b);
                    state.shotLockedForCycle = true;
                }
                if (nextU >= 1.0) {
                    state.cycleRunning = false;
                }
            }

            // 2. Compute Stage Envelopes Deterministically from cycleProgress (100% preserved on Pause!)
            const u = state.cycleProgress;
            const inStage1 = state.cycleRunning && u < U_CUTTERS_END;
            const inStage2 = state.cycleRunning && u >= U_CUTTERS_END && u < U_RF_END;
            const inStage3 = state.cycleRunning && u >= U_RF_END && u < 1.0;

            let cutterVis = 0.0;
            let rfProbeVis = 0.0;
            let jtwpaFlash = 0.0;
            let hemtFlash = 0.0;

            if (inStage1) {
                const s = Math.min(1.0, u / U_CUTTERS_END);
                cutterVis = Math.sin(Math.PI * s);
                cutterOrb.group.visible = true;
                cutterOrb.group.position.copy(cutterCoaxCurve.getPointAt(s));
                cutterOrb.halo.scale.setScalar(0.32 + 0.16 * cutterVis);
            } else {
                cutterOrb.group.visible = false;
            }

            if (inStage2) {
                const s = Math.min(1.0, (u - U_CUTTERS_END) / (U_RF_END - U_CUTTERS_END));
                rfProbeVis = Math.sin(Math.PI * s);

                rfInOrb.group.visible = s <= 0.65;
                if (rfInOrb.group.visible) {
                    const dU = Math.min(1.0, s / 0.65);
                    rfInOrb.group.position.copy(rfInCurve.getPointAt(dU));
                    rfInOrb.halo.scale.setScalar(0.36 * (1.0 - 0.25 * dU));
                }

                // Simultaneous Micro-Zoom interferometric loop & 115 nH NbTiN spiral probe!
                chipLoopOrb.group.visible = true;
                chipLoopOrb.group.position.copy(tqdiLoopCurve.getPointAt(s));
                chipLoopOrb.halo.scale.setScalar(0.28 + 0.18 * rfProbeVis);

                chipSpiralOrb.group.visible = true;
                const spU = s < 0.5 ? s * 2.0 : (1.0 - s) * 2.0;
                chipSpiralOrb.group.position.copy(spiralCurve.getPointAt(Math.max(0, Math.min(1, spU))));
                chipSpiralOrb.halo.scale.setScalar(0.24 + 0.16 * rfProbeVis);
            } else {
                rfInOrb.group.visible = false;
                chipLoopOrb.group.visible = false;
                chipSpiralOrb.group.visible = false;
            }

            if (inStage3) {
                const s = Math.min(1.0, (u - U_RF_END) / (1.0 - U_RF_END));
                rfOutOrb.group.visible = true;
                rfOutOrb.group.position.copy(rfOutFullCurve.getPointAt(s));
                // Dramatic two-stage amplification: +20 dB at 15 mK Cryoperm JTWPA -> +38 dB at 4 K HEMT!
                const scaleBoost = s >= uHemtGain ? 0.62 : (s >= uJtwpaGain ? 0.46 : 0.28);
                rfOutOrb.halo.scale.set(scaleBoost, scaleBoost, 1);
                jtwpaFlash = Math.exp(-Math.pow((s - uJtwpaGain) / 0.08, 2));
                hemtFlash = Math.exp(-Math.pow((s - uHemtGain) / 0.08, 2));
            } else {
                rfOutOrb.group.visible = false;
            }

            // 3. Hardware Emissive Highlights (100% Frozen on Pause!)
            cutterActiveMat.emissiveIntensity = 0.26 + cutterVis * 1.35;
            cutterFieldMat.uniforms.uTime.value = elapsed;
            cutterFieldMat.uniforms.uOpacity.value = 0.10 + cutterVis * 0.52;

            dc20Mat.emissive.setHex(0x38bdf8);
            dc20Mat.emissiveIntensity = (rfProbeVis + jtwpaFlash * 0.4) * 0.50;
            jtwpaCoreMat.emissiveIntensity = 0.24 + jtwpaFlash * 1.55;
            jtwpaShieldMat.emissive.setHex(0xfbbf24);
            jtwpaShieldMat.emissiveIntensity = jtwpaFlash * 0.42;
            hemtMat.emissive.setHex(0x38bdf8);
            hemtMat.emissiveIntensity = 0.14 + hemtFlash * 1.35;

            spiralMat.emissiveIntensity = 0.20 + rfProbeVis * 1.35 + (b.isTopological ? 0.15 : 0.0);
            tqdiArmMat.emissiveIntensity = 0.34 + (b.isTopological ? 0.24 : 0.0) + rfProbeVis * 0.95;

            qdSmallMat.uniforms.uTime.value = elapsed;
            qd2BigMat.uniforms.uTime.value = elapsed;
            qd2BigMat.uniforms.uOpacity.value = 0.62 + rfProbeVis * 0.30;

            // 4. Live 60-Site BdG InstancedMesh & Separate Chiral End Envelopes
            syncStaticBdGVisuals(elapsed);

            // 5. Auto-Hide Micro-Zoom Floating Badge cleanly from Rear 180° & Underside Views!
            if (camera) {
                _camToStage.subVectors(camera.position, zoomGroup.position);
                microBadge.visible = _camToStage.dot(_stageFrontNormal) > 0.0 && _camToStage.z > -1.0;
            }
        }
    };
}
