// ============================================================================
// 3D SCENE 3: NEUTRAL-ATOM TWEEZER & ZONED RYDBERG QPU LAB (12 PRECISION PARTS)
// Mechanically grounded workshop-grade optical-tweezer AMO architecture:
//   1. Optically contacted triple-band AR fused-silica UHV cell (noRaycast glass
//      panes) + tapered quartz neck + Pyrex/Kovar graded seal + 6-bolt CF flange
//      + 8 corner molybdenum/ITO Stark electric-field nulling electrodes
//   2. 6-way CF UHV pumping cross (SAES NEXTorr NEG/Ion Pump w/ blue magnets &
//      5 kV SHV, all-metal bakeable angle valve, Bayard-Alpert ion gauge, SAES
//      ⁸⁷Rb dispenser + 395 nm UV LIAD LED)
//   3. Grounded reflective LCOS SLM (852 nm) + PM fiber collimator + exact
//      Law-of-Reflection beam + 4f relay lens
//   4. Grounded X-AOD (TeO₂) -> λ/2 waveplate -> Y-AOD (TeO₂) w/ SMA RF coax +
//      0th-order beam dump + 4f relay lens (810 nm)
//   5. Open-face 90° 852/810 nm dichroic combiner + kinematic 45° up-mirror
//      feeding bottom objective aperture flush (zero gap!)
//   6. 4 grounded cage posts + water-cooled copper anti-Helmholtz MOT coils +
//      true 3-axis (X,Y,Z) rectangular copper Helmholtz cage (B₀ = 8.5 G ẑ)
//   7. Dual opposed Special Optics stepped conical-nosecone NA=0.65 microscope
//      objectives clamped to rigid H-frame side-rails & cross-yokes
//   8. Upper 780/850 nm dichroic cube -> +X attenuated WGS Trap-Uniformity
//      Diagnostic Camera / Finned Beam Dump & +Y 780 nm bandpass + tube lens +
//      TEC-cooled qCMOS camera
//   9. Grounded oblique (~18°) 780.24 nm MOT/PGC launcher + beam dump (strictly
//      OFF during coherent shuttle/CZ!) + 6.835 GHz flared brass WR-137 horn
//      (broad wall horizontal along ẑ => E ∥ ŷ, B_μw ∥ ẑ ∥ B₀)
//  10. Grounded front/rear (±Z) 420 nm (σ⁺) & 1013 nm (σ⁻) collimators + λ/4
//      waveplates + cylindrical lenses forming flat-top sheets (OFF when idle!)
//  11. Option A (2 rows × 1 pair = 4 atoms, 1/18 world/µm): static SLM + mobile
//      AOD hyperboloid tweezers (blinking OFF during 297 ns CZ!), ⁸⁷Rb atoms w/
//      easy pick spheres, and theme-aware exact Levine–Pichler blockade spheres
//  12. Dead-level symmetric Micro-Zoom Reconfigurable Zoned QPU Focal Plane
//      (Storage / Entangling / >50 µm isolated Readout) w/ live AOD shuttling
// ============================================================================

import * as THREE from "three";
import {
    cadMat,
    NEUTRAL_ATOM_ZONED_LAYOUT,
    getNeutralAtomZonedQpuTexture,
    createVolumetricLaserMaterial,
    applyLaserTheme,
    createQuantumShellMaterial,
    applyQuantumShellTheme,
    createGaussianBeamGeometry,
    createGlowingParticle
} from "../materials.js";
import { makeLabel3D } from "../scene-manager.js";
import {
    RB87_RABI_MHZ,
    LP_OMEGA_TAU,
    LP_PHASE_JUMP_RAD,
    computeRb87Rydberg,
    minimumJerk,
    createRydbergCZState,
    resetRydbergCZState,
    observeRydbergCZState,
    stepRydbergCZPulseRK4
} from "../../physics/quantum-solvers.js";

function addBoltRing(parent, radius, boltCount, boltR, boltH, offset, axis, mat) {
    const geo = new THREE.CylinderGeometry(boltR, boltR, boltH, 6);
    for (let i = 0; i < boltCount; i++) {
        const a = (i / boltCount) * Math.PI * 2;
        const m = new THREE.Mesh(geo, mat);
        if (axis === "y") {
            m.position.set(Math.cos(a) * radius, offset, Math.sin(a) * radius);
        } else if (axis === "x") {
            m.rotation.z = Math.PI / 2;
            m.position.set(offset, Math.cos(a) * radius, Math.sin(a) * radius);
        } else {
            m.rotation.x = Math.PI / 2;
            m.position.set(Math.cos(a) * radius, Math.sin(a) * radius, offset);
        }
        parent.add(m);
    }
}

function makeBeamBetween(pA, pB, rA, rB, mat, segs = 10) {
    const dir = pB.clone().sub(pA);
    const len = Math.max(0.01, dir.length());
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, len, segs, 1, true), mat);
    mesh.position.copy(pA).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
}

// View-angle-resilient flat-top elliptical Rydberg sheet shader (works crisply from low-angle front, oblique, top & rear views!)
function createRydbergSheetMaterial(hexColor, opacity = 0.0, waveSpeed = 12.0, isRibbon = false) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: new THREE.Color(hexColor) },
            uOpacity: { value: opacity },
            uTime: { value: 0 },
            uSpeed: { value: waveSpeed },
            uLightMode: { value: 0.0 },
            uIsRibbon: { value: isRibbon ? 1.0 : 0.0 }
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            varying vec2 vUv;
            void main() {
                vUv = uv;
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vNormal = normalize(normalMatrix * normal);
                vViewDir = normalize(-mvPos.xyz);
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            uniform float uTime;
            uniform float uSpeed;
            uniform float uLightMode;
            uniform float uIsRibbon;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            varying vec2 vUv;
            void main() {
                float facing = abs(dot(normalize(vNormal), normalize(vViewDir)));
                float angleGain = mix(0.38 + 0.62 * facing, 0.58 + 0.42 * facing, uIsRibbon);
                float xProfile = mix(1.0, smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x), uIsRibbon);
                float endFade = smoothstep(0.0, 0.08, vUv.y) * smoothstep(1.0, 0.92, vUv.y);
                float wave = 0.82 + 0.18 * sin(vUv.y * 28.0 - uTime * uSpeed);
                float whiteMix = mix(0.34, 0.08, uLightMode);
                vec3 col = mix(uColor, vec3(1.0), facing * whiteMix * wave);
                float alphaBoost = mix(1.0, 1.32, uLightMode);
                float alpha = min(0.88, angleGain * xProfile * endFade * wave * uOpacity * alphaBoost);
                gl_FragColor = vec4(col, alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
}

export function buildNeutralAtomsScene(root, initialParams = {}, anatomy = null) {
    const initN = initialParams.rydbergN ?? 70;
    const initPitch = initialParams.tweezerSpacing ?? 4.5;
    const czState = createRydbergCZState();
    const initRyd = computeRb87Rydberg(initN, initPitch, RB87_RABI_MHZ);
    const state = {
        rydbergN: initN,
        tweezerSpacing: initPitch,
        shuttleCycle: 0.001, // auto-run one clean shuttle + CZ demo on load, then rest idle!
        czState,
        lastRyd: initRyd,
        lastCZ: observeRydbergCZState(czState, initRyd.tauEffUs, initRyd.rabiMHz),
        hasCompletedGate: false,
        isLight: false
    };

    const reg = (info, obj, pinPos) => anatomy?.registerPart(info, obj, pinPos);

    // =========================================================================
    // HIGH-CONTRAST LIGHT STUDIO & DARK LAB CAD MATERIAL PALETTE
    // =========================================================================
    const stainlessMat = cadMat(0xc0cddb, { shininess: 54, specular: 0xf1f5f9, side: THREE.DoubleSide });
    const silverMetalMat = cadMat(0xdce5f0, { shininess: 64, specular: 0xffffff });
    const darkSteelMat = cadMat(0x526175, { shininess: 46, specular: 0xcbd5e1 });
    const gunmetalMat = cadMat(0x3a4759, { shininess: 40, specular: 0x94a3b8 });
    const anodizedMat = cadMat(0x273244, { shininess: 30, specular: 0x64748b });
    const copperMat = cadMat(0xd6733e, { shininess: 50, specular: 0xffdec2, side: THREE.DoubleSide });
    const brightCopperMat = cadMat(0xe88a54, { shininess: 58, specular: 0xffe6cc });
    const brassMat = cadMat(0xdca724, { shininess: 50, specular: 0xfff0b8 });
    const brassDoubleMat = cadMat(0xdca724, { shininess: 50, specular: 0xfff0b8, side: THREE.DoubleSide });
    const goldMat = cadMat(0xf2c138, { shininess: 54, specular: 0xfff5cc });
    const ceramicAluminaMat = cadMat(0xf1f5f9, { shininess: 22, specular: 0xffffff });
    const kovarMat = cadMat(0x64748b, { shininess: 48, specular: 0xcbd5e1 });
    const pyrexMat = cadMat(0xd99b52, { transparent: true, opacity: 0.72, shininess: 42, specular: 0xfef3c7 });
    const blueMagnetMat = cadMat(0x2563eb, { shininess: 38, specular: 0x93c5fd });
    const cyanAccentMat = cadMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.25, shininess: 50 });
    const yellowFiberMat = cadMat(0xeab308, { shininess: 30, specular: 0xfef08a });
    const orangeFiberMat = cadMat(0xf97316, { shininess: 30, specular: 0xfed7aa });
    const blueFiberMat = cadMat(0x2563eb, { shininess: 32, specular: 0x93c5fd });
    const redFiberMat = cadMat(0xdc2626, { shininess: 30, specular: 0xfca5a5 });
    const coaxBlackMat = cadMat(0x1e293b, { shininess: 24, specular: 0x64748b });
    const uvLedMat = cadMat(0x8b5cf6, { emissive: 0x7c3aed, emissiveIntensity: 0.65, shininess: 60 });
    const teo2Mat = cadMat(0xf59e0b, { transparent: true, opacity: 0.74, shininess: 55, specular: 0xfef3c7 });
    const glassCellMat = cadMat(0xbae6fd, { transparent: true, opacity: 0.11, side: THREE.DoubleSide, depthWrite: false });
    const glassFrameMat = cadMat(0x7dd3fc, { transparent: true, opacity: 0.42, shininess: 65, specular: 0xffffff });
    const arLensMat = cadMat(0x38bdf8, { transparent: true, opacity: 0.36, shininess: 72, specular: 0xffffff, depthWrite: false });
    const dichroic852Mat = cadMat(0xf472b6, { transparent: true, opacity: 0.46, side: THREE.DoubleSide, depthWrite: false, emissive: 0xdb2777, emissiveIntensity: 0.20 });
    const dichroic780Mat = cadMat(0x22d3ee, { transparent: true, opacity: 0.44, side: THREE.DoubleSide, depthWrite: false, emissive: 0x0891b2, emissiveIntensity: 0.22 });
    const mirrorCoatMat = cadMat(0xe2e8f0, { emissive: 0x38bdf8, emissiveIntensity: 0.16, shininess: 85, specular: 0xffffff });
    const slmScreenMat = cadMat(0xef4444, { emissive: 0xb91c1c, emissiveIntensity: 0.55, shininess: 72, specular: 0xfca5a5 });
    const molyMat = cadMat(0x9fb0c4, { shininess: 62, specular: 0xf8fafc });

    // =========================================================================
    // COMPOSITE STAGE: LEFT MAIN OPTICAL BENCH RIG (rigX = -1.45, rigY = +0.20)
    // World optical breadboard y = -2.65 => rigRoot local floor y = -2.85!
    // =========================================================================
    const rigX = -1.45;
    const rigY = 0.20;
    const floorLocalY = -2.85;
    const rigRoot = new THREE.Group();
    rigRoot.position.set(rigX, rigY, 0);
    root.add(rigRoot);

    const regLocal = (info, obj, localPin) => {
        reg(info, obj, [localPin[0] + rigX, localPin[1] + rigY, localPin[2]]);
    };

    function addGroundedPost(parent, x, topY, z, rTop = 0.055, rBot = 0.068, footR = 0.16) {
        const footH = 0.08;
        const postBotY = floorLocalY + footH * 0.8;
        const postH = Math.max(0.06, topY - postBotY);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, postH, 10), stainlessMat);
        post.position.set(x, postBotY + postH * 0.5, z);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(footR * 0.92, footR, footH, 12), anodizedMat);
        foot.position.set(x, floorLocalY + footH * 0.5, z);
        parent.add(post, foot);
    }

    function addFiberBulkhead(parent, x, z, cableCurve, cableMat) {
        const blk = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.16), anodizedMat);
        blk.position.set(x, floorLocalY + 0.045, z);
        const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 0.08, 8), goldMat);
        ferrule.position.set(x, floorLocalY + 0.105, z);
        const cable = new THREE.Mesh(new THREE.TubeGeometry(cableCurve, 16, 0.018, 6, false), cableMat);
        parent.add(blk, ferrule, cable);
    }

    // =========================================================================
    // PART 1: OPTICALLY CONTACTED AR FUSED-SILICA UHV CELL, GRADED SEAL &
    //         8 CORNER MOLYBDENUM/ITO STARK ELECTRODES
    // =========================================================================
    const cellGroup = new THREE.Group();
    const cellW = 3.60;
    const cellH = 1.64;
    const cellD = 2.50;
    const cellGeo = new THREE.BoxGeometry(cellW, cellH, cellD);
    const cellGlassMesh = new THREE.Mesh(cellGeo, glassCellMat);
    cellGlassMesh.userData.noRaycast = true; // Transparent glass panes never block direct clicks on internal atoms/tweezers!
    cellGroup.add(cellGlassMesh);

    const cellEdgesMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.44 });
    cellGroup.add(new THREE.LineSegments(new THREE.EdgesGeometry(cellGeo), cellEdgesMat));

    // 12 slim optically-contacted fused-silica corner ribs (crisp CAD silhouette & pickable for glass-cell!)
    const ribT = 0.036;
    const hx = cellW * 0.5, hy = cellH * 0.5, hz = cellD * 0.5;
    [-hy, hy].forEach(ry => {
        [-hz, hz].forEach(rz => {
            const ribX = new THREE.Mesh(new THREE.BoxGeometry(cellW + ribT, ribT, ribT), glassFrameMat);
            ribX.position.set(0, ry, rz);
            cellGroup.add(ribX);
        });
        [-hx, hx].forEach(rx => {
            const ribZ = new THREE.Mesh(new THREE.BoxGeometry(ribT, ribT, cellD + ribT), glassFrameMat);
            ribZ.position.set(rx, ry, 0);
            cellGroup.add(ribZ);
        });
    });
    [-hx, hx].forEach(rx => {
        [-hz, hz].forEach(rz => {
            const ribY = new THREE.Mesh(new THREE.BoxGeometry(ribT, cellH, ribT), glassFrameMat);
            ribY.position.set(rx, 0, rz);
            cellGroup.add(ribY);
        });
    });

    // -X Tapered Quartz Neck -> Stepped Pyrex / Kovar Graded Seal -> 6-Bolt 2.75" CF Flange
    const quartzNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.44, 0.28, 18), glassFrameMat);
    quartzNeck.rotation.z = Math.PI / 2;
    quartzNeck.position.set(-1.94, 0, 0);
    const pyrexBand = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.14, 18), pyrexMat);
    pyrexBand.rotation.z = Math.PI / 2;
    pyrexBand.position.set(-2.14, 0, 0);
    const kovarSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.28, 0.18, 18), kovarMat);
    kovarSleeve.rotation.z = Math.PI / 2;
    kovarSleeve.position.set(-2.29, 0, 0);
    const cellCfFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.11, 20), stainlessMat);
    cellCfFlange.rotation.z = Math.PI / 2;
    cellCfFlange.position.set(-2.43, 0, 0);
    cellGroup.add(quartzNeck, pyrexBand, kovarSleeve, cellCfFlange);
    addBoltRing(cellGroup, 0.42, 6, 0.024, 0.17, -2.46, "x", darkSteelMat);

    // 8 Corner Molybdenum/ITO Stark Electric-Field Control Electrodes (y = ±0.58, z = ±1.02, split ±X!)
    // Nulls stray DC electric fields & gradients from patch charges down to <10 mV/cm (vital for n=70–85 α_DC ∝ n^7!)
    [-1, 1].forEach(sx => {
        [-1, 1].forEach(sy => {
            [-1, 1].forEach(sz => {
                const ex = sx * 0.90;
                const ey = sy * 0.58;
                const ez = sz * 1.02;
                const elec = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.044, 0.056), molyMat);
                elec.position.set(ex, ey, ez);
                const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.050, 0.062), goldMat);
                goldTrim.position.set(ex - sx * 0.30, ey, ez);
                // Precision alumina insulator post spanning flush from electrode outer face (1.048) to inner glass wall (1.24)
                const bead = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.022, 0.195, 8), ceramicAluminaMat);
                bead.rotation.x = Math.PI / 2;
                bead.position.set(ex, ey, sz * 1.142);
                cellGroup.add(elec, goldTrim, bead);
            });
        });
    });
    // Fine molybdenum feed buses routing along -X inner corners toward the graded seal
    [-0.58, 0.58].forEach(ey => {
        [-1.02, 1.02].forEach(ez => {
            const lead = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.016, 0.016), molyMat);
            lead.position.set(-1.51, ey, ez);
            cellGroup.add(lead);
        });
    });
    rigRoot.add(cellGroup);

    regLocal({
        id: "glass-cell",
        name: "AR Fused-Silica UHV Glass Cell & 8 Stark Electrodes",
        stage: "Triple-Band 420 / 780–852 / 1013 nm Optical Chamber",
        realWorldLook: "Optically contacted rectangular fused-silica quartz cell joined via a tapered neck, amber Pyrex/Kovar graded seal, and 6-bolt 2.75\" CF flange, fitted with 8 corner molybdenum/ITO Stark electrodes.",
        physics: "Holds <10⁻¹¹ Torr UHV with full 6-axis optical access while triple-band AR coatings suppress stray fringes and the 8 split electrodes null stray electric fields to <10 mV/cm (preventing Stark shifts ∝ n⁷ at high Rydberg n).",
        focusOffset: [2.2, 1.4, 4.4]
    }, cellGroup, [1.74, 0.78, 1.22]);

    // =========================================================================
    // PART 2: 6-WAY CF UHV PUMPING CROSS, SAES NEXTorr, ANGLE VALVE,
    //         BAYARD-ALPERT ION GAUGE & ⁸⁷Rb DISPENSER + 395 nm UV LIAD LED
    // =========================================================================
    const vacGroup = new THREE.Group();
    const hubX = -2.95;

    // Mating CF flange + 6-way stainless CF cross body
    const mateFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.50, 0.50, 0.09, 20), stainlessMat);
    mateFlange.rotation.z = Math.PI / 2;
    mateFlange.position.set(-2.53, 0, 0);
    const crossX = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.96, 16), stainlessMat);
    crossX.rotation.z = Math.PI / 2;
    crossX.position.set(hubX, 0, 0);
    const crossY = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.00, 16), stainlessMat);
    crossY.position.set(hubX, 0.02, 0);
    const crossZ = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.96, 16), stainlessMat);
    crossZ.rotation.x = Math.PI / 2;
    crossZ.position.set(hubX, 0, 0);
    const crossSphere = new THREE.Mesh(new THREE.SphereGeometry(0.30, 14, 12), stainlessMat);
    crossSphere.position.set(hubX, 0, 0);
    vacGroup.add(mateFlange, crossX, crossY, crossZ, crossSphere);

    // 1) Top (+Y): SAES NEXTorr (Combined Silver NEG Cartridge + Gunmetal Sputter Ion Pump w/ Blue Magnets + 5 kV SHV)
    const nextFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.09, 16), stainlessMat);
    nextFlange.position.set(hubX, 0.52, 0);
    addBoltRing(vacGroup, 0.32, 6, 0.022, 0.14, 0.53, "y", darkSteelMat);
    const negBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.42, 16), silverMetalMat);
    negBarrel.position.set(hubX, 0.77, 0);
    const negRingA = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.022, 6, 18), darkSteelMat);
    negRingA.rotation.x = Math.PI / 2;
    negRingA.position.set(hubX, 0.68, 0);
    const negRingB = negRingA.clone();
    negRingB.position.y = 0.86;
    const ionBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.72, 0.56), gunmetalMat);
    ionBody.position.set(hubX, 1.32, 0);
    const magFront = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.52, 0.12), blueMagnetMat);
    magFront.position.set(hubX, 1.32, 0.33);
    const magBack = magFront.clone();
    magBack.position.z = -0.33;
    const shvIns = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.072, 0.20, 10), ceramicAluminaMat);
    shvIns.position.set(hubX + 0.12, 1.77, 0);
    const shvBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.056, 0.13, 8), redFiberMat);
    shvBoot.position.set(hubX + 0.12, 1.92, 0);
    vacGroup.add(nextFlange, negBarrel, negRingA, negRingB, ionBody, magFront, magBack, shvIns, shvBoot);

    // 2) Rear (-Z): All-Metal Bakeable UHV Angle Valve w/ Copper Handwheel
    const valveFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.08, 14), stainlessMat);
    valveFlange.rotation.x = Math.PI / 2;
    valveFlange.position.set(hubX, 0, -0.50);
    const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.40, 12), stainlessMat);
    valveBody.rotation.x = Math.PI / 2;
    valveBody.position.set(hubX, 0, -0.74);
    const valveRoughPort = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.26, 10), stainlessMat);
    valveRoughPort.position.set(hubX, -0.22, -0.74);
    const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.28, 8), darkSteelMat);
    valveStem.rotation.x = Math.PI / 2;
    valveStem.position.set(hubX, 0, -1.04);
    const handWheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 18), copperMat);
    handWheel.position.set(hubX, 0, -1.18);
    const spokeA = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 6), copperMat);
    spokeA.position.set(hubX, 0, -1.18);
    const spokeB = spokeA.clone();
    spokeB.rotation.z = Math.PI / 2;
    vacGroup.add(valveFlange, valveBody, valveRoughPort, valveStem, handWheel, spokeA, spokeB);

    // 3) Front (+Z): Glass Bayard-Alpert UHV Ion Gauge
    const gaugeFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.08, 14), stainlessMat);
    gaugeFlange.rotation.x = Math.PI / 2;
    gaugeFlange.position.set(hubX, 0, 0.50);
    const gaugeCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.12, 12), stainlessMat);
    gaugeCollar.rotation.x = Math.PI / 2;
    gaugeCollar.position.set(hubX, 0, 0.59);
    const gaugeGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.44, 14), glassFrameMat);
    gaugeGlass.rotation.x = Math.PI / 2;
    gaugeGlass.position.set(hubX, 0, 0.86);
    const gaugeGrid = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.30, 10, 1, true), brightCopperMat);
    gaugeGrid.rotation.x = Math.PI / 2;
    gaugeGrid.position.set(hubX, 0, 0.85);
    const gaugeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.08, 10), ceramicAluminaMat);
    gaugeCap.rotation.x = Math.PI / 2;
    gaugeCap.position.set(hubX, 0, 1.11);
    vacGroup.add(gaugeFlange, gaugeCollar, gaugeGlass, gaugeGrid, gaugeCap);

    // 4) Outer (-X): SAES ⁸⁷Rb Alkali Metal Dispenser + 395 nm UV LIAD LED Module
    const rbFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.09, 14), stainlessMat);
    rbFlange.rotation.z = Math.PI / 2;
    rbFlange.position.set(hubX - 0.48, 0, 0);
    const rbBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.28, 12), stainlessMat);
    rbBarrel.rotation.z = Math.PI / 2;
    rbBarrel.position.set(hubX - 0.66, 0, 0);
    const rbInsulator = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 10), ceramicAluminaMat);
    rbInsulator.rotation.z = Math.PI / 2;
    rbInsulator.position.set(hubX - 0.84, 0, 0);
    [-0.045, 0.045].forEach(dz => {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.12, 8), brightCopperMat);
        pin.rotation.z = Math.PI / 2;
        pin.position.set(hubX - 0.92, 0, dz);
        vacGroup.add(pin);
    });
    // 395 nm UV LIAD (Light-Induced Atomic Desorption) LED module clamped solidly onto the CF flange shoulder
    const liadPos = new THREE.Vector3(-2.34, 0.44, 0.34);
    const liadMount = new THREE.Group();
    liadMount.position.copy(liadPos);
    liadMount.lookAt(-1.60, 0.0, 0.0);
    const liadBody = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.090, 0.22, 10), anodizedMat);
    liadBody.rotation.x = Math.PI / 2;
    const liadLens = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.060, 0.04, 10), uvLedMat);
    liadLens.rotation.x = Math.PI / 2;
    liadLens.position.z = 0.11;
    liadMount.add(liadBody, liadLens);
    const liadArm = makeBeamBetween(new THREE.Vector3(-2.53, 0.34, 0.22), liadPos, 0.032, 0.032, darkSteelMat, 8);
    vacGroup.add(rbFlange, rbBarrel, rbInsulator, liadMount, liadArm);

    // 5) Bottom (-Y): Heavy Grounded Stainless Vacuum Stanchion -> Breadboard (y = -2.85)
    const botVacFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 14), stainlessMat);
    botVacFlange.position.set(hubX, -0.48, 0);
    vacGroup.add(botVacFlange);
    addGroundedPost(vacGroup, hubX, -0.50, 0, 0.11, 0.13, 0.28);
    rigRoot.add(vacGroup);

    regLocal({
        id: "uhv-pumping",
        name: "6-Way CF UHV Pumping Cross, SAES NEXTorr & ⁸⁷Rb Dispenser",
        stage: "NEXTorr NEG/Ion Pump · Angle Valve · Ion Gauge · UV LIAD",
        realWorldLook: "Grounded 6-way stainless CF cross hosting a vertical SAES NEXTorr (silver NEG + dark ion pump w/ blue magnets & 5 kV SHV), rear copper-wheel all-metal angle valve, front glass Bayard-Alpert gauge, and outer ⁸⁷Rb dispenser + 395 nm UV LIAD LED.",
        physics: "Maintains <10⁻¹¹ Torr vacuum for >10 s trap lifetimes; pulsed 395 nm UV LIAD desorbs trace ⁸⁷Rb vapor to load a ~150 µK 3D MOT before sub-Doppler polarization-gradient cooling (PGC) cools atoms to ~10–20 µK for tweezer capture.",
        focusOffset: [-1.8, 0.9, 4.2]
    }, vacGroup, [hubX - 0.10, 1.68, 0.34]);

    // =========================================================================
    // PART 3: GROUNDED REFLECTIVE LCOS SLM (852 nm), FIBER COLLIMATOR & 4f RELAY
    // =========================================================================
    const yOpt = -2.35;
    const slmGroup = new THREE.Group();
    const slmPt = new THREE.Vector3(-2.44, yOpt, 0);
    const slmFiberPt = new THREE.Vector3(-1.78, yOpt, 0.58);
    const cubePt = new THREE.Vector3(-1.05, yOpt, 0);

    // Exact Law-of-Reflection orientation for Reflective LCOS SLM: d_in -> d_out = (+1, 0, 0)
    const slmDirIn = slmPt.clone().sub(slmFiberPt).normalize();
    const slmDirOut = new THREE.Vector3(1, 0, 0);
    const slmNormal = slmDirOut.clone().sub(slmDirIn).normalize();

    const slmHead = new THREE.Group();
    slmHead.position.copy(slmPt);
    slmHead.lookAt(slmPt.clone().add(slmNormal)); // +Z faces exact optical bisector normal!
    const slmBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.44, 0.16), gunmetalMat);
    slmBody.position.z = -0.09;
    const slmFins = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.36, 0.06), silverMetalMat);
    slmFins.position.z = -0.19;
    const slmBezel = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.32, 0.03), silverMetalMat);
    slmBezel.position.z = -0.005;
    const slmActive = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.25, 0.02), slmScreenMat);
    slmActive.position.z = 0.012;
    slmHead.add(slmBody, slmFins, slmBezel, slmActive);
    slmGroup.add(slmHead);
    addGroundedPost(slmGroup, slmPt.x, slmPt.y - 0.18, slmPt.z, 0.055, 0.065, 0.18);

    // 852 nm PM Fiber Collimator aiming dead-straight at SLM active face + anchored yellow PM fiber cord
    const slmColHead = new THREE.Group();
    slmColHead.position.copy(slmFiberPt);
    slmColHead.lookAt(slmPt);
    const slmColBody = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.092, 0.30, 12), gunmetalMat);
    slmColBody.rotation.x = Math.PI / 2;
    const slmColFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 8), goldMat);
    slmColFerrule.rotation.x = Math.PI / 2;
    slmColFerrule.position.z = -0.20;
    slmColHead.add(slmColBody, slmColFerrule);
    slmGroup.add(slmColHead);
    addGroundedPost(slmGroup, slmFiberPt.x, slmFiberPt.y - 0.08, slmFiberPt.z, 0.045, 0.055, 0.14);

    const slmFerruleTip = slmFiberPt.clone().addScaledVector(slmDirIn, -0.26);
    addFiberBulkhead(
        slmGroup,
        -1.60,
        0.96,
        new THREE.CatmullRomCurve3([
            slmFerruleTip,
            new THREE.Vector3(slmFerruleTip.x + 0.06, yOpt - 0.16, slmFerruleTip.z + 0.14),
            new THREE.Vector3(-1.60, floorLocalY + 0.24, 0.94),
            new THREE.Vector3(-1.60, floorLocalY + 0.12, 0.96)
        ]),
        yellowFiberMat
    );

    // 4f Relay Lens along reflected +X SLM path at (-1.68, yOpt, 0)
    const slmLensRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 8, 20), anodizedMat);
    slmLensRing.rotation.y = Math.PI / 2;
    slmLensRing.position.set(-1.68, yOpt, 0);
    const slmLensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.04, 18), arLensMat);
    slmLensGlass.rotation.z = Math.PI / 2;
    slmLensGlass.position.set(-1.68, yOpt, 0);
    slmGroup.add(slmLensRing, slmLensGlass);
    addGroundedPost(slmGroup, -1.68, yOpt - 0.18, 0, 0.042, 0.052, 0.13);

    // Volumetric 852 nm SLM feed & reflected beams
    const slmFeedMat = createVolumetricLaserMaterial(0xef4444, 0.56, 5.0);
    const slmBeamIn = makeBeamBetween(slmFiberPt, slmPt, 0.036, 0.044, slmFeedMat);
    const slmBeamOut = makeBeamBetween(slmPt, cubePt, 0.046, 0.046, slmFeedMat);
    slmBeamIn.userData.noRaycast = true;
    slmBeamOut.userData.noRaycast = true;
    slmGroup.add(slmBeamIn, slmBeamOut);
    rigRoot.add(slmGroup);

    regLocal({
        id: "slm-unit",
        name: "Reflective LCOS SLM (852 nm), Fiber Launcher & 4f Relay",
        stage: "Static Storage Tweezer Hologram (WGS Homogenized)",
        realWorldLook: "Grounded reflective LCOS liquid-crystal microdisplay illuminated at near-normal incidence by an 852 nm PM fiber collimator, reflecting along the Law of Reflection through a 4f relay lens into the dichroic combiner.",
        physics: "Imprints a Weighted Gerchberg–Saxton (WGS) phase hologram so Fourier focusing by the NA=0.65 objective generates hundreds to thousands of stationary storage traps equalized to <1% trap-depth RMS.",
        focusOffset: [-1.8, 0.85, 3.2]
    }, slmGroup, [-2.40, -1.94, 0.34]);

    // =========================================================================
    // PART 4: CROSSED X–Y TeO₂ AOD MODULE (810 nm), λ/2 WAVEPLATE,
    //         0th-ORDER BEAM DUMP & 4f RELAY (Grounded Along x = -1.05)
    // =========================================================================
    const aodGroup = new THREE.Group();
    const aodX = -1.05;

    // Grounded Thorlabs-style anodized dovetail optical rail seating the entire AOD train flush on breadboard!
    const aodRail = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 2.26), anodizedMat);
    aodRail.position.set(aodX, floorLocalY + 0.04, 1.56);
    aodGroup.add(aodRail);

    // 1) 810 nm PM Fiber Collimator at (-1.05, yOpt, +2.50) aiming -Z + orange PM fiber cord
    const aodFiberPt = new THREE.Vector3(aodX, yOpt, 2.50);
    const aodColBody = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.30, 12), gunmetalMat);
    aodColBody.rotation.x = Math.PI / 2;
    aodColBody.position.copy(aodFiberPt);
    const aodColFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 8), goldMat);
    aodColFerrule.rotation.x = Math.PI / 2;
    aodColFerrule.position.set(aodX, yOpt, 2.70);
    aodGroup.add(aodColBody, aodColFerrule);
    addGroundedPost(aodGroup, aodX, yOpt - 0.08, 2.50, 0.045, 0.055, 0.13);

    addFiberBulkhead(
        aodGroup,
        aodX - 0.44,
        2.74,
        new THREE.CatmullRomCurve3([
            new THREE.Vector3(aodX, yOpt, 2.76),
            new THREE.Vector3(aodX - 0.18, yOpt - 0.14, 2.86),
            new THREE.Vector3(aodX - 0.42, floorLocalY + 0.24, 2.78),
            new THREE.Vector3(aodX - 0.44, floorLocalY + 0.12, 2.74)
        ]),
        orangeFiberMat
    );

    // 2) X-AOD (TeO₂ Crystal Module) at z = +1.96 w/ side RF piezo transducer & gold SMA coax
    function buildAodModule(zPos, isVertical) {
        const g = new THREE.Group();
        g.position.set(aodX, yOpt, zPos);
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.34, 0.24), brassMat);
        const crystal = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.26), teo2Mat);
        const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.12, 8), goldMat);
        if (isVertical) {
            sma.position.set(0, 0.22, 0);
        } else {
            sma.rotation.z = Math.PI / 2;
            sma.position.set(-0.24, 0, 0);
        }
        g.add(frame, crystal, sma);
        aodGroup.add(g);
        addGroundedPost(aodGroup, aodX, yOpt - 0.17, zPos, 0.048, 0.058, 0.14);

        // Anchored black SMA RF coax lead down to breadboard RF bulkhead
        const rfStart = isVertical
            ? new THREE.Vector3(aodX, yOpt + 0.28, zPos)
            : new THREE.Vector3(aodX - 0.30, yOpt, zPos);
        const rfFootX = aodX - 0.48;
        const rfCurve = new THREE.CatmullRomCurve3([
            rfStart,
            new THREE.Vector3(aodX - 0.40, isVertical ? yOpt + 0.20 : yOpt - 0.12, zPos),
            new THREE.Vector3(rfFootX, floorLocalY + 0.22, zPos + 0.04),
            new THREE.Vector3(rfFootX, floorLocalY + 0.08, zPos + 0.04)
        ]);
        const coax = new THREE.Mesh(new THREE.TubeGeometry(rfCurve, 14, 0.015, 6, false), coaxBlackMat);
        const coaxTerm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.08, 0.12), darkSteelMat);
        coaxTerm.position.set(rfFootX, floorLocalY + 0.04, zPos + 0.04);
        aodGroup.add(coax, coaxTerm);
    }
    buildAodModule(1.96, false);

    // 3) Rotatable λ/2 Half-Waveplate at z = +1.56 (rotates linear polarization 90° between crossed X & Y TeO₂!)
    const hwpOuter = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.036, 8, 22), anodizedMat);
    hwpOuter.position.set(aodX, yOpt, 1.56);
    const hwpKnurl = new THREE.Mesh(new THREE.TorusGeometry(0.21, 0.018, 6, 22), brassMat);
    hwpKnurl.position.set(aodX, yOpt, 1.56);
    const hwpGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.028, 18), arLensMat);
    hwpGlass.rotation.x = Math.PI / 2;
    hwpGlass.position.set(aodX, yOpt, 1.56);
    aodGroup.add(hwpOuter, hwpKnurl, hwpGlass);
    addGroundedPost(aodGroup, aodX, yOpt - 0.18, 1.56, 0.042, 0.052, 0.13);

    // 4) Y-AOD (TeO₂ Crystal Module) at z = +1.16
    buildAodModule(1.16, true);

    // 5) 4f Relay Lens at z = +0.62 carrying 1st-order diffracted 810 nm beam cleanly into Dichroic Cube!
    const aodLensRing = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.038, 8, 20), anodizedMat);
    aodLensRing.position.set(aodX, yOpt, 0.62);
    const aodLensGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.04, 18), arLensMat);
    aodLensGlass.rotation.x = Math.PI / 2;
    aodLensGlass.position.set(aodX, yOpt, 0.62);
    aodGroup.add(aodLensRing, aodLensGlass);
    addGroundedPost(aodGroup, aodX, yOpt - 0.18, 0.62, 0.042, 0.052, 0.13);

    // 6) Grounded Finned 0th-Order Undiffracted Beam Dump at (-0.60, yOpt, +0.64)
    const dump0Pt = new THREE.Vector3(-0.60, yOpt, 0.64);
    const dump0Head = new THREE.Group();
    dump0Head.position.copy(dump0Pt);
    dump0Head.lookAt(aodX, yOpt, 1.16);
    const dump0Can = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.24, 10), anodizedMat);
    dump0Can.rotation.x = Math.PI / 2;
    dump0Can.position.z = -0.10;
    const dump0Fins = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.145, 0.05, 10), darkSteelMat);
    dump0Fins.rotation.x = Math.PI / 2;
    dump0Fins.position.z = -0.16;
    dump0Head.add(dump0Can, dump0Fins);
    aodGroup.add(dump0Head);
    addGroundedPost(aodGroup, dump0Pt.x, dump0Pt.y - 0.11, dump0Pt.z, 0.040, 0.048, 0.12);

    // Volumetric 810 nm AOD beams (active 1st-order into Dichroic + faint 0th-order into beam dump)
    const aodFeedMat = createVolumetricLaserMaterial(0xf97316, 0.60, 7.0);
    const aodZeroMat = createVolumetricLaserMaterial(0xf97316, 0.28, 5.0);
    const aodMainBeam = makeBeamBetween(aodFiberPt, cubePt, 0.042, 0.044, aodFeedMat);
    const aodZeroBeam = makeBeamBetween(new THREE.Vector3(aodX, yOpt, 1.16), dump0Pt, 0.026, 0.026, aodZeroMat);
    aodMainBeam.userData.noRaycast = true;
    aodZeroBeam.userData.noRaycast = true;
    aodGroup.add(aodMainBeam, aodZeroBeam);
    rigRoot.add(aodGroup);

    regLocal({
        id: "aod-crystal",
        name: "Crossed X–Y TeO₂ AOD, λ/2 Waveplate & 0th-Order Dump (810 nm)",
        stage: "Coherent Mid-Circuit Atom Shuttling (RF Bragg Deflection)",
        realWorldLook: "Optical-rail train: 810 nm PM fiber launcher → brass X-AOD (TeO₂ + SMA RF coax) → rotatable λ/2 half-waveplate → Y-AOD → 4f relay lens, with the undiffracted 0th-order stub trapped in a finned beam dump.",
        physics: "Multi-tone RF acoustic waves diffract the 810 nm beam to shuttle mobile tweezer rows along smooth minimum-jerk curves; the λ/2 waveplate rotates polarization by 90° to keep slow-shear Bragg diffraction efficiency >80% in both axes.",
        focusOffset: [-1.8, 1.0, 3.0]
    }, aodGroup, [aodX, -1.94, 1.56]);

    // =========================================================================
    // PART 5: OPEN-FACE 90° 852/810 nm DICHROIC COMBINER & KINEMATIC 45° UP-MIRROR
    // =========================================================================
    const cubeGroup = new THREE.Group();
    const mirrorPt = new THREE.Vector3(0, yOpt, 0);

    // Open-face 90° longpass 852/810 nm Dichroic Cube at (-1.05, yOpt, 0) seated solidly on breadboard
    const cubePedH = (yOpt - 0.26) - floorLocalY;
    const cubePed = new THREE.Mesh(new THREE.BoxGeometry(0.58, cubePedH, 0.58), anodizedMat);
    cubePed.position.set(cubePt.x, floorLocalY + cubePedH * 0.5, 0);
    const cubeTop = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.56), darkSteelMat);
    cubeTop.position.set(cubePt.x, yOpt + 0.25, 0);
    const cubeBot = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.56), darkSteelMat);
    cubeBot.position.set(cubePt.x, yOpt - 0.25, 0);
    const cubeBack = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.46, 0.06), gunmetalMat);
    cubeBack.position.set(cubePt.x, yOpt, -0.25);
    // 45° diagonal dichroic glass plate: normal (+1/√2, 0, +1/√2) reflects -Z (810 nm) into +X & transmits +X (852 nm)!
    const diagDichroic = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.024), dichroic852Mat);
    diagDichroic.position.copy(cubePt);
    diagDichroic.rotation.y = Math.PI / 4;
    cubeGroup.add(cubePed, cubeTop, cubeBot, cubeBack, diagDichroic);

    // Kinematic 45° Broadband Up-Mirror at (0, yOpt, 0) reflecting collinear +X beams straight UP (+Y) into bottom objective!
    const mBaseH = (yOpt - 0.26) - floorLocalY;
    const mBase = new THREE.Mesh(new THREE.BoxGeometry(0.62, mBaseH, 0.62), anodizedMat);
    mBase.position.set(0, floorLocalY + mBaseH * 0.5, 0);
    // Two-piece stepped steel backing cradle strictly behind mBackPlate (signed dist <= -0.055; zero poke into mirror face!)
    const mCradleBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.20, 0.48), darkSteelMat);
    mCradleBack.position.set(0.17, yOpt - 0.19, 0);
    const mCradleFoot = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.10, 0.50), gunmetalMat);
    mCradleFoot.position.set(0.10, yOpt - 0.24, 0);
    const mAssembly = new THREE.Group();
    mAssembly.position.copy(mirrorPt);
    // Exact Law of Reflection for +X -> +Y: n̂ = normalize((0,1,0) - (1,0,0)) = (-1/√2, +1/√2, 0)
    const upMirrorNormal = new THREE.Vector3(-Math.SQRT1_2, Math.SQRT1_2, 0);
    mAssembly.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), upMirrorNormal);
    const mBackPlate = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.54, 0.09), gunmetalMat);
    mBackPlate.position.z = -0.055;
    const mFace = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.48, 0.03), mirrorCoatMat);
    mFace.position.z = 0.005;
    mAssembly.add(mBackPlate, mFace);
    [-0.16, 0.16].forEach(tx => {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.14, 8), brassMat);
        screw.rotation.x = Math.PI / 2;
        screw.position.set(tx, tx, -0.14);
        mAssembly.add(screw);
    });
    cubeGroup.add(mBase, mCradleBack, mCradleFoot, mAssembly);

    // Combined collinear horizontal beam (-1.05 -> 0) & vertical up-column (y = -2.35 -> -1.84 flush into bottom objective!)
    const combinedMat = createVolumetricLaserMaterial(0xfb7185, 0.54, 6.5);
    const combinedHoriz = makeBeamBetween(cubePt, mirrorPt, 0.060, 0.060, combinedMat);
    const combinedUp = makeBeamBetween(mirrorPt, new THREE.Vector3(0, -1.84, 0), 0.072, 0.18, combinedMat, 12);
    combinedHoriz.userData.noRaycast = true;
    combinedUp.userData.noRaycast = true;
    cubeGroup.add(combinedHoriz, combinedUp);
    rigRoot.add(cubeGroup);

    regLocal({
        id: "dichroic-cube",
        name: "90° 852/810 nm Dichroic Combiner & 45° Up-Mirror",
        stage: "Collinear Tweezer Injection (Zero-Gap Objective Coupling)",
        realWorldLook: "Open-face 90° longpass dichroic cube merging orthogonal 852 nm SLM (+X) and 810 nm AOD (−Z) beams horizontally onto a kinematic 45° broadband mirror steering both straight up into the bottom objective.",
        physics: "Combines distinct 852 nm and 810 nm wavelengths with >98% efficiency into the exact same focal plane (same-wavelength 852 nm builds substitute a polarizing beam splitter, PBS, at 50% power or orthogonal polarizations).",
        focusOffset: [-1.55, 1.05, 3.15]
    }, cubeGroup, [-0.52, -2.14, 0.42]);

    // =========================================================================
    // PART 6: 4-POST CAGE, WATER-COOLED ANTI-HELMHOLTZ MOT COILS &
    //         TRUE 3-AXIS (X, Y, Z) RECTANGULAR COPPER HELMHOLTZ BIAS CAGE
    // =========================================================================
    const coilsGroup = new THREE.Group();
    const postX = 2.05;
    const postZ = 1.62;
    const postTopY = 1.92;

    // 4 Grounded Optical-Cage Corner Posts seated squarely on breadboard (floorLocalY = -2.85 -> y = +1.92)
    [[-postX, -postZ], [postX, -postZ], [-postX, postZ], [postX, postZ]].forEach(([px, pz]) => {
        addGroundedPost(coilsGroup, px, postTopY, pz, 0.072, 0.076, 0.19);
        const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.06, 12), anodizedMat);
        topCap.position.set(px, postTopY + 0.02, pz);
        coilsGroup.add(topCap);
    });

    // Twin Water-Cooled Copper Anti-Helmholtz MOT Coils at y = ±1.06 (encircling objective nosecones R_barrel = 0.90!)
    const motR = 1.13; // R_in = 1.00 (clears 0.90 barrel!), R_out = 1.26
    const motFlangeShape = new THREE.Shape();
    motFlangeShape.absarc(0, 0, motR + 0.14, 0, Math.PI * 2, false);
    const motFlangeHole = new THREE.Path();
    motFlangeHole.absarc(0, 0, motR - 0.13, 0, Math.PI * 2, true);
    motFlangeShape.holes.push(motFlangeHole);
    const motFlangeGeo = new THREE.ExtrudeGeometry(motFlangeShape, { depth: 0.026, bevelEnabled: false, curveSegments: 32 });
    motFlangeGeo.rotateX(Math.PI / 2);

    [-1.06, 1.06].forEach(cy => {
        const rimT = new THREE.Mesh(motFlangeGeo, gunmetalMat);
        rimT.position.y = cy + 0.095;
        const rimB = new THREE.Mesh(motFlangeGeo, gunmetalMat);
        rimB.position.y = cy - 0.070;
        const bobbinWall = new THREE.Mesh(new THREE.CylinderGeometry(motR - 0.11, motR - 0.11, 0.16, 28, 1, true), anodizedMat);
        bobbinWall.position.y = cy;
        coilsGroup.add(rimT, rimB, bobbinWall);

        // Exposed bright copper hollow-core water-cooled windings
        [-0.042, 0.0, 0.042].forEach(dy => {
            const turn = new THREE.Mesh(new THREE.TorusGeometry(motR + 0.02, 0.032, 8, 32), brightCopperMat);
            turn.rotation.x = Math.PI / 2;
            turn.position.y = cy + dy;
            coilsGroup.add(turn);
        });
        [-0.022, 0.022].forEach(dy => {
            const outerT = new THREE.Mesh(new THREE.TorusGeometry(motR + 0.07, 0.028, 8, 32), copperMat);
            outerT.rotation.x = Math.PI / 2;
            outerT.position.y = cy + dy;
            coilsGroup.add(outerT);
        });

        // Rear brass Swagelok water-cooling manifold fittings
        [-0.14, 0.14].forEach(wx => {
            const fit = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.20, 8), brassMat);
            fit.rotation.x = Math.PI / 2;
            fit.position.set(wx, cy, -(motR + 0.18));
            coilsGroup.add(fit);
        });

        // 4 Radial Machined Mounting Arms clamping each MOT bobbin squarely onto all 4 corner posts (ZERO floating!)
        [[-postX, -postZ], [postX, -postZ], [-postX, postZ], [postX, postZ]].forEach(([px, pz]) => {
            const pOuter = new THREE.Vector3(px, cy, pz);
            const pInner = new THREE.Vector3(px, 0, pz).normalize().multiplyScalar(motR + 0.10);
            pInner.y = cy;
            const armVec = pOuter.clone().sub(pInner);
            const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.07, armVec.length()), darkSteelMat);
            arm.position.copy(pInner).addScaledVector(armVec, 0.5);
            arm.rotation.y = Math.atan2(armVec.x, armVec.z);
            const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.11, 10), anodizedMat);
            collar.position.set(px, cy, pz);
            coilsGroup.add(arm, collar);
        });
    });

    // Helper: Open-frame rectangular copper Helmholtz coil bolted squarely onto the 4 corner posts!
    function addRectHelmholtzFrame(axis, offset, spanA, spanB, barThick, mat, isQuantZ = false) {
        const g = new THREE.Group();
        const t = barThick;
        if (axis === "z") {
            // Vertical frame in XY plane at z = offset (corners at (±spanA, ±spanB, offset))
            [-spanB, spanB].forEach(by => {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(spanA * 2 + t, t, t * 1.15), mat);
                bar.position.set(0, by, offset);
                g.add(bar);
                if (isQuantZ) {
                    // Double-bundle winding accent + precision anodized corner post clamps
                    const sub = new THREE.Mesh(new THREE.BoxGeometry(spanA * 2 - 0.12, t * 0.42, t * 1.45), brightCopperMat);
                    sub.position.set(0, by, offset);
                    g.add(sub);
                }
            });
            [-spanA, spanA].forEach(bx => {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(t, spanB * 2 + t, t * 1.15), mat);
                bar.position.set(bx, 0, offset);
                g.add(bar);
                [-spanB, spanB].forEach(by => {
                    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.18), anodizedMat);
                    clamp.position.set(bx, by, offset);
                    g.add(clamp);
                });
            });
        } else if (axis === "x") {
            // Vertical frame in YZ plane at x = offset
            [-spanB, spanB].forEach(by => {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(t, t, spanA * 2 + t), mat);
                bar.position.set(offset, by, 0);
                g.add(bar);
            });
            [-spanA, spanA].forEach(bz => {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(t, spanB * 2 + t, t), mat);
                bar.position.set(offset, 0, bz);
                g.add(bar);
                [-spanB, spanB].forEach(by => {
                    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.11, 0.16), gunmetalMat);
                    clamp.position.set(offset, by, bz);
                    g.add(clamp);
                });
            });
        } else {
            // Horizontal frame in XZ plane at y = offset
            [-spanB, spanB].forEach(bz => {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(spanA * 2 + t, t, t), mat);
                bar.position.set(0, offset, bz);
                g.add(bar);
            });
            [-spanA, spanA].forEach(bx => {
                const bar = new THREE.Mesh(new THREE.BoxGeometry(t, t, spanB * 2 + t), mat);
                bar.position.set(bx, offset, 0);
                g.add(bar);
                [-spanB, spanB].forEach(bz => {
                    const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.12, 0.17), anodizedMat);
                    clamp.position.set(bx, offset, bz);
                    g.add(clamp);
                });
            });
        }
        coilsGroup.add(g);
    }

    // 1) ±Z Quantization Helmholtz Pair (HIGHLIGHTED: uniform B₀ = 8.5 G ẑ ∥ k_420 = −k_1013!)
    addRectHelmholtzFrame("z", +postZ, postX, 0.86, 0.088, brightCopperMat, true);
    addRectHelmholtzFrame("z", -postZ, postX, 0.86, 0.088, brightCopperMat, true);
    // Cyan/brass quantization current-bus terminal block on front-bottom ±Z coil
    const qBusBlock = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.095, 0.13), cyanAccentMat);
    qBusBlock.position.set(-1.35, -0.86, postZ + 0.04);
    coilsGroup.add(qBusBlock);

    // 2) ±X Stray-Field Compensation Helmholtz Pair
    addRectHelmholtzFrame("x", -postX, postZ, 0.72, 0.058, copperMat);
    addRectHelmholtzFrame("x", +postX, postZ, 0.72, 0.058, copperMat);

    // 3) ±Y Vertical Trim Helmholtz Pair
    addRectHelmholtzFrame("y", -1.48, postX, postZ, 0.058, copperMat);
    addRectHelmholtzFrame("y", +1.48, postX, postZ, 0.058, copperMat);
    rigRoot.add(coilsGroup);

    regLocal({
        id: "mot-coils",
        name: "Anti-Helmholtz MOT Coils & 3-Axis Helmholtz Cage (B₀ = 8.5 G ẑ)",
        stage: "Magnetic Gradient & Uniform Quantization Axis",
        realWorldLook: "Twin water-cooled copper anti-Helmholtz MOT coils encircling the objective nosecones plus a bolted 3-axis (X, Y, Z) rectangular copper Helmholtz cage on 4 grounded posts—with the highlighted ±Z pair aligned to the Rydberg axis.",
        physics: "Anti-Helmholtz currents create the ~15 G/cm 3D MOT loading gradient; the ±Z Helmholtz pair drives a uniform B₀ = 8.5 G ẑ parallel to k₄₂₀ = −k₁₀₁₃ for pure σ⁺/σ⁻ Rydberg transitions and clock-state isolation.",
        focusOffset: [2.4, 1.4, 4.6]
    }, coilsGroup, [-postX, 1.48, postZ]);

    // =========================================================================
    // PART 7: DUAL OPPOSED STEPPED CONICAL-NOSECONE NA=0.65 OBJECTIVES &
    //         BOLTED H-FRAME SIDE-RAILS + CROSS-YOKES
    // =========================================================================
    const objGroup = new THREE.Group();

    function buildHighNaObjective(isTop) {
        const g = new THREE.Group();
        const dir = isTop ? 1 : -1;
        // Bottom spans y = -1.86..-0.92; Top spans y = +0.92..+1.84
        const outerY = isTop ? 1.84 : -1.86;
        const barrelLen = Math.abs(outerY) - 1.24; // 0.60 top, 0.62 bottom
        const barrelMidY = dir * (1.24 + barrelLen * 0.5);

        // Main black-anodized Special Optics cylindrical barrel (R = 0.90)
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.90, 0.90, barrelLen, 28), anodizedMat);
        barrel.position.y = barrelMidY;
        // Rear mounting flange ring (inset 0.008 inside barrel outer face — zero coplanar Z-fighting!)
        const rearFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 0.08, 28), gunmetalMat);
        rearFlange.position.y = outerY - dir * 0.048;
        // Silver machined knurled adjustment grip collar (R = 0.93)
        const knurlCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.93, 0.93, 0.11, 32), silverMetalMat);
        knurlCollar.position.y = dir * 1.44;
        // Brass optical-index ring
        const brassIdx = new THREE.Mesh(new THREE.TorusGeometry(0.905, 0.022, 6, 28), brassMat);
        brassIdx.rotation.x = Math.PI / 2;
        brassIdx.position.y = dir * 1.26;
        // Stepped conical nosecone tapering cleanly from R_barrel = 0.90 down to R_tip = 0.76 at y = ±0.92!
        const noseCone = new THREE.Mesh(
            new THREE.CylinderGeometry(isTop ? 0.90 : 0.76, isTop ? 0.76 : 0.90, 0.32, 28),
            anodizedMat
        );
        noseCone.position.y = dir * 1.08;
        // Beveled tip retaining ring & recessed AR-coated optical front element (R_lens = 0.72)
        const tipBezel = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.032, 8, 26), darkSteelMat);
        tipBezel.rotation.x = Math.PI / 2;
        tipBezel.position.y = dir * 0.925;
        const frontLens = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.045, 26), arLensMat);
        frontLens.position.y = dir * 0.935;

        g.add(barrel, rearFlange, knurlCollar, brassIdx, noseCone, tipBezel, frontLens);
        return g;
    }

    objGroup.add(buildHighNaObjective(false), buildHighNaObjective(true));

    // Rigid Bolted H-Frame Side-Rails & Cross-Yokes clamping both objectives squarely to all 4 corner posts!
    [-1.68, 1.68].forEach(yy => {
        // Twin side-rails spanning front <-> rear posts at x = ±postX
        [-postX, postX].forEach(sx => {
            const sideRail = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, postZ * 2 + 0.14), gunmetalMat);
            sideRail.position.set(sx, yy, 0);
            objGroup.add(sideRail);
            [-postZ, postZ].forEach(sz => {
                const postClamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.24), darkSteelMat);
                postClamp.position.set(sx, yy, sz);
                objGroup.add(postClamp);
            });
        });
        // Central precision cross-yoke spanning x ∈ [-postX, +postX] + split-ring objective clamping collar!
        const yokeL = new THREE.Mesh(new THREE.BoxGeometry(postX - 0.92, 0.15, 0.34), gunmetalMat);
        yokeL.position.set(-(postX + 0.92) * 0.5, yy, 0);
        const yokeR = yokeL.clone();
        yokeR.position.x = +(postX + 0.92) * 0.5;
        const splitRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.072, 8, 28), darkSteelMat);
        splitRing.rotation.x = Math.PI / 2;
        splitRing.position.y = yy;
        objGroup.add(yokeL, yokeR, splitRing);
    });
    rigRoot.add(objGroup);

    regLocal({
        id: "high-na-obj",
        name: "Dual Opposed Stepped Conical NA=0.65 Microscope Objectives",
        stage: "Diffraction-Limited Tweezer Focusing & Fluorescence Collection",
        realWorldLook: "Tall black-anodized Special Optics stepped barrels with silver knurled collars and tapered conical nosecones clamped rigidly via bolted H-frame yokes millimeters above and below the quartz cell.",
        physics: "High NA (0.65) focuses 852/810 nm tweezers to <0.8 µm waists for single-atom collisional blockade loading while conical nosecones clear oblique ~18° MOT beams; the upper objective collects ~12% of 780 nm fluorescence.",
        focusOffset: [2.3, 0.8, 4.0]
    }, objGroup, [1.04, 1.44, 0.64]);

    // =========================================================================
    // PART 8: UPPER 780/850 nm DICHROIC CUBE, qCMOS CAMERA & +X WGS
    //         TRAP-UNIFORMITY DIAGNOSTIC CAMERA / FINNED BEAM DUMP
    // =========================================================================
    const camGroup = new THREE.Group();
    const uCubeY = 2.13;

    // 1) Open-face 780/850 nm Longpass Dichroic Cube seated cleanly atop upper objective (bottom y = +1.844 > +1.840!)
    const uCubeBot = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.72), darkSteelMat);
    uCubeBot.position.set(0, 1.884, 0);
    const uCubeTop = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.08, 0.72), darkSteelMat);
    uCubeTop.position.set(0, 2.38, 0);
    // Side/back walls strictly span between uCubeBot top (1.924) & uCubeTop bottom (2.340) — zero coplanar overlap!
    const uCubeBack = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.416, 0.08), gunmetalMat);
    uCubeBack.position.set(0, 2.132, -0.32);
    const uCubeLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.416, 0.68), gunmetalMat);
    uCubeLeft.position.set(-0.32, 2.132, 0);
    // 45° iridescent cyan dichroic glass reflecting transmitted +Y tweezers -> +X while passing 780 nm +Y!
    const upperDichroic = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.026, 0.50), dichroic780Mat);
    upperDichroic.position.set(0, uCubeY, 0);
    upperDichroic.rotation.z = Math.PI / 4;
    camGroup.add(uCubeBot, uCubeTop, uCubeBack, uCubeLeft, upperDichroic);

    // 2) +X Branch: Reflected Residual Tweezer Beam -> Attenuator -> WGS Trap-Uniformity Diagnostic Camera + Beam Dump
    const residTweezerMat = createVolumetricLaserMaterial(0xfb7185, 0.48, 6.0);
    const residTweezerBeam = makeBeamBetween(
        new THREE.Vector3(0.08, uCubeY, 0),
        new THREE.Vector3(0.92, uCubeY, 0),
        0.055,
        0.050,
        residTweezerMat
    );
    residTweezerBeam.userData.noRaycast = true;
    const ndTube = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.30, 12), darkSteelMat);
    ndTube.rotation.z = Math.PI / 2;
    ndTube.position.set(0.54, uCubeY, 0);
    const ndGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.04, 12), arLensMat);
    ndGlass.rotation.z = Math.PI / 2;
    ndGlass.position.set(0.70, uCubeY, 0);
    // Finned high-power tweezer beam dump + side WGS uniformity diagnostic CMOS camera
    const wgsBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.38), silverMetalMat);
    wgsBody.position.set(1.12, uCubeY, 0);
    const wgsTrim = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.055, 0.40), cyanAccentMat);
    wgsTrim.position.set(1.12, uCubeY + 0.11, 0);
    const dumpCap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.22, 12), anodizedMat);
    dumpCap.rotation.z = Math.PI / 2;
    dumpCap.position.set(1.44, uCubeY, 0);
    // Vertical support strut seating WGS housing solidly onto the upper +X cross-yoke (y = +1.68)!
    const wgsStrut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.048, 0.32, 8), stainlessMat);
    wgsStrut.position.set(1.12, 1.84, 0);
    camGroup.add(residTweezerBeam, ndTube, ndGlass, wgsBody, wgsTrim, dumpCap, wgsStrut);

    // 3) +Y Branch: 780 nm Bandpass Filter -> Tube Lens -> High-Contrast TEC-Cooled qCMOS Camera (y = +2.42..+3.34)
    const filterCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.10, 18), silverMetalMat);
    filterCollar.position.set(0, 2.47, 0);
    const filterRing = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.024, 6, 20), cyanAccentMat);
    filterRing.rotation.x = Math.PI / 2;
    filterRing.position.set(0, 2.47, 0);
    const tubeLens = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.31, 0.28, 18), gunmetalMat);
    tubeLens.position.set(0, 2.66, 0);
    const tubeKnurl = new THREE.Mesh(new THREE.CylinderGeometry(0.315, 0.315, 0.06, 20), silverMetalMat);
    tubeKnurl.position.set(0, 2.68, 0);
    const qcmosBody = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.48, 0.86), gunmetalMat);
    qcmosBody.position.set(0, 3.04, 0);
    const qcmosStripe = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.058, 0.89), cyanAccentMat);
    qcmosStripe.position.set(0, 2.88, 0);
    // Bright brushed-silver TEC cooling fins + top heatsink plate for crisp contrast in Dark Lab!
    [-0.10, 0.0, 0.10, 0.20].forEach(fy => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(1.00, 0.028, 0.74), silverMetalMat);
        fin.position.set(0, 3.04 + fy, 0);
        camGroup.add(fin);
    });
    const qcmosTop = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.06, 0.78), silverMetalMat);
    qcmosTop.position.set(0, 3.31, 0);
    camGroup.add(filterCollar, filterRing, tubeLens, tubeKnurl, qcmosBody, qcmosStripe, qcmosTop);
    rigRoot.add(camGroup);

    regLocal({
        id: "scmos-cam",
        name: "780/850 nm Dichroic, qCMOS Camera & WGS Diagnostic Stack",
        stage: "Single-Atom 780 nm Readout & Closed-Loop SLM Feedback",
        realWorldLook: "Open-face 780/850 nm dichroic cube seated atop the upper objective: bounces transmitted Watt-level 852/810 nm tweezers +X into an attenuated WGS diagnostic camera & finned beam dump, while passing 780 nm fluorescence up through a bandpass filter and tube lens into a finned silver/gunmetal qCMOS camera.",
        physics: "Rejects >10⁶ of stray tweezer power before the qCMOS sensor so ~10 ms single-shot 780.24 nm imaging resolves occupied traps at >99.9% fidelity, while the diagnostic branch monitors real-time SLM trap uniformity.",
        focusOffset: [2.2, 0.8, 4.2]
    }, camGroup, [0.62, 3.12, 0.50]);

    // =========================================================================
    // PART 9: GROUNDED OBLIQUE (~18°) 780.24 nm MOT/PGC LAUNCHER + BEAM DUMP
    //         & 6.835 GHz FLARED BRASS WR-137 MICROWAVE HORN
    // =========================================================================
    const motMwGroup = new THREE.Group();

    // 1) Oblique (~18° elevation clearing conical nosecones!) 780.24 nm MOT/PGC Beam Launcher -> Beam Dump
    const motLaunchPt = new THREE.Vector3(1.14, -0.78, 2.14);
    const motDumpPt = new THREE.Vector3(-1.14, 0.78, -2.14);

    // Front-right-lower grounded MOT collimator + λ/4 ring + red PM fiber cord
    const motHead = new THREE.Group();
    motHead.position.copy(motLaunchPt);
    motHead.lookAt(0, 0, 0);
    const motBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.095, 0.34, 12), gunmetalMat);
    motBarrel.rotation.x = Math.PI / 2;
    const motQwpRing = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.018, 6, 16), brassMat);
    motQwpRing.position.z = 0.14;
    const motFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.12, 8), goldMat);
    motFerrule.rotation.x = Math.PI / 2;
    motFerrule.position.z = -0.22;
    motHead.add(motBarrel, motQwpRing, motFerrule);
    motMwGroup.add(motHead);
    addGroundedPost(motMwGroup, motLaunchPt.x, motLaunchPt.y - 0.09, motLaunchPt.z, 0.055, 0.068, 0.17);

    const motBackDir = motLaunchPt.clone().normalize();
    const motFibTip = motLaunchPt.clone().addScaledVector(motBackDir, 0.28);
    addFiberBulkhead(
        motMwGroup,
        1.44,
        2.44,
        new THREE.CatmullRomCurve3([
            motFibTip,
            new THREE.Vector3(motFibTip.x + 0.16, motFibTip.y - 0.34, motFibTip.z + 0.10),
            new THREE.Vector3(1.44, -1.90, 2.46),
            new THREE.Vector3(1.44, floorLocalY + 0.12, 2.44)
        ]),
        redFiberMat
    );

    // Rear-left-upper grounded finned MOT beam dump
    const motDumpHead = new THREE.Group();
    motDumpHead.position.copy(motDumpPt);
    motDumpHead.lookAt(0, 0, 0);
    const motDumpCan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 0.32, 12), anodizedMat);
    motDumpCan.rotation.x = Math.PI / 2;
    motDumpCan.position.z = -0.14;
    const motDumpFin = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.185, 0.06, 12), darkSteelMat);
    motDumpFin.rotation.x = Math.PI / 2;
    motDumpFin.position.z = -0.22;
    motDumpHead.add(motDumpCan, motDumpFin);
    motMwGroup.add(motDumpHead);
    addGroundedPost(motMwGroup, motDumpPt.x, motDumpPt.y - 0.12, motDumpPt.z, 0.058, 0.072, 0.18);

    // Oblique 780.24 nm MOT/PGC volumetric beam (faint when idle, STRICTLY OFF during AOD shuttle & Rydberg CZ!)
    const motBeamMat = createVolumetricLaserMaterial(0xf43f5e, 0.20, 4.5);
    const motBeam = makeBeamBetween(motLaunchPt, motDumpPt, 0.052, 0.052, motBeamMat, 10);
    motBeam.userData.noRaycast = true;
    motMwGroup.add(motBeam);

    // 2) Grounded 6.835 GHz Flared Brass WR-137 Microwave Horn at (+2.48, 0, 0) aiming along -X!
    // Broad waveguide wall HORIZONTAL along Z (width_Z > height_Y) => TE₁₀ E ∥ ŷ, B_μw ∥ ẑ ∥ B₀ (Δm_F = 0 clock!)
    const hornGroup = new THREE.Group();
    hornGroup.position.set(2.48, 0, 0);
    const wgRect = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, 0.44), brassMat);
    wgRect.position.x = 0.18;
    const hornFlareGeo = new THREE.CylinderGeometry(0.15, 0.34, 0.48, 4, 1, true);
    hornFlareGeo.rotateY(Math.PI / 4);
    hornFlareGeo.rotateZ(-Math.PI / 2); // +Y (narrow throat) -> +X, -Y (wide mouth) -> -X!
    hornFlareGeo.scale(1.0, 0.72, 1.38); // narrow wall along Y, broad wall horizontal along Z!
    const hornFlare = new THREE.Mesh(hornFlareGeo, brassDoubleMat);
    hornFlare.position.x = -0.10;
    const hornThroat = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.13), anodizedMat);
    hornThroat.rotation.y = -Math.PI / 2;
    hornThroat.position.x = 0.11;
    const hornSma = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 8), goldMat);
    hornSma.position.set(0.20, 0.18, 0);
    hornGroup.add(wgRect, hornFlare, hornThroat, hornSma);
    motMwGroup.add(hornGroup);
    addGroundedPost(motMwGroup, 2.60, -0.10, 0, 0.064, 0.076, 0.18);
    rigRoot.add(motMwGroup);

    regLocal({
        id: "mot-microwave",
        name: "Oblique 780 nm MOT/PGC Launcher & 6.835 GHz WR-137 Horn",
        stage: "Sub-Doppler Cooling & Global Clock Rotations / XY8 DD",
        realWorldLook: "Grounded ~18° oblique 780.24 nm MOT collimator + finned beam dump clearing both conical objective nosecones, paired with a flared brass WR-137 microwave horn aiming along −x with its broad waveguide wall horizontal along ẑ.",
        physics: "MOT/PGC cooling light shuts strictly OFF before coherent atom transport and CZ gates; the horizontally oriented WR-137 horn radiates TE₁₀ $E \\parallel \\hat{y}$ and $B_{\\mu\\mathrm{w}} \\parallel \\hat{z} \\parallel B_0$ to drive field-insensitive 6.8347 GHz Δm_F = 0 clock rotations & XY8 dynamical decoupling.",
        focusOffset: [2.2, 1.0, 3.8]
    }, motMwGroup, [2.48, 0.46, 0.26]);

    // =========================================================================
    // PART 10: COUNTER-PROPAGATING 420 nm (σ⁺) + 1013 nm (σ⁻) RYDBERG LASERS,
    //          λ/4 WAVEPLATES & FLAT-TOP CYLINDRICAL SHEET OPTICS (±Z Axis)
    // =========================================================================
    const rydLaserGroup = new THREE.Group();

    function buildRydbergLauncher(zSign, fiberMat, accentHex) {
        const g = new THREE.Group();
        const zCol = zSign * 2.15;
        const zQwp = zSign * 1.90;
        const zCyl = zSign * 1.72;

        // Grounded anodized dovetail mini-rail carrying collimator + λ/4 waveplate + cylindrical lens!
        const railCenterZ = zSign * 1.94;
        const railPlate = new THREE.Mesh(new THREE.BoxGeometry(0.40, 0.08, 0.64), anodizedMat);
        railPlate.position.set(0, -0.32, railCenterZ);
        addGroundedPost(g, 0, -0.32, railCenterZ, 0.070, 0.085, 0.20);

        // PM fiber collimator barrel (sleek low-profile mount preserving front sightline into atom array!)
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.086, 0.092, 0.26, 14), gunmetalMat);
        col.rotation.x = Math.PI / 2;
        col.position.set(0, 0, zCol);
        const colStem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.24, 8), stainlessMat);
        colStem.position.set(0, -0.18, zCol);
        const colAccent = new THREE.Mesh(
            new THREE.TorusGeometry(0.092, 0.016, 6, 16),
            cadMat(accentHex, { emissive: accentHex, emissiveIntensity: 0.35 })
        );
        colAccent.position.set(0, 0, zCol - zSign * 0.07);
        const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.11, 8), goldMat);
        ferrule.rotation.x = Math.PI / 2;
        ferrule.position.set(0, 0, zCol + zSign * 0.18);

        // Rotatable λ/4 quarter-waveplate for pure σ⁺ (420 nm) / σ⁻ (1013 nm) circular polarization along B₀ = 8.5 G ẑ!
        const qwpMount = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.030, 8, 20), anodizedMat);
        qwpMount.position.set(0, 0, zQwp);
        const qwpRing = new THREE.Mesh(new THREE.TorusGeometry(0.172, 0.014, 6, 20), brassMat);
        qwpRing.position.set(0, 0, zQwp);
        const qwpGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.022, 16), arLensMat);
        qwpGlass.rotation.x = Math.PI / 2;
        qwpGlass.position.set(0, 0, zQwp);
        qwpGlass.userData.noRaycast = true;
        const qwpStem = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.18, 8), stainlessMat);
        qwpStem.position.set(0, -0.23, zQwp);

        // Sleek low-profile horizontal cylindrical lens frame matched 1:1 to the flat-top elliptical Rydberg beam sheet!
        const cylTop = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.036, 0.10), anodizedMat);
        cylTop.position.set(0, 0.135, zCyl);
        const cylBot = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.036, 0.10), anodizedMat);
        cylBot.position.set(0, -0.135, zCyl);
        const cylL = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.30, 0.10), anodizedMat);
        cylL.position.set(-0.59, 0, zCyl);
        const cylR = cylL.clone();
        cylR.position.x = 0.59;
        const cylGlass = new THREE.Mesh(new THREE.BoxGeometry(1.13, 0.23, 0.040), arLensMat);
        cylGlass.position.set(0, 0, zCyl);
        cylGlass.userData.noRaycast = true; // Never blocks direct clicks through glass onto internal atoms!
        const cylStem = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 8), stainlessMat);
        cylStem.position.set(0, -0.23, zCyl);

        // Anchored PM fiber cord routed cleanly off to the side so it never cuts across the lower 45° mirror view!
        const blkX = zSign > 0 ? 0.58 : -0.44;
        const blkZ = zSign * 2.52;
        addFiberBulkhead(
            g,
            blkX,
            blkZ,
            new THREE.CatmullRomCurve3([
                new THREE.Vector3(0, 0, zCol + zSign * 0.23),
                new THREE.Vector3(blkX * 0.65, -0.42, zSign * 2.54),
                new THREE.Vector3(blkX, -1.75, zSign * 2.56),
                new THREE.Vector3(blkX, floorLocalY + 0.12, blkZ)
            ]),
            fiberMat
        );

        g.add(railPlate, col, colStem, colAccent, ferrule, qwpMount, qwpRing, qwpGlass, qwpStem, cylTop, cylBot, cylL, cylR, cylGlass, cylStem);
        return g;
    }

    rydLaserGroup.add(
        buildRydbergLauncher(+1, blueFiberMat, 0x38bdf8),
        buildRydbergLauncher(-1, redFiberMat, 0xf43f5e)
    );

    // Counter-propagating flat-top elliptical 420 nm (σ⁺) & 1013 nm (σ⁻) sheets covering 100% of all 4 atoms!
    // Each sheet combines a broad view-resilient midplane ribbon + elliptical volumetric sheath (strictly OFF & hidden when idle!).
    const ryd420SheathMat = createRydbergSheetMaterial(0x38bdf8, 0.0, 14.0, false);
    const ryd420RibbonMat = createRydbergSheetMaterial(0x38bdf8, 0.0, 14.0, true);
    const ryd420Group = new THREE.Group();
    const ryd420Sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 3.44, 16, 1, true), ryd420SheathMat);
    ryd420Sheath.rotation.x = Math.PI / 2;
    ryd420Sheath.scale.set(5.85, 1.0, 1.0); // X half-width = 0.556 (100% atom coverage + matches cylindrical lens!)
    ryd420Sheath.userData.noRaycast = true;
    const ryd420Ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1.12, 3.44), ryd420RibbonMat);
    ryd420Ribbon.rotation.x = -Math.PI / 2;
    ryd420Ribbon.position.y = 0.022;
    ryd420Ribbon.userData.noRaycast = true;
    ryd420Group.add(ryd420Sheath, ryd420Ribbon);
    ryd420Group.visible = false;

    const ryd1013SheathMat = createRydbergSheetMaterial(0xf43f5e, 0.0, -11.0, false);
    const ryd1013RibbonMat = createRydbergSheetMaterial(0xf43f5e, 0.0, -11.0, true);
    const ryd1013Group = new THREE.Group();
    const ryd1013Sheath = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 3.44, 16, 1, true), ryd1013SheathMat);
    ryd1013Sheath.rotation.x = Math.PI / 2;
    ryd1013Sheath.scale.set(7.30, 1.0, 1.0); // X half-width = 0.526
    ryd1013Sheath.userData.noRaycast = true;
    const ryd1013Ribbon = new THREE.Mesh(new THREE.PlaneGeometry(1.06, 3.44), ryd1013RibbonMat);
    ryd1013Ribbon.rotation.x = -Math.PI / 2;
    ryd1013Ribbon.position.y = -0.022;
    ryd1013Ribbon.userData.noRaycast = true;
    ryd1013Group.add(ryd1013Sheath, ryd1013Ribbon);
    ryd1013Group.visible = false;

    rydLaserGroup.add(ryd420Group, ryd1013Group);
    rigRoot.add(rydLaserGroup);

    regLocal({
        id: "rydberg-lasers",
        name: "420 nm (σ⁺) + 1013 nm (σ⁻) Rydberg Sheet Lasers & λ/4 Optics",
        stage: "Global Two-Photon 297 ns Levine–Pichler CZ Gate",
        realWorldLook: "Grounded front (+Z, 420 nm blue) and rear (−Z, 1013 nm NIR) PM fiber collimators, rotatable λ/4 quarter-waveplates, and horizontal cylindrical lenses launching flat-top elliptical sheets through the clear quartz faces.",
        physics: "Counter-propagating 420 nm + 1013 nm beams along B₀ = 8.5 G ẑ cut net two-photon Doppler momentum kick by 58.6% (recoil energy by 82.9%) and fire strictly during the 297 ns CZ pulse while staying OFF when idle.",
        focusOffset: [2.2, 1.1, 3.8]
    }, rydLaserGroup, [0.58, -0.34, 2.15]);

    // =========================================================================
    // PART 11: OPTION A (2 ROWS × 1 PAIR = 4 ATOMS, 1/18 WORLD/µm)
    //          HYPERBOLOID OPTICAL TWEEZERS, ⁸⁷Rb ATOMS & BLOCKADE SPHERES
    // =========================================================================
    // Exact Option A geometry verification:
    //   worldPerUm = 1 / 18; slmX = -0.34; rowHalfZ = 0.361 (13.0 µm inter-row > R_b(85S) = 11.07 µm!)
    //   waistRadius = 0.024, rayleighRange = 0.145, halfHeight = 0.935 -> lens beam radius = 0.157
    //   SLM r_center = hypot(-0.34, 0.361) = 0.496 -> outer edge 0.653 < R_lens (0.72)
    //   Max idle AOD (13.2 µm): aodX = +0.393 -> r_center = 0.534 -> outer edge 0.691 < R_lens (0.72)
    //   Min pitch r = 2.5 µm -> sep = 0.139 > 2 * atomCoreRadius (0.084) -> zero overlap!
    //   Max blockade n = 85 -> rb85 = 11.07/18 = 0.615 < 0.70 -> zero cell/objective clipping!
    const arrayGroup = new THREE.Group();
    const gaussianGeo = createGaussianBeamGeometry(0.024, 0.145, 0.935, 10);
    const blockadeGeo = new THREE.SphereGeometry(1.0, 16, 12);
    const pickSphereGeo = new THREE.SphereGeometry(0.18, 8, 6);
    const pickColumnGeo = new THREE.CylinderGeometry(0.11, 0.11, 1.38, 8);
    const pickSphereMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });

    const pairs = [];
    const rowZCoords = [-0.361, +0.361];

    function makeTweezerSite(isMobile) {
        const beamGroup = new THREE.Group();
        const beamMat = createVolumetricLaserMaterial(isMobile ? 0xf97316 : 0xef4444, isMobile ? 0.50 : 0.42, isMobile ? 7.0 : 4.5);
        const beamMesh = new THREE.Mesh(gaussianGeo, beamMat);
        // Invisible vertical pick volume along each tweezer so direct canvas clicks on beams or atoms always hit #11!
        const pickCol = new THREE.Mesh(pickColumnGeo, pickSphereMat);
        beamGroup.add(beamMesh, pickCol);
        arrayGroup.add(beamGroup);

        const atomSiteGroup = new THREE.Group();
        const atom = createGlowingParticle(0x2dd4bf, 0.042, 0.28);
        atomSiteGroup.add(atom.group);

        // Effortless direct <canvas> click target (invisible r = 0.18 sphere, visible: true so Raycaster hits it!)
        const pickOrb = new THREE.Mesh(pickSphereGeo, pickSphereMat);
        atomSiteGroup.add(pickOrb);

        let blockadeSphere = null;
        let blockadeMat = null;
        if (!isMobile) {
            blockadeMat = createQuantumShellMaterial(0x34d399, 0.24);
            blockadeSphere = new THREE.Mesh(blockadeGeo, blockadeMat);
            blockadeSphere.userData.noRaycast = true;
            atomSiteGroup.add(blockadeSphere);
        }
        arrayGroup.add(atomSiteGroup);
        return { beamGroup, beamMesh, beamMat, atomSiteGroup, atom, blockadeSphere, blockadeMat };
    }

    rowZCoords.forEach((rowZ, rowIdx) => {
        pairs.push({ rowIdx, rowZ, slm: makeTweezerSite(false), aod: makeTweezerSite(true) });
    });
    rigRoot.add(arrayGroup);

    regLocal({
        id: "rydberg-array",
        name: "⁸⁷Rb Optical Tweezer Array & Levine–Pichler Blockade Spheres",
        stage: "Static 852 nm SLM + Mobile 810 nm AOD (Release & Recapture)",
        realWorldLook: "Two parallel ⁸⁷Rb gate pairs suspended at the <0.8 µm waists of hyperboloid SLM (red) and mobile AOD (amber) tweezers inside both NA=0.65 lenses; emerald blockade spheres match exact R_b = (C₆/ℏΩ)¹/⁶.",
        physics: "For alkali ⁸⁷Rb, tweezers blink OFF during the 297 ns Rydberg CZ pulse (release-and-recapture avoids repulsive Rydberg AC Stark shifts & photoionization; alkaline-earth ¹⁷¹Yb can use magic tweezers). Integrates exact 2-branch Levine–Pichler RK4 with 300 K BBR decay τ_eff.",
        focusOffset: [1.40, 0.42, 2.75]
    }, arrayGroup, [-0.10, 0.44, 0.36]);

    // =========================================================================
    // PART 12: SIDE-BY-SIDE DEAD-LEVEL SYMMETRIC MICRO-ZOOM RECONFIGURABLE
    //          ZONED QPU FOCAL PLANE (Bluvstein et al. · ~180 µm FOV)
    // =========================================================================
    const Z = NEUTRAL_ATOM_ZONED_LAYOUT;
    const zonedGroup = new THREE.Group();
    zonedGroup.position.set(3.10, -1.06, 0.25);
    zonedGroup.rotation.set(0.45, 0, 0); // Pure X-pitch, zero yaw/roll => dead-level symmetric!
    root.add(zonedGroup);
    zonedGroup.updateMatrixWorld(true);

    // Dashed zoom-callout line linking the glass cell focal plane to the Zoned QPU inset
    const zonedLeftAnchor = zonedGroup.localToWorld(new THREE.Vector3(-1.75, 0.06, -0.40));
    const zoomLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(rigX + 0.38, rigY - 0.04, 0.42),
        zonedLeftAnchor
    ]);
    const zoomLine = new THREE.Line(
        zoomLineGeo,
        new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.14, gapSize: 0.09, transparent: true, opacity: 0.80 })
    );
    zoomLine.computeLineDistances();
    root.add(zoomLine);

    // Machined anodized/silver microscope focal-plane stage carrier bezel
    const stageBase = new THREE.Mesh(new THREE.BoxGeometry(Z.frameW + 0.20, 0.12, Z.frameD + 0.20), gunmetalMat);
    const stageRimTop = new THREE.Mesh(new THREE.BoxGeometry(Z.frameW + 0.20, 0.055, 0.10), silverMetalMat);
    stageRimTop.position.set(0, 0.088, -(Z.frameD + 0.10) * 0.5);
    const stageRimBot = stageRimTop.clone();
    stageRimBot.position.z = +(Z.frameD + 0.10) * 0.5;
    const stageRimL = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, Z.frameD), silverMetalMat);
    stageRimL.position.set(-(Z.frameW + 0.10) * 0.5, 0.088, 0);
    const stageRimR = stageRimL.clone();
    stageRimR.position.x = +(Z.frameW + 0.10) * 0.5;
    zonedGroup.add(stageBase, stageRimTop, stageRimBot, stageRimL, stageRimR);

    // 4 Corner M2 Stainless Hex Hold-Down Screws
    [[-1.62, -1.14], [1.62, -1.14], [-1.62, 1.14], [1.62, 1.14]].forEach(([sx, sz]) => {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.048, 12), stainlessMat);
        screw.position.set(sx, 0.124, sz);
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.014, 6), anodizedMat);
        hex.position.set(sx, 0.150, sz);
        zonedGroup.add(screw, hex);
    });

    // Crisp 512×364 Procedural Focal-Plane Reticle Slab
    const planeTopMat = cadMat(0xffffff, { map: getNeutralAtomZonedQpuTexture(), shininess: 18, specular: 0x1e293b });
    const planeSideMat = cadMat(0x0f172a, { shininess: 24 });
    const reticleSlab = new THREE.Mesh(
        new THREE.BoxGeometry(Z.planeW, 0.055, Z.planeD),
        [planeSideMat, planeSideMat, planeTopMat, planeSideMat, planeSideMat, planeSideMat]
    );
    reticleSlab.position.y = 0.095;
    zonedGroup.add(reticleSlab);

    // Translucent 3D Rydberg 420/1013 nm Illumination Overlay over Entangling Zone (lights up strictly during CZ!)
    const zonedRydSheetMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        side: THREE.DoubleSide,
        depthWrite: false
    });
    const zonedRydSheet = new THREE.Mesh(
        new THREE.PlaneGeometry(Z.entangling.xMax - Z.entangling.xMin - 0.04, Z.entangling.zMax - Z.entangling.zMin - 0.04),
        zonedRydSheetMat
    );
    zonedRydSheet.rotation.x = -Math.PI / 2;
    zonedRydSheet.position.set(
        (Z.entangling.xMin + Z.entangling.xMax) * 0.5,
        0.165,
        (Z.entangling.zMin + Z.entangling.zMax) * 0.5
    );
    zonedRydSheet.visible = false;
    zonedRydSheet.userData.noRaycast = true;
    zonedGroup.add(zonedRydSheet);

    // 3D Miniature Atom Ensembles on the Zoned Focal Plane (Storage SLM, Entangling SLM, Shuttling AOD, Readout Ancillas!)
    const miniAtomY = 0.175;
    const miniStorageGeo = new THREE.SphereGeometry(0.018, 8, 6);
    const miniStorageMat = new THREE.MeshBasicMaterial({ color: 0xf87171 });
    const miniReadoutMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    const miniSlmGateMat = new THREE.MeshBasicMaterial({ color: 0x2dd4bf });
    const miniAodMat = new THREE.MeshBasicMaterial({ color: 0xfb923c });

    // Static Storage SLM data qubits (16 sites aligned squarely with AOD aisles)
    Z.storageCols.forEach(cx => {
        Z.storageRows.forEach(rz => {
            const m = new THREE.Mesh(miniStorageGeo, miniStorageMat);
            m.position.set(cx, miniAtomY, rz);
            zonedGroup.add(m);
        });
    });

    // Isolated Readout Zone ancilla qubits (12 sites)
    Z.readoutCols.forEach(cx => {
        Z.readoutRows.forEach(rz => {
            const m = new THREE.Mesh(miniStorageGeo, miniReadoutMat);
            m.position.set(cx, miniAtomY, rz);
            zonedGroup.add(m);
        });
    });

    // Entangling Zone: 2 columns × 4 rows of static SLM target sites + live scaled 3D blockade rings + 8 mobile AOD qubits!
    const miniRingGeo = new THREE.RingGeometry(0.86, 1.0, 24);
    miniRingGeo.rotateX(-Math.PI / 2);
    const miniBlockadeRingMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.45,
        side: THREE.DoubleSide,
        depthWrite: false
    });

    const zonedGateSites = [];
    const zonedAodAtoms = [];
    Z.entanglingSlmCols.forEach((colX, colIdx) => {
        const restX = Z.aodRestCols[colIdx];
        Z.entanglingRows.forEach((rowZ, rowIdx) => {
            const slmAtom = new THREE.Mesh(miniStorageGeo, miniSlmGateMat);
            slmAtom.position.set(colX, miniAtomY, rowZ);
            const ring = new THREE.Mesh(miniRingGeo, miniBlockadeRingMat);
            ring.position.set(colX, 0.145, rowZ);
            ring.userData.noRaycast = true;
            zonedGroup.add(slmAtom, ring);
            zonedGateSites.push({ colX, rowZ, ring });

            const aodAtom = new THREE.Mesh(miniStorageGeo, miniAodMat);
            aodAtom.position.set(restX, miniAtomY + 0.012, rowZ);
            zonedGroup.add(aodAtom);
            zonedAodAtoms.push({ mesh: aodAtom, restX, targetSlmX: colX, rowZ, idx: colIdx * 4 + rowIdx });
        });
    });

    // Compact floating badge cleanly ABOVE the top silver bezel (never covers "ENTANGLING"; auto-hidden from behind!)
    const zonedBadge = makeLabel3D("Zoned QPU Focal Plane", "Bluvstein et al. · ~180 µm FOV");
    zonedBadge.position.set(0, 0.22, -1.40);
    zonedGroup.add(zonedBadge);

    zonedGroup.updateMatrixWorld(true);
    const pin12World = zonedGroup.localToWorld(new THREE.Vector3(0.0, 0.14, 1.22));
    reg({
        id: "zoned-qpu",
        name: "Micro-Zoom Reconfigurable Zoned QPU Focal Plane",
        stage: "Storage · Entangling · >50 µm Isolated Readout (~180 µm FOV)",
        realWorldLook: "Top-down microscope focal-plane reticle showing a static 852 nm SLM Storage Zone, a 420/1013 nm global Entangling Zone with live scaled blockade rings, a >50 µm optical isolation channel, and an isolated local 780 nm Readout Zone.",
        physics: "Demonstrated by Bluvstein et al. (Nature 2024–2025, 48–96 logical qubits): mobile 2D AOD rows shuttle logical code blocks out of protected storage into the Rydberg gate zone for parallel transversal CNOTs, then isolate ancillas >50 µm away for non-destructive mid-circuit readout.",
        focusOffset: [0.45, 3.45, 5.10]
    }, zonedGroup, [pin12World.x, pin12World.y, pin12World.z]);

    // =========================================================================
    // THEME SYNCHRONIZATION (Dark Lab Additive <-> Light Studio Normal)
    // =========================================================================
    function applySceneTheme(theme) {
        state.isLight = theme === "light";
        const isL = state.isLight;

        applyLaserTheme(slmFeedMat, isL, 0xef4444, 0xdc2626);
        applyLaserTheme(aodFeedMat, isL, 0xf97316, 0xea580c);
        applyLaserTheme(aodZeroMat, isL, 0xf97316, 0xc2410c);
        applyLaserTheme(combinedMat, isL, 0xfb7185, 0xe11d48);
        applyLaserTheme(residTweezerMat, isL, 0xfb7185, 0xe11d48);
        applyLaserTheme(motBeamMat, isL, 0xf43f5e, 0xe11d48);
        applyLaserTheme(ryd420SheathMat, isL, 0x38bdf8, 0x0284c7);
        applyLaserTheme(ryd420RibbonMat, isL, 0x38bdf8, 0x0284c7);
        applyLaserTheme(ryd1013SheathMat, isL, 0xf43f5e, 0xbe123c);
        applyLaserTheme(ryd1013RibbonMat, isL, 0xf43f5e, 0xbe123c);

        cellEdgesMat.color.setHex(isL ? 0x0284c7 : 0x7dd3fc);
        cellEdgesMat.opacity = isL ? 0.56 : 0.44;
        glassCellMat.opacity = isL ? 0.14 : 0.11;
        zoomLine.material.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        zoomLine.material.opacity = isL ? 0.85 : 0.80;

        pairs.forEach(p => {
            applyLaserTheme(p.slm.beamMat, isL, 0xef4444, 0xdc2626);
            applyLaserTheme(p.aod.beamMat, isL, 0xf97316, 0xea580c);
            applyQuantumShellTheme(p.slm.blockadeMat, isL, 0x34d399, 0x059669);

            [p.slm.atom, p.aod.atom].forEach(a => {
                a.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
                a.spriteMat.opacity = isL ? 0.96 : 0.92;
                a.spriteMat.needsUpdate = true;
                a.coreMat.color.setHex(isL ? 0xd1fae5 : 0xffffff);
            });
        });
    }

    function triggerShuttleAndCZ() {
        state.shuttleCycle = 0.001;
        state.hasCompletedGate = false;
        resetRydbergCZState(state.czState);
        const r = computeRb87Rydberg(state.rydbergN, state.tweezerSpacing, RB87_RABI_MHZ);
        state.lastRyd = r;
        state.lastCZ = observeRydbergCZState(state.czState, r.tauEffUs, r.rabiMHz);
    }

    // Reusable vectors for camera-relative Zoned QPU rear/underside label auto-hide
    const _camToStage = new THREE.Vector3();
    const _stageFrontNormal = new THREE.Vector3(0, Math.cos(0.45), Math.sin(0.45));

    return {
        setTheme(theme) {
            applySceneTheme(theme);
        },
        setParam(id, val) {
            state[id] = val;
            triggerShuttleAndCZ();
        },
        triggerGate() {
            triggerShuttleAndCZ();
        },
        getTelemetry() {
            const r = state.lastRyd;
            const cz = state.lastCZ;
            const ratioStr = r.blockadeRatio >= 100
                ? `${Math.round(r.blockadeRatio)}×`
                : `${r.blockadeRatio.toFixed(1)}×`;
            const isShuttlingIn = state.shuttleCycle > 0 && state.shuttleCycle < 0.28;
            const isLaserOn = state.shuttleCycle >= 0.28 && state.shuttleCycle < 0.72;
            const gateNs = Math.round(r.czDurationNs);
            const thirdCell = isLaserOn
                ? {
                    label: "P(|W⟩) / P(|rr⟩)",
                    value: `${(cz.pW * 100).toFixed(0)}% / ${(cz.pRR * 100).toFixed(0)}%`,
                    warn: cz.pRR > 0.10
                }
                : isShuttlingIn
                ? {
                    label: "AOD Transport",
                    value: "Shuttling →"
                }
                : state.hasCompletedGate
                ? {
                    label: `CZ Fid. (${gateNs} ns)`,
                    value: `${(cz.czFidelity * 100).toFixed(1)}% · ${(cz.czPhaseRad / Math.PI >= 1.995 ? 0 : cz.czPhaseRad / Math.PI).toFixed(2)}π`,
                    warn: cz.czFidelity < 0.90
                }
                : {
                    label: `Rydberg CZ (${gateNs} ns)`,
                    value: "Idle (Space)"
                };
            return [
                { label: "R_b / τ_eff (300K)", value: `${r.rbUm.toFixed(2)} µm · ${Math.round(r.tauEffUs)} µs` },
                { label: "V_vdW / Ω (at r)", value: ratioStr, warn: r.blockadeRatio < 3.0 },
                thirdCell
            ];
        },
        update(dt, elapsed, camera) {
            let shuttleApproach = 0;
            let rydLaserOn = false;
            let rydVisAmp = 0;

            const gateDistUm = state.tweezerSpacing;
            // Idle storage separation bounded <= 13.2 µm so 100% of every hyperboloid tweezer stays inside R_lens = 0.72!
            const storageDistUm = Math.min(13.2, Math.max(gateDistUm + 2.6, 10.2));
            const gateRyd = computeRb87Rydberg(state.rydbergN, gateDistUm, RB87_RABI_MHZ);
            state.lastRyd = gateRyd;

            if (state.shuttleCycle > 0 && dt > 0) {
                const prevC = state.shuttleCycle;
                const nextC = prevC + dt * 0.36;
                state.shuttleCycle = nextC >= 1.0 ? 0 : nextC;

                if (nextC < 0.28) {
                    // Phase 1: Minimum-jerk AOD approach (420/1013 nm OFF, MOT OFF!)
                    shuttleApproach = minimumJerk(nextC / 0.28);
                } else if (nextC < 0.72) {
                    // Phase 2: Atoms parked at pitch r; tweezers blink OFF while 420/1013 nm fire 297 ns Levine–Pichler CZ!
                    shuttleApproach = 1.0;
                    rydLaserOn = true;

                    const p0 = Math.max(0.0, (prevC - 0.28) / 0.44);
                    const p1 = Math.min(1.0, (nextC - 0.28) / 0.44);
                    const totalArea = 2 * LP_OMEGA_TAU;

                    if (p0 < 0.5 && p1 > 0.5) {
                        stepRydbergCZPulseRK4(state.czState, (0.5 - p0) * totalArea, 0, gateRyd.rabiMHz, gateRyd.vMHz, gateRyd.tauEffUs);
                        state.lastCZ = stepRydbergCZPulseRK4(state.czState, (p1 - 0.5) * totalArea, LP_PHASE_JUMP_RAD, gateRyd.rabiMHz, gateRyd.vMHz, gateRyd.tauEffUs);
                    } else if (p1 > p0) {
                        const phaseRad = p0 < 0.5 ? 0 : LP_PHASE_JUMP_RAD;
                        state.lastCZ = stepRydbergCZPulseRK4(state.czState, (p1 - p0) * totalArea, phaseRad, gateRyd.rabiMHz, gateRyd.vMHz, gateRyd.tauEffUs);
                    }
                    rydVisAmp = Math.sin(p1 * Math.PI);
                } else {
                    // Phase 3: Minimum-jerk AOD return to storage (tweezers back ON, Rydberg OFF, MOT OFF!)
                    if (prevC < 0.72) {
                        const p0 = Math.max(0.0, (prevC - 0.28) / 0.44);
                        if (p0 < 1.0) {
                            state.lastCZ = stepRydbergCZPulseRK4(
                                state.czState,
                                (1.0 - p0) * 2 * LP_OMEGA_TAU,
                                LP_PHASE_JUMP_RAD,
                                gateRyd.rabiMHz,
                                gateRyd.vMHz,
                                gateRyd.tauEffUs
                            );
                        }
                        state.hasCompletedGate = true;
                    }
                    shuttleApproach = nextC < 1.0 ? 1.0 - minimumJerk((nextC - 0.72) / 0.28) : 0;
                }
            } else if (state.shuttleCycle > 0) {
                // Paused mid-cycle: preserve visual state cleanly!
                const curC = state.shuttleCycle;
                if (curC < 0.28) {
                    shuttleApproach = minimumJerk(curC / 0.28);
                } else if (curC < 0.72) {
                    shuttleApproach = 1.0;
                    rydLaserOn = true;
                    rydVisAmp = Math.sin(((curC - 0.28) / 0.44) * Math.PI);
                } else {
                    shuttleApproach = 1.0 - minimumJerk((curC - 0.72) / 0.28);
                }
            }

            const isCoherentActive = state.shuttleCycle > 0;
            const activeDistUm = THREE.MathUtils.lerp(storageDistUm, gateDistUm, shuttleApproach);
            const isL = state.isLight;

            // Consistent 1:1 Option A physical scale inside glass cell: worldPerUm = 1 / 18
            const worldPerUm = 1 / 18;
            const sepWorld = activeDistUm * worldPerUm;
            const rbWorld = gateRyd.rbUm * worldPerUm;
            const isCurrentlyInsideRb = activeDistUm < gateRyd.rbUm;

            // Update volumetric beam times & release-and-recapture tweezer blink-off during 297 ns CZ pulse!
            slmFeedMat.uniforms.uTime.value = elapsed;
            aodFeedMat.uniforms.uTime.value = elapsed;
            aodZeroMat.uniforms.uTime.value = elapsed;
            combinedMat.uniforms.uTime.value = elapsed;
            residTweezerMat.uniforms.uTime.value = elapsed;
            motBeamMat.uniforms.uTime.value = elapsed;
            ryd420SheathMat.uniforms.uTime.value = elapsed;
            ryd420RibbonMat.uniforms.uTime.value = elapsed;
            ryd1013SheathMat.uniforms.uTime.value = elapsed;
            ryd1013RibbonMat.uniforms.uTime.value = elapsed;

            // Tweezers visibly blink/dim OFF during the 297 ns CZ pulse (⁸⁷Rb alkali release-and-recapture!)
            const tweezerGain = rydLaserOn ? 0.05 : 1.0;
            slmFeedMat.uniforms.uOpacity.value = (isL ? 0.64 : 0.56) * (rydLaserOn ? 0.14 : 1.0);
            aodFeedMat.uniforms.uOpacity.value = (isL ? 0.68 : 0.60) * (rydLaserOn ? 0.14 : 1.0);
            combinedMat.uniforms.uOpacity.value = (isL ? 0.62 : 0.54) * (rydLaserOn ? 0.12 : 1.0);
            residTweezerMat.uniforms.uOpacity.value = (isL ? 0.56 : 0.48) * tweezerGain;

            // Oblique 780.24 nm MOT/PGC beam: faint in idle, STRICTLY OFF during coherent AOD shuttle & CZ gate!
            motBeam.visible = !isCoherentActive;
            motBeamMat.uniforms.uOpacity.value = isCoherentActive ? 0.0 : (isL ? 0.24 : 0.18);

            // Counter-propagating 420 nm & 1013 nm Rydberg sheets: vivid at all camera angles during CZ, STRICTLY OFF & hidden when idle!
            ryd420Group.visible = rydLaserOn;
            ryd1013Group.visible = rydLaserOn;
            const op420 = rydLaserOn ? ((isL ? 0.34 : 0.28) + (isL ? 0.34 : 0.32) * rydVisAmp) : 0.0;
            const op1013 = rydLaserOn ? ((isL ? 0.26 : 0.22) + (isL ? 0.28 : 0.26) * rydVisAmp) : 0.0;
            ryd420SheathMat.uniforms.uOpacity.value = op420 * 0.72;
            ryd420RibbonMat.uniforms.uOpacity.value = op420;
            ryd1013SheathMat.uniforms.uOpacity.value = op1013 * 0.68;
            ryd1013RibbonMat.uniforms.uOpacity.value = op1013;

            const popW = rydLaserOn ? state.lastCZ.pW : 0;
            const popRR = rydLaserOn ? state.lastCZ.pRR : 0;
            const failedBlockade = rydLaserOn
                ? (popRR > 0.10 && !isCurrentlyInsideRb)
                : (state.hasCompletedGate && state.lastCZ.maxPRR > 0.15 && gateDistUm >= gateRyd.rbUm);

            // Theme-aware high-contrast palette for blockade spheres & luminous ⁸⁷Rb atoms (never black beads or washed out!)
            const hexBlockadeOk = isL ? 0x059669 : 0x34d399;
            const hexBlockadeIdle = isL ? 0x475569 : 0x64748b;
            const hexBlockadeFail = isL ? 0xdc2626 : 0xf43f5e;
            const hexSlmAtom = isCurrentlyInsideRb ? (isL ? 0x059669 : 0x34d399) : (isL ? 0x0d9488 : 0x2dd4bf);
            const hexAodAtom = isCurrentlyInsideRb ? (isL ? 0x0284c7 : 0x38bdf8) : (isL ? 0x0369a1 : 0x94a3b8);
            const hexSlmCore = isL ? (isCurrentlyInsideRb ? 0x10b981 : 0x14b8a6) : 0xffffff;
            const hexAodCore = isL ? (isCurrentlyInsideRb ? 0x0ea5e9 : 0x38bdf8) : 0xffffff;
            const hexFailCore = isL ? 0xef4444 : 0xffffff;

            const slmX = -0.34;
            const aodXPos = slmX + sepWorld;

            pairs.forEach((p, idx) => {
                p.slm.beamMat.uniforms.uTime.value = elapsed + idx * 0.4;
                p.aod.beamMat.uniforms.uTime.value = elapsed + idx * 0.7;

                p.slm.beamMat.uniforms.uOpacity.value = (isL ? 0.50 : 0.42) * tweezerGain;
                p.aod.beamMat.uniforms.uOpacity.value = (isL ? 0.58 : 0.50) * tweezerGain;

                p.slm.beamGroup.position.set(slmX, 0, p.rowZ);
                p.slm.atomSiteGroup.position.set(slmX, 0, p.rowZ);

                p.aod.beamGroup.position.set(aodXPos, 0, p.rowZ);
                p.aod.atomSiteGroup.position.set(aodXPos, 0, p.rowZ);

                p.slm.atom.group.position.y = Math.sin(elapsed * 4.2 + idx * 1.1) * 0.015;
                p.aod.atom.group.position.y = Math.cos(elapsed * 4.5 + idx * 1.3) * 0.015;

                p.slm.blockadeSphere.scale.setScalar(rbWorld);
                p.slm.blockadeMat.uniforms.uTime.value = elapsed + idx;

                if (failedBlockade) {
                    p.slm.blockadeMat.uniforms.uColor.value.setHex(hexBlockadeFail);
                    p.slm.blockadeMat.uniforms.uOpacity.value = (isL ? 0.24 : 0.18) + popRR * 0.45;
                    p.slm.atom.spriteMat.color.setHex(hexBlockadeFail);
                    p.aod.atom.spriteMat.color.setHex(hexBlockadeFail);
                    p.slm.atom.coreMat.color.setHex(hexFailCore);
                    p.aod.atom.coreMat.color.setHex(hexFailCore);
                } else {
                    p.slm.blockadeMat.uniforms.uColor.value.setHex(isCurrentlyInsideRb ? hexBlockadeOk : hexBlockadeIdle);
                    p.slm.blockadeMat.uniforms.uOpacity.value = isCurrentlyInsideRb
                        ? ((isL ? 0.22 : 0.15) + popW * 0.36 + (rydLaserOn ? 0.16 : 0))
                        : (isL ? 0.14 : 0.10);
                    p.slm.atom.spriteMat.color.setHex(hexSlmAtom);
                    p.aod.atom.spriteMat.color.setHex(hexAodAtom);
                    p.slm.atom.coreMat.color.setHex(hexSlmCore);
                    p.aod.atom.coreMat.color.setHex(hexAodCore);
                }

                const glowSize = (isL ? 0.32 : 0.26) + popW * 0.18 + (rydLaserOn ? 0.10 : 0);
                p.slm.atom.halo.scale.set(glowSize, glowSize, 1);
                p.aod.atom.halo.scale.set(glowSize, glowSize, 1);
            });

            // Part 12 Micro-Zoom Zoned QPU synchronization:
            // Single-source-of-truth scale from NEUTRAL_ATOM_ZONED_LAYOUT matching the printed 50 µm scale bar (0.01017 world/µm)
            const zonedUmScale = Z.worldPerUm;
            const zonedPairDx = gateDistUm * zonedUmScale;
            const zonedRb = Math.max(0.032, Math.min(0.155, gateRyd.rbUm * zonedUmScale));

            zonedGateSites.forEach(s => {
                s.ring.scale.setScalar(zonedRb);
            });
            miniBlockadeRingMat.color.setHex(failedBlockade ? 0xf43f5e : (rydLaserOn ? 0x34d399 : 0x2dd4bf));
            miniBlockadeRingMat.opacity = rydLaserOn ? (0.58 + 0.36 * rydVisAmp) : 0.42;

            zonedRydSheet.visible = rydLaserOn;
            zonedRydSheetMat.opacity = rydLaserOn ? (0.14 + 0.22 * rydVisAmp) : 0.0;

            zonedAodAtoms.forEach(a => {
                const targetX = a.targetSlmX + zonedPairDx;
                a.mesh.position.x = THREE.MathUtils.lerp(a.restX, targetX, shuttleApproach);
            });

            // Auto-hide Zoned QPU floating badge cleanly from rear 180° & underside views!
            if (camera) {
                _camToStage.subVectors(camera.position, zonedGroup.position);
                zonedBadge.visible = _camToStage.dot(_stageFrontNormal) > 0.0 && _camToStage.z > -1.0;
            }
        }
    };
}
