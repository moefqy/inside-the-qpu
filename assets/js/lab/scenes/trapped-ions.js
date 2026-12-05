// ============================================================================
// 3D SCENE 2: TRAPPED-ION QUANTUM PROCESSOR LAB (12 PRECISION SUBSYSTEMS)
// Mechanically & physically verified Kimball Physics MCF600-SphOct-F2C8 UHV
// chamber + 60°/30° asymmetric 5-segment Au-on-Al₂O₃ linear blade trap +
// side-by-side Micro-Zoom Planar QCCD Surface-Electrode Trap on Bowtie CPGA:
//   - Machined 316L octagonal cutaway UHV chamber w/ solid lower baseplate,
//     4 aligned breadboard pedestals, bolted 2.75" CF side ports & Top/Bottom
//     6.0" CF re-entrant AR fused-silica viewports
//   - 4-way CF UHV pumping cross (Ion Getter Pump w/ blue magnets + SAES NEG
//     + all-metal bakeable angle valve + Bayard-Alpert ion gauge)
//   - 270° HV RF feedthrough + cutaway copper λ/4 helical RF resonator w/ SMA
//     input, capacitive pickup tap & internal copper HV bus leads to RF blades
//   - Inward-pointing 60°/30° gold-plated alumina blades (2 continuous RF +
//     2 five-segment DC w/ white Al₂O₃ gaps, NO conflicting endcap needles!),
//     grounded Grabber-Groove end clamps & in-vacuum SMD RF filter boards
//   - Coaxial ±Y Helmholtz quantization coils (~5 G B₀ ∥ ŷ => |P| = 1!)
//   - Top NA≈0.6 objective + Semrock 355/369.5 nm dichroic cube + detailed
//     EMCCD + 32-ch PMT + 32-ch AOM (individual rays from inside objective!)
//   - Bottom cylindrical telescope launching counter-propagating +Y 355 nm
//     Global Raman sheet (Δk = -2kŷ), 180° 12.64 GHz WR-75 microwave horn,
//     Law-of-Reflection 45°↔225° cooling/repump delivery + beam dump
//   - Dead-level symmetric Micro-Zoom Planar QCCD Surface Trap on Bowtie CPGA
//   - First-principles ¹⁷¹Yb⁺ James (1998) Hessians + Sørensen–Mølmer solver
// ============================================================================

import * as THREE from "three";
import {
    cadMat,
    QCCD_SURFACE_TRAP_LAYOUT,
    getQccdSurfaceTrapTexture,
    getBowtieCpgaTexture,
    createVolumetricLaserMaterial,
    applyLaserTheme,
    createGlowingParticle
} from "../materials.js";
import { makeLabel3D } from "../scene-manager.js";
import {
    solveIonCrystal,
    evaluateMolmerSorensen
} from "../../physics/quantum-solvers.js";

function addBoltRing(parent, radius, boltCount, boltR, boltH, yPos, axis, mat) {
    const geo = new THREE.CylinderGeometry(boltR, boltR, boltH, 6);
    for (let i = 0; i < boltCount; i++) {
        const a = (i / boltCount) * Math.PI * 2;
        const m = new THREE.Mesh(geo, mat);
        if (axis === "y") {
            m.position.set(Math.cos(a) * radius, yPos, Math.sin(a) * radius);
        } else {
            m.rotation.x = Math.PI / 2;
            m.position.set(Math.cos(a) * radius, Math.sin(a) * radius, yPos);
        }
        parent.add(m);
    }
}

export function buildTrappedIonsScene(root, initialParams = {}, anatomy = null) {
    const initCount = initialParams.ionCount ?? 6;
    const initPhonon = initialParams.phononAmp ?? 40;
    const state = {
        ionCount: initCount,
        phononAmp: initPhonon,
        gateProgress: 0.001, // auto-run one clean MS gate demo on load (matches Superconducting & Neutral Atoms)
        isLight: false,
        crystal: solveIonCrystal(initCount),
        lastMS: evaluateMolmerSorensen(0.001, initPhonon, initCount)
    };

    const reg = (info, obj, pinPos) => anatomy?.registerPart(info, obj, pinPos);

    // =========================================================================
    // HIGH-CONTRAST LIGHT STUDIO & DARK LAB CAD MATERIAL PALETTE
    // =========================================================================
    const stainlessMat = cadMat(0xb8c6d6, { shininess: 54, specular: 0xf1f5f9, side: THREE.DoubleSide });
    const darkSteelMat = cadMat(0x526175, { shininess: 46, specular: 0xcbd5e1 });
    const gunmetalMat = cadMat(0x3a4759, { shininess: 42, specular: 0x94a3b8 });
    const anodizedMat = cadMat(0x273244, { shininess: 32, specular: 0x64748b });
    const copperMat = cadMat(0xd4713c, { shininess: 50, specular: 0xffdec2, side: THREE.DoubleSide });
    const brightCopperMat = cadMat(0xe5864f, { shininess: 58, specular: 0xffe6cc });
    const brassMat = cadMat(0xdca724, { shininess: 50, specular: 0xfff0b8 });
    const brassDoubleMat = cadMat(0xdca724, { shininess: 50, specular: 0xfff0b8, side: THREE.DoubleSide });
    const goldMat = cadMat(0xf2c138, { shininess: 52, specular: 0xfff5cc });
    const ceramicAluminaMat = cadMat(0xf1f5f9, { shininess: 22, specular: 0xffffff });
    const smdBodyMat = cadMat(0x9a6b42, { shininess: 26, specular: 0xe6c8a8 });
    const blueMagnetMat = cadMat(0x2563eb, { shininess: 38, specular: 0x93c5fd });
    const kaptonMat = cadMat(0xd97706, { shininess: 26, specular: 0xfde68a });
    const pcbGreenMat = cadMat(0x1b5e4a, { shininess: 28, specular: 0x6ee7b7 });
    const silverMetalMat = cadMat(0xdbe4ef, { shininess: 62, specular: 0xffffff });
    const cyanAccentMat = cadMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.25, shininess: 50 });
    const glassViewportMat = cadMat(0xbae6fd, { transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false });
    const dichroicGlassMat = cadMat(0x38bdf8, { transparent: true, opacity: 0.42, side: THREE.DoubleSide, depthWrite: false, emissive: 0x0284c7, emissiveIntensity: 0.22 });

    // =========================================================================
    // LEFT MAIN ASSEMBLY: KIMBALL PHYSICS OCTAGONAL UHV CHAMBER (x = -1.52)
    // World breadboard floor y = -2.65  =>  chamberRoot local floor y = -2.55
    // =========================================================================
    const chamberX = -1.52;
    const chamberY = -0.10;
    const floorLocalY = -2.55;
    const chamberRoot = new THREE.Group();
    chamberRoot.position.set(chamberX, chamberY, 0);
    root.add(chamberRoot);

    // Helper: register a part using chamberRoot-local pinPos converted to world space
    const regLocal = (info, obj, localPin) => {
        reg(info, obj, [localPin[0] + chamberX, localPin[1] + chamberY, localPin[2]]);
    };

    // --- PART 1: Kimball Physics MCF600-SphOct-F2C8 Cutaway UHV Chamber & Re-Entrant CF Viewports ---
    const chamberGroup = new THREE.Group();
    const octR = 2.55;
    const octApothem = octR * Math.cos(Math.PI / 8); // 2.356
    const faceW = 2 * octR * Math.sin(Math.PI / 8) + 0.05; // 2.002 (clean mitered corners)
    const faceH = 1.92;
    const wallThick = 0.14;

    function makeOctWallPanel(holeRadius) {
        const shape = new THREE.Shape();
        shape.moveTo(-faceW / 2, -faceH / 2);
        shape.lineTo(faceW / 2, -faceH / 2);
        shape.lineTo(faceW / 2, faceH / 2);
        shape.lineTo(-faceW / 2, faceH / 2);
        shape.closePath();
        if (holeRadius > 0) {
            const hole = new THREE.Path();
            hole.absarc(0, 0, holeRadius, 0, Math.PI * 2, true);
            shape.holes.push(hole);
        }
        const geo = new THREE.ExtrudeGeometry(shape, { depth: wallThick, bevelEnabled: false, curveSegments: 22 });
        geo.translate(0, 0, -wallThick / 2);
        return geo;
    }

    const largePortPanelGeo = makeOctWallPanel(0.58);
    const mediumPortPanelGeo = makeOctWallPanel(0.44);

    // 5 Kept Octagonal Walls (0°, 45°, 90° open cutaway for unobstructed front-3/4 trap visibility!):
    //   135° (+X,-Z): 4-Way UHV Pumping Cross
    //   180° (-Z):    AR Quartz Viewport -> 12.64 GHz WR-75 Microwave Horn
    //   225° (-X,-Z): AR Quartz Viewport -> Oblique Cooling Exit -> Beam Dump
    //   270° (-X):    HV RF Feedthrough -> Copper λ/4 Helical RF Resonator
    //   315° (-X,+Z): 25-pin D-Sub DC Feedthrough + ¹⁷¹Yb Effusion Oven
    const wallSpecs = [
        { deg: 135, holeR: 0.44, viewport: false },
        { deg: 180, holeR: 0.58, viewport: true },
        { deg: 225, holeR: 0.58, viewport: true },
        { deg: 270, holeR: 0.44, viewport: false },
        { deg: 315, holeR: 0.44, viewport: false }
    ];
    wallSpecs.forEach(({ deg, holeR, viewport }) => {
        const rad = (deg * Math.PI) / 180;
        const panel = new THREE.Mesh(holeR > 0.5 ? largePortPanelGeo : mediumPortPanelGeo, stainlessMat);
        panel.position.set(Math.sin(rad) * octApothem, 0, Math.cos(rad) * octApothem);
        panel.rotation.y = rad;
        chamberGroup.add(panel);

        // Real 6-bolt 2.75" CF side flange collar around every port hole
        const flangeGroup = new THREE.Group();
        flangeGroup.position.set(Math.sin(rad) * (octApothem + 0.06), 0, Math.cos(rad) * (octApothem + 0.06));
        flangeGroup.rotation.y = rad;
        const collar = new THREE.Mesh(
            new THREE.TorusGeometry(holeR + 0.09, 0.085, 8, 22),
            stainlessMat
        );
        flangeGroup.add(collar);
        addBoltRing(flangeGroup, holeR + 0.11, 6, 0.028, 0.16, 0.03, "z", darkSteelMat);

        if (viewport) {
            const pane = new THREE.Mesh(new THREE.CircleGeometry(holeR, 22), glassViewportMat);
            pane.position.z = 0.02;
            pane.userData.noRaycast = true;
            flangeGroup.add(pane);
        } else {
            // Solid 316L CF vacuum sealing blank flange (airtight feedthrough/pumping port — zero gap!)
            const cfBlank = new THREE.Mesh(new THREE.CylinderGeometry(holeR + 0.04, holeR + 0.04, 0.08, 22), stainlessMat);
            cfBlank.rotation.x = Math.PI / 2;
            cfBlank.position.z = 0.01;
            flangeGroup.add(cfBlank);
        }
        chamberGroup.add(flangeGroup);
    });

    // Grounded Lower-Arch Cutaway 45° AR Quartz Viewport Bezel (anchored solidly to baseplate — NO floating hoop!)
    {
        const rad45 = (45 * Math.PI) / 180;
        const vp45 = new THREE.Group();
        vp45.position.set(Math.sin(rad45) * (octApothem + 0.02), 0, Math.cos(rad45) * (octApothem + 0.02));
        vp45.rotation.y = rad45;

        // Grounded pedestal saddle anchoring the 45° viewport ring down onto the solid lower baseplate (y = -0.96)
        const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.34, 0.18), stainlessMat);
        saddle.position.set(0, -0.79, -0.02);
        const rim45 = new THREE.Mesh(new THREE.TorusGeometry(0.64, 0.075, 8, 24), stainlessMat);
        const pane45 = new THREE.Mesh(new THREE.CircleGeometry(0.57, 22), glassViewportMat);
        pane45.userData.noRaycast = true;
        vp45.add(saddle, rim45, pane45);
        addBoltRing(vp45, 0.66, 6, 0.024, 0.13, 0.02, "z", darkSteelMat);
        chamberGroup.add(vp45);
    }

    // Solid Machined Lower Octagonal 316L Baseplate (with central 6.0" CF cutout for Bottom Re-Entrant Viewport!)
    const baseShape = new THREE.Shape();
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + Math.PI / 8;
        const vx = Math.cos(a) * (octR + 0.06);
        const vy = Math.sin(a) * (octR + 0.06);
        if (i === 0) baseShape.moveTo(vx, vy);
        else baseShape.lineTo(vx, vy);
    }
    baseShape.closePath();
    const bottomHole = new THREE.Path();
    bottomHole.absarc(0, 0, 1.05, 0, Math.PI * 2, true);
    baseShape.holes.push(bottomHole);

    const basePlateGeo = new THREE.ExtrudeGeometry(baseShape, { depth: 0.15, bevelEnabled: false, curveSegments: 24 });
    basePlateGeo.rotateX(Math.PI / 2);
    const basePlate = new THREE.Mesh(basePlateGeo, stainlessMat);
    basePlate.position.y = -0.96; // spans y = -0.96 down to -1.11
    chamberGroup.add(basePlate);

    // Solid Machined Cutaway Upper Octagonal Flange (covers ONLY the 5 kept walls 112.5°..337.5°, clean mitered ends!)
    // In XZ plane, wall normals are (sin φ, cos φ). After rotateX(Math.PI/2), shape (x, y) -> world (x, 0, y).
    const topFlangeShape = new THREE.Shape();
    const outerTopR = octR + 0.06;
    const innerTopR = 1.16;
    const keptCornerAnglesDeg = [112.5, 157.5, 202.5, 247.5, 292.5, 337.5];
    keptCornerAnglesDeg.forEach((deg, idx) => {
        const rad = (deg * Math.PI) / 180;
        const sx = Math.sin(rad) * outerTopR;
        const sy = Math.cos(rad) * outerTopR;
        if (idx === 0) topFlangeShape.moveTo(sx, sy);
        else topFlangeShape.lineTo(sx, sy);
    });
    // Return along inner circular 6.0" CF flange aperture back to 112.5°
    for (let i = 20; i >= 0; i--) {
        const deg = 112.5 + (i / 20) * (337.5 - 112.5);
        const rad = (deg * Math.PI) / 180;
        topFlangeShape.lineTo(Math.sin(rad) * innerTopR, Math.cos(rad) * innerTopR);
    }
    topFlangeShape.closePath();
    const topFlangeGeo = new THREE.ExtrudeGeometry(topFlangeShape, { depth: 0.14, bevelEnabled: false });
    topFlangeGeo.rotateX(Math.PI / 2);
    const topFlange = new THREE.Mesh(topFlangeGeo, stainlessMat);
    topFlange.position.y = 1.10; // spans y = +1.10 down to +0.96 (exact flush cap on walls!)
    chamberGroup.add(topFlange);

    // Top (+Y) & Bottom (-Y) 6.0" CF Re-Entrant AR Fused-Silica Viewports (true vacuum barriers!)
    function buildReentrantViewport(isTop) {
        const vg = new THREE.Group();
        const dir = isTop ? 1 : -1;
        const flangeY = dir * 1.08;
        const recessY = dir * 0.84;

        // Bolted 6.0" CF circular sealing collar
        const cfRing = new THREE.Mesh(new THREE.TorusGeometry(1.12, 0.085, 8, 28), stainlessMat);
        cfRing.rotation.x = Math.PI / 2;
        cfRing.position.y = flangeY;
        vg.add(cfRing);
        addBoltRing(vg, 1.14, 16, 0.026, 0.15, flangeY + dir * 0.04, "y", darkSteelMat);

        // Re-entrant stainless steel cylindrical sleeve stepping inward toward trap center
        const sleeve = new THREE.Mesh(
            new THREE.CylinderGeometry(0.96, 0.96, 0.26, 26, 1, true),
            darkSteelMat
        );
        sleeve.position.y = dir * 0.96;
        // Inner vacuum-sealed AR-coated fused-silica window disk (keeps ambient air out of UHV!)
        const windowBezel = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.045, 6, 24), stainlessMat);
        windowBezel.rotation.x = Math.PI / 2;
        windowBezel.position.y = recessY;
        const windowPane = new THREE.Mesh(new THREE.CircleGeometry(0.90, 24), glassViewportMat);
        windowPane.rotation.x = Math.PI / 2;
        windowPane.position.y = recessY;
        windowPane.userData.noRaycast = true;
        vg.add(sleeve, windowBezel, windowPane);
        return vg;
    }
    chamberGroup.add(buildReentrantViewport(true), buildReentrantViewport(false));

    // 4 Aligned Machined Stainless Pedestals seated SQUARELY beneath the solid octagonal baseplate down to breadboard!
    // Radius = hypot(1.56, 1.32) = 2.04 < octApothem (2.356), outside bottom CF collar (1.18) -> 100% flush seating!
    [[-1.56, -1.32], [1.56, -1.32], [-1.56, 1.32], [1.56, 1.32]].forEach(([px, pz]) => {
        const postH = 1.44; // -1.11 down to -2.55
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, postH, 10), stainlessMat);
        post.position.set(px, -1.11 - postH / 2, pz);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.10, 12), anodizedMat);
        foot.position.set(px, floorLocalY + 0.05, pz);
        chamberGroup.add(post, foot);
    });
    chamberRoot.add(chamberGroup);

    regLocal({
        id: "uhv-chamber",
        name: "Kimball Physics Octagonal UHV Chamber & Re-Entrant CF Viewports",
        stage: "Ultra-High Vacuum (<10⁻¹¹ Torr · 316L Stainless)",
        realWorldLook: "Machined 316L stainless octagonal vacuum pancake (MCF600-SphOct-F2C8) with 6-bolt 2.75\" CF side viewports and Top/Bottom 6.0\" CF re-entrant AR fused-silica viewports separating ambient optics from UHV.",
        physics: "Maintains <10⁻¹¹ Torr background pressure so ion-gas collisions occur less than once per hour, while recessed re-entrant fused-silica windows bring the NA ≈ 0.6 objective close to the ions without breaking vacuum.",
        focusOffset: [2.4, 1.6, 5.2]
    }, chamberGroup, [-2.10, 0.96, -1.85]);

    // --- PART 2: 4-Way CF UHV Pumping Cross (Ion Getter Pump, SAES NEG, Angle Valve & Ion Gauge) ---
    // Mounted on the 135° Rear-Right CF port & rising visibly ABOVE the foreground right-hand QCCD stage!
    const pumpGroup = new THREE.Group();
    const pAng = (135 * Math.PI) / 180;
    const pDirX = Math.sin(pAng); // +0.707
    const pDirZ = Math.cos(pAng); // -0.707
    const crossR = 3.05;
    const cxP = pDirX * crossR;   // +2.157
    const czP = pDirZ * crossR;   // -2.157
    const cyP = 0.06;

    // Connecting CF spool from 135° chamber wall (r = 2.36) to 4-way cross center (r = 3.05)
    const neckLen = crossR - octApothem;
    const pumpNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, neckLen + 0.12, 14), stainlessMat);
    pumpNeck.position.set(pDirX * (octApothem + neckLen * 0.5), cyP, pDirZ * (octApothem + neckLen * 0.5));
    pumpNeck.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(pDirX, 0, pDirZ));
    pumpGroup.add(pumpNeck);

    // Machined 4-way CF stainless steel vacuum cross body
    const crossHub = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 12), stainlessMat);
    crossHub.position.set(cxP, cyP, czP);
    const crossVert = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.88, 14), stainlessMat);
    crossVert.position.set(cxP, cyP + 0.08, czP);
    const crossHoriz = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.96, 14), stainlessMat);
    crossHoriz.rotation.z = Math.PI / 2;
    crossHoriz.position.set(cxP + 0.22, cyP, czP);
    pumpGroup.add(crossHub, crossVert, crossHoriz);

    // 1) Sputter Ion Getter Pump seated vertically atop the 4-way cross (100% visible above chamber shoulder!)
    const igpGroup = new THREE.Group();
    igpGroup.position.set(cxP, cyP + 0.98, czP);
    igpGroup.rotation.y = -0.35;
    const igpFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.10, 16), stainlessMat);
    igpFlange.position.y = -0.52;
    const igpBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.96, 0.72), gunmetalMat);
    const igpMagL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.72, 0.82), blueMagnetMat);
    igpMagL.position.x = 0.42;
    const igpMagR = igpMagL.clone();
    igpMagR.position.x = -0.42;
    // Top 5 kV SHV ceramic HV feedthrough + red HV coax boot
    const shvIns = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.22, 10), ceramicAluminaMat);
    shvIns.position.set(0.14, 0.58, 0);
    const shvCap = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.12, 8), darkSteelMat);
    shvCap.position.set(0.14, 0.72, 0);
    igpGroup.add(igpFlange, igpBody, igpMagL, igpMagR, shvIns, shvCap);
    pumpGroup.add(igpGroup);

    // 2) SAES Non-Evaporable Getter (NEG) Cartridge Pump on outer 135° port
    const negGroup = new THREE.Group();
    negGroup.position.set(pDirX * (crossR + 0.64), cyP, pDirZ * (crossR + 0.64));
    negGroup.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(pDirX, 0, pDirZ));
    const negFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.09, 14), stainlessMat);
    negFlange.position.y = -0.22;
    const negCan = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.56, 14), silverMetalMat);
    negCan.position.y = 0.08;
    const negBase = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.14, 10), ceramicAluminaMat);
    negBase.position.y = 0.40;
    negGroup.add(negFlange, negCan, negBase);
    pumpGroup.add(negGroup);

    // 3) All-Metal Bakeable UHV Angle Valve w/ Handwheel on +X port of cross
    const valveX = cxP + 0.76;
    const valveFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.30, 0.09, 14), stainlessMat);
    valveFlange.rotation.z = Math.PI / 2;
    valveFlange.position.set(cxP + 0.56, cyP, czP);
    const valveBody = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.38, 12), stainlessMat);
    valveBody.rotation.z = Math.PI / 2;
    valveBody.position.set(valveX, cyP, czP);
    const valveStem = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 8), darkSteelMat);
    valveStem.rotation.z = Math.PI / 2;
    valveStem.position.set(valveX + 0.28, cyP, czP);
    const handWheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 8, 16), copperMat);
    handWheel.rotation.y = Math.PI / 2;
    handWheel.position.set(valveX + 0.42, cyP, czP);
    pumpGroup.add(valveFlange, valveBody, valveStem, handWheel);

    // 4) Bayard-Alpert UHV Ion Gauge bolted solidly via stainless CF tube + 90° elbow on rear -Z port
    const gaugeZ = czP - 0.50;
    const gaugeNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.52, 12), stainlessMat);
    gaugeNeck.rotation.x = Math.PI / 2;
    gaugeNeck.position.set(cxP, cyP, czP - 0.25);
    const gaugeElbow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), stainlessMat);
    gaugeElbow.position.set(cxP, cyP, gaugeZ);
    const gaugeStem = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.22, 12), stainlessMat);
    gaugeStem.position.set(cxP, cyP + 0.10, gaugeZ);
    const gaugeCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.07, 12), stainlessMat);
    gaugeCap.position.set(cxP, cyP + 0.22, gaugeZ);
    const gaugeGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.44, 12), glassViewportMat);
    gaugeGlass.position.set(cxP, cyP + 0.46, gaugeZ);
    const gaugeFil = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.28, 8), brightCopperMat);
    gaugeFil.position.set(cxP, cyP + 0.44, gaugeZ);
    pumpGroup.add(gaugeNeck, gaugeElbow, gaugeStem, gaugeCap, gaugeGlass, gaugeFil);

    // Rigid stainless floor support stanchion grounding the 4-way cross squarely to the breadboard!
    const crossPostH = (cyP - 0.36) - floorLocalY;
    const crossPost = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, crossPostH, 10), stainlessMat);
    crossPost.position.set(cxP, floorLocalY + crossPostH * 0.5, czP);
    const crossFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.10, 12), anodizedMat);
    crossFoot.position.set(cxP, floorLocalY + 0.05, czP);
    pumpGroup.add(crossPost, crossFoot);
    chamberRoot.add(pumpGroup);

    regLocal({
        id: "pumping-station",
        name: "4-Way UHV Pumping Cross (Ion Getter, NEG, Valve & Gauge)",
        stage: "Continuous <10⁻¹¹ Torr Pumping Manifold (135° Port)",
        realWorldLook: "Stainless 4-way CF cross bolted onto the 135° port hosting a dark Sputter Ion Getter Pump clamped with blue permanent magnets, a silver SAES NEG cartridge, an all-metal bakeable UHV angle valve (handwheel), and a glass Bayard-Alpert ion gauge.",
        physics: "Combines a 5 kV Penning-discharge titanium ion pump (pumping noble gases & N₂) with a passive SAES NEG cartridge (high H₂ pumping speed) after a 200 °C bake-out sealed off by the all-metal valve.",
        focusOffset: [2.4, 1.0, 4.0]
    }, pumpGroup, [cxP + 0.12, cyP + 1.38, czP + 0.15]);

    // --- PART 3: Copper λ/4 Helical RF Resonator & 270° HV RF Feedthrough ---
    // Bolted directly onto the 270° (-X) 2.75" CF port with cutaway showing top-shorted λ/4 copper helix,
    // SMA RF input + internal inductive coupling loop, capacitive pickup tap & internal copper HV bus rods!
    const helixGroup = new THREE.Group();
    const resX = -2.90;
    const resY = 0.46;

    // 270° CF Vacuum HV Feedthrough spool & white alumina HV ceramic insulator passing through solid CF blank
    const rfSpool = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.44, 14), stainlessMat);
    rfSpool.rotation.z = Math.PI / 2;
    rfSpool.position.set(-2.58, 0, 0);
    const rfInsulator = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.26, 12), ceramicAluminaMat);
    rfInsulator.rotation.z = Math.PI / 2;
    rfInsulator.position.set(-2.48, 0, 0);
    // Central HV copper feedthrough pin carrying open-end RF voltage straight from helix bottom into UHV chamber
    const rfCenterPin = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.62, 10), brightCopperMat);
    rfCenterPin.rotation.z = Math.PI / 2;
    rfCenterPin.position.set(-2.62, 0, 0);
    helixGroup.add(rfSpool, rfInsulator, rfCenterPin);

    // Cutaway cylindrical copper outer RF shield can (open front window revealing internal copper helix!)
    const canH = 1.44;
    const canR = 0.44;
    const shieldWall = new THREE.Mesh(
        new THREE.CylinderGeometry(canR, canR, canH, 24, 1, true, 0.55, Math.PI * 2 - 1.55),
        copperMat
    );
    shieldWall.position.set(resX, resY, 0);
    const shieldTop = new THREE.Mesh(new THREE.CylinderGeometry(canR + 0.04, canR + 0.04, 0.09, 20), brassMat);
    shieldTop.position.set(resX, resY + canH * 0.5 + 0.04, 0);
    const shieldBot = new THREE.Mesh(new THREE.CylinderGeometry(canR + 0.04, canR + 0.04, 0.09, 20), brassMat);
    shieldBot.position.set(resX, resY - canH * 0.5 - 0.04, 0);
    const tuneScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 8), silverMetalMat);
    tuneScrew.position.set(resX, resY + canH * 0.5 + 0.18, 0);
    helixGroup.add(shieldWall, shieldTop, shieldBot, tuneScrew);

    // Internal wound copper λ/4 helical coil:
    //   Top end (t=0) shorts cleanly into top end-cap; bottom HV open end (t=1) curves straight into rfCenterPin!
    const helixPts = [new THREE.Vector3(resX, resY + canH * 0.5, 0)];
    const turns = 6.0;
    for (let i = 0; i <= 72; i++) {
        const t = i / 72;
        const a = t * turns * Math.PI * 2;
        const rCoil = 0.24;
        helixPts.push(new THREE.Vector3(
            resX + Math.cos(a) * rCoil,
            resY + 0.62 - t * 1.00,
            Math.sin(a) * rCoil
        ));
    }
    helixPts.push(new THREE.Vector3(resX + 0.06, 0.0, 0.06));
    helixPts.push(new THREE.Vector3(resX, 0.0, 0.0));
    const helixCoil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(helixPts), 84, 0.034, 7, false),
        brightCopperMat
    );
    helixGroup.add(helixCoil);

    // Visible internal copper inductive coupling loop connected to SMA RF input near top shorted end
    const coupLoopPts = [
        new THREE.Vector3(resX - canR, resY + 0.36, 0.02),
        new THREE.Vector3(resX - 0.28, resY + 0.42, 0.18),
        new THREE.Vector3(resX - 0.26, resY + 0.58, 0.04),
        new THREE.Vector3(resX - canR, resY + 0.60, 0.0)
    ];
    helixGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coupLoopPts), 16, 0.018, 6, false),
        goldMat
    ));

    // SMA RF Input Coax anchored cleanly down to a grounded breadboard RF bulkhead clamp (zero floating cable!)
    const smaIn = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.18, 8), goldMat);
    smaIn.rotation.z = Math.PI / 2;
    smaIn.position.set(resX - canR - 0.09, resY + 0.36, 0.02);
    const rfClampX = resX - canR - 0.22;
    const rfClampZ = 0.24;
    const smaCoax = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
            new THREE.Vector3(resX - canR - 0.17, resY + 0.36, 0.02),
            new THREE.Vector3(resX - canR - 0.32, resY - 0.18, 0.14),
            new THREE.Vector3(resX - canR - 0.28, -1.25, 0.22),
            new THREE.Vector3(rfClampX, floorLocalY + 0.09, rfClampZ)
        ]), 22, 0.022, 6, false),
        darkSteelMat
    );
    const rfBulkhead = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.12, 0.20), anodizedMat);
    rfBulkhead.position.set(rfClampX, floorLocalY + 0.06, rfClampZ);
    const smaTap = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.16, 8), goldMat);
    smaTap.rotation.z = Math.PI / 2;
    smaTap.position.set(resX - canR - 0.08, resY - 0.28, 0.14);
    helixGroup.add(smaIn, smaCoax, rfBulkhead, smaTap);

    // Grounded support post underneath resonator down to breadboard
    const resPostH = (resY - canH * 0.5 - 0.08) - floorLocalY;
    const resPost = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, resPostH, 10), stainlessMat);
    resPost.position.set(resX, floorLocalY + resPostH * 0.5, 0);
    const resFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.10, 12), anodizedMat);
    resFoot.position.set(resX, floorLocalY + 0.05, 0);
    helixGroup.add(resPost, resFoot);

    // Internal Copper HV RF Bus Rods running from 270° HV pin straight to external -X RF blade lugs (x = -1.91)!
    // RF blades sit at φ = +30° (y=+0.42, z=+0.727) and φ = +210° (y=-0.42, z=-0.727) — zero ceramic piercing!
    [[0.42, 0.727], [-0.42, -0.727]].forEach(([by, bz]) => {
        const busCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(-2.34, 0, 0),
            new THREE.Vector3(-2.14, by * 0.58, bz * 0.58),
            new THREE.Vector3(-1.91, by, bz)
        ]);
        helixGroup.add(new THREE.Mesh(new THREE.TubeGeometry(busCurve, 14, 0.025, 6, false), brightCopperMat));
    });
    chamberRoot.add(helixGroup);

    regLocal({
        id: "rf-resonator",
        name: "Copper λ/4 Helical RF Resonator & HV Feedthrough",
        stage: "25–40 MHz High-Voltage Quadrupole RF Drive (270° Port)",
        realWorldLook: "Cutaway copper cylinder bolted directly onto the left 270° HV CF feedthrough revealing the top-shorted wound copper λ/4 helix, inductive SMA input loop, capacitive pickup tap, and twin internal HV bus rods feeding both diagonal RF blades.",
        physics: "High-Q (200–400) quarter-wave helical step-up transformer turns ~2–5 W of 25–40 MHz RF into 300–1,000 V peak-to-peak across the RF blades while bandpass-filtering RF amplitude/phase noise that causes motional heating.",
        focusOffset: [-1.1, 0.9, 3.8]
    }, helixGroup, [resX, resY + 0.72, 0.32]);

    // --- PART 4: ¹⁷¹Yb Atomic Effusion Oven + Collimating Skimmer (Properly Aimed INWARD at Origin!) ---
    // Mounted flush against the inside face of the solid 315° (-X,+Z) CF feedthrough blank!
    const ovenWrapper = new THREE.Group();
    const ang315 = (315 * Math.PI) / 180;
    const dir315X = Math.sin(ang315); // -0.707
    const dir315Z = Math.cos(ang315); // +0.707

    const ovenAnchor = new THREE.Vector3(dir315X * 2.26, -0.26, dir315Z * 2.26); // flush to inner 315° CF blank
    const ovenGroup = new THREE.Group();
    ovenGroup.position.copy(ovenAnchor);
    ovenGroup.lookAt(0, 0, 0); // +Z axis points STRICTLY INWARD toward the trapped ion crystal at (0,0,0)!

    const ovenFlangeMount = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.20, 0.12, 14), stainlessMat);
    ovenFlangeMount.rotation.x = Math.PI / 2;
    ovenFlangeMount.position.z = 0.04;
    const ovenCrucible = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.10, 0.60, 12), stainlessMat);
    ovenCrucible.rotation.x = Math.PI / 2;
    ovenCrucible.position.z = 0.36;
    // Wound copper resistive heater coils around crucible
    [0.20, 0.33, 0.46].forEach(hz => {
        const coil = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.020, 6, 14), brightCopperMat);
        coil.position.z = hz;
        ovenGroup.add(coil);
    });
    // Conical collimating skimmer rigidly held by twin horizontal stainless tie-rods from flange mount (zero floating post!)
    const skimmerZ = 0.84;
    const skimmerPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.165, 0.14, 14, 1, true), darkSteelMat);
    skimmerPlate.rotation.x = Math.PI / 2;
    skimmerPlate.position.z = skimmerZ;
    [-0.145, 0.145].forEach(rx => {
        const tieRod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, skimmerZ - 0.04, 6), stainlessMat);
        tieRod.rotation.x = Math.PI / 2;
        tieRod.position.set(rx, 0, (skimmerZ + 0.04) * 0.5);
        ovenGroup.add(tieRod);
    });
    // Faint collimated neutral ¹⁷¹Yb atomic vapor beam aimed straight into the trap loading zone
    const atomPlumeMat = cadMat(0xfde68a, { transparent: true, opacity: 0.20, depthWrite: false, side: THREE.DoubleSide });
    const atomPlume = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.105, 1.32, 10, 1, true), atomPlumeMat);
    atomPlume.rotation.x = Math.PI / 2;
    atomPlume.position.z = skimmerZ + 0.72;
    atomPlume.userData.noRaycast = true;

    ovenGroup.add(ovenFlangeMount, ovenCrucible, skimmerPlate, atomPlume);
    ovenWrapper.add(ovenGroup);
    chamberRoot.add(ovenWrapper);

    regLocal({
        id: "yb-oven",
        name: "¹⁷¹Yb Atomic Effusion Oven & Collimating Skimmer",
        stage: "Inward-Aimed Neutral Atom Source (315° Feedthrough)",
        realWorldLook: "Resistively heated stainless crucible with wound heater coils and a conical collimating skimmer held by twin tie-rods on the inner 315° CF flange, aimed cleanly inward through the trap center.",
        physics: "Heats isotopically enriched ¹⁷¹Yb to ~400 °C to emit a narrow collimated neutral beam (skimmed to avoid coating blades with patch-potential Yb); 399 nm + 369.5 nm two-step photoionization strips one electron at the RF null.",
        focusOffset: [1.9, 0.6, 2.9]
    }, ovenWrapper, [ovenAnchor.x + 0.44, ovenAnchor.y + 0.20, ovenAnchor.z - 0.30]);

    // --- PART 5: 60°/30° Asymmetric Gold-on-Alumina RF Paul Blades & Grounded Grabber-Groove Clamps ---
    // ALL 4 blades are laser-machined Al₂O₃ electroplated in uniform low-patch-potential GOLD,
    // mounted at ±30° from horizontal Z (120° vertical NA cone, 60° horizontal laser slot, ω_y ≠ ω_z!)
    // Sharp bevel tips point STRICTLY INWARD toward (0, 0, 0)!
    const rfBladesGroup = new THREE.Group();
    const bladeLen = 3.56;
    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(-0.20, -0.062);
    bladeShape.lineTo(0.10, -0.062);
    bladeShape.lineTo(0.24, 0.0);    // sharp knife-edge tip!
    bladeShape.lineTo(0.10, 0.062);
    bladeShape.lineTo(-0.20, 0.062);
    bladeShape.closePath();

    const rfBladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: bladeLen, bevelEnabled: false });
    rfBladeGeo.translate(0, 0, -bladeLen / 2);
    rfBladeGeo.rotateY(Math.PI / 2); // Length along X; sharp tip sits at local z = -0.24!

    const deg30 = Math.PI / 6;
    const bladeAngles = [deg30, Math.PI - deg30, Math.PI + deg30, Math.PI * 2 - deg30]; // +30°, 150°, 210°, 330°
    const bladeDist = 0.84;

    // Continuous Gold-Plated Alumina RF Blades at diagonal pair (+30° Front-Upper & +210° Rear-Lower)
    [bladeAngles[0], bladeAngles[2]].forEach(ang => {
        const blade = new THREE.Mesh(rfBladeGeo, goldMat);
        blade.position.set(0, Math.sin(ang) * bladeDist, Math.cos(ang) * bladeDist);
        blade.rotation.x = -ang; // Verified: maps local -Z tip strictly INWARD toward (0, 0, 0)!
        // External copper HV lug protruding cleanly from the -X outer face of the left ceramic clamp (x = -1.91)
        const tab = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.09, 0.13), brightCopperMat);
        tab.position.set(-1.90, Math.sin(ang) * bladeDist, Math.cos(ang) * bladeDist);
        tab.rotation.x = -ang;
        rfBladesGroup.add(blade, tab);
    });

    // Grounded White Alumina Ceramic Grabber-Groove End Clamps (x = ±1.80) bolted straight to lower baseplate!
    [-1.80, 1.80].forEach(xm => {
        // Rectangular slotted ceramic clamp frame holding all 4 blade backs rigidly (zero clipping with filter boards!)
        const clampBack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.24, 0.18), ceramicAluminaMat);
        clampBack.position.set(xm, 0, -0.94);
        const clampFront = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.24, 0.18), ceramicAluminaMat);
        clampFront.position.set(xm, 0, 0.94);
        const clampBot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.15, 2.06), ceramicAluminaMat);
        clampBot.position.set(xm, -0.58, 0);
        const clampTop = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 2.06), ceramicAluminaMat);
        clampTop.position.set(xm, 0.58, 0);

        // Machined stainless Grabber-Groove L-brackets anchoring end clamps cleanly onto lower baseplate (y = -0.96)!
        [-0.78, 0.78].forEach(bz => {
            const bracket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.36, 0.22), darkSteelMat);
            bracket.position.set(xm, -0.80, bz);
            rfBladesGroup.add(bracket);
        });
        rfBladesGroup.add(clampBack, clampFront, clampBot, clampTop);
    });
    chamberRoot.add(rfBladesGroup);

    regLocal({
        id: "rf-blades",
        name: "60°/30° Asymmetric Gold-on-Alumina RF Paul Blades",
        stage: "Radial Quadrupole Confinement (ω_y ≠ ω_z · 120° Vertical Cone)",
        realWorldLook: "Two diagonally opposed continuous gold-plated alumina knife-edge blades aimed inward at ±30° from horizontal, locked into white Al₂O₃ end clamps bolted down to the chamber baseplate.",
        physics: "Asymmetric 60°/30° geometry breaks radial frequency degeneracy (ω_y ≠ ω_z) to prevent dark radial axes while opening a wide 120° vertical cone (NA ≈ 0.6) for fluorescence imaging and a 60° horizontal slot for cooling lasers.",
        focusOffset: [1.8, 1.1, 3.6]
    }, rfBladesGroup, [-0.95, 0.44, 0.80]);

    // --- PART 6: 5-Segment Gold-on-Alumina DC Blades, In-Vacuum RF Filter Cap Boards & D-Sub RC PCB ---
    // Replaces contradictory endcap needles: outer DC segments (±2) provide axial confinement ω_z directly!
    const dcElectrodesGroup = new THREE.Group();
    const segLen = 0.50;
    const segPitch = 0.66;
    const segBladeGeo = new THREE.ExtrudeGeometry(bladeShape, { depth: segLen, bevelEnabled: false });
    segBladeGeo.translate(0, 0, -segLen / 2);
    segBladeGeo.rotateY(Math.PI / 2);

    [bladeAngles[1], bladeAngles[3]].forEach(ang => {
        const sY = Math.sin(ang);
        const sZ = Math.cos(ang);
        // Continuous white insulating Al₂O₃ alumina substrate spine backing the 5 isolated gold DC segments
        const carrier = new THREE.Mesh(new THREE.BoxGeometry(bladeLen, 0.10, 0.18), ceramicAluminaMat);
        carrier.position.set(0, sY * (bladeDist + 0.14), sZ * (bladeDist + 0.14));
        carrier.rotation.x = -ang;
        dcElectrodesGroup.add(carrier);

        // 5 electrically isolated gold-plated DC segments with crisp 0.16-unit white alumina laser-cut gaps!
        for (let seg = -2; seg <= 2; seg++) {
            const goldSeg = new THREE.Mesh(segBladeGeo, goldMat);
            goldSeg.position.set(seg * segPitch, sY * bladeDist, sZ * bladeDist);
            goldSeg.rotation.x = -ang; // Sharp knife-edge points strictly INWARD!
            dcElectrodesGroup.add(goldSeg);
        }

        // In-Vacuum Alumina RF-Grounding Filter Capacitor Board mounted strictly BETWEEN end clamps (x ∈ [-1.58, +1.58])!
        const capBoard = new THREE.Mesh(new THREE.BoxGeometry(3.16, 0.046, 0.20), ceramicAluminaMat);
        capBoard.position.set(0, sY * (bladeDist + 0.29), sZ * (bladeDist + 0.29));
        capBoard.rotation.x = -ang;
        dcElectrodesGroup.add(capBoard);

        // 5 UHV SMD 1 nF RF-shunt chip capacitors (tan ceramic body + silver end caps!) aligned to the 5 DC segments
        for (let seg = -2; seg <= 2; seg++) {
            const cx = seg * segPitch;
            const cr = bladeDist + 0.33;
            const smdBody = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.052, 0.078), smdBodyMat);
            smdBody.position.set(cx, sY * cr, sZ * cr);
            smdBody.rotation.x = -ang;
            const smdCapL = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.056, 0.082), silverMetalMat);
            smdCapL.position.set(cx - 0.062, sY * cr, sZ * cr);
            smdCapL.rotation.x = -ang;
            const smdCapR = smdCapL.clone();
            smdCapR.position.x = cx + 0.062;
            dcElectrodesGroup.add(smdBody, smdCapL, smdCapR);
        }
    });

    // Orange Kapton In-Vacuum DC Ribbon Harness routing cleanly around clamp corner to 315° D-Sub pin header (clear of oven!)
    const kaptonCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.42, -0.58, 1.02),
        new THREE.Vector3(-1.72, -0.72, 1.26),
        new THREE.Vector3(-1.82, -0.44, 1.48),
        new THREE.Vector3(dir315X * 2.26, 0.04, dir315Z * 2.26)
    ]);
    dcElectrodesGroup.add(new THREE.Mesh(new THREE.TubeGeometry(kaptonCurve, 16, 0.030, 6, false), kaptonMat));

    // External Air-Side 25-Pin D-Sub Vacuum Feedthrough + Green RC Low-Pass Filter PCB bolted onto solid 315° CF Blank!
    const dsubGroup = new THREE.Group();
    dsubGroup.position.set(dir315X * (octApothem + 0.14), 0.08, dir315Z * (octApothem + 0.14));
    dsubGroup.rotation.y = ang315;
    const dsubShell = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.16), silverMetalMat);
    const rcPcb = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.56, 0.06), pcbGreenMat);
    rcPcb.position.set(0, -0.02, 0.13);
    for (let i = -2; i <= 2; i++) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.05), brassMat);
        cap.position.set(i * 0.14, 0.08, 0.17);
        const res = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.04), darkSteelMat);
        res.position.set(i * 0.14, -0.10, 0.17);
        dsubGroup.add(cap, res);
    }
    dsubGroup.add(dsubShell, rcPcb);
    dcElectrodesGroup.add(dsubGroup);
    chamberRoot.add(dcElectrodesGroup);

    regLocal({
        id: "qccd-dc",
        name: "5-Segment DC Blades, In-Vacuum Cap Filters & D-Sub PCB",
        stage: "Axial Confinement (ω_z/2π = 0.32 MHz) & Micromotion Trim",
        realWorldLook: "Two diagonally opposed 5-segment gold-on-white-alumina DC blades flanked by in-vacuum SMD RF-grounding capacitor boards, orange Kapton wiring, and an external 25-pin D-sub RC low-pass filter PCB on the 315° port.",
        physics: "Outer DC segments cap the crystal longitudinally (no separate endcap needles needed!) while in-vacuum 1 nF capacitors shunt 25–40 MHz RF pickup straight to ground before it causes micromotion heating.",
        focusOffset: [-0.6, 0.85, 3.6]
    }, dcElectrodesGroup, [0.22, -0.56, 0.96]);

    // --- PART 7: Coaxial ±Y Helmholtz Quantization Field Coils (~5 G B₀ ∥ ŷ) ---
    // Open U-channel dark anodized bobbins with EXPOSED bright wound copper turns so windings read immediately!
    const helmholtzGroup = new THREE.Group();
    const coilR = 1.46;
    const flangeRingShape = new THREE.Shape();
    flangeRingShape.absarc(0, 0, coilR + 0.13, 0, Math.PI * 2, false);
    const flangeHole = new THREE.Path();
    flangeHole.absarc(0, 0, coilR - 0.12, 0, Math.PI * 2, true);
    flangeRingShape.holes.push(flangeHole);
    const coilFlangeGeo = new THREE.ExtrudeGeometry(flangeRingShape, { depth: 0.026, bevelEnabled: false, curveSegments: 32 });
    coilFlangeGeo.rotateX(Math.PI / 2);

    [1.22, -1.26].forEach(cy => {
        // Upper & lower dark anodized U-channel retaining rims + inner bobbin core
        const rimTop = new THREE.Mesh(coilFlangeGeo, gunmetalMat);
        rimTop.position.y = cy + 0.095;
        const rimBot = new THREE.Mesh(coilFlangeGeo, gunmetalMat);
        rimBot.position.y = cy - 0.069;
        const innerCore = new THREE.Mesh(new THREE.CylinderGeometry(coilR - 0.10, coilR - 0.10, 0.16, 32, 1, true), anodizedMat);
        innerCore.position.y = cy;
        helmholtzGroup.add(rimTop, rimBot, innerCore);

        // Exposed multi-layer enameled bright copper coil windings clearly visible between bobbin flanges!
        [-0.044, 0.0, 0.044].forEach(dy => {
            const turn = new THREE.Mesh(new THREE.TorusGeometry(coilR + 0.025, 0.032, 10, 36), brightCopperMat);
            turn.rotation.x = Math.PI / 2;
            turn.position.y = cy + dy;
            helmholtzGroup.add(turn);
        });
        [-0.024, 0.024].forEach(dy => {
            const outerTurn = new THREE.Mesh(new THREE.TorusGeometry(coilR + 0.072, 0.028, 10, 36), copperMat);
            outerTurn.rotation.x = Math.PI / 2;
            outerTurn.position.y = cy + dy;
            helmholtzGroup.add(outerTurn);
        });

        // Machined standoffs anchoring each coil bobbin squarely onto the upper/lower CF flange
        const sign = cy > 0 ? 1 : -1;
        [0, 1, 2, 3].forEach(k => {
            const a = k * (Math.PI / 2) + Math.PI / 4;
            if (sign > 0 && Math.cos(a) > 0.3 && Math.sin(a) > -0.2) return; // keep front-right cutaway clean
            const stud = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 8), darkSteelMat);
            stud.position.set(Math.sin(a) * (coilR - 0.04), cy - sign * 0.11, Math.cos(a) * (coilR - 0.04));
            helmholtzGroup.add(stud);
        });
    });
    chamberRoot.add(helmholtzGroup);

    regLocal({
        id: "helmholtz-coils",
        name: "Coaxial ±Y Helmholtz Quantization Coils (~5 G B₀)",
        stage: "Zeeman Splitting & Raman Selection-Rule Axis (B̂₀ = ŷ)",
        realWorldLook: "Twin wound-copper circular coils in gunmetal anodized bobbins mounted coaxially around the top (+Y) and bottom (−Y) 6.0\" CF flanges.",
        physics: "Generates a stable ~5 G vertical magnetic field (B₀ ∥ ŷ) that breaks m_F Zeeman degeneracy to isolate the field-insensitive ¹⁷¹Yb⁺ clock qubit and maximizes counter-propagating lin⊥lin Raman coupling |P| = |(ε₂* × ε₁)·B̂₀| = 1.",
        focusOffset: [2.2, 1.4, 4.2]
    }, helmholtzGroup, [1.45, 1.24, 0.25]);

    // --- PART 8: High-NA Objective, Semrock 355/369.5 Dichroic, EMCCD, 32-ch PMT & 32-ch AOM ---
    // Mounted on a rigid Twin-Post Rear Gantry Bridge straddling the 180° microwave horn cleanly!
    const objGroup = new THREE.Group();

    // 1) Multi-element High-NA (0.60) Microscope Objective seated above Top +Y Re-Entrant Viewport (glass y = +0.84)
    const objFrontBezel = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.036, 8, 22), goldMat);
    objFrontBezel.rotation.x = Math.PI / 2;
    objFrontBezel.position.set(0, 0.96, 0);
    const objFrontLens = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.05, 20), glassViewportMat);
    objFrontLens.position.set(0, 0.95, 0);
    const objBarrelLower = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.45, 0.44, 20), gunmetalMat);
    objBarrelLower.position.set(0, 1.18, 0);
    const objKnurlRing = new THREE.Mesh(new THREE.CylinderGeometry(0.585, 0.585, 0.11, 24), silverMetalMat);
    objKnurlRing.position.set(0, 1.42, 0);
    const objBarrelUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.54, 0.20, 18), gunmetalMat);
    objBarrelUpper.position.set(0, 1.56, 0);
    objGroup.add(objFrontBezel, objFrontLens, objBarrelLower, objKnurlRing, objBarrelUpper);

    // 2) Semrock LP02-355RU-25 Dichroic Beam-Splitter Cube (separates upward 369.5 nm imaging from downward 355 nm AOM rays!)
    const cubeY = 1.94;
    const cubeFrameBack = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.56, 0.08), gunmetalMat);
    cubeFrameBack.position.set(0, cubeY, -0.29);
    const cubeFrameLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.56, 0.62), gunmetalMat);
    cubeFrameLeft.position.set(-0.29, cubeY, 0);
    const cubeTopCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.66), darkSteelMat);
    cubeTopCap.position.set(0, cubeY + 0.28, 0);
    const cubeBotCap = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.08, 0.66), darkSteelMat);
    cubeBotCap.position.set(0, cubeY - 0.28, 0);
    // Visible angled 45° iridescent dichroic glass plate inside open front-right inspection face!
    const dichroicPlate = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.03, 0.46), dichroicGlassMat);
    dichroicPlate.position.set(0, cubeY, 0);
    dichroicPlate.rotation.z = Math.PI / 4;
    objGroup.add(cubeFrameBack, cubeFrameLeft, cubeTopCap, cubeBotCap, dichroicPlate);

    // 3) Side-Mounted 32-Channel L3Harris AOM Individual-Addressing Module (+X side of Dichroic Cube)
    const aomCoupler = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.36, 12), darkSteelMat);
    aomCoupler.rotation.z = Math.PI / 2;
    aomCoupler.position.set(0.46, cubeY, 0);
    const aomBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.44), gunmetalMat);
    aomBody.position.set(0.92, cubeY, 0);
    const aomCap = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.06, 0.46), brassMat);
    aomCap.position.set(0.92, cubeY + 0.21, 0);
    const aomRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), kaptonMat);
    aomRibbon.position.set(1.26, cubeY, 0);
    objGroup.add(aomCoupler, aomBody, aomCap, aomRibbon);

    // 4) Detailed Cooled EMCCD Camera (top) + Side-Coupled 32-Ch PMT Array (-X side) — High Contrast in Dark Lab!
    const upperSplitter = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.34, 0.44), darkSteelMat);
    upperSplitter.position.set(0, 2.42, 0);
    const pmtNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.24, 10), silverMetalMat);
    pmtNeck.rotation.z = Math.PI / 2;
    pmtNeck.position.set(-0.34, 2.42, 0);
    const pmtBody = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.36), gunmetalMat);
    pmtBody.position.set(-0.68, 2.42, 0);
    const pmtStripe = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.06, 0.38), cyanAccentMat);
    pmtStripe.position.set(-0.68, 2.54, 0);

    const emccdNeck = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.16, 16), silverMetalMat);
    emccdNeck.position.set(0, 2.66, 0);
    const emccdBody = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.56, 0.72), gunmetalMat);
    emccdBody.position.set(0, 3.00, 0);
    const emccdRing = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.055, 0.74), cyanAccentMat);
    emccdRing.position.set(0, 2.78, 0);
    // Silver machined cooling fins on EMCCD sides so it never looks like a flat black silhouette in Dark Lab!
    [-0.14, -0.02, 0.10, 0.22].forEach(fy => {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.028, 0.62), silverMetalMat);
        fin.position.set(0, 2.98 + fy, 0);
        objGroup.add(fin);
    });
    objGroup.add(upperSplitter, pmtNeck, pmtBody, pmtStripe, emccdNeck, emccdBody, emccdRing);

    // 5) Rigid Twin-Post Rear Gantry Bridge (straddles 180° microwave horn cleanly at x = ±1.18, z = -3.15!)
    [-1.18, 1.18].forEach(gx => {
        const postH = 4.92; // -2.55 up to +2.37
        const gPost = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, postH, 10), stainlessMat);
        gPost.position.set(gx, floorLocalY + postH * 0.5, -3.15);
        const gFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.10, 12), anodizedMat);
        gFoot.position.set(gx, floorLocalY + 0.05, -3.15);
        objGroup.add(gPost, gFoot);
    });
    const gantryCross = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.18, 0.22), gunmetalMat);
    gantryCross.position.set(0, 2.34, -3.15);
    const gantryArm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 2.96), gunmetalMat);
    gantryArm.position.set(0, 2.34, -1.68);
    objGroup.add(gantryCross, gantryArm);
    chamberRoot.add(objGroup);

    regLocal({
        id: "imaging-stack",
        name: "High-NA Objective, 355/369.5 Dichroic, EMCCD, PMT & 32-ch AOM",
        stage: "State Readout (369.5 nm) & Individual 355 nm Addressing",
        realWorldLook: "High-NA (0.60) microscope barrel seated above the top re-entrant viewport, a Semrock LP02-355RU-25 dichroic cube combining a side 32-ch L3Harris AOM with upward 369.5 nm imaging into a finned EMCCD camera + 32-ch PMT array on a twin-post bridge.",
        physics: "Collects state-dependent 369.5 nm fluorescence (|1⟩ bright vs |0⟩ dark, >99.9% SPAM fidelity) while sharing the diffraction-limited objective aperture to focus individual 355 nm Raman beams onto target ions.",
        focusOffset: [2.2, 0.8, 4.4]
    }, objGroup, [0.58, 2.98, 0.42]);

    // --- PART 9: 12.64 GHz WR-75 Microwave Horn, 45° Steering Optics, Beam Dump & Bottom Raman Telescope ---
    const opticsGroup = new THREE.Group();

    // 1) 12.6428 GHz Flared Brass WR-75 Microwave Horn behind open 180° AR Quartz Viewport!
    // Exact geometry transform order (rotateY -> rotateX -> scale): mouth aims DEAD-STRAIGHT along +Z with
    // broad waveguide wall horizontal (width > height) => H-field B_μw ∥ ŷ ∥ B₀ (Δm_F = 0 clock transition!)
    const hornGroup = new THREE.Group();
    hornGroup.position.set(0, 0.0, -3.02);
    const wgRect = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.22, 0.36), brassMat);
    wgRect.position.z = -0.26;
    const hornFlareGeo = new THREE.CylinderGeometry(0.32, 0.135, 0.56, 4, 1, true);
    hornFlareGeo.rotateY(Math.PI / 4);
    hornFlareGeo.rotateX(Math.PI / 2);
    hornFlareGeo.scale(1.42, 0.78, 1.0);
    const hornFlare = new THREE.Mesh(hornFlareGeo, brassDoubleMat);
    hornFlare.position.z = 0.20;
    const hornThroat = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.16), anodizedMat);
    hornThroat.position.z = -0.07;
    const hornSma = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.16, 8), goldMat);
    hornSma.position.set(0, 0.18, -0.34);
    const hornPostH = -0.10 - floorLocalY;
    const hornPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.10, hornPostH, 10), stainlessMat);
    hornPost.position.set(0, floorLocalY + hornPostH * 0.5, -0.26);
    const hornFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.10, 12), anodizedMat);
    hornFoot.position.set(0, floorLocalY + 0.05, -0.26);
    hornGroup.add(wgRect, hornFlare, hornThroat, hornSma, hornPost, hornFoot);
    opticsGroup.add(hornGroup);

    // 2) Oblique 45° ↔ 225° Optical Delivery: Fiber Launcher -> Exact Law-of-Reflection 45° Mirror -> Beam Dump!
    // Fiber launcher offset to front-left of mirror so BOTH optics & incoming beam segment are 100% unobstructed!
    const fiberPt = new THREE.Vector3(1.52, -0.22, 2.96);
    const mirrorPt = new THREE.Vector3(2.14, -0.22, 2.14);
    const dumpPt = new THREE.Vector3(-2.36, 0.23, -2.36);

    // Fiber-coupler launch pedestal (+ violet SMF patch cable anchored cleanly into a breadboard bulkhead!)
    {
        const postH = fiberPt.y - floorLocalY;
        const fPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.095, postH, 10), stainlessMat);
        fPost.position.set(fiberPt.x, floorLocalY + postH * 0.5, fiberPt.z);
        const fFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.10, 12), anodizedMat);
        fFoot.position.set(fiberPt.x, floorLocalY + 0.05, fiberPt.z);

        const fHead = new THREE.Group();
        fHead.position.copy(fiberPt);
        fHead.lookAt(mirrorPt); // +Z aims DEAD-STRAIGHT at the 45° steering mirror center!
        const fCollimator = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.115, 0.40, 12), gunmetalMat);
        fCollimator.rotation.x = Math.PI / 2;
        const fFerrule = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.16, 8), goldMat);
        fFerrule.rotation.x = Math.PI / 2;
        fFerrule.position.z = -0.26;
        fHead.add(fCollimator, fFerrule);

        const dInDir = mirrorPt.clone().sub(fiberPt).normalize();
        const ferruleTip = fiberPt.clone().addScaledVector(dInDir, -0.34);
        const fClampX = fiberPt.x - 0.34;
        const fClampZ = fiberPt.z - 0.52;
        const fCable = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
                ferruleTip,
                new THREE.Vector3(ferruleTip.x - 0.20, ferruleTip.y - 0.34, ferruleTip.z + 0.04),
                new THREE.Vector3(fClampX - 0.04, -1.45, fClampZ + 0.12),
                new THREE.Vector3(fClampX, floorLocalY + 0.08, fClampZ)
            ]), 18, 0.021, 6, false),
            kaptonMat
        );
        const fBulkhead = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.10, 0.18), anodizedMat);
        fBulkhead.position.set(fClampX, floorLocalY + 0.05, fClampZ);
        opticsGroup.add(fPost, fFoot, fHead, fCable, fBulkhead);
    }

    // 45° Kinematic Steering Mirror oriented by EXACT Law of Reflection: n̂ = normalize(d_out - d_in)!
    {
        const dIn = mirrorPt.clone().sub(fiberPt).normalize();
        const dOut = dumpPt.clone().sub(mirrorPt).normalize();
        const mirrorNormal = dOut.clone().sub(dIn).normalize();

        const postH = mirrorPt.y - floorLocalY;
        const mPost = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, postH, 10), stainlessMat);
        mPost.position.set(mirrorPt.x, floorLocalY + postH * 0.5, mirrorPt.z);
        const mFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.10, 12), anodizedMat);
        mFoot.position.set(mirrorPt.x, floorLocalY + 0.05, mirrorPt.z);

        const mHead = new THREE.Group();
        mHead.position.copy(mirrorPt);
        mHead.lookAt(mirrorPt.clone().add(mirrorNormal)); // +Z faces exact optical bisector normal!
        const mBack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.15), gunmetalMat);
        mBack.position.z = -0.085;
        const mMirror = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.04, 16), silverMetalMat);
        mMirror.rotation.x = Math.PI / 2;
        mMirror.position.z = 0.01;
        const mThumbA = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.18, 6), brassMat);
        mThumbA.rotation.x = Math.PI / 2;
        mThumbA.position.set(0.13, 0.13, -0.17);
        const mThumbB = mThumbA.clone();
        mThumbB.position.set(-0.13, -0.13, -0.17);
        mHead.add(mBack, mMirror, mThumbA, mThumbB);
        opticsGroup.add(mPost, mFoot, mHead);
    }

    // Black Anodized Finned Optical Beam Dump outside 225° AR Quartz Viewport (terminates cooling beam cleanly!)
    {
        const postH = dumpPt.y - floorLocalY;
        const dPost = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.10, postH, 10), stainlessMat);
        dPost.position.set(dumpPt.x, floorLocalY + postH * 0.5, dumpPt.z);
        const dFoot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.10, 12), anodizedMat);
        dFoot.position.set(dumpPt.x, floorLocalY + 0.05, dumpPt.z);

        const dHead = new THREE.Group();
        dHead.position.copy(dumpPt);
        dHead.lookAt(0, 0, 0);
        const dCan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.36, 12), anodizedMat);
        dCan.rotation.x = Math.PI / 2;
        dCan.position.z = -0.16;
        const dAperture = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.04, 12), darkSteelMat);
        dAperture.rotation.x = Math.PI / 2;
        dAperture.position.z = 0.02;
        dHead.add(dCan, dAperture);
        opticsGroup.add(dPost, dFoot, dHead);
    }

    // 3) Bottom (-Y) Global 355 nm Cylindrical Beam-Shaping Telescope & Periscope seated flush on breadboard
    const botOptics = new THREE.Group();
    const botBox = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 0.68), gunmetalMat);
    botBox.position.set(0, floorLocalY + 0.22, 0);
    const cylLensCollar = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.24, 0.36), darkSteelMat);
    cylLensCollar.position.set(0, floorLocalY + 0.56, 0);
    const cylLensGlass = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.06, 0.24), glassViewportMat);
    cylLensGlass.position.set(0, floorLocalY + 0.70, 0);
    const botFiber = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.24, 10), goldMat);
    botFiber.rotation.z = Math.PI / 2;
    botFiber.position.set(0.82, floorLocalY + 0.22, 0);
    botOptics.add(botBox, cylLensCollar, cylLensGlass, botFiber);
    opticsGroup.add(botOptics);
    chamberRoot.add(opticsGroup);

    const pin9FrontWorld = new THREE.Vector3(chamberX + mirrorPt.x + 0.08, chamberY + mirrorPt.y + 0.38, mirrorPt.z + 0.06);
    const pin9RearWorld = new THREE.Vector3(chamberX + 0.0, chamberY + 0.38, -3.02);

    regLocal({
        id: "microwave-horn",
        name: "12.64 GHz WR-75 Microwave Horn & 45° Optical Steering",
        stage: "Global Clock Rotations & Law-of-Reflection Beam Delivery",
        realWorldLook: "Flared brass WR-75 microwave horn behind the rear 180° quartz viewport (broad wall horizontal so $B_{\\mu\\mathrm{w}} \\parallel \\hat{y}$), front-right fiber launcher → 45° kinematic mirror → 225° finned beam dump, plus bottom global 355 nm cylindrical telescope.",
        physics: "Microwave horn drives high-fidelity (>99.99%) global single-qubit clock rotations (12.6428 GHz); 45° steering mirror reflects oblique cooling light cleanly through both quartz viewports into a beam dump with nonzero k on all 3 axes.",
        focusTarget: [chamberX + 0.0, chamberY + 0.02, -2.75],
        focusOffset: [-2.0, 1.30, -3.35]
    }, opticsGroup, [mirrorPt.x + 0.08, mirrorPt.y + 0.38, mirrorPt.z + 0.06]);

    // --- PART 10: Oblique 369.5/935.2 nm Cooling & Counter-Propagating ±Y 355 nm Raman Beams ---
    const lasersGroup = new THREE.Group();

    // Segment 1: Fiber Launcher -> 45° Kinematic Mirror
    const coolingMat = createVolumetricLaserMaterial(0xa855f7, 0.48, 7.5);
    const feedVec = mirrorPt.clone().sub(fiberPt);
    const coolingFeedBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.048, 0.048, feedVec.length(), 10, 1, true),
        coolingMat
    );
    coolingFeedBeam.position.copy(fiberPt).addScaledVector(feedVec, 0.5);
    coolingFeedBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), feedVec.clone().normalize());

    // Segment 2: 45° Steering Mirror -> 45° AR Viewport -> Ion Crystal -> 225° AR Viewport -> Optical Beam Dump
    // Mark visual beam noRaycast so it NEVER hijacks direct clicks on the ¹⁷¹Yb⁺ ion crystal; expose outer segments for #10 picking!
    const coolVec = dumpPt.clone().sub(mirrorPt);
    const coolDir = coolVec.clone().normalize();
    const coolLen = coolVec.length();
    const coolingMainBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.056, 0.056, coolLen, 12, 1, true),
        coolingMat
    );
    coolingMainBeam.position.copy(mirrorPt).addScaledVector(coolVec, 0.5);
    coolingMainBeam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), coolDir);
    coolingMainBeam.userData.noRaycast = true;

    const beamPickMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });
    [[0.02, 0.36], [0.64, 0.98]].forEach(([t0, t1]) => {
        const segLen = coolLen * (t1 - t0);
        const segPick = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, segLen, 8), beamPickMat);
        segPick.position.copy(mirrorPt).addScaledVector(coolVec, (t0 + t1) * 0.5);
        segPick.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), coolDir);
        lasersGroup.add(segPick);
    });
    lasersGroup.add(coolingFeedBeam, coolingMainBeam);

    // Individual-Addressing 355 nm Raman Cones (-Y): dynamically anchored strictly INSIDE the top objective lens!
    const ramanMatA = createVolumetricLaserMaterial(0x38bdf8, 0.0, 12.0);
    const ramanMatB = createVolumetricLaserMaterial(0x38bdf8, 0.0, 12.0);
    // Unit-height tapered cone (y ∈ [-0.5, +0.5], wider at +0.5 lens end, focused to tight waist at -0.5 ion end!)
    const unitRamanConeGeo = new THREE.CylinderGeometry(0.095, 0.028, 1.0, 12, 1, true);
    const ramanBeamA = new THREE.Mesh(unitRamanConeGeo, ramanMatA);
    const ramanBeamB = new THREE.Mesh(unitRamanConeGeo, ramanMatB);
    ramanBeamA.userData.noRaycast = true;
    ramanBeamB.userData.noRaycast = true;
    ramanBeamA.visible = false;
    ramanBeamB.visible = false;

    // Counter-Propagating Global 355 nm Elliptical Sheet (+Y from Bottom Cylindrical Telescope strictly INSIDE Bottom Viewport!)
    const ramanGlobalMat = createVolumetricLaserMaterial(0x60a5fa, 0.0, 10.0);
    const globalH = 2.24; // bottom lens y = -1.85 up through r=0.90 viewport glass (y=-0.84) & ion chain to y=+0.39
    const ramanGlobalBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.112, 0.068, globalH, 14, 1, true),
        ramanGlobalMat
    );
    ramanGlobalBeam.position.set(0, -1.85 + globalH * 0.5, 0);
    ramanGlobalBeam.scale.set(7.9, 1.0, 0.72); // Strictly inside r=0.90 viewport window (half-width 0.69 at y=-0.84, 0.82 at y=0)!
    ramanGlobalBeam.userData.noRaycast = true;
    ramanGlobalBeam.visible = false;

    lasersGroup.add(ramanBeamA, ramanBeamB, ramanGlobalBeam);
    chamberRoot.add(lasersGroup);

    regLocal({
        id: "ion-lasers",
        name: "369.5/935.2 nm Oblique Cooling & ±Y 355 nm Raman Beams",
        stage: "3D Doppler/EOM Cooling & Counter-Propagating Δk = −2kŷ MS Gate",
        realWorldLook: "Violet cooling/repump beam (369.5 nm w/ 14.7 & 2.1 GHz EOMs + 935.2 nm w/ 3.07 GHz EOM + 399/760 nm) passes strictly through the 45°/225° viewports; during gates, individual 355 nm cones focus from inside the top objective against the upward global 355 nm elliptical sheet.",
        physics: "Counter-propagating ±Y 355 nm beams maximize momentum kick Δk = 4π/λ purely along Y (η_180° ≈ 0.159 on ω_r/2π = 1.47 MHz), driving spin-dependent radial forces cleanly through the 120° inter-blade aperture.",
        focusOffset: [2.0, 1.0, 3.8]
    }, lasersGroup, [0.82, -0.08, 0.82]);

    // --- PART 11: Exact James (1998) ¹⁷¹Yb⁺ Coulomb Crystal & Unoccluded MS Phase-Space Loop ---
    const ionGroup = new THREE.Group();
    chamberRoot.add(ionGroup);
    let ions = [];
    let partRegistered = false;

    function rebuildIonChain() {
        while (ionGroup.children.length > 0) {
            const c = ionGroup.children[0];
            c.traverse(child => {
                if (child.geometry) child.geometry.dispose();
                if (child.material) child.material.dispose();
            });
            ionGroup.remove(c);
        }
        ions = [];

        state.crystal = solveIonCrystal(state.ionCount);
        const { n, u } = state.crystal;
        const maxU = Math.max(1.0, Math.abs(u[n - 1]));
        // Keep all N=3..9 ions cleanly inside the unobstructed front cutaway window (strictly clear of 45° viewport rim!)
        const worldScale = Math.min(0.54, 1.12 / maxU);

        for (let i = 0; i < n; i++) {
            const xEq = u[i] * worldScale;
            const p = createGlowingParticle(state.isLight ? 0x0284c7 : 0x38bdf8, 0.078, 0.54);
            if (state.isLight) {
                p.spriteMat.blending = THREE.NormalBlending;
                p.spriteMat.opacity = 0.88;
                p.coreMat.color.setHex(0x0ea5e9);
            }
            p.group.position.set(xEq, 0, 0);
            p.core.userData.partId = "ion-crystal";
            // Effortless direct <canvas> raycast pick target (r = 0.17 sphere, strictly larger than cooling beam radius 0.056!)
            const pickOrb = new THREE.Mesh(
                new THREE.SphereGeometry(0.17, 8, 6),
                new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
            );
            pickOrb.userData.partId = "ion-crystal";
            p.group.add(pickOrb);
            ionGroup.add(p.group);
            ions.push({ ...p, pickOrb, xEq, idx: i });
        }

        // Continuous invisible crystal pick envelope so clicking between adjacent ions (e.g., center of even-N chains)
        // reliably hits #11 instead of falling through to the oblique cooling beam behind/through the origin!
        if (ions.length >= 2) {
            const xMin = ions[0].xEq;
            const xMax = ions[ions.length - 1].xEq;
            const spanLen = Math.max(0.30, xMax - xMin);
            const pickSpan = new THREE.Mesh(
                new THREE.CylinderGeometry(0.15, 0.15, spanLen, 10),
                new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false })
            );
            pickSpan.rotation.z = Math.PI / 2;
            pickSpan.position.set((xMin + xMax) * 0.5, 0, 0);
            pickSpan.userData.partId = "ion-crystal";
            ionGroup.add(pickSpan);
        }

        if (partRegistered && anatomy?.updatePartObject) {
            anatomy.updatePartObject("ion-crystal", ionGroup);
        }
    }
    rebuildIonChain();

    // Unoccluded Sørensen–Mølmer Phase-Space Loop (Re α, Im α) floating cleanly in upper cutaway aperture!
    const msLoopGroup = new THREE.Group();
    msLoopGroup.position.set(0, 0.72, 1.18);
    chamberRoot.add(msLoopGroup);
    const msBackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.0, side: THREE.DoubleSide, depthWrite: false });
    const msBackDisk = new THREE.Mesh(new THREE.CircleGeometry(0.31, 28), msBackMat);
    const msAxisMat = new THREE.LineBasicMaterial({ color: 0x94a3b8, transparent: true, opacity: 0.0 });
    const msAxes = new THREE.LineSegments(
        new THREE.BufferGeometry().setFromPoints([
            new THREE.Vector3(-0.27, 0, 0.01), new THREE.Vector3(0.27, 0, 0.01),
            new THREE.Vector3(0, -0.27, 0.01), new THREE.Vector3(0, 0.27, 0.01)
        ]),
        msAxisMat
    );
    const msRingMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.0 });
    const msRing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.016, 8, 28), msRingMat);
    const msDot = createGlowingParticle(0x34d399, 0.044, 0.28);
    msDot.group.visible = false;
    msLoopGroup.add(msBackDisk, msAxes, msRing, msDot.group);

    // Entangling phonon-bus arc linking target ions iA <-> iB during the MS gate
    const arcCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.55, 0, 0),
        new THREE.Vector3(0, 0.44, 0),
        new THREE.Vector3(0.55, 0, 0)
    );
    const arcMat = createVolumetricLaserMaterial(0x34d399, 0.0, 9.0);
    const arcMesh = new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 22, 0.028, 6, false), arcMat);
    arcMesh.userData.noRaycast = true;
    arcMesh.visible = false;
    chamberRoot.add(arcMesh);

    regLocal({
        id: "ion-crystal",
        name: "¹⁷¹Yb⁺ Coulomb Crystal & Exact Radial/Axial Modes",
        stage: "12.64 GHz Hyperfine Clock Qubits (ω_z/2π = 0.32 MHz)",
        realWorldLook: "Bright blue-violet chain spaced tighter at the center (~4.3 µm for N=6) and wider at the ends; raising N toward 9 visibly softens the radial zig-zag mode toward buckling.",
        physics: "Solves first-principles James (1998) axial Hessian A_mn and radial Hessian B_mn (α = ω_r/ω_z = 4.6, l_0 = 5.86 µm, η_180° = 0.159, $\\bar{n}_D = 6.66$) plus exact Sørensen–Mølmer thermal Bell fidelity.",
        focusOffset: [0.0, 0.9, 3.4]
    }, ionGroup, [0.0, -0.34, 0.32]);
    partRegistered = true;

    // =========================================================================
    // PART 12: SIDE-BY-SIDE MICRO-ZOOM PLANAR QCCD SURFACE-ELECTRODE TRAP
    //          ON CUTOUT BOWTIE CPGA (Dead-Level Symmetric Pure X-Pitch!)
    // =========================================================================
    const Q = QCCD_SURFACE_TRAP_LAYOUT;
    const qccdGroup = new THREE.Group();
    qccdGroup.position.set(3.02, -1.06, 0.30);
    qccdGroup.rotation.set(0.45, 0, 0); // Pure X-pitch, zero yaw/roll => dead-level symmetric!
    root.add(qccdGroup);
    qccdGroup.updateMatrixWorld(true);

    // Dashed zoom-comparison callout curve arching cleanly ABOVE the 45° mirror mount to the planar QCCD inset
    const qccdLeftAnchor = qccdGroup.localToWorld(new THREE.Vector3(-1.74, 0.08, -0.92));
    const zoomCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(chamberX + 1.50, chamberY + 0.46, 0.48),
        new THREE.Vector3(chamberX + 2.34, chamberY + 0.44, 0.22),
        qccdLeftAnchor
    );
    const zoomLineGeo = new THREE.BufferGeometry().setFromPoints(zoomCurve.getPoints(20));
    const zoomLine = new THREE.Line(
        zoomLineGeo,
        new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.14, gapSize: 0.09, transparent: true, opacity: 0.80 })
    );
    zoomLine.computeLineDistances();
    root.add(zoomLine);

    // Gold-plated OFHC copper carrier flange + Bowtie perimeter rim with ±X optical laser-clearance cutouts!
    const cpgaBase = new THREE.Mesh(new THREE.BoxGeometry(Q.cpgaW + 0.22, 0.13, Q.cpgaD + 0.22), goldMat);
    const cpgaRimBack = new THREE.Mesh(new THREE.BoxGeometry(Q.cpgaW + 0.22, 0.056, 0.11), brassMat);
    cpgaRimBack.position.set(0, 0.092, -(Q.cpgaD + 0.11) * 0.5);
    const cpgaRimFront = cpgaRimBack.clone();
    cpgaRimFront.position.z = (Q.cpgaD + 0.11) * 0.5;
    qccdGroup.add(cpgaBase, cpgaRimBack, cpgaRimFront);
    // Split ±X side rims leaving a real Bowtie laser-clearance slot (z ∈ [-0.30, +0.30]) along trap axis!
    const sideShoulderLen = (Q.cpgaD - 0.60) * 0.5;
    [-1, 1].forEach(sx => {
        [-1, 1].forEach(sz => {
            const shoulder = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.056, sideShoulderLen), brassMat);
            shoulder.position.set(sx * (Q.cpgaW + 0.11) * 0.5, 0.092, sz * (0.30 + sideShoulderLen * 0.5));
            qccdGroup.add(shoulder);
        });
    });

    // Dark Slate Alumina Cutout Bowtie CPGA Ceramic Carrier (with integrated Si trench RF-filter capacitors!)
    const cpgaTopMat = cadMat(0xffffff, { map: getBowtieCpgaTexture(), shininess: 26, specular: 0x334155 });
    const cpgaSideMat = cadMat(0x1f2634, { shininess: 22 });
    const cpgaBody = new THREE.Mesh(
        new THREE.BoxGeometry(Q.cpgaW, 0.068, Q.cpgaD),
        [cpgaSideMat, cpgaSideMat, cpgaTopMat, cpgaSideMat, cpgaSideMat, cpgaSideMat]
    );
    cpgaBody.position.y = 0.098;
    qccdGroup.add(cpgaBody);

    // Recessed Gold-on-Quartz Planar QCCD Surface-Electrode Trap Die (low-glare metallic gold from ALL angles!)
    const dieTopMat = cadMat(0xffffff, { map: getQccdSurfaceTrapTexture(), shininess: 24, specular: 0x7a6520 });
    const dieSideMat = cadMat(0x0f172a, { shininess: 36 });
    const qccdDie = new THREE.Mesh(
        new THREE.BoxGeometry(Q.dieW, 0.056, Q.dieD),
        [dieSideMat, dieSideMat, dieTopMat, dieSideMat, dieSideMat, dieSideMat]
    );
    qccdDie.position.y = 0.108;
    qccdGroup.add(qccdDie);

    // 4 Corner M2 Stainless Hex-Socket Hold-Down Screws
    [[-1.46, -0.98], [1.46, -0.98], [-1.46, 0.98], [1.46, 0.98]].forEach(([sx, sz]) => {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.052, 12), stainlessMat);
        screw.position.set(sx, 0.148, sz);
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.014, 6), anodizedMat);
        hex.position.set(sx, 0.172, sz);
        qccdGroup.add(screw, hex);
    });

    // Gold Wirebonds bridging QCCD Die DC & RF bond pads cleanly onto CPGA bond fingers!
    function addGoldBond(x0, z0, x1, z1) {
        const arc = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(x0, 0.138, z0),
            new THREE.Vector3((x0 + x1) * 0.5, 0.186, (z0 + z1) * 0.5),
            new THREE.Vector3(x1, 0.134, z1)
        );
        qccdGroup.add(new THREE.Mesh(new THREE.TubeGeometry(arc, 7, 0.008, 4, false), goldMat));
    }
    Q.bondXs.forEach(bx => {
        addGoldBond(bx, -0.66, bx, -0.86);
        addGoldBond(bx, 0.66, bx, 0.86);
    });
    [-Q.rfRailZ, Q.rfRailZ].forEach(rz => {
        addGoldBond(-1.05, rz, -1.24, rz);
        addGoldBond(1.05, rz, 1.24, rz);
    });

    // 2 Miniature Shuttling Ions hovering ~80 µm (scaled) above the Planar QCCD Gate Zone!
    const miniIonA = createGlowingParticle(0x38bdf8, 0.044, 0.26);
    const miniIonB = createGlowingParticle(0x38bdf8, 0.044, 0.26);
    miniIonA.group.position.set(0.42, 0.26, 0);
    miniIonB.group.position.set(0.68, 0.26, 0);
    qccdGroup.add(miniIonA.group, miniIonB.group);

    // Subtle compact floating tag cleanly ABOVE the back CPGA rim & Si trench caps (auto-hidden from behind/below!)
    const qccdBadge = makeLabel3D("Scaled QCCD Surface Trap", "Gold-on-Quartz · Bowtie CPGA");
    qccdBadge.position.set(0, 0.28, -1.44);
    qccdGroup.add(qccdBadge);

    qccdGroup.updateMatrixWorld(true);
    const pin12World = qccdGroup.localToWorld(new THREE.Vector3(0.0, 0.20, 0.80));
    reg({
        id: "surface-qccd",
        name: "Micro-Zoom Planar QCCD Surface-Electrode Trap (Bowtie CPGA)",
        stage: "Production Microchip Architecture (Quantinuum / IonQ)",
        realWorldLook: "Gold-on-quartz planar microchip trap wirebonded inside a dark ceramic Bowtie CPGA carrier with twin parallel RF rails, central backside atomic loading slot, open-channel X-junction, segmented DC shuttling zones, bowtie laser-clearance slots, and integrated silicon trench RF-filter capacitors.",
        physics: "Production QCCD processors (Quantinuum H2/Helios, Sandia HOA-2, IonQ) lithograph the 3D Paul trap onto a 2D wafer—levitating ions ~50–100 µm above the surface and shuttling pairs through junctions for all-to-all connectivity.",
        focusOffset: [0.0, 2.35, 3.35]
    }, qccdGroup, [pin12World.x, pin12World.y, pin12World.z]);

    // Reusable vectors for exact per-frame aiming of individual Raman cones & badge front-hemisphere auto-hide
    const _vTop = new THREE.Vector3();
    const _vBot = new THREE.Vector3();
    const _vDir = new THREE.Vector3();
    const _vUp = new THREE.Vector3(0, 1, 0);
    const _camToStage = new THREE.Vector3();
    const _stageFrontNormal = new THREE.Vector3(0, Math.cos(0.45), Math.sin(0.45));

    function aimRamanCone(mesh, ionX, ionY) {
        // Strictly originates INSIDE top objective front lens aperture (y = +0.95, |x| ≤ 0.28)
        const lensX = Math.max(-0.28, Math.min(0.28, ionX * 0.34));
        _vTop.set(lensX, 0.95, 0);
        _vBot.set(ionX, ionY, 0);
        _vDir.subVectors(_vTop, _vBot);
        const len = Math.max(0.2, _vDir.length());
        mesh.position.copy(_vBot).addScaledVector(_vDir, 0.5);
        mesh.scale.set(1, len, 1);
        mesh.quaternion.setFromUnitVectors(_vUp, _vDir.normalize());
    }

    function applySceneTheme(theme) {
        state.isLight = theme === "light";
        const isL = state.isLight;
        applyLaserTheme(coolingMat, isL, 0xb469ff, 0x7c3aed);
        applyLaserTheme(ramanMatA, isL, 0x38bdf8, 0x0284c7);
        applyLaserTheme(ramanMatB, isL, 0x38bdf8, 0x0284c7);
        applyLaserTheme(ramanGlobalMat, isL, 0x60a5fa, 0x2563eb);
        applyLaserTheme(arcMat, isL, 0x34d399, 0x059669);

        atomPlumeMat.color.setHex(isL ? 0xd97706 : 0xfde68a);
        atomPlumeMat.opacity = isL ? 0.26 : 0.20;
        zoomLine.material.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        zoomLine.material.opacity = isL ? 0.85 : 0.80;

        // High-contrast dark slate backing disc in both themes so emerald MS phase-space ring stands out over gold RF blade!
        msRingMat.color.setHex(0x34d399);
        msBackMat.color.setHex(0x0f172a);
        msAxisMat.color.setHex(0x94a3b8);

        [miniIonA, miniIonB, ...ions].forEach(p => {
            if (!p?.spriteMat) return;
            p.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
            p.spriteMat.opacity = isL ? 0.88 : 0.92;
            p.spriteMat.needsUpdate = true;
            if (p.coreMat) p.coreMat.color.setHex(isL ? 0x0ea5e9 : 0xffffff);
        });
        miniIonA.spriteMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        miniIonB.spriteMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);

        msDot.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
        msDot.spriteMat.opacity = 0.92;
        msDot.spriteMat.color.setHex(0x34d399);
        msDot.spriteMat.needsUpdate = true;
        msDot.coreMat.color.setHex(0xffffff);
    }

    return {
        setTheme(theme) {
            applySceneTheme(theme);
        },
        setParam(id, val) {
            state[id] = val;
            if (id === "ionCount") rebuildIonChain();
            state.lastMS = evaluateMolmerSorensen(state.gateProgress, state.phononAmp, state.ionCount);
        },
        triggerGate() {
            state.gateProgress = 0.001;
        },
        getTelemetry() {
            const radialZZ = state.crystal.radialModes[0]?.freqRatio ?? 3.5;
            const ms = state.lastMS;
            const phiPi = ms.phiRad / Math.PI;
            return [
                {
                    label: "Radial Zig-Zag",
                    value: `${radialZZ.toFixed(2)} ω_z`,
                    warn: radialZZ < 2.4
                },
                {
                    label: "Pitch / Mode n̄",
                    value: `${state.crystal.minSpacingUm.toFixed(1)} µm · n̄=${ms.nBar.toFixed(1)}`,
                    warn: ms.nBar > 3.5
                },
                {
                    label: state.gateProgress > 0 ? "MS Phase / Fid." : "Proj. MS Fidelity",
                    value: state.gateProgress > 0
                        ? `${phiPi.toFixed(2)}π · ${(ms.bellFidelity * 100).toFixed(1)}%`
                        : `${(ms.projectedFidelity * 100).toFixed(1)}% (Space)`,
                    warn: ms.projectedFidelity < 0.96
                }
            ];
        },
        update(dt, elapsed, camera) {
            coolingMat.uniforms.uTime.value = elapsed;
            ramanMatA.uniforms.uTime.value = elapsed;
            ramanMatB.uniforms.uTime.value = elapsed;
            ramanGlobalMat.uniforms.uTime.value = elapsed;
            arcMat.uniforms.uTime.value = elapsed;

            if (state.gateProgress > 0 && dt > 0) {
                state.gateProgress += dt * 0.45;
                if (state.gateProgress >= 1.0) state.gateProgress = 0;
            }

            const ms = evaluateMolmerSorensen(state.gateProgress, state.phononAmp, state.ionCount);
            state.lastMS = ms;

            const n = ions.length;
            const iA = Math.max(0, Math.floor(n / 2) - 1);
            const iB = Math.min(n - 1, iA + 2);
            const gateEnv = state.gateProgress > 0 ? Math.sin(state.gateProgress * Math.PI) : 0;
            const thermalAmp = (state.phononAmp / 100) * 0.16;
            const radialDriveAmp = gateEnv * 0.12;

            // Exact axial breathing mode (ω_2 = √3 ω_z) AND exact lowest radial zig-zag mode along Y (Δk ∥ ŷ)!
            const breathMode = state.crystal.axialModes[1] || state.crystal.axialModes[0];
            const radialZigzagMode = state.crystal.radialModes[0];
            const omegaZ = 2.6;

            const breathOsc = Math.sin(elapsed * omegaZ * breathMode.freqRatio);
            const zigzagOsc = Math.sin(elapsed * omegaZ * radialZigzagMode.freqRatio);

            const idleIonHex = state.isLight ? 0x0284c7 : 0x38bdf8;
            const gateIonHex = state.isLight ? 0x059669 : 0x34d399;
            const idleCoreHex = state.isLight ? 0x0ea5e9 : 0xffffff;
            const gateCoreHex = state.isLight ? 0x10b981 : 0xffffff;

            ions.forEach((ion, idx) => {
                const axial = breathMode.eigenvector[idx] * breathOsc * thermalAmp * 0.58;
                const transverse = radialZigzagMode.eigenvector[idx] * zigzagOsc * (thermalAmp + radialDriveAmp);
                ion.group.position.x = ion.xEq + axial;
                ion.group.position.y = transverse;

                const isTarget = (idx === iA || idx === iB) && gateEnv > 0.04;
                ion.spriteMat.color.setHex(isTarget ? gateIonHex : idleIonHex);
                ion.coreMat.color.setHex(isTarget ? gateCoreHex : idleCoreHex);
                const haloSize = isTarget
                    ? 0.72 + 0.12 * ms.bellFidelity
                    : 0.50 + 0.04 * Math.sin(elapsed * 3.5 + idx);
                ion.halo.scale.set(haloSize, haloSize, 1);
            });

            // Gentle shuttling oscillation of the 2 ions hovering above the Micro-Zoom QCCD Surface Trap gate zone
            // Maintains realistic Coulomb separation (min gap 0.20 units — ions never overlap!)
            const shuttle = Math.sin(elapsed * 1.4) * 0.14;
            miniIonA.group.position.x = 0.36 + shuttle * 0.7;
            miniIonB.group.position.x = 0.76 - shuttle * 0.7;

            const gateActiveVis = gateEnv > 0.005;
            ramanBeamA.visible = gateActiveVis;
            ramanBeamB.visible = gateActiveVis;
            ramanGlobalBeam.visible = gateActiveVis;
            arcMesh.visible = gateActiveVis;

            if (ions[iA] && ions[iB]) {
                aimRamanCone(ramanBeamA, ions[iA].group.position.x, ions[iA].group.position.y);
                aimRamanCone(ramanBeamB, ions[iB].group.position.x, ions[iB].group.position.y);
                const coneOp = state.isLight ? 0.80 : 0.72;
                ramanMatA.uniforms.uOpacity.value = gateEnv * coneOp;
                ramanMatB.uniforms.uOpacity.value = gateEnv * coneOp;
                ramanGlobalMat.uniforms.uOpacity.value = gateEnv * 0.36;

                const midX = (ions[iA].xEq + ions[iB].xEq) * 0.5;
                const distScale = Math.abs(ions[iB].xEq - ions[iA].xEq) / 1.10;
                arcMesh.position.x = midX;
                arcMesh.scale.set(distScale, 1, 1);
                arcMat.uniforms.uOpacity.value = gateEnv * 0.85;

                // Phase-space loop visually shrinks with Debye–Waller coupling reduction when hot!
                const ringScale = Math.sqrt(ms.dwScale);
                msLoopGroup.visible = gateActiveVis;
                msLoopGroup.position.x = midX;
                msRing.scale.setScalar(ringScale);
                msRingMat.opacity = gateEnv * 0.92;
                msBackMat.opacity = gateEnv * (state.isLight ? 0.78 : 0.58);
                msAxisMat.opacity = gateEnv * 0.48;
                msDot.group.visible = gateActiveVis;
                msDot.group.position.set((ms.alphaRe - 0.5 * ringScale) * 0.52, ms.alphaIm * 0.52, 0.02);
            }

            // Auto-hide QCCD micro-zoom floating badge cleanly from rear 180° & underside views,
            // and anchor Pin #9 directly onto the rear WR-75 horn whenever viewing from behind the chamber!
            if (camera) {
                _camToStage.subVectors(camera.position, qccdGroup.position);
                qccdBadge.visible = _camToStage.dot(_stageFrontNormal) > 0.0 && _camToStage.z > -1.0;

                const pin9Obj = anatomy?.pinObjects?.get("microwave-horn");
                if (pin9Obj) {
                    pin9Obj.position.copy(camera.position.z < -0.5 ? pin9RearWorld : pin9FrontWorld);
                }
            }
        }
    };
}
