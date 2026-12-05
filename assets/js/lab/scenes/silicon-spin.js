// ============================================================================
// 3D SCENE 5: SILICON SPIN QUANTUM PROCESSOR LAB (12 PRECISION SUBSYSTEMS)
// Grounded 300 K -> 15 mK cryostat + 4 K 0.40 T NbTi solenoid + vertical
// slotted Rogers RO4350B sample puck + MXC QFilter-II & Cryo-CMOS MUX +
// 230 MHz RF-SET / 4 K CITLF3 SiGe LNA chain + dead-level symmetric right-hand
// Micro-Zoom 90 nm overlapping-gate ²⁸Si/SiGe double quantum dot:
//   1. Open-front 3-post grounded steel lab gantry (supporting ONLY 300 K
//      flange — zero 300 K->4 K thermal short!) + 4 K / 0.8 K / 15 mK plates
//   2. 4 K NbTi superconducting solenoid (B₀ = 0.40 T strictly in-plane with
//      vertical chip!) suspended from 4 K outer rim clearing 0.8 K & 15 mK
//   3. Amber Kapton DC loom -> MXC 24-ch QFilter-II (RC + Cu-powder) & mK
//      Cryo-CMOS MUX chiplet (Bartee Nature 2025: ~100k transistors, ~10 µW)
//   4. Separate 11.2 GHz EDSR & fast-baseband coaxes + 230 MHz RF-SET chain
//      (RF-IN -> MXC 20 dB coupler -> 470 nH tank -> 4 K CITLF3 SiGe LNA)
//   5. 15 mK OFHC gold cold finger across clear vacuum gap inside 4 K bore +
//      cutaway RF/IR box + vertical slotted Rogers RO4350B sample puck
//   6. Flush ²⁸Si/Si₀.₇Ge₀.₃ heterostructure + 8 nm well + ALD Al₂O₃ stack
//   7. Layer-1 screening & capacitive 11.2 GHz EDSR rails + remote n⁺⁺ ohmics
//      with real etched vertical contact vias through ALD oxide
//   8. Layer-2 conformal step-over Ti/Pd plungers (P₁, P₂, 90 nm pitch, vP)
//   9. Layer-3 flush conformal stationary barrier gates (B_L, B₁₂, B_R)
//  10. Straddling slanted Co micromagnet (narrower over D₁ 11.33 GHz, wider
//      over D₂ 11.05 GHz) + continuous closed-loop flux arcs (∇·B = 0)
//  11. Front RF-SET charge sensor, etched ohmic drain & 470 nH tank connection
//  12. Confined ~30 nm spin dots, elevated individual-Larmor Bloch spheres
//      (zero 5.25 Hz blur!), dynamic ²⁹Si well & constant ⁷³Ge barrier baths
// ============================================================================

import * as THREE from "three";
import {
    cadMat,
    getGoldPlateDiskTexture,
    SILICON_PUCK_LAYOUT,
    getSiliconPcbPuckTexture,
    createQuantumShellMaterial,
    applyQuantumShellTheme,
    createVolumetricLaserMaterial,
    applyLaserTheme,
    createGlowingParticle
} from "../materials.js";
import { makeLabel3D } from "../scene-manager.js";
import {
    evaluateSiliconSpinLab,
    evaluateSiliconCzEnvelope,
    createSiliconSpinState,
    resetSiliconSpinState,
    observeDoubleDotState,
    stepSiliconSpinLarmorRK4
} from "../../physics/quantum-solvers.js";

function makeMiniatureBlochSphere(accentHex) {
    const group = new THREE.Group();
    const shellMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        wireframe: true,
        transparent: true,
        opacity: 0.28
    });
    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 10), shellMat);

    const equatorMat = new THREE.MeshBasicMaterial({
        color: accentHex,
        transparent: true,
        opacity: 0.78
    });
    const equator = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.0085, 6, 26), equatorMat);
    equator.rotation.x = Math.PI / 2;

    // Subtle North (|↑⟩) and South (|↓⟩) pole ticks + vertical quantization axis rod inside Bloch sphere
    const axisMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.36 });
    const axisRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0045, 0.0045, 0.44, 6), axisMat);
    const northCap = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), equatorMat);
    northCap.position.y = 0.21;
    const southCap = new THREE.Mesh(new THREE.SphereGeometry(0.017, 8, 8), axisMat);
    southCap.position.y = -0.21;

    group.add(shell, equator, axisRod, northCap, southCap);

    // Right-handed Bloch state arrow (X = sx, Y = sz, Z = -sy)
    const vecGroup = new THREE.Group();
    const vecMat = cadMat(accentHex, { emissive: accentHex, emissiveIntensity: 0.50 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.165, 8), vecMat);
    shaft.position.y = 0.0825;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.078, 8), vecMat);
    tip.position.y = 0.188;
    vecGroup.add(shaft, tip);
    group.add(vecGroup);

    return { group, vecGroup, shellMat, equatorMat, axisMat, vecMat };
}

function buildSlantedPoleExtrusion(xMin, xMax, zOuter, zInnerLeft, zInnerRight, height) {
    // Three.js Shape in (x, y_shape) mapped via rotateX(+Math.PI/2) -> (x, 0, +y_shape)!
    // Wait: rotateX(Math.PI/2) sends (x, y, z) -> (x, -z, y), so extrude depth [0..height] goes to y ∈ [-height..0].
    // Instead build in (x, -z) and rotateX(-Math.PI/2) which sends (x, y, z) -> (x, +z, -y):
    //   y_shape = -z_world  =>  z_world = -y_shape,  and extrude z ∈ [0..height] goes to +Y ∈ [0..height]!
    const shape = new THREE.Shape();
    shape.moveTo(xMin, -zOuter);
    shape.lineTo(xMax, -zOuter);
    shape.lineTo(xMax, -zInnerRight);
    shape.lineTo(xMin, -zInnerLeft);
    shape.closePath();

    const geo = new THREE.ExtrudeGeometry(shape, {
        depth: height,
        bevelEnabled: true,
        bevelThickness: 0.012,
        bevelSize: 0.012,
        bevelSegments: 2
    });
    geo.rotateX(-Math.PI / 2);
    return geo;
}

export function buildSiliconSpinScene(root, initialParams = {}, anatomy = null) {
    const initBarrierMv = Number.isFinite(initialParams.barrierPulseMv) ? initialParams.barrierPulseMv : 80;
    const initEnrichmentIdx = Number.isFinite(initialParams.enrichmentIdx) ? initialParams.enrichmentIdx : 60;

    const spinState = createSiliconSpinState();
    const initLab = evaluateSiliconSpinLab(initBarrierMv, initEnrichmentIdx);
    const initObs = observeDoubleDotState(spinState.psi);

    const state = {
        barrierPulseMv: initBarrierMv,
        enrichmentIdx: initEnrichmentIdx,
        labEval: initLab,
        spinState,
        lastObs: initObs,
        achievedCzC: 0,
        // 3-stage auto-demo timeline:
        //   Stage 1 [0.00..0.30]: 11.2 GHz EDSR π/2 pulse (|↓↓⟩ -> |+⟩|+⟩)
        //   Stage 2 [0.30..0.66]: Fast-baseband ΔV_B SOP CZ pulse (exact 4×4 RK4, C: 0 -> 1)
        //   Stage 3 [0.66..1.00]: 230 MHz RF-SET PSB Readout -> 4 K CITLF3 LNA
        //   Idle (cycleRunning = false): Post-readout Ramsey FID with live Box–Muller Overhauser jitter!
        cycleProgress: 0.0,
        cycleRunning: true,
        czInitialized: false,
        idleRamseyPrep: false,
        isPaused: false,
        isLight: false
    };

    const reg = (info, obj, pinPos) => anatomy?.registerPart(info, obj, pinPos);

    const FLOOR_Y = -2.65;
    const CRYO_X = -2.05;
    const CRYO_Z = 0.0;
    const PUCK = SILICON_PUCK_LAYOUT;

    // =========================================================================
    // HIGH-CONTRAST LIGHT STUDIO & DARK LAB CAD MATERIAL PALETTE
    // =========================================================================
    const solidGoldMat = cadMat(0xeab324, { shininess: 48, specular: 0xfff3c4 });
    const plateTopGoldMat = cadMat(0xffffff, { map: getGoldPlateDiskTexture(), shininess: 42, specular: 0xfff3c4 });
    const plateSideGoldMat = cadMat(0xcf9416, { shininess: 46, specular: 0xffe699 });
    const brassMat = cadMat(0xdca724, { shininess: 48, specular: 0xfff0b8 });
    const copperMat = cadMat(0xc96634, { shininess: 46, specular: 0xffd5b8 });
    const nbtiWindingMat = cadMat(0xb85e2a, { shininess: 44, specular: 0xffd2b3, side: THREE.DoubleSide });
    const stainlessMat = cadMat(0xb8c4d4, { shininess: 54, specular: 0xf1f5f9, side: THREE.DoubleSide });
    const darkSteelMat = cadMat(0x526175, { shininess: 46, specular: 0xcbd5e1, side: THREE.DoubleSide });
    const anodizedMat = cadMat(0x232d3d, { shininess: 32, specular: 0x64748b });
    const g10Mat = cadMat(0x6d8c5a, { shininess: 24, specular: 0xa7c495 });
    const coaxCuNiMat = cadMat(0x8e9fb3, { shininess: 44, specular: 0xe2e8f0 });
    const nbtiCoaxMat = cadMat(0x06b6d4, { emissive: 0x0891b2, emissiveIntensity: 0.22, shininess: 56, specular: 0xcffafe });
    const kaptonMat = cadMat(0xd97706, { shininess: 28, specular: 0xfde68a });
    const lnaBlueMat = cadMat(0x2563eb, { emissive: 0x1d4ed8, emissiveIntensity: 0.14, shininess: 54, specular: 0xbfdbfe });
    const cmosDieMat = cadMat(0x164e63, { emissive: 0x0891b2, emissiveIntensity: 0.18, shininess: 52, specular: 0x67e8f9 });
    const pcbSideMat = cadMat(0x162d28, { shininess: 24 });
    const cuPowderMat = cadMat(0x2d1b14, { shininess: 18 });
    const tiPdMat = cadMat(0xd0dbe8, { shininess: 56, specular: 0xffffff });
    const screenRailMat = cadMat(0x64748b, { shininess: 42, specular: 0xcbd5e1 });
    const edsrRailMat = cadMat(0xd97738, { emissive: 0xb45309, emissiveIntensity: 0.18, shininess: 52, specular: 0xfde68a });
    const sideBarrierMat = cadMat(0x94a3b8, { shininess: 48, specular: 0xe2e8f0 });
    const centralBarrierMat = cadMat(0xf2c138, { emissive: 0xd97706, emissiveIntensity: 0.24, shininess: 52, specular: 0xfff5cc });
    const nPlusMat = cadMat(0x0ea5e9, { emissive: 0x0369a1, emissiveIntensity: 0.28 });
    const cobaltMat = cadMat(0x3b82f6, { shininess: 50, specular: 0xbfdbfe });
    const magnetIsoMat = cadMat(0x475569, { shininess: 28, specular: 0x94a3b8 });
    const setGateMat = cadMat(0xc084fc, { emissive: 0x9333ea, emissiveIntensity: 0.20, shininess: 48, specular: 0xf5d0fe });
    const setTankMat = cadMat(0xf472b6, { emissive: 0xdb2777, emissiveIntensity: 0.24, shininess: 52, specular: 0xfbcfe8 });
    const pickInvisibleMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false, colorWrite: false });

    const goldPlateMats = [plateSideGoldMat, plateTopGoldMat, plateSideGoldMat];

    // =========================================================================
    // LEFT MACRO ASSEMBLY: GROUNDED 3-POST GANTRY, CRYOSTAT & 4 K 0.40 T SOLENOID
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
    // PART 1: OPEN-FRONT 3-POST GROUNDED LAB GANTRY & 300 K -> 15 mK STAGES
    //         Gantry supports ONLY the 300 K vacuum flange (zero 4 K short!)
    // =========================================================================
    const gantryStagesGroup = new THREE.Group();

    // 300 K Room-Temperature Top Vacuum Flange + stepped lower bolt bezel
    const topFlange = new THREE.Mesh(new THREE.CylinderGeometry(ST300.r, ST300.r, ST300.h, 32), stainlessMat);
    topFlange.position.y = ST300.y;
    const topBezel = new THREE.Mesh(new THREE.CylinderGeometry(ST300.r + 0.05, ST300.r + 0.05, 0.055, 32), darkSteelMat);
    topBezel.position.y = ST300.y - 0.025;
    // Compact top cryocooler / vacuum pumping neck on rear-left of 300 K flange
    const vacPort = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.24, 16), stainlessMat);
    vacPort.position.set(-0.35, ST300.y + 0.18, -0.64);
    const vacCap = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.05, 16), darkSteelMat);
    vacCap.position.set(-0.35, ST300.y + 0.31, -0.64);
    gantryStagesGroup.add(topFlange, topBezel, vacPort, vacCap);

    // Open-Front 3-Post Brushed-Steel Gantry grounded squarely at FLOOR_Y = -2.65!
    // Supports ONLY the 300 K top flange (radial clearance > 0.26 from 4 K / 0.8 K / 15 mK / solenoid!)
    const gantryPosts = [
        [-1.68,  0.22], // Front-left post
        [ 1.68,  0.22], // Front-right post
        [ 0.00, -1.72]  // Rear-center post (leaves entire front 165° arc wide open!)
    ];
    const postTopY = ST300.y - 0.02;
    const postBotY = FLOOR_Y + 0.08;
    const postH = postTopY - postBotY;

    gantryPosts.forEach(([px, pz]) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, postH, 12), stainlessMat);
        col.position.set(px, postBotY + postH * 0.5, pz);
        // Heavy bolted floor footplate + dark elastomer vibration pad flush on FLOOR_Y = -2.65!
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.42), darkSteelMat);
        foot.position.set(px, FLOOR_Y + 0.0375, pz);
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.024, 0.36), anodizedMat);
        pad.position.set(px, FLOOR_Y + 0.082, pz);
        // Top bolted mounting ear & gusset connecting ONLY to 300 K vacuum flange!
        const dirToCenter = new THREE.Vector2(-px, -pz).normalize();
        const ear = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.11, 0.24), darkSteelMat);
        ear.position.set(px + dirToCenter.x * 0.14, ST300.y - 0.03, pz + dirToCenter.y * 0.14);
        ear.rotation.y = -Math.atan2(dirToCenter.y, dirToCenter.x);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.092, 0.06, 12), darkSteelMat);
        cap.position.set(px, ST300.y + 0.04, pz);
        gantryStagesGroup.add(col, foot, pad, ear, cap);
    });

    // Lower rear V-brace tie bars linking the 3 floor feet along the rear (leaving front 100% open!)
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
    const upperStrutAngles = [20 * Math.PI / 180, 160 * Math.PI / 180, 270 * Math.PI / 180];
    upperStrutAngles.forEach(ang => {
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

    // Olive-Sage G-10CR Fiberglass Tripod Struts (4 K -> 0.8 K Still -> 15 mK MXC, inset inside solenoid rods!)
    const lowerStrutAngles = [24 * Math.PI / 180, 156 * Math.PI / 180, 270 * Math.PI / 180];
    lowerStrutAngles.forEach(ang => {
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
        id: "cryo-gantry-stages",
        name: "3-Post Lab Gantry & Cryostat Plates (300 K → 15 mK)",
        stage: "Dilution Cryostat (15 mK Base · >1 K 'Hot' Spin Demos)",
        realWorldLook: "Open-front 3-post brushed-steel lab gantry bolted solidly onto the laboratory floor supporting ONLY the 300 K top vacuum flange (zero 300 K→4 K thermal short). Thin-walled stainless struts suspend the 4 K gold OFHC copper plate; olive-sage G-10CR fiberglass tripod struts isolate the smaller-radius 0.8 K Still and 15 mK MXC plates.",
        physics: "Stepped cryogenic anchoring achieves 15 mK for >99.5% 2Q gates, while silicon spin qubits' large valley/orbital spacing (~0.1–1 meV) also unlocks >1 K 'hot' operation (Huang Nature 2024) with orders-of-magnitude higher cooling power.",
        focusOffset: [2.8, 0.9, 4.6]
    }, gantryStagesGroup, [CRYO_X - 1.38, 2.68, 0.92]);

    // Compact right-rim stage temperature labels (cleanly separated from pins & right Micro-Zoom inset!)
    if (typeof document !== "undefined") {
        [ST300, ST4, ST08, STMXC].forEach(st => {
            const lbl = makeLabel3D(st.label);
            if (lbl.element) lbl.element.classList.add("lab-temp-label");
            lbl.position.set(CRYO_X + st.r + 0.22, st.y, 0.34);
            root.add(lbl);
        });
    }

    // =========================================================================
    // PART 2: 4 K NbTi SUPERCONDUCTING SOLENOID (B₀ = 0.40 T IN-PLANE!)
    //         Suspended strictly from 4 K outer rim (r = 1.26), completely
    //         clearing 0.8 K (r = 1.06) & 15 mK (r = 1.04) and hanging above floor!
    // =========================================================================
    const solenoidGroup = new THREE.Group();
    const SOL_TOP_Y = -0.52;
    const SOL_BOT_Y = -2.14;
    const SOL_H = SOL_TOP_Y - SOL_BOT_Y; // 1.62
    const SOL_MID_Y = (SOL_TOP_Y + SOL_BOT_Y) * 0.5; // -1.33
    const SOL_R_IN = 0.68;
    const SOL_R_OUT = 1.15;
    const SOL_FLANGE_R = 1.32;

    // 4 heavy brass/copper thermal tie-rods descending from 4 K outer perimeter (r = 1.26) -> solenoid top flange!
    // Front pair at 18°/162° maps to CylinderGeometry azimuth ±72° (17° behind the ±55° cutaway edge — 100% solid seating!)
    // and clears 0.8 K (1.06) & 15 mK (1.04) plates with a wide ~0.18 radial vacuum gap!
    const tieAngles = [
        18 * Math.PI / 180,
        162 * Math.PI / 180,
        216 * Math.PI / 180,
        324 * Math.PI / 180
    ];
    const tieH = st4BotY - SOL_TOP_Y;
    tieAngles.forEach(ang => {
        const tx = Math.cos(ang) * 1.26;
        const tz = Math.sin(ang) * 1.26;
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, tieH, 10), brassMat);
        rod.position.set(tx, (st4BotY + SOL_TOP_Y) * 0.5, tz);
        const topLug = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 10), copperMat);
        topLug.position.set(tx, st4BotY - 0.028, tz);
        const botLug = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 10), copperMat);
        botLug.position.set(tx, SOL_TOP_Y + 0.028, tz);
        solenoidGroup.add(rod, topLug, botLug);
    });

    // Front cutaway sector: Three.js CylinderGeometry θ=0 is +Z, θ increases CCW around +Y.
    // Leaving θ ∈ [-55°, +55°] open creates a crisp 110° front cutaway centered directly on +Z!
    const cutStart = 0.96; // +55°
    const cutLen = Math.PI * 2 - cutStart * 2; // ~250° solid arc
    const cutEnd = cutStart + cutLen;

    function addCutawayCylinderShell(rOut, rIn, h, yCenter, mat) {
        const outer = new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, h, 36, 1, true, cutStart, cutLen), mat);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, h, 36, 1, true, cutStart, cutLen), mat);
        outer.position.y = yCenter;
        inner.position.y = yCenter;
        solenoidGroup.add(outer, inner);

        // Solid cutaway cross-section walls so the winding thickness reads crisply!
        const wallW = Math.max(0.02, rOut - rIn);
        const rMid = (rOut + rIn) * 0.5;
        [cutStart, cutEnd].forEach(ang => {
            const wall = new THREE.Mesh(new THREE.BoxGeometry(wallW, h, 0.022), mat);
            wall.position.set(Math.sin(ang) * rMid, yCenter, Math.cos(ang) * rMid);
            wall.rotation.y = ang + Math.PI * 0.5;
            solenoidGroup.add(wall);
        });
    }

    // Upper & lower stainless structural clamping collars (exposing the central copper-stabilized NbTi coil turns!),
    // thick copper-stabilized NbTi winding block, and inner mandrel!
    addCutawayCylinderShell(SOL_R_OUT + 0.05, SOL_R_OUT, 0.24, SOL_TOP_Y - 0.20, stainlessMat);
    addCutawayCylinderShell(SOL_R_OUT + 0.05, SOL_R_OUT, 0.24, SOL_BOT_Y + 0.20, stainlessMat);
    addCutawayCylinderShell(SOL_R_OUT - 0.005, SOL_R_IN + 0.05, SOL_H - 0.16, SOL_MID_Y, nbtiWindingMat);
    addCutawayCylinderShell(SOL_R_IN + 0.04, SOL_R_IN, SOL_H - 0.14, SOL_MID_Y, darkSteelMat);

    // Visible wound copper-stabilized NbTi superconducting wire turns BOTH around outer exposed coil window
    // AND layered across BOTH cutaway cross-section walls!
    const cutWallW = (SOL_R_OUT - 0.005) - (SOL_R_IN + 0.05);
    const cutWallMidR = ((SOL_R_OUT - 0.005) + (SOL_R_IN + 0.05)) * 0.5;
    for (let k = 0; k < 13; k++) {
        const wy = SOL_BOT_Y + 0.15 + k * ((SOL_H - 0.30) / 12);
        const turnMat = k % 2 === 0 ? copperMat : brassMat;
        // Outer exposed wound wire bands (visible from sides & rear 180° between upper/lower stainless collars!)
        if (k >= 2 && k <= 10) {
            const wireBand = new THREE.Mesh(
                new THREE.CylinderGeometry(SOL_R_OUT + 0.012, SOL_R_OUT + 0.012, 0.056, 32, 1, true, cutStart, cutLen),
                turnMat
            );
            wireBand.position.y = wy;
            solenoidGroup.add(wireBand);
        }
        // Crisp layered winding cross-section ribs along both front cutaway walls
        [cutStart, cutEnd].forEach(ang => {
            const rib = new THREE.Mesh(new THREE.BoxGeometry(cutWallW - 0.015, 0.044, 0.032), turnMat);
            rib.position.set(Math.sin(ang) * cutWallMidR, wy, Math.cos(ang) * cutWallMidR);
            rib.rotation.y = ang + Math.PI * 0.5;
            solenoidGroup.add(rib);
        });
    }

    // Top & bottom TRUE hollow annular cutaway 4 K OFHC copper solenoid end-flanges!
    // (Leaves the bore genuinely hollow top-to-bottom so the 15 mK cold finger & puck suspend in open space!)
    function buildCutawayAnnularFlange(rOut, rIn, thickness) {
        // Shape in (x, -z) -> rotateX(-Math.PI/2) sends (x, y_s, z_ext) -> (x, +z_ext, -y_s).
        // Match Three.js CylinderGeometry angle θ (x = r sin θ, z = r cos θ) across [cutStart .. cutEnd]:
        //   y_s = -z = -r cos θ  =>  (r sin θ, -r cos θ) sweeps cleanly over the exact 250° solid arc!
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
    const flangeGeo = buildCutawayAnnularFlange(SOL_FLANGE_R, SOL_R_IN, 0.085);
    const topSolFlange = new THREE.Mesh(flangeGeo, solidGoldMat);
    topSolFlange.position.y = SOL_TOP_Y - 0.085;
    const botSolFlange = new THREE.Mesh(flangeGeo, solidGoldMat);
    botSolFlange.position.y = SOL_BOT_Y;
    solenoidGroup.add(topSolFlange, botSolFlange);

    // 4 K HTS / Vapor-Cooled Solenoid Current Leads (300 K -> 4 K terminals -> solenoid top terminal block)
    [-0.08, 0.08].forEach((dz, idx) => {
        const leadCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-1.14, ST300.y, -0.52 + dz),
            new THREE.Vector3(-1.16, st4TopY + 0.04, -0.52 + dz),
            new THREE.Vector3(-1.18, ST08.y, -0.52 + dz),
            new THREE.Vector3(-1.12, SOL_TOP_Y + 0.05, -0.52 + dz)
        ]);
        solenoidGroup.add(new THREE.Mesh(
            new THREE.TubeGeometry(leadCurve, 20, 0.024, 6, false),
            idx === 0 ? copperMat : brassMat
        ));
    });
    const leadTerm4K = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.28), copperMat);
    leadTerm4K.position.set(-1.14, st4TopY + 0.05, -0.52);
    const leadTermSol = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.28), brassMat);
    leadTermSol.position.set(-1.10, SOL_TOP_Y + 0.05, -0.52);
    solenoidGroup.add(leadTerm4K, leadTermSol);

    // Vertical In-Bore B₀ = 0.40 T Field Arrows strictly IN-PLANE with the vertical Rogers puck!
    // (noRaycast = true so clicking the vertical puck inside the bore is never blocked!)
    const bFieldMat = cadMat(0x38bdf8, {
        emissive: 0x0284c7,
        emissiveIntensity: 0.48,
        transparent: true,
        opacity: 0.78
    });
    const bFieldArrows = [];
    [[-0.46, 0.14], [0.46, 0.14], [-0.42, -0.26], [0.42, -0.26]].forEach(([bx, bz]) => {
        const ag = new THREE.Group();
        ag.position.set(bx, SOL_MID_Y, bz);
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.04, 8), bFieldMat);
        const head = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.12, 10), bFieldMat);
        head.position.y = 0.56;
        shaft.userData.noRaycast = true;
        head.userData.noRaycast = true;
        ag.add(shaft, head);
        solenoidGroup.add(ag);
        bFieldArrows.push(ag);
    });

    cryoGroup.add(solenoidGroup);
    reg({
        id: "nbti-solenoid",
        name: "4 K NbTi Superconducting Solenoid (B₀ = 0.40 T)",
        stage: "In-Plane Zeeman Magnet (f_L0 = 11.19 GHz)",
        realWorldLook: "Front-cutaway copper-stabilized NbTi superconducting coil hanging cleanly above the floor via 4 heavy brass/Cu thermal tie-rods anchored ONLY to the 4 K plate perimeter (completely clearing the 0.8 K and 15 mK stages!), fed by 4 K HTS/Cu current leads.",
        physics: "Unlike Superconducting transmons (which require zero-field Cryoperm/Al shielding to prevent SQUID flux noise), Silicon Spin qubits intentionally operate inside a 0.40 T superconducting solenoid aligned strictly IN-PLANE with the vertical chip so g = 1.998 sets f_L0 = 11.19 GHz.",
        focusOffset: [2.4, 0.3, 3.8]
    }, solenoidGroup, [CRYO_X - 1.18, -1.48, 0.76]);

    // =========================================================================
    // PART 3: AMBER KAPTON DC LOOM, MXC QFILTER-II & CRYO-CMOS MUX CHIPLET
    // =========================================================================
    const dcFilterGroup = new THREE.Group();

    // 300 K Fischer Hermetic DC Feedthrough
    const fischerFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.15, 12), darkSteelMat);
    fischerFlange.position.set(-0.56, ST300.y + 0.11, 0.50);
    const fischerCap = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.09, 10), kaptonMat);
    fischerCap.position.set(-0.56, ST300.y + 0.21, 0.50);
    dcFilterGroup.add(fischerFlange, fischerCap);

    // Amber Kapton twisted-pair DC loom thermalized across 4 K & 0.8 K gold bobbins -> MXC QFilter-II
    const dcLoomUpper = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.56, ST300.y, 0.50),
        new THREE.Vector3(-0.58, ST4.y + 0.12, 0.52),
        new THREE.Vector3(-0.56, ST4.y, 0.50),
        new THREE.Vector3(-0.52, ST08.y + 0.06, 0.48),
        new THREE.Vector3(-0.48, ST08.y, 0.46),
        new THREE.Vector3(-0.46, mxcTopY + 0.10, 0.44)
    ]);
    dcFilterGroup.add(new THREE.Mesh(new THREE.TubeGeometry(dcLoomUpper, 28, 0.022, 6, false), kaptonMat));

    // Gold OFHC thermalization bobbins at 4 K & 0.8 K
    [[ST4.y + 0.11, -0.57, 0.51], [ST08.y + 0.08, -0.50, 0.47]].forEach(([by, bx, bz]) => {
        const bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.09, 12), solidGoldMat);
        bobbin.position.set(bx, by, bz);
        dcFilterGroup.add(bobbin);
    });

    // Bolted Gold MXC 24-Ch Low-Pass Filter Bank (QDevil QFilter-II: RC ~65 kHz + RF/Cu-Powder GHz absorber)
    const qfX = -0.44;
    const qfZ = 0.44;
    const qfHousing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.17, 0.30), solidGoldMat);
    qfHousing.position.set(qfX, mxcTopY + 0.085, qfZ);
    // Cutaway window showing internal dark Cu-powder GHz absorber & green RC filter board!
    const qfCuPowder = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.03), cuPowderMat);
    qfCuPowder.position.set(qfX - 0.09, mxcTopY + 0.085, qfZ + 0.145);
    const qfRcBoard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.03), pcbSideMat);
    qfRcBoard.position.set(qfX + 0.09, mxcTopY + 0.085, qfZ + 0.145);
    const qfLid = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.024, 0.32), brassMat);
    qfLid.position.set(qfX, mxcTopY + 0.18, qfZ);
    dcFilterGroup.add(qfHousing, qfCuPowder, qfRcBoard, qfLid);

    // Sleek Miniature Gold-Rimmed Cryo-CMOS MUX Chiplet mounted right beside MXC QFilter-II!
    // (Bartee Nature 2025: ~100,000 transistors, ~10 µW total dissipation directly at mK!)
    const muxX = -0.02;
    const muxZ = 0.56;
    const muxCarrier = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.045, 0.24), solidGoldMat);
    muxCarrier.position.set(muxX, mxcTopY + 0.0225, muxZ);
    const muxPcb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.20), pcbSideMat);
    muxPcb.position.set(muxX, mxcTopY + 0.056, muxZ);
    const muxDie = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.022, 0.11), cmosDieMat);
    muxDie.position.set(muxX, mxcTopY + 0.074, muxZ);
    const muxRing = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.012, 0.13), brassMat);
    muxRing.position.set(muxX, mxcTopY + 0.068, muxZ);
    dcFilterGroup.add(muxCarrier, muxPcb, muxRing, muxDie);

    // Short jumper from QFilter-II -> Cryo-CMOS MUX -> bundled Kapton flex down cold finger to Puck Nano-D!
    const qfToMux = new THREE.CatmullRomCurve3([
        new THREE.Vector3(qfX + 0.20, mxcTopY + 0.07, qfZ + 0.04),
        new THREE.Vector3(-0.18, mxcTopY + 0.08, 0.54),
        new THREE.Vector3(muxX - 0.12, mxcTopY + 0.06, muxZ)
    ]);
    dcFilterGroup.add(new THREE.Mesh(new THREE.TubeGeometry(qfToMux, 10, 0.014, 5, false), kaptonMat));

    // Dark pass-through grommet on MXC plate + non-clipping Kapton DC flex routed behind cold finger
    // and cleanly underneath the RF/IR enclosure bottom lip up into the bottom Nano-D connector!
    const dcFeedGrommet = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.036, 10), darkSteelMat);
    dcFeedGrommet.position.set(-0.04, mxcTopY + 0.014, 0.36);
    dcFilterGroup.add(dcFeedGrommet);

    const dcDownColdFinger = new THREE.CatmullRomCurve3([
        new THREE.Vector3(muxX, mxcTopY + 0.04, muxZ - 0.11),
        new THREE.Vector3(-0.04, mxcTopY + 0.02, 0.36),
        new THREE.Vector3(-0.05, mxcBotY - 0.12, -0.175),
        new THREE.Vector3(-0.05, -0.78, -0.175),
        new THREE.Vector3(-0.04, -1.78, -0.165),
        new THREE.Vector3(-0.01, -1.835, -0.02),
        new THREE.Vector3(0.00, SOL_MID_Y + PUCK.nanoDY - 0.028, 0.042)
    ]);
    dcFilterGroup.add(new THREE.Mesh(new THREE.TubeGeometry(dcDownColdFinger, 36, 0.016, 5, false), kaptonMat));

    cryoGroup.add(dcFilterGroup);
    reg({
        id: "dc-filter-loom",
        name: "DC Kapton Loom, MXC QFilter-II & Cryo-CMOS MUX",
        stage: "24-Ch RC (~65 kHz) + Cu-Powder RF + mK Cryo-CMOS",
        realWorldLook: "Amber Kapton twisted-pair loom thermalized at 4 K and 0.8 K feeding a bolted gold MXC 24-ch QDevil QFilter-II (cutaway shows dark Cu-powder GHz absorber + RC board), coupled right beside a sleek gold-rimmed mK Cryo-CMOS MUX chiplet.",
        physics: "QFilter-II suppresses room-temperature Johnson and GHz blackbody noise on static DC plunger/barrier lines, while an adjacent mK Cryo-CMOS multiplexer (~100,000 transistors at ~10 µW, Bartee Nature 2025) breaks the cryo wiring bottleneck.",
        focusOffset: [1.8, 1.0, 3.0]
    }, dcFilterGroup, [CRYO_X - 0.56, 0.42, 0.96]);

    // =========================================================================
    // PART 4: SEPARATE 11.2 GHz EDSR & FAST-BASEBAND COAXES +
    //         230 MHz RF-SET REFLECTOMETRY CHAIN (MXC COUPLER + 4 K CITLF3 LNA)
    // =========================================================================
    const rfChainGroup = new THREE.Group();
    const hexAttenGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.16, 6);
    const smaFlangeGeo = new THREE.CylinderGeometry(0.040, 0.040, 0.14, 6);

    // 4a) Line A: 11.2 GHz EDSR Microwave Drive Coax (300 K -> 4 K / 0.8 K / MXC attens -> Top-Left Puck SMP!)
    const edsrX = -0.84;
    const edsrZ = 0.18;
    const edsrSmaTop = new THREE.Mesh(smaFlangeGeo, brassMat);
    edsrSmaTop.position.set(edsrX, ST300.y + 0.11, edsrZ);
    rfChainGroup.add(edsrSmaTop);

    const edsrCoaxPts = [
        new THREE.Vector3(edsrX, ST300.y, edsrZ),
        new THREE.Vector3(edsrX - 0.04, (ST300.y + ST4.y) * 0.5, edsrZ + 0.03),
        new THREE.Vector3(edsrX, ST4.y, edsrZ),
        new THREE.Vector3(edsrX + 0.03, (ST4.y + ST08.y) * 0.5, edsrZ),
        new THREE.Vector3(edsrX, ST08.y, edsrZ),
        new THREE.Vector3(edsrX, STMXC.y, edsrZ),
        new THREE.Vector3(edsrX, mxcBotY - 0.14, edsrZ),
        new THREE.Vector3(-0.34, -0.34, 0.08),
        new THREE.Vector3(-0.22, -0.68, 0.05),
        new THREE.Vector3(PUCK.smpEdsrX, SOL_MID_Y + PUCK.puckH * 0.5 + 0.06, 0.04)
    ];
    const edsrCoaxCurve = new THREE.CatmullRomCurve3(edsrCoaxPts);
    rfChainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(edsrCoaxCurve, 44, 0.016, 5, false), coaxCuNiMat));

    [ST4.y - 0.09, ST08.y - 0.08, mxcTopY + 0.06].forEach(ay => {
        const att = new THREE.Mesh(hexAttenGeo, brassMat);
        att.position.set(edsrX, ay, edsrZ);
        rfChainGroup.add(att);
    });

    // 4b) Line B: Fast-Baseband ΔV_B CZ Pulse Coax (300 K -> 4 K / MXC -> Top-Center Puck SMP -> SMD RC Bias-Tee!)
    const bbX = -0.78;
    const bbZ = -0.18;
    const bbSmaTop = new THREE.Mesh(smaFlangeGeo, brassMat);
    bbSmaTop.position.set(bbX, ST300.y + 0.11, bbZ);
    rfChainGroup.add(bbSmaTop);

    const basebandCoaxPts = [
        new THREE.Vector3(bbX, ST300.y, bbZ),
        new THREE.Vector3(bbX - 0.04, (ST300.y + ST4.y) * 0.5, bbZ - 0.03),
        new THREE.Vector3(bbX, ST4.y, bbZ),
        new THREE.Vector3(bbX + 0.03, (ST4.y + ST08.y) * 0.5, bbZ),
        new THREE.Vector3(bbX, ST08.y, bbZ),
        new THREE.Vector3(bbX, STMXC.y, bbZ),
        new THREE.Vector3(bbX, mxcBotY - 0.12, bbZ),
        new THREE.Vector3(-0.20, -0.32, -0.05),
        new THREE.Vector3(-0.04, -0.66, 0.02),
        new THREE.Vector3(PUCK.smpBasebandX, SOL_MID_Y + PUCK.puckH * 0.5 + 0.06, 0.04)
    ];
    const basebandCoaxCurve = new THREE.CatmullRomCurve3(basebandCoaxPts);
    rfChainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(basebandCoaxCurve, 44, 0.016, 5, false), coaxCuNiMat));

    [ST4.y - 0.09, mxcTopY + 0.06].forEach(ay => {
        const att = new THREE.Mesh(hexAttenGeo, brassMat);
        att.scale.set(0.88, 0.85, 0.88);
        att.position.set(bbX, ay, bbZ);
        rfChainGroup.add(att);
    });

    // 4c) Line C: 230 MHz RF-SET Reflectometry Chain
    //     RF-IN coax -> 15 mK MXC 20 dB Directional Coupler -> Top-Right Puck SMP (470 nH SMD tank)
    //     -> Reflected carrier up lossless NbTi coax -> 4 K Cosmic Microwave CITLF3 SiGe LNA -> 300 K RF-OUT!
    const rfInX = 0.82;
    const rfInZ = 0.16;
    const dcCoupX = 0.54;
    const dcCoupY = mxcTopY + 0.098;
    const dcCoupZ = 0.44;
    const lnaX = 0.56;
    const lnaY = st4TopY + 0.165;
    const lnaZ = 0.44;

    const rfInSmaTop = new THREE.Mesh(smaFlangeGeo, brassMat);
    rfInSmaTop.position.set(rfInX, ST300.y + 0.11, rfInZ);
    const rfOutSmaTop = new THREE.Mesh(smaFlangeGeo, brassMat);
    rfOutSmaTop.position.set(lnaX, ST300.y + 0.11, lnaZ);
    rfChainGroup.add(rfInSmaTop, rfOutSmaTop);

    // 15 mK MXC 20 dB Directional Coupler (copper mounting foot flush on MXC + gold housing + 50 Ω cryo load)
    const dirCouplerFoot = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.028, 0.20), copperMat);
    dirCouplerFoot.position.set(dcCoupX, mxcTopY + 0.014, dcCoupZ);
    const dirCouplerMat = solidGoldMat.clone();
    const dirCouplerBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.16), dirCouplerMat);
    dirCouplerBody.position.set(dcCoupX, dcCoupY, dcCoupZ);
    const dirTerm50 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.08, 8), darkSteelMat);
    dirTerm50.rotation.z = Math.PI / 2;
    dirTerm50.position.set(dcCoupX - 0.18, dcCoupY, dcCoupZ);
    rfChainGroup.add(dirCouplerFoot, dirCouplerBody, dirTerm50);

    // 4 K Cosmic Microwave CITLF3 SiGe LNA (10 MHz - 4 GHz, ~32 dB gain, T_n ≈ 4 K) seated FLUSH on gold baseplate!
    const citlf3Mat = lnaBlueMat.clone();
    const lnaFlange = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.045, 0.22), solidGoldMat);
    lnaFlange.position.set(lnaX, st4TopY + 0.0225, lnaZ);
    const lnaBody = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.24, 0.16), citlf3Mat);
    lnaBody.position.set(lnaX, lnaY, lnaZ);
    const lnaBiasConn = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.06), brassMat);
    lnaBiasConn.position.set(lnaX + 0.17, lnaY, lnaZ);
    const lnaOutSma = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.05, 6), brassMat);
    lnaOutSma.position.set(lnaX, lnaY + 0.14, lnaZ);
    rfChainGroup.add(lnaFlange, lnaBody, lnaBiasConn, lnaOutSma);

    // RF-IN curve (300 K -> 4 K / 0.8 K attens -> MXC 20 dB directional coupler -> Puck top-right SMP!)
    const rfSetInPts = [
        new THREE.Vector3(rfInX, ST300.y, rfInZ),
        new THREE.Vector3(rfInX + 0.04, (ST300.y + ST4.y) * 0.5, rfInZ),
        new THREE.Vector3(rfInX, ST4.y, rfInZ),
        new THREE.Vector3(rfInX - 0.03, (ST4.y + ST08.y) * 0.5, rfInZ + 0.04),
        new THREE.Vector3(rfInX, ST08.y, rfInZ),
        new THREE.Vector3(rfInX - 0.06, mxcTopY + 0.14, 0.34),
        new THREE.Vector3(dcCoupX + 0.14, dcCoupY, dcCoupZ),
        new THREE.Vector3(dcCoupX, dcCoupY - 0.06, dcCoupZ),
        new THREE.Vector3(0.46, mxcBotY - 0.14, 0.22),
        new THREE.Vector3(0.24, -0.62, 0.06),
        new THREE.Vector3(PUCK.smpRfSetX, SOL_MID_Y + PUCK.puckH * 0.5 + 0.06, 0.04)
    ];
    const rfSetInCurve = new THREE.CatmullRomCurve3(rfSetInPts);
    rfChainGroup.add(new THREE.Mesh(new THREE.TubeGeometry(rfSetInCurve, 48, 0.016, 5, false), coaxCuNiMat));

    [ST4.y - 0.09, ST08.y - 0.08].forEach(ay => {
        const att = new THREE.Mesh(hexAttenGeo, brassMat);
        att.position.set(rfInX, ay, rfInZ);
        rfChainGroup.add(att);
    });

    // RF-OUT reflected carrier curve: Puck top-right SMP -> MXC directional coupler -> lossless NbTi -> 4 K CITLF3 -> 300 K!
    const rfSetOutNbtiPts = [
        new THREE.Vector3(dcCoupX, dcCoupY + 0.07, dcCoupZ),
        new THREE.Vector3(dcCoupX + 0.03, (ST08.y + STMXC.y) * 0.5, dcCoupZ),
        new THREE.Vector3(dcCoupX + 0.01, ST08.y, dcCoupZ),
        new THREE.Vector3(lnaX - 0.03, (ST4.y + ST08.y) * 0.5, lnaZ),
        new THREE.Vector3(lnaX, st4TopY + 0.07, lnaZ)
    ];
    rfChainGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rfSetOutNbtiPts), 24, 0.018, 6, false),
        nbtiCoaxMat
    ));
    const rfSetOutUpperPts = [
        new THREE.Vector3(lnaX, lnaY + 0.12, lnaZ),
        new THREE.Vector3(lnaX + 0.03, (ST300.y + ST4.y) * 0.5, lnaZ),
        new THREE.Vector3(lnaX, ST300.y, lnaZ)
    ];
    rfChainGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rfSetOutUpperPts), 16, 0.017, 6, false),
        coaxCuNiMat
    ));

    // Full reflected path for Stage 3 readout orb (Puck SMP -> MXC Coupler -> 4 K CITLF3 LNA -> 300 K)
    const rfSetOutFullCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(PUCK.smpRfSetX, SOL_MID_Y + PUCK.puckH * 0.5 + 0.06, 0.04),
        new THREE.Vector3(0.24, -0.62, 0.06),
        new THREE.Vector3(0.46, mxcBotY - 0.14, 0.22),
        ...rfSetOutNbtiPts,
        ...rfSetOutUpperPts
    ]);

    cryoGroup.add(rfChainGroup);
    reg({
        id: "edsr-rfset-chain",
        name: "11.2 GHz EDSR Coax & 230 MHz RF-SET / CITLF3 Chain",
        stage: "Dedicated MW/Baseband Coax + 4 K SiGe LNA (T_n ≈ 4 K)",
        realWorldLook: "Separate attenuated CuNi/SS coax lines for 11.2 GHz EDSR and fast-baseband CZ pulses, plus the 230 MHz RF-SET reflectometry chain: RF-IN → 15 mK MXC 20 dB directional coupler → PCB 470 nH tank → lossless NbTi coax → 4 K Cosmic Microwave CITLF3 SiGe LNA (10 MHz–4 GHz, ~32 dB gain).",
        physics: "Separating 11.2 GHz EDSR onto a dedicated AC-coupled 50 Ω line avoids attenuating fast-baseband pulses, while the 230 MHz RF-SET tank reflects charge-dependent impedance directly to the 4 K CITLF3 SiGe LNA for microsecond single-shot PSB readout.",
        focusOffset: [2.2, 0.8, 3.6]
    }, rfChainGroup, [CRYO_X + 0.62, 1.98, 0.78]);

    // =========================================================================
    // PART 5: 15 mK GOLD COLD FINGER & VERTICAL ROGERS RO4350B SAMPLE PUCK
    //         Descends axially inside the 4 K solenoid bore across a clear
    //         radial vacuum gap (0.54 clearance to r_in = 0.68 — zero short!)
    // =========================================================================
    const coldFingerGroup = new THREE.Group();

    // Heavy Gold-Plated OFHC Copper 15 mK Cold Finger anchored to MXC underside
    const cfCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.09, 18), solidGoldMat);
    cfCollar.position.set(0, mxcBotY - 0.045, -0.10);
    const cfShaft = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.88, 0.10), solidGoldMat);
    cfShaft.position.set(0, mxcBotY - 0.48, -0.10);
    coldFingerGroup.add(cfCollar, cfShaft);

    // Cutaway Non-Magnetic Gold-Plated OFHC Cu RF/IR Sample Enclosure centered at SOL_MID_Y (-1.33)
    const encW = PUCK.puckW + 0.12; // 0.76
    const encH = PUCK.puckH + 0.12; // 0.90
    const encBack = new THREE.Mesh(new THREE.BoxGeometry(encW, encH, 0.065), solidGoldMat);
    encBack.position.set(0, SOL_MID_Y, -0.075);
    const encTop = new THREE.Mesh(new THREE.BoxGeometry(encW, 0.045, 0.18), brassMat);
    encTop.position.set(0, SOL_MID_Y + encH * 0.5 - 0.02, -0.01);
    const encBot = new THREE.Mesh(new THREE.BoxGeometry(encW, 0.045, 0.18), brassMat);
    encBot.position.set(0, SOL_MID_Y - encH * 0.5 + 0.02, -0.01);
    const encSideL = new THREE.Mesh(new THREE.BoxGeometry(0.045, encH, 0.16), brassMat);
    encSideL.position.set(-encW * 0.5 + 0.022, SOL_MID_Y, -0.02);
    const encSideR = encSideL.clone();
    encSideR.position.x = +encW * 0.5 - 0.022;
    coldFingerGroup.add(encBack, encTop, encBot, encSideL, encSideR);

    // Vertical (Edge-On, +Z Facing!) Non-Magnetic Rogers RO4350B Sample Puck
    const puckFrontMat = cadMat(0xffffff, {
        map: getSiliconPcbPuckTexture(),
        shininess: 36,
        specular: 0x64748b
    });
    const puckMesh = new THREE.Mesh(
        new THREE.BoxGeometry(PUCK.puckW, PUCK.puckH, 0.044),
        [pcbSideMat, pcbSideMat, pcbSideMat, pcbSideMat, puckFrontMat, pcbSideMat]
    );
    puckMesh.position.set(0, SOL_MID_Y, 0.005);
    coldFingerGroup.add(puckMesh);

    // 4 Corner Non-Magnetic BeCu / Ti Mounting Screws on Puck
    PUCK.screwCoords.forEach(([sx, sy]) => {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.028, 10), brassMat);
        sc.rotation.x = Math.PI / 2;
        sc.position.set(sx, SOL_MID_Y + sy, 0.032);
        coldFingerGroup.add(sc);
    });

    // 3 Top Non-Magnetic SMP Coaxial Launchers aligned 1:1 with EDSR, Fast-Baseband & RF-SET coaxes!
    [PUCK.smpEdsrX, PUCK.smpBasebandX, PUCK.smpRfSetX].forEach(sx => {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.10, 8), solidGoldMat);
        barrel.position.set(sx, SOL_MID_Y + PUCK.puckH * 0.5 + 0.04, 0.035);
        coldFingerGroup.add(barrel);
    });

    // 3D Micro-Relief Recessed ²⁸Si/SiGe Die + 470 nH Ceramic SMD Tank Inductor + Al-Si/Au Wirebonds!
    const miniSiDie = new THREE.Mesh(
        new THREE.BoxGeometry(PUCK.dieW * 0.92, PUCK.dieH * 0.92, 0.016),
        cmosDieMat
    );
    miniSiDie.position.set(0, SOL_MID_Y, 0.030);
    const smdInductor = new THREE.Mesh(
        new THREE.BoxGeometry(0.044, 0.072, 0.028),
        cadMat(0xf1f5f9, { shininess: 48, specular: 0xffffff })
    );
    smdInductor.position.set(PUCK.inductorPos[0], SOL_MID_Y + PUCK.inductorPos[1], 0.036);
    const nanoDBody = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.055, 0.045), darkSteelMat);
    nanoDBody.position.set(0, SOL_MID_Y + PUCK.nanoDY, 0.042);
    coldFingerGroup.add(miniSiDie, smdInductor, nanoDBody);

    // Fine Normal-State Al-Si / Au Wirebond Arcs bridging ALL 4 active die sides to PCB pads
    // (Top baseband, Bottom RC bias-tee DC, Left 11.2 GHz EDSR CPW, Right 230 MHz RF-SET drain!)
    [-0.06, 0.0, 0.06].forEach(off => {
        const wbTop = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(off, SOL_MID_Y + 0.08, 0.038),
            new THREE.Vector3(off, SOL_MID_Y + 0.115, 0.062),
            new THREE.Vector3(off, SOL_MID_Y + 0.135, 0.030)
        );
        const wbBot = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(off, SOL_MID_Y - 0.08, 0.038),
            new THREE.Vector3(off, SOL_MID_Y - 0.115, 0.062),
            new THREE.Vector3(off, SOL_MID_Y - 0.135, 0.030)
        );
        const wbLeft = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(-0.08, SOL_MID_Y + off, 0.038),
            new THREE.Vector3(-0.115, SOL_MID_Y + off, 0.062),
            new THREE.Vector3(-0.135, SOL_MID_Y + off, 0.030)
        );
        const wbRight = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(0.08, SOL_MID_Y + off, 0.038),
            new THREE.Vector3(0.115, SOL_MID_Y + off, 0.062),
            new THREE.Vector3(0.135, SOL_MID_Y + off, 0.030)
        );
        coldFingerGroup.add(
            new THREE.Mesh(new THREE.TubeGeometry(wbTop, 6, 0.004, 4, false), solidGoldMat),
            new THREE.Mesh(new THREE.TubeGeometry(wbBot, 6, 0.004, 4, false), solidGoldMat),
            new THREE.Mesh(new THREE.TubeGeometry(wbLeft, 6, 0.004, 4, false), solidGoldMat),
            new THREE.Mesh(new THREE.TubeGeometry(wbRight, 6, 0.004, 4, false), solidGoldMat)
        );
    });

    // Dedicated front pick volume over the vertical puck so clicking #5 inside the solenoid bore is effortless!
    const puckPickBox = new THREE.Mesh(new THREE.BoxGeometry(PUCK.puckW + 0.06, PUCK.puckH + 0.06, 0.18), pickInvisibleMat);
    puckPickBox.position.set(0, SOL_MID_Y, 0.05);
    coldFingerGroup.add(puckPickBox);

    cryoGroup.add(coldFingerGroup);
    reg({
        id: "cold-finger-pcb",
        name: "15 mK Cold Finger & Vertical Rogers RO4350B Puck",
        stage: "Slotted Cu GND · 50 Ω EDSR CPW · RC Bias-Tees · 470 nH Tank",
        realWorldLook: "Heavy gold OFHC copper 15 mK cold finger descending axially inside the 4 K solenoid bore across a clear vacuum gap, holding a cutaway non-magnetic RF/IR box and vertical (edge-on) Rogers RO4350B sample puck with BeCu/Ti screws, top SMP launchers, Nano-D DC header, and normal-state Al-Si/Au wirebonds.",
        physics: "Vertical mounting aligns the chip strictly in-plane with B₀ = 0.40 T. Radial slots milled in the Cu ground plane prevent eddy-current heating during magnet ramps; SMD RC bias-tees (R ~ 1–10 MΩ, C ~ 10–100 nF) sit strictly on fast-baseband plunger/barrier lines, while a 470 nH ceramic/NbTiN SMD inductor forms the 230 MHz RF-SET tank beside the SET ohmic drain.",
        focusTarget: [CRYO_X, SOL_MID_Y, 0.05],
        focusOffset: [0.35, 0.25, 2.35]
    }, coldFingerGroup, [CRYO_X + 0.12, -0.82, 0.46]);

    // =========================================================================
    // RIGHT-HAND DEAD-LEVEL SYMMETRIC MICRO-ZOOM ²⁸Si/SiGe DOUBLE QUANTUM DOT
    //   pos = (2.92, -0.96, 0.25), rotation.set(0.45, 0, 0) (pure X-pitch!)
    // =========================================================================
    const dotZoomGroup = new THREE.Group();
    dotZoomGroup.position.set(2.92, -0.96, 0.25);
    dotZoomGroup.rotation.set(0.45, 0, 0);
    root.add(dotZoomGroup);
    dotZoomGroup.updateMatrixWorld(true);

    // Dashed zoomLine directly from vertical Rogers puck inside solenoid bore -> inset left edge!
    const zoomLeftAnchor = dotZoomGroup.localToWorld(new THREE.Vector3(-1.84, -0.10, 0.0));
    const zoomLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(CRYO_X + 0.32, SOL_MID_Y, 0.05),
        zoomLeftAnchor
    ]);
    const zoomLineMat = new THREE.LineDashedMaterial({
        color: 0x34d399,
        dashSize: 0.13,
        gapSize: 0.08,
        transparent: true,
        opacity: 0.84
    });
    const zoomLine = new THREE.Line(zoomLineGeo, zoomLineMat);
    zoomLine.computeLineDistances();
    root.add(zoomLine);

    // Floating 3D Micro-Zoom Title Badge (auto-hidden cleanly from rear 180° & underside views!)
    const dotBadge = makeLabel3D("²⁸Si/SiGe Double Quantum Dot", "90 nm CMOS Gate Pitch · Slanted Co Magnet");
    dotBadge.position.set(0, 0.98, -1.62);
    dotZoomGroup.add(dotBadge);

    // Shared Micro-Zoom Heterostructure & Gate Stack Constants
    const DIE_W = 3.36;
    const DIE_D = 2.26;
    const Y_WELL = -0.14;  // Center of 8 nm strained ²⁸Si well ([-0.22 .. -0.06])
    const Y_OX = 0.080;    // Exact top surface of ALD Al₂O₃ gate dielectric!
    const D1_X = -0.44;    // Left dot D₁ (narrower Co gap -> f_L1 = 11.33 GHz)
    const D2_X = +0.44;    // Right dot D₂ (wider Co gap -> f_L2 = 11.05 GHz)
    const DOT_Z = -0.02;   // 1D quantum-dot channel axis

    // =========================================================================
    // PART 6: FLUSH CRYSTALLINE ²⁸Si/Si₀.₇Ge₀.₃ HETEROSTRUCTURE & ALD Al₂O₃
    //         Upper translucent layers strictly noRaycast = true so internal
    //         dots & Bloch spheres (#12) are effortlessly pickable!
    // =========================================================================
    const heteroGroup = new THREE.Group();

    // Machined metallic wafer carrier tray cradling the epitaxial die flush
    const carrierBase = new THREE.Mesh(new THREE.BoxGeometry(DIE_W + 0.28, 0.13, DIE_D + 0.28), anodizedMat);
    carrierBase.position.y = -0.585;
    const carrierRim = new THREE.Mesh(new THREE.BoxGeometry(DIE_W + 0.24, 0.06, DIE_D + 0.24), darkSteelMat);
    carrierRim.position.y = -0.50;
    heteroGroup.add(carrierBase, carrierRim);
    [[-1.72, -1.17], [1.72, -1.17], [-1.72, 1.17], [1.72, 1.17]].forEach(([sx, sz]) => {
        const sc = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.05, 10), stainlessMat);
        sc.position.set(sx, -0.49, sz);
        heteroGroup.add(sc);
    });

    // Layer A: Bulk Si / Graded + Relaxed Si₀.₇Ge₀.₃ Buffer (solid opaque, y ∈ [-0.52 .. -0.22])
    const sigeBuffer = new THREE.Mesh(
        new THREE.BoxGeometry(DIE_W, 0.30, DIE_D),
        cadMat(0x2c3a4f, { shininess: 32, specular: 0x64748b })
    );
    sigeBuffer.position.y = -0.37;
    const bufferEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(DIE_W, 0.30, DIE_D)),
        new THREE.LineBasicMaterial({ color: 0x64748b, transparent: true, opacity: 0.42 })
    );
    bufferEdges.position.y = -0.37;
    bufferEdges.userData.noRaycast = true;

    // Layer B: 8 nm Strained ²⁸Si Quantum Well (translucent teal-emerald, y ∈ [-0.22 .. -0.06], noRaycast!)
    const siWellMat = cadMat(0x0d9488, { transparent: true, opacity: 0.24, depthWrite: false });
    const siWell = new THREE.Mesh(new THREE.BoxGeometry(DIE_W + 0.008, 0.16, DIE_D + 0.008), siWellMat);
    siWell.position.y = Y_WELL;
    siWell.userData.noRaycast = true;
    const wellEdgesMat = new THREE.LineBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.56 });
    const wellEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(DIE_W + 0.008, 0.16, DIE_D + 0.008)),
        wellEdgesMat
    );
    wellEdges.position.y = Y_WELL;
    wellEdges.userData.noRaycast = true;

    // Layer C: 30–50 nm Si₀.₇Ge₀.₃ Top Barrier + Si Cap (y ∈ [-0.06 .. +0.04], noRaycast!)
    const topBarrier = new THREE.Mesh(
        new THREE.BoxGeometry(DIE_W, 0.10, DIE_D),
        cadMat(0x475569, { transparent: true, opacity: 0.24, depthWrite: false })
    );
    topBarrier.position.y = -0.01;
    topBarrier.userData.noRaycast = true;

    // Layer D: Atomic-Layer-Deposited (ALD) Al₂O₃ Gate Dielectric (y ∈ [+0.04 .. +0.080], noRaycast!)
    const aldOxide = new THREE.Mesh(
        new THREE.BoxGeometry(DIE_W, 0.04, DIE_D),
        cadMat(0x93c5fd, { transparent: true, opacity: 0.26, depthWrite: false })
    );
    aldOxide.position.y = 0.06;
    aldOxide.userData.noRaycast = true;

    // Crisp front cutaway pick strip along the layered cross-section so clicking the stack face hits #6 cleanly!
    const stackFrontPick = new THREE.Mesh(new THREE.BoxGeometry(DIE_W, 0.54, 0.14), pickInvisibleMat);
    stackFrontPick.position.set(0, -0.24, DIE_D * 0.5 - 0.04);

    heteroGroup.add(sigeBuffer, bufferEdges, siWell, wellEdges, topBarrier, aldOxide, stackFrontPick);
    dotZoomGroup.add(heteroGroup);

    dotZoomGroup.updateMatrixWorld(true);
    const pin6World = dotZoomGroup.localToWorld(new THREE.Vector3(-1.54, -0.18, 1.08));
    reg({
        id: "sige-heterostructure",
        name: "²⁸Si/Si₀.₇Ge₀.₃ Heterostructure & ALD Al₂O₃",
        stage: "300 mm Epitaxial Cutaway (8 nm Strained ²⁸Si Well)",
        realWorldLook: "Flush crystalline epitaxial cutaway cradled in a machined carrier: bulk Si / graded & relaxed Si₀.₇Ge₀.₃ buffer, translucent 8 nm strained ²⁸Si quantum well, 30–50 nm Si₀.₇Ge₀.₃ top barrier + Si cap, and atomic-layer-deposited Al₂O₃ gate dielectric.",
        physics: "Biaxial tensile strain lifts the 6-fold silicon conduction-band valley degeneracy, isolating a clean 2D spin-zero quantum well while ALD Al₂O₃ insulates overlapping metal gates from the buried channel.",
        focusOffset: [0.25, 2.35, 4.15]
    }, heteroGroup, [pin6World.x, pin6World.y, pin6World.z]);

    // =========================================================================
    // PART 7: LAYER-1 SCREENING / 11.2 GHz EDSR RAILS & REMOTE n⁺⁺ OHMICS
    //         Includes REAL etched vertical contact vias through ALD Al₂O₃
    //         and insulated accumulation gates strictly above the oxide!
    // =========================================================================
    const screenEdsrGroup = new THREE.Group();
    const L1_H = 0.052;
    const S1_Z = 0.34;  // Front screening rail separating qubit channel from RF-SET
    const S2_Z = -0.36; // Rear capacitive 11.2 GHz EDSR rail (zero collision with Layer-2 or SET!)

    // Layer-1 Front Screening Gate S₁ (flush on Y_OX = 0.080)
    const screenS1 = new THREE.Mesh(new THREE.BoxGeometry(2.14, L1_H, 0.15), screenRailMat);
    screenS1.position.set(0, Y_OX + L1_H * 0.5, S1_Z);

    // Layer-1 Rear Capacitive 11.2 GHz EDSR Drive Rail S₂ + 50 Ω CPW Launch Stub exiting -X edge!
    const edsrS2 = new THREE.Mesh(new THREE.BoxGeometry(2.14, L1_H, 0.16), edsrRailMat);
    edsrS2.position.set(0, Y_OX + L1_H * 0.5, S2_Z);
    const edsrCpwFeed = new THREE.Mesh(new THREE.BoxGeometry(0.60, L1_H, 0.11), edsrRailMat);
    edsrCpwFeed.position.set(-1.35, Y_OX + L1_H * 0.5, S2_Z);
    // Flanking CPW coplanar ground guards on left edge
    [-0.12, 0.12].forEach(dz => {
        const gnd = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.036, 0.05), screenRailMat);
        gnd.position.set(-1.42, Y_OX + 0.018, S2_Z + dz);
        screenEdsrGroup.add(gnd);
    });

    // Translucent ALD inter-layer isolation saddle coating S₂ so Layer-2/3 step-over gates NEVER short!
    const aldInterLayer = new THREE.Mesh(
        new THREE.BoxGeometry(2.16, 0.022, 0.20),
        cadMat(0xbae6fd, { transparent: true, opacity: 0.38, depthWrite: false })
    );
    aldInterLayer.position.set(0, Y_OX + L1_H + 0.011, S2_Z);
    aldInterLayer.userData.noRaycast = true;
    screenEdsrGroup.add(screenS1, edsrS2, edsrCpwFeed, aldInterLayer);

    // Remote n⁺⁺ Phosphorus-Implanted Ohmic Reservoirs (x = ±1.44) + Etched Vertical Vias + Insulated Accumulation Gates!
    [-1, 1].forEach(side => {
        const accumX = side * 1.06;
        const ohmicX = side * 1.44;
        // Insulated accumulation gate strictly ABOVE ALD Al₂O₃ (y = Y_OX .. Y_OX + 0.052 — NEVER shorted to 2DEG!)
        const accumGate = new THREE.Mesh(new THREE.BoxGeometry(0.34, L1_H, 0.44), tiPdMat);
        accumGate.position.set(accumX, Y_OX + L1_H * 0.5, DOT_Z);

        // Remote n⁺⁺ P-implanted diffusion well spanning 8 nm ²⁸Si well -> top barrier (y = -0.22 .. +0.04)
        const nPlusBlock = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.26, 0.44), nPlusMat);
        nPlusBlock.position.set(ohmicX, -0.09, DOT_Z);

        // REAL ETCHED VERTICAL CONTACT VIAS piercing cleanly THROUGH ALD Al₂O₃ (y = +0.03 .. +0.115)!
        [-0.10, 0.10].forEach(vz => {
            const viaPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.095, 10), copperMat);
            viaPlug.position.set(ohmicX, 0.075, DOT_Z + vz);
            screenEdsrGroup.add(viaPlug);
        });
        // Top metallic ohmic contact pad capping the etched vertical vias
        const ohmicPad = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.036, 0.40), copperMat);
        ohmicPad.position.set(ohmicX, Y_OX + 0.042, DOT_Z);
        screenEdsrGroup.add(accumGate, nPlusBlock, ohmicPad);
    });

    dotZoomGroup.add(screenEdsrGroup);
    const pin7World = dotZoomGroup.localToWorld(new THREE.Vector3(-1.46, 0.18, S2_Z));
    reg({
        id: "screening-edsr-ohmics",
        name: "Layer-1 EDSR/Screening Rails & Remote n⁺⁺ Ohmics",
        stage: "11.2 GHz Capacitive EDSR + Etched Vertical Ohmic Vias",
        realWorldLook: "Flush Layer-1 front screening rail (S₁) and rear copper-fed capacitive 11.2 GHz EDSR rail (S₂) coated in ALD Al₂O₃, plus remote cyan n⁺⁺ P-implanted reservoirs with real etched vertical metal contact vias piercing through the oxide beside insulated top accumulation gates.",
        physics: "Oscillating 11.2 GHz electric fields on capacitive gate S₂ displace each electron across the slanted Co transverse gradient ∂B_⊥/∂z for selective EDSR rotations (11.33 GHz on D₁, 11.05 GHz on D₂), while etched vias feed electrons laterally under insulated accumulation gates.",
        focusOffset: [0.0, 2.15, 3.65]
    }, screenEdsrGroup, [pin7World.x, pin7World.y, pin7World.z]);

    // =========================================================================
    // PART 8: LAYER-2 CONFORMAL STEP-OVER Ti/Pd PLUNGER GATES (P₁, P₂, 90 nm)
    //         True conformal step-over climbing cleanly OVER ALD-coated S₂
    //         and dipping flush onto Y_OX above D₁ & D₂ (zero coplanar shorts!)
    // =========================================================================
    const plungerGroup = new THREE.Group();

    function buildConformalOverlappingGate(xPos, width, mat, bridgeLiftY) {
        const g = new THREE.Group();
        const t = 0.052;
        // 1) Active dot finger flush on Y_OX = 0.080 (z ∈ [-0.21 .. +0.20])
        const activeTip = new THREE.Mesh(new THREE.BoxGeometry(width, t, 0.41), mat);
        activeTip.position.set(xPos, Y_OX + t * 0.5, -0.005);

        // 2) Front conformal vertical riser climbing over ALD-coated S₂ (z = -0.23)
        const riserH = (bridgeLiftY + t) - Y_OX;
        const riserFront = new THREE.Mesh(new THREE.BoxGeometry(width * 0.90, riserH, 0.052), mat);
        riserFront.position.set(xPos, Y_OX + riserH * 0.5, -0.232);

        // 3) Elevated bridge strictly OVER Layer-1 S₂ + ALD (z ∈ [-0.49 .. -0.23])
        const bridge = new THREE.Mesh(new THREE.BoxGeometry(width * 0.90, t, 0.275), mat);
        bridge.position.set(xPos, bridgeLiftY + t * 0.5, -0.36);

        // 4) Rear conformal step-down back onto Y_OX behind S₂ (z = -0.49)
        const riserBack = new THREE.Mesh(new THREE.BoxGeometry(width * 0.90, riserH, 0.052), mat);
        riserBack.position.set(xPos, Y_OX + riserH * 0.5, -0.488);

        // 5) Rear fan-out lead flush on Y_OX extending back beneath micromagnet oxide
        const rearLead = new THREE.Mesh(new THREE.BoxGeometry(width * 0.78, t * 0.85, 0.28), mat);
        rearLead.position.set(xPos, Y_OX + t * 0.425, -0.62);

        g.add(activeTip, riserFront, bridge, riserBack, rearLead);
        return g;
    }

    // Layer-2 bridge sits cleanly at y = 0.162 (above S₂+ALD top 0.154 -> zero intersection!)
    const p1Gate = buildConformalOverlappingGate(D1_X, 0.30, tiPdMat, 0.162);
    const p2Gate = buildConformalOverlappingGate(D2_X, 0.30, tiPdMat, 0.162);
    plungerGroup.add(p1Gate, p2Gate);
    dotZoomGroup.add(plungerGroup);

    const pin8World = dotZoomGroup.localToWorld(new THREE.Vector3(D1_X - 0.34, 0.16, 0.34));
    reg({
        id: "plunger-gates",
        name: "Layer-2 Conformal Ti/Pd Plunger Gates (P₁, P₂)",
        stage: "90 nm CMOS Pitch · Virtual-Gate Matrix (vP₁, vP₂)",
        realWorldLook: "Bright silver Ti/Pd nanoscale comb fingers stepping conformally OVER the ALD-insulated Layer-1 EDSR rail and dipping flush onto the oxide directly above dots D₁ and D₂ (zero coplanar short circuits).",
        physics: "Positive plunger voltages isolate strictly N = 1 electron per dot. Real processors apply an inverted capacitance matrix to operate orthogonal virtual gates (vP₁, vP₂, vB₁₂) so pulsing exchange preserves symmetric detuning ε = 0 — scalable across 300 mm EUV CMOS wafers (Neyens 2024; Steinacker 2025).",
        focusOffset: [-0.2, 2.1, 3.4]
    }, plungerGroup, [pin8World.x, pin8World.y, pin8World.z]);

    // =========================================================================
    // PART 9: COMPLETE TRIO OF FLUSH CONFORMAL LAYER-3 BARRIER GATES (B_L, B₁₂, B_R)
    //         Zero levitation! B₁₂ stays physically stationary while ΔV_B lowers
    //         its buried electrostatic tunnel barrier at the SOP (ε = 0)!
    // =========================================================================
    const barrierGroup = new THREE.Group();

    // All three barrier active tips touch Y_OX = 0.080 flush!
    // Left B_L (-0.75), Golden Center B₁₂ (0.00), Right B_R (+0.75) step cleanly over S₂!
    const bLeft = buildConformalOverlappingGate(-0.75, 0.14, sideBarrierMat, 0.178);
    const bCenter = buildConformalOverlappingGate(0.00, 0.18, centralBarrierMat, 0.178);
    const bRight = buildConformalOverlappingGate(+0.75, 0.14, sideBarrierMat, 0.178);

    // Buried volumetric electrostatic tunnel-barrier field column beneath stationary B₁₂!
    const eFieldMat = createVolumetricLaserMaterial(0xfbbf24, 0.16, 8.0);
    const eFieldCol = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.18, 0.30, 12, 1, true), eFieldMat);
    eFieldCol.position.set(0.00, -0.04, DOT_Z);
    eFieldCol.userData.noRaycast = true;

    barrierGroup.add(bLeft, bCenter, bRight, eFieldCol);
    dotZoomGroup.add(barrierGroup);

    const pin9World = dotZoomGroup.localToWorld(new THREE.Vector3(0.04, 0.40, -0.10));
    reg({
        id: "barrier-gates",
        name: "Layer-3 Stationary Barrier Gates (B_L, B₁₂, B_R)",
        stage: "SOP Exchange $J(\\Delta V_B) = 0.50 \\cdot 10^{\\Delta V_B / 50\\,\\mathrm{mV}}$ MHz",
        realWorldLook: "Complete trio of flush conformal Layer-3 barrier gates (outer B_L, B_R and golden central B₁₂) stepping over ALD oxide without levitating. The metal B₁₂ gate stays 100% physically stationary while pulsing ΔV_B illuminates its buried electrostatic field column.",
        physics: "Pulsing central barrier B₁₂ at the symmetric operating point (ε = 0) exponentially tunes J(ΔV_B) across 0.5–126 MHz with first-order charge-noise immunity: 80 mV hits the sweet spot (J = 19.91 MHz, t_CZ = 26.6 ns, F_avg = 99.99%), whereas 115–120 mV triggers diabatic SWAP fringes (P_swap = 4.9–8.0%).",
        focusOffset: [0.0, 2.0, 3.2]
    }, barrierGroup, [pin9World.x, pin9World.y, pin9World.z]);

    // =========================================================================
    // PART 10: STRADDLING SLANTED Co MICROMAGNET + CONTINUOUS CLOSED-LOOP FLUX
    //          Unmistakable monotonic slanted gap: NARROWER over D₁ (left,
    //          11.33 GHz) and WIDER over D₂ (right, 11.05 GHz), plus closed
    //          divergence-free flux loops (∇·B = 0) bridging Rear N -> Front S!
    // =========================================================================
    const magnetGroup = new THREE.Group();

    // Rear Full-Height Co North Pole atop flush isolation oxide pedestal (z_outer = -1.08)
    // Inner face slants monotonically from z = -0.50 on left (narrow over D₁!) -> z = -0.92 on right (wide over D₂!)
    const rearPedGeo = buildSlantedPoleExtrusion(-1.26, 1.26, -1.08, -0.50, -0.92, 0.18);
    const rearPed = new THREE.Mesh(rearPedGeo, magnetIsoMat);
    rearPed.position.y = Y_OX;

    const rearCoGeo = buildSlantedPoleExtrusion(-1.24, 1.24, -1.06, -0.51, -0.91, 0.28);
    const rearCo = new THREE.Mesh(rearCoGeo, cobaltMat);
    rearCo.position.y = Y_OX + 0.18;

    // Front Low-Profile Cutaway Co South Pole atop flush isolation pedestal (z_outer = +1.08)
    // Inner face slants monotonically from z = +0.64 on left (narrow gap over D₁!) -> z = +0.98 on right (wide gap over D₂, clearing RF-SET!)
    const frontPedGeo = buildSlantedPoleExtrusion(-1.26, 1.26, 1.08, 0.64, 0.98, 0.08);
    const frontPed = new THREE.Mesh(frontPedGeo, magnetIsoMat);
    frontPed.position.y = Y_OX;

    const frontCoGeo = buildSlantedPoleExtrusion(-1.24, 1.24, 1.06, 0.65, 0.97, 0.12);
    const frontCo = new THREE.Mesh(frontCoGeo, cobaltMat);
    frontCo.position.y = Y_OX + 0.08;

    magnetGroup.add(rearPed, rearCo, frontPed, frontCo);

    // Continuous Closed-Loop Magnetic Flux Tubes (∇·B = 0):
    // Each sleek translucent tube exits Rear Co North face -> threads IN-PLANE along +Z through the 8 nm ²⁸Si well
    // -> enters Front Co South face -> continues to Front outer face -> returns visibly around the front/bottom/rear
    // outside the opaque carrier back into the Rear Co outer South face (100% divergence-free, zero monopole dead-ends!).
    const fluxLoopMat = cadMat(0x60a5fa, {
        emissive: 0x2563eb,
        emissiveIntensity: 0.38,
        transparent: true,
        opacity: 0.68
    });
    const fluxArrowMat = cadMat(0x60a5fa, { emissive: 0x2563eb, emissiveIntensity: 0.48, transparent: true, opacity: 0.92 });

    [-0.86, D1_X, 0.00, D2_X].forEach(fx => {
        const tX = (fx + 1.24) / 2.48; // 0 at left (-1.24), 1 at right (+1.24)
        const zRearInner = THREE.MathUtils.lerp(-0.51, -0.91, tX);
        const zFrontInner = THREE.MathUtils.lerp(0.65, 0.97, tX);

        // Closed divergence-free loop (CatmullRomCurve3 closed = true!)
        const closedLoop = new THREE.CatmullRomCurve3([
            new THREE.Vector3(fx, Y_OX + 0.26, zRearInner),        // Exits Rear Co North face
            new THREE.Vector3(fx, -0.03, (zRearInner + DOT_Z) * 0.5),
            new THREE.Vector3(fx, Y_WELL, DOT_Z),                  // In-plane through 8 nm ²⁸Si quantum well!
            new THREE.Vector3(fx, -0.03, (DOT_Z + zFrontInner) * 0.5),
            new THREE.Vector3(fx, Y_OX + 0.13, zFrontInner),       // Enters Front Co South face
            new THREE.Vector3(fx, Y_OX + 0.14, 1.08),              // Exits Front Co outer North face
            new THREE.Vector3(fx, -0.18, 1.28),                    // Visible outer front dipole return wrap!
            new THREE.Vector3(fx, -0.69, 0.96),                    // Continuous return cleanly below carrier
            new THREE.Vector3(fx, -0.71, 0.00),
            new THREE.Vector3(fx, -0.69, -0.96),
            new THREE.Vector3(fx, -0.10, -1.28),                   // Visible rear dipole return wrap!
            new THREE.Vector3(fx, Y_OX + 0.28, -1.07)              // Re-enters Rear Co outer South face!
        ], true);
        const loopTube = new THREE.Mesh(
            new THREE.TubeGeometry(closedLoop, 64, 0.0085, 6, true),
            fluxLoopMat
        );
        loopTube.userData.noRaycast = true;
        magnetGroup.add(loopTube);

        // Crisp in-plane flux direction cone at the 2DEG midpoint pointing along +Z (Rear N -> Front S)
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.082, 8), fluxArrowMat);
        cone.rotation.x = Math.PI / 2;
        cone.position.set(fx, Y_WELL + 0.025, 0.14);
        cone.userData.noRaycast = true;
        magnetGroup.add(cone);
    });

    dotZoomGroup.add(magnetGroup);
    const pin10World = dotZoomGroup.localToWorld(new THREE.Vector3(-0.68, 0.52, -0.82));
    reg({
        id: "slanted-micromagnet",
        name: "Slanted Co Micromagnet (ΔB_z = 10 mT) & Flux Loop",
        stage: "Narrow Gap D₁ (11.33 GHz) · Wide Gap D₂ (11.05 GHz)",
        realWorldLook: "Straddling rear (full-height) and front (low-profile cutaway) cobalt poles atop isolation oxide forming a monotonic slanted gap — narrower over left dot D₁ and wider over right dot D₂ — threaded by continuous closed-loop flux arcs (∇·B = 0).",
        physics: "Magnetized in-plane by the 0.40 T solenoid, the narrower gap over D₁ yields a ΔB_z = 10.0 mT gradient (ΔE_Z/h = 279.64 MHz: f_L1 = 11.33 GHz vs f_L2 = 11.05 GHz) for individual frequency addressing and Ising-ZZ CZ gates, plus a transverse slanting field ∂B_⊥/∂z enabling EDSR (setting a T₂,MM* ≈ 25 µs charge-noise floor).",
        focusOffset: [0.35, 2.25, 3.65]
    }, magnetGroup, [pin10World.x, pin10World.y, pin10World.z]);

    // =========================================================================
    // PART 11: FRONT RF-SET CHARGE SENSOR, ETCHED OHMIC DRAIN & 470 nH TANK LEAD
    //          Cleanly separated in front of S₁ (z = +0.62, zero collision with
    //          S₁ at z ≤ +0.415 or slanted front Co pole at z ≥ +0.88 on right!)
    // =========================================================================
    const rfSetGroup = new THREE.Group();
    const SET_Z = 0.62;
    const SET_X = 0.52;

    // SET Quantum Dot Island inside the 8 nm ²⁸Si well
    const setIslandMat = createQuantumShellMaterial(0xf472b6, 0.58);
    const setIsland = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), setIslandMat);
    setIsland.scale.set(1.15, 0.42, 0.95);
    setIsland.position.set(SET_X, Y_WELL, SET_Z);

    // SET Plunger Gate (P_SET) & Twin SET Barrier Gates (B_SET,L / B_SET,R) flush on Y_OX!
    const setPlunger = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.048, 0.24), setGateMat);
    setPlunger.position.set(SET_X, Y_OX + 0.024, SET_Z);
    const setBarL = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.048, 0.22), sideBarrierMat);
    setBarL.position.set(SET_X - 0.16, Y_OX + 0.024, SET_Z);
    const setBarR = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.048, 0.22), sideBarrierMat);
    setBarR.position.set(SET_X + 0.16, Y_OX + 0.024, SET_Z);

    // SET Source (x = +0.16, grounded) & SET Ohmic Drain (x = +0.92) 2DEG n⁺⁺ reservoirs + etched vertical vias!
    [0.16, 0.92].forEach((ox, idx) => {
        const diffWell = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.22), nPlusMat);
        diffWell.position.set(ox, -0.08, SET_Z);
        const via = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.095, 10), idx === 1 ? setTankMat : copperMat);
        via.position.set(ox, 0.075, SET_Z);
        const capPad = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.034, 0.18), idx === 1 ? setTankMat : copperMat);
        capPad.position.set(ox, Y_OX + 0.036, SET_Z);
        rfSetGroup.add(diffWell, via, capPad);
    });

    // RF Tank Lead wired STRICTLY to the SET Ohmic Drain (x = +0.92 -> right bond pad + tank coil stub)!
    const tankLeadPts = [];
    for (let i = 0; i <= 18; i++) {
        const u = i / 18;
        tankLeadPts.push(new THREE.Vector3(0.98 + u * 0.56, Y_OX + 0.034, SET_Z + Math.sin(u * Math.PI * 5) * 0.06));
    }
    const tankLeadMesh = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tankLeadPts), 24, 0.015, 6, false),
        setTankMat
    );
    const tankBondPad = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.034, 0.18), solidGoldMat);
    tankBondPad.position.set(1.58, Y_OX + 0.034, SET_Z);

    // Generous pick box over SET sensor & RF tank drain lead
    const setPickBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.26, 0.34), pickInvisibleMat);
    setPickBox.position.set(0.84, Y_OX + 0.06, SET_Z);

    rfSetGroup.add(setIsland, setPlunger, setBarL, setBarR, tankLeadMesh, tankBondPad, setPickBox);
    dotZoomGroup.add(rfSetGroup);

    const pin11World = dotZoomGroup.localToWorld(new THREE.Vector3(0.86, 0.24, SET_Z + 0.04));
    reg({
        id: "rf-set-sensor",
        name: "RF-SET Charge Sensor, Ohmic Drain & 470 nH Tank",
        stage: "230 MHz Pauli Spin-Blockade (PSB) Single-Shot Readout",
        realWorldLook: "Cleanly separated in front of screening rail S₁: SET dot island, SET plunger and twin tunnel barriers, source/drain 2DEG leads with etched vertical ohmic vias, and the magenta RF tank lead wired strictly to the SET ohmic drain (connecting to the 470 nH PCB SMD inductor).",
        physics: "During Stage 3 PSB readout, a spin singlet S(1,1)→(0,2) tunnels while triplets T(1,1) remain blockaded; the resulting single-electron charge shift modulates the SET drain resistance and reflects the 230 MHz carrier straight up to the 4 K CITLF3 SiGe LNA.",
        focusOffset: [0.35, 1.85, 3.05]
    }, rfSetGroup, [pin11World.x, pin11World.y, pin11World.z]);

    // =========================================================================
    // PART 12: CONFINED ELECTRON SPIN DOTS, ELEVATED INDIVIDUAL-LARMOR BLOCH
    //          SPHERES, DYNAMIC ²⁹Si WELL & CONSTANT ⁷³Ge BARRIER BATHS
    // =========================================================================
    const spinDotsGroup = new THREE.Group();

    function makeConfinedDot(xPos, accentHex) {
        const g = new THREE.Group();
        const cloudMat = createQuantumShellMaterial(accentHex, 0.62);
        const cloud = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 14), cloudMat);
        cloud.scale.set(1.12, 0.38, 0.96);
        cloud.position.set(xPos, Y_WELL, DOT_Z);
        cloud.userData.noRaycast = true;

        // Subtle vertical translucent stem connecting confined dot -> elevated abstract Bloch sphere
        const stemMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.36 });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.0065, 0.0065, 0.56, 6), stemMat);
        stem.position.set(xPos, 0.14, DOT_Z);
        stem.userData.noRaycast = true;

        // Elevated miniature wireframe Bloch sphere (abstract individual Larmor rotating frame!)
        const bloch = makeMiniatureBlochSphere(accentHex);
        bloch.group.position.set(xPos, 0.64, DOT_Z);

        // Generous invisible pick spheres on BOTH the buried dot cloud & elevated Bloch sphere!
        const dotPick = new THREE.Mesh(new THREE.SphereGeometry(0.30, 10, 8), pickInvisibleMat);
        dotPick.position.set(xPos, Y_WELL, DOT_Z);
        const blochPick = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), pickInvisibleMat);
        blochPick.position.set(xPos, 0.64, DOT_Z);

        g.add(cloud, stem, bloch.group, dotPick, blochPick);
        spinDotsGroup.add(g);
        return { group: g, cloud, cloudMat, stemMat, bloch, baseX: xPos };
    }

    const dot1 = makeConfinedDot(D1_X, 0x34d399); // Left dot D₁ (f_L1 = 11.33 GHz)
    const dot2 = makeConfinedDot(D2_X, 0x38bdf8); // Right dot D₂ (f_L2 = 11.05 GHz)

    // Golden Exchange Overlap Wavefunction Bridge inside the 8 nm ²⁸Si well
    const exchBridgeMat = createVolumetricLaserMaterial(0xfbbf24, 0.0, 11.0);
    const exchBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.88, 12, 1, true), exchBridgeMat);
    exchBridge.rotation.z = Math.PI / 2;
    exchBridge.position.set(0.0, Y_WELL, DOT_Z);
    exchBridge.userData.noRaycast = true;
    spinDotsGroup.add(exchBridge);

    // Dynamic ²⁹Si (I = 1/2) Crimson Nuclear Spin Bath inside the 8 nm ²⁸Si Quantum Well (48 sites)
    // Placed in the visible translucent well corridors (around & between D₁/D₂, inter-gate gaps &
    // front/side cutaway margins — clear of opaque Co micromagnet footprints so Nat. Si flood pops!)
    const si29Geo = new THREE.ConeGeometry(0.044, 0.125, 6);
    const si29Mat = new THREE.MeshBasicMaterial({ color: 0xf43f5e });
    const si29Bath = [];
    for (let i = 0; i < 48; i++) {
        let sx, sz;
        if (i < 34) {
            // Active central quantum well corridor (between slanted Co poles, z ∈ [-0.46 .. +0.56])
            const phi = i * 2.3999632;
            const r = Math.sqrt((i + 0.5) / 34);
            sx = Math.cos(phi) * r * 1.44;
            const tX = Math.max(0, Math.min(1, (sx + 1.24) / 2.48));
            const zMin = THREE.MathUtils.lerp(-0.42, -0.78, tX);
            const zMax = THREE.MathUtils.lerp(0.54, 0.84, tX);
            const uZ = 0.5 + 0.5 * Math.sin(phi) * r;
            sz = THREE.MathUtils.lerp(zMin, zMax, uZ);
        } else {
            // Exposed front & side crystalline cutaway faces of the 8 nm ²⁸Si well
            const k = i - 34;
            if (k < 8) {
                sx = -1.48 + (k / 7) * 2.96;
                sz = 1.07;
            } else {
                const side = k % 2 === 0 ? -1 : 1;
                const row = Math.floor((k - 8) / 2);
                sx = side * 1.56;
                sz = -0.62 + row * 0.56;
            }
        }
        const m = new THREE.Mesh(si29Geo, si29Mat);
        m.position.set(
            sx,
            Y_WELL + (((i * 7) % 11) / 10 - 0.5) * 0.09,
            sz
        );
        m.userData.noRaycast = true;
        spinDotsGroup.add(m);
        si29Bath.push({ mesh: m, phase: i * 1.37 });
    }

    // Sparse Constant Amber ⁷³Ge (I = 9/2) Barrier Nuclei in Si₀.₇Ge₀.₃ (nearly frozen per Struck 2020!)
    const ge73Geo = new THREE.OctahedronGeometry(0.044, 0);
    const ge73Mat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
    const ge73Bath = [];
    const ge73Coords = [
        [-1.36, -0.015, 0.34], [-0.92, -0.255, 0.44], [-0.24, -0.015, 0.48], [0.22, -0.255, 0.46],
        [0.82, -0.015, 0.32],  [1.36, -0.255, 0.28],  [-1.32, -0.255, -0.22], [-0.22, -0.015, -0.26],
        [0.24, -0.255, -0.52], [0.88, -0.015, -0.54], [1.42, -0.015, -0.32],  [-0.64, -0.015, 1.04]
    ];
    ge73Coords.forEach(([gx, gy, gz], i) => {
        const m = new THREE.Mesh(ge73Geo, ge73Mat);
        m.position.set(gx, gy, gz);
        m.userData.noRaycast = true;
        spinDotsGroup.add(m);
        ge73Bath.push({ mesh: m, phase: i * 0.91 });
    });

    dotZoomGroup.add(spinDotsGroup);
    const pin12World = dotZoomGroup.localToWorld(new THREE.Vector3(D2_X + 0.36, 0.64, DOT_Z));
    reg({
        id: "spin-dots-bath",
        name: "Confined Spin Qubits, Bloch Spheres & ²⁹Si/⁷³Ge Bath",
        stage: "Individual Larmor Frames · Exact 4×4 RK4 & Overhauser Bath",
        realWorldLook: "Confined ~30 nm electron clouds inside the 8 nm ²⁸Si well beneath elevated miniature wireframe Bloch spheres (in individual Larmor frames — zero 5.25 Hz blur, zero out-of-plane B₀ contradiction!). Slide ²⁸Si enrichment down to flood the well with crimson ²⁹Si (I = ½) nuclei alongside sparse constant amber ⁷³Ge (I = 9/2) barrier nuclei.",
        physics: "Stage 1 EDSR tips |↓↓⟩ → |+⟩|+⟩; Stage 2 CZ shrinks both reduced Bloch vectors inward (|⟨σ⟩| = √(1 − C²)) as Wootters concurrence C → 1; idle Ramsey evolution exhibits Box–Muller Overhauser phase jitter scaling with 1/T₂* (1.99 µs Nat. Si → 12.5 µs 800 ppm → 20.2 µs 53 ppm, plus Struck 2020's slow ⁷³Ge barrier floor).",
        focusOffset: [0.0, 1.95, 3.35]
    }, spinDotsGroup, [pin12World.x, pin12World.y, pin12World.z]);

    // =========================================================================
    // STAGE-DISTINCT PULSE VISUALIZATION ORBS (STAGES 1, 2 & 3!)
    // =========================================================================
    const edsrOrb = createGlowingParticle(0x34d399, 0.048, 0.38);
    edsrOrb.group.visible = false;
    edsrOrb.group.traverse(c => { c.userData.noRaycast = true; });
    cryoGroup.add(edsrOrb.group);

    const basebandOrb = createGlowingParticle(0xfbbf24, 0.048, 0.38);
    basebandOrb.group.visible = false;
    basebandOrb.group.traverse(c => { c.userData.noRaycast = true; });
    cryoGroup.add(basebandOrb.group);

    const rfSetInOrb = createGlowingParticle(0xf472b6, 0.046, 0.36);
    rfSetInOrb.group.visible = false;
    rfSetInOrb.group.traverse(c => { c.userData.noRaycast = true; });
    cryoGroup.add(rfSetInOrb.group);

    const rfSetOutOrb = createGlowingParticle(0x38bdf8, 0.052, 0.44);
    rfSetOutOrb.group.visible = false;
    rfSetOutOrb.group.traverse(c => { c.userData.noRaycast = true; });
    cryoGroup.add(rfSetOutOrb.group);

    const chipEdsrOrb = createGlowingParticle(0x34d399, 0.042, 0.32);
    chipEdsrOrb.group.visible = false;
    chipEdsrOrb.group.traverse(c => { c.userData.noRaycast = true; });
    dotZoomGroup.add(chipEdsrOrb.group);

    const chipSetOrb = createGlowingParticle(0xf472b6, 0.044, 0.34);
    chipSetOrb.group.visible = false;
    chipSetOrb.group.traverse(c => { c.userData.noRaycast = true; });
    dotZoomGroup.add(chipSetOrb.group);

    // Precompute exact LNA u-threshold along reflected RF-SET readout curve for +32 dB flash
    let uLnaGain = 0.65;
    {
        const lnaPos = new THREE.Vector3(lnaX, lnaY, lnaZ);
        let bestD = Infinity;
        for (let i = 0; i <= 120; i++) {
            const u = i / 120;
            const d = rfSetOutFullCurve.getPointAt(u).distanceTo(lnaPos);
            if (d < bestD) { bestD = d; uLnaGain = u; }
        }
    }

    const orbThemeConfigs = [
        { orb: edsrOrb,     darkHalo: 0x34d399, lightHalo: 0x059669, lightCore: 0x10b981 },
        { orb: basebandOrb, darkHalo: 0xfbbf24, lightHalo: 0xd97706, lightCore: 0xf59e0b },
        { orb: rfSetInOrb,  darkHalo: 0xf472b6, lightHalo: 0xdb2777, lightCore: 0xec4899 },
        { orb: rfSetOutOrb, darkHalo: 0x38bdf8, lightHalo: 0x0284c7, lightCore: 0x0ea5e9 },
        { orb: chipEdsrOrb, darkHalo: 0x34d399, lightHalo: 0x059669, lightCore: 0x10b981 },
        { orb: chipSetOrb,  darkHalo: 0xf472b6, lightHalo: 0xdb2777, lightCore: 0xec4899 }
    ];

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

        applyQuantumShellTheme(dot1.cloudMat, isL, 0x34d399, 0x059669);
        applyQuantumShellTheme(dot2.cloudMat, isL, 0x38bdf8, 0x0284c7);
        applyQuantumShellTheme(setIslandMat, isL, 0xf472b6, 0xdb2777);
        applyLaserTheme(eFieldMat, isL, 0xfbbf24, 0xd97706);
        applyLaserTheme(exchBridgeMat, isL, 0xfbbf24, 0xd97706);

        [
            { d: dot1, darkHex: 0x34d399, lightHex: 0x059669 },
            { d: dot2, darkHex: 0x38bdf8, lightHex: 0x0284c7 }
        ].forEach(({ d, darkHex, lightHex }) => {
            const hex = isL ? lightHex : darkHex;
            d.bloch.shellMat.color.setHex(hex);
            d.bloch.shellMat.opacity = isL ? 0.44 : 0.28;
            d.bloch.equatorMat.color.setHex(hex);
            d.bloch.equatorMat.opacity = isL ? 0.90 : 0.78;
            d.bloch.axisMat.color.setHex(hex);
            d.bloch.axisMat.opacity = isL ? 0.52 : 0.36;
            d.bloch.vecMat.color.setHex(hex);
            d.bloch.vecMat.emissive.setHex(hex);
            d.bloch.vecMat.emissiveIntensity = isL ? 0.30 : 0.50;
            d.stemMat.color.setHex(hex);
            d.stemMat.opacity = isL ? 0.56 : 0.36;
        });

        zoomLineMat.color.setHex(isL ? 0x059669 : 0x34d399);
        zoomLineMat.opacity = isL ? 0.90 : 0.84;

        siWellMat.opacity = isL ? 0.30 : 0.24;
        wellEdgesMat.color.setHex(isL ? 0x0d9488 : 0x2dd4bf);
        si29Mat.color.setHex(isL ? 0xe11d48 : 0xf43f5e);
        ge73Mat.color.setHex(isL ? 0xd97706 : 0xf59e0b);
        fluxLoopMat.color.setHex(isL ? 0x1d4ed8 : 0x60a5fa);
        fluxLoopMat.emissive.setHex(isL ? 0x1e40af : 0x2563eb);
        fluxLoopMat.opacity = isL ? 0.80 : 0.68;
        fluxArrowMat.color.setHex(isL ? 0x1d4ed8 : 0x60a5fa);
        fluxArrowMat.emissive.setHex(isL ? 0x1e40af : 0x2563eb);
        bFieldMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        bFieldMat.opacity = isL ? 0.86 : 0.78;
    }

    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpVec = new THREE.Vector3();
    const _camToStage = new THREE.Vector3();
    const _stageFrontNormal = new THREE.Vector3(0, Math.cos(0.45), Math.sin(0.45));

    function orientBlochSphere(dot, vec, elapsed) {
        dot.cloudMat.uniforms.uTime.value = elapsed;
        // Right-handed mapping: (sx, sy, sz) -> Three.js (X = sx, Y = sz, Z = -sy)
        tmpVec.set(vec[0], vec[2], -vec[1]);
        const len = tmpVec.length();
        if (len > 1e-4) {
            tmpVec.divideScalar(len);
            dot.bloch.vecGroup.quaternion.setFromUnitVectors(upAxis, tmpVec);
        }
        dot.bloch.vecGroup.scale.setScalar(Math.max(0.16, Math.min(1.0, len)));
    }

    function applyEdsrRotationState(theta) {
        // Exact simultaneous EDSR R_y(θ) from |↓↓⟩ -> |+⟩|+⟩ (at θ = π/2):
        //   single qubit: sin(θ/2)|↑⟩ + cos(θ/2)|↓⟩  (at θ=0 -> |↓⟩; at θ=π/2 -> |+⟩ = (|↑⟩+|↓⟩)/√2!)
        const s = Math.sin(theta * 0.5);
        const c = Math.cos(theta * 0.5);
        const p = state.spinState.psi;
        p[0] = s * s; p[1] = 0; // |↑↑⟩
        p[2] = s * c; p[3] = 0; // |↑↓⟩
        p[4] = c * s; p[5] = 0; // |↓↑⟩
        p[6] = c * c; p[7] = 0; // |↓↓⟩
    }

    function restartFullSequence() {
        state.labEval = evaluateSiliconSpinLab(state.barrierPulseMv, state.enrichmentIdx);
        resetSiliconSpinState(state.spinState, "ground");
        state.lastObs = observeDoubleDotState(state.spinState.psi);
        state.achievedCzC = 0;
        state.cycleProgress = 0.0;
        state.cycleRunning = true;
        state.czInitialized = false;
        state.idleRamseyPrep = false;
    }

    // Stage boundaries along normalized progress u ∈ [0, 1]
    const U_EDSR_END = 0.30;
    const U_CZ_END = 0.66;

    return {
        setTheme(theme) {
            applySceneTheme(theme);
        },
        setParam(id, val) {
            state[id] = val;
            state.labEval = evaluateSiliconSpinLab(state.barrierPulseMv, state.enrichmentIdx);
            if (id === "barrierPulseMv" && !state.isPaused) {
                restartFullSequence();
            }
        },
        triggerGate() {
            state.isPaused = false;
            restartFullSequence();
        },
        getTelemetry() {
            const lab = state.labEval;
            const stageTag = state.cycleRunning
                ? (state.cycleProgress < U_EDSR_END ? "EDSR" : (state.cycleProgress < U_CZ_END ? "CZ" : "SET"))
                : "Idle";
            const jStr = lab.jPeakMHz >= 100
                ? `${lab.jPeakMHz.toFixed(0)}MHz`
                : lab.jPeakMHz >= 10
                ? `${lab.jPeakMHz.toFixed(1)}MHz`
                : `${lab.jPeakMHz.toFixed(2)}MHz`;
            const tStr = lab.tCzNs >= 100
                ? `${lab.tCzNs.toFixed(0)}ns`
                : `${lab.tCzNs.toFixed(1)}ns`;
            const t2Str = lab.t2StarUs < 10 ? `${lab.t2StarUs.toFixed(2)}µs` : `${lab.t2StarUs.toFixed(1)}µs`;
            const cShown = state.cycleRunning
                ? (state.cycleProgress >= U_CZ_END ? state.achievedCzC : state.lastObs.concurrence)
                : state.achievedCzC;

            return [
                {
                    label: `J(ΔV_B) [${stageTag}]`,
                    value: `${jStr} · ${tStr}`
                },
                {
                    label: "T₂* · P_swap",
                    value: `${t2Str} · ${lab.pSwapPct.toFixed(2)}%`,
                    warn: lab.t2StarUs < 5.0 || lab.pSwapPct >= 1.0
                },
                {
                    label: "CZ F_avg · C",
                    value: `${lab.fAvgPct.toFixed(2)}% · C=${cShown.toFixed(2)}`,
                    warn: lab.fAvgPct < 99.0
                }
            ];
        },
        update(dt, elapsed, camera) {
            const lab = state.labEval;
            state.isPaused = !(dt > 0);

            // 1. Advance 3-Stage Auto-Demo or Idle Ramsey FID ONLY when dt > 0 (true Pause freeze!)
            if (dt > 0) {
                if (state.cycleRunning) {
                    const prevU = state.cycleProgress;
                    // ~4.3 s full 3-stage cycle (1.3 s EDSR -> 1.55 s CZ -> 1.45 s RF-SET PSB)
                    const nextU = Math.min(1.0, prevU + dt * 0.23);
                    state.cycleProgress = nextU;

                    if (prevU < U_EDSR_END) {
                        // Stage 1: Capacitive 11.2 GHz EDSR tips |↓↓⟩ -> |+⟩|+⟩
                        const s = Math.min(1.0, nextU / U_EDSR_END);
                        const smoothTheta = (Math.PI * 0.5) * (0.5 - 0.5 * Math.cos(Math.PI * s));
                        applyEdsrRotationState(smoothTheta);
                        // Gentle Box–Muller Overhauser phase jitter even during EDSR
                        state.lastObs = stepSiliconSpinLarmorRK4(state.spinState, dt, {
                            jMHz: 0,
                            t2StarUs: lab.t2StarUs,
                            dtNs: dt * 120.0,
                            noiseGain: 8.0
                        });
                    }

                    if (nextU >= U_EDSR_END && prevU < U_CZ_END) {
                        // Stage 2: Exact 4×4 Individual-Larmor-Frame RK4 SOP CZ Gate!
                        if (!state.czInitialized) {
                            resetSiliconSpinState(state.spinState, "plus");
                            state.czInitialized = true;
                        }
                        const czSpan = U_CZ_END - U_EDSR_END;
                        const s0 = Math.max(0.0, (prevU - U_EDSR_END) / czSpan);
                        const s1 = Math.min(1.0, (nextU - U_EDSR_END) / czSpan);
                        const ds = s1 - s0;
                        if (ds > 0) {
                            const sMid = 0.5 * (s0 + s1);
                            const tMidNs = sMid * lab.tCzNs;
                            const env = evaluateSiliconCzEnvelope(tMidNs, lab.tCzNs, lab.tEdgeNs);
                            const dtNs = ds * lab.tCzNs;
                            state.lastObs = stepSiliconSpinLarmorRK4(state.spinState, dt, {
                                jMHz: lab.jPeakMHz * env,
                                t2StarUs: lab.t2StarUs,
                                dtNs,
                                noiseGain: 1.0
                            });
                            state.achievedCzC = state.lastObs.concurrence;
                        }
                    }

                    if (nextU >= U_CZ_END && nextU < 1.0) {
                        // Stage 3: RF-SET PSB Readout — hold entangled post-CZ state cleanly!
                        state.lastObs = observeDoubleDotState(state.spinState.psi);
                    }

                    if (nextU >= 1.0) {
                        state.cycleRunning = false;
                        // Post-readout Ramsey FID idle preparation (|+⟩|+⟩ in individual Larmor frames)
                        // so sliding ²⁸Si enrichment visibly alters equatorial Overhauser phase stability!
                        resetSiliconSpinState(state.spinState, "plus");
                        state.idleRamseyPrep = true;
                        state.lastObs = observeDoubleDotState(state.spinState.psi);
                    }
                } else {
                    // Idle Ramsey FID in Individual Larmor Rotating Frames:
                    //   Zero 5.25 Hz blur! Only pure Box–Muller Gaussian Overhauser drift ∝ 1 / T₂*!
                    if (!state.idleRamseyPrep) {
                        resetSiliconSpinState(state.spinState, "plus");
                        state.idleRamseyPrep = true;
                    }
                    state.lastObs = stepSiliconSpinLarmorRK4(state.spinState, dt, {
                        jMHz: 0,
                        t2StarUs: lab.t2StarUs,
                        dtNs: dt * 650.0,
                        noiseGain: 10.0
                    });
                }
            }

            // 2. Compute Stage Envelopes Deterministically from cycleProgress (100% preserved on Pause!)
            const u = state.cycleProgress;
            const inStage1 = state.cycleRunning && u < U_EDSR_END;
            const inStage2 = state.cycleRunning && u >= U_EDSR_END && u < U_CZ_END;
            const inStage3 = state.cycleRunning && u >= U_CZ_END && u < 1.0;

            let edsrVis = 0;
            let czEnvVis = 0;
            let rfInVis = 0;
            let psbFlash = 0;
            let lnaFlash = 0;

            if (inStage1) {
                const s = Math.min(1, u / U_EDSR_END);
                edsrVis = Math.sin(Math.PI * s);
                edsrOrb.group.visible = true;
                edsrOrb.group.position.copy(edsrCoaxCurve.getPointAt(s));
                const attenScale = 0.44 * (1 - 0.52 * s) + 0.12 * edsrVis;
                edsrOrb.halo.scale.set(attenScale, attenScale, 1);

                chipEdsrOrb.group.visible = s > 0.28;
                if (chipEdsrOrb.group.visible) {
                    const cs = (s - 0.28) / 0.72;
                    chipEdsrOrb.group.position.set(-1.62 + cs * 2.58, Y_OX + 0.08, S2_Z);
                    chipEdsrOrb.halo.scale.setScalar(0.28 + 0.14 * edsrVis);
                }
            } else {
                edsrOrb.group.visible = false;
                chipEdsrOrb.group.visible = false;
            }

            if (inStage2) {
                const s = Math.min(1, (u - U_EDSR_END) / (U_CZ_END - U_EDSR_END));
                czEnvVis = evaluateSiliconCzEnvelope(s * lab.tCzNs, lab.tCzNs, lab.tEdgeNs);
                basebandOrb.group.visible = true;
                basebandOrb.group.position.copy(basebandCoaxCurve.getPointAt(s));
                basebandOrb.halo.scale.setScalar(0.32 + 0.18 * czEnvVis);
            } else {
                basebandOrb.group.visible = false;
            }

            if (inStage3) {
                const s = Math.min(1, (u - U_CZ_END) / (1.0 - U_CZ_END));
                const inDown = s <= 0.42;
                const inPsb = s >= 0.34 && s <= 0.62;
                const inUp = s >= 0.52;

                rfSetInOrb.group.visible = inDown;
                if (inDown) {
                    const dU = Math.min(1, s / 0.42);
                    rfSetInOrb.group.position.copy(rfSetInCurve.getPointAt(dU));
                    rfSetInOrb.halo.scale.setScalar(0.36 * (1 - 0.30 * dU));
                    rfInVis = Math.sin(Math.PI * dU);
                }

                chipSetOrb.group.visible = inPsb;
                if (inPsb) {
                    const pU = Math.min(1, Math.max(0, (s - 0.34) / 0.28));
                    // Travels inward along SET RF tank lead -> SET ohmic drain -> bounces back out!
                    const bounce = pU < 0.5 ? pU * 2 : (1 - pU) * 2;
                    chipSetOrb.group.position.set(1.56 - bounce * 0.64, Y_OX + 0.075, SET_Z);
                    psbFlash = Math.sin(Math.PI * pU);
                    chipSetOrb.halo.scale.setScalar(0.28 + 0.22 * psbFlash);
                }

                rfSetOutOrb.group.visible = inUp;
                if (inUp) {
                    const upU = Math.min(1, (s - 0.52) / 0.48);
                    rfSetOutOrb.group.position.copy(rfSetOutFullCurve.getPointAt(upU));
                    // Dramatic +32 dB amplification right after passing 4 K CITLF3 SiGe LNA!
                    const gainScale = upU >= uLnaGain ? 0.58 : 0.28;
                    rfSetOutOrb.halo.scale.set(gainScale, gainScale, 1);
                    lnaFlash = Math.exp(-Math.pow((upU - uLnaGain) / 0.09, 2));
                }
            } else {
                rfSetInOrb.group.visible = false;
                chipSetOrb.group.visible = false;
                rfSetOutOrb.group.visible = false;
            }

            // 3. Hardware Emissive Highlights (100% Frozen on Pause!)
            edsrRailMat.emissiveIntensity = 0.18 + edsrVis * 1.45;
            dirCouplerMat.emissive.setHex(0xf472b6);
            dirCouplerMat.emissiveIntensity = (rfInVis + lnaFlash * 0.4) * 0.55;
            citlf3Mat.emissive.setHex(0x38bdf8);
            citlf3Mat.emissiveIntensity = 0.14 + lnaFlash * 1.25;
            setTankMat.emissiveIntensity = 0.24 + psbFlash * 1.55;
            setGateMat.emissiveIntensity = 0.20 + psbFlash * 0.85;
            setIslandMat.uniforms.uTime.value = elapsed;
            setIslandMat.uniforms.uOpacity.value = 0.52 + psbFlash * 0.40;

            // Stationary B₁₂ metal gate NEVER moves! Only its electrostatic voltage glow & buried field respond!
            const vNorm = state.barrierPulseMv / 120.0;
            const jVis = Math.min(1, vNorm * 0.45 + czEnvVis * 0.90);
            centralBarrierMat.emissiveIntensity = 0.22 + jVis * 1.35;
            eFieldMat.uniforms.uTime.value = elapsed;
            eFieldMat.uniforms.uOpacity.value = 0.08 + jVis * 0.48;

            // Confined electron clouds extend subtly toward lowered tunnel barrier inside ²⁸Si well
            const obs = state.lastObs;
            const overlapPull = czEnvVis * 0.11 + vNorm * 0.03;
            dot1.cloud.position.x = dot1.baseX + overlapPull;
            dot2.cloud.position.x = dot2.baseX - overlapPull;
            dot1.cloud.scale.x = 1.08 + jVis * 0.34;
            dot2.cloud.scale.x = 1.08 + jVis * 0.34;

            exchBridgeMat.uniforms.uTime.value = elapsed;
            const bridgeStrength = inStage2
                ? Math.max(czEnvVis * 0.72, obs.concurrence * 0.78)
                : inStage3
                ? state.achievedCzC * 0.52
                : vNorm * 0.10;
            exchBridgeMat.uniforms.uOpacity.value = Math.min(0.88, bridgeStrength);

            // 4. Update Elevated Individual-Larmor Bloch Spheres
            orientBlochSphere(dot1, obs.spin1, elapsed);
            orientBlochSphere(dot2, obs.spin2, elapsed);

            // 5. Dynamic ²⁹Si Well Bath & Constant Slow ⁷³Ge Barrier Nuclei
            const si29Visible = Math.max(1, Math.min(si29Bath.length, Math.round(si29Bath.length * Math.pow(lab.ppm29Si / 46800, 0.52))));
            for (let i = 0; i < si29Bath.length; i++) {
                const sp = si29Bath[i];
                sp.mesh.visible = i < si29Visible;
                if (sp.mesh.visible) {
                    sp.mesh.rotation.z = 0.55 * Math.sin(elapsed * 4.2 + sp.phase);
                    sp.mesh.rotation.x = 0.55 * Math.cos(elapsed * 3.6 + sp.phase);
                }
            }
            for (let i = 0; i < ge73Bath.length; i++) {
                const g = ge73Bath[i];
                // Very slow nearly-frozen ⁷³Ge barrier precession (Struck 2020)
                g.mesh.rotation.y = elapsed * 0.45 + g.phase;
            }

            // 6. Auto-Hide Micro-Zoom Floating Badge cleanly from Rear 180° & Underside Views!
            if (camera) {
                _camToStage.subVectors(camera.position, dotZoomGroup.position);
                dotBadge.visible = _camToStage.dot(_stageFrontNormal) > 0.0 && _camToStage.z > -1.0;
            }
        }
    };
}
