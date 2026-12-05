// ============================================================================
// 3D SCENE 1: SUPERCONDUCTING QUANTUM PROCESSOR (12 PRECISION LAB SUBSYSTEMS)
// Mechanically & physically verified Bluefors-class dilution cryostat + planar
// sapphire Xmon / tunable-coupler micro-zoom QPU die:
//   - Stock brushed-Al 50 K stage + gold-plated OFHC Cu 4 K / Still / CP / MXC
//   - Off-center Cryomech PT415/PT420-RM (300 K -> 4 K ONLY w/ braided Cu straps)
//   - Off-center ³He/⁴He dilution spine w/ 300 K Still pump, helical HX & 3
//     sintered-silver discrete step HXs
//   - 4-class coax harnesses (XY/RO-IN CuNi, Z-Flux CuNi->NbTi at 4 K, lossless
//     Readout-OUT NbTi strictly 15 mK->4 K HEMT then CuNi->300 K, TWPA pump)
//   - Exact readout chain: QPU -> Pre-Isolator -> Dir. Coupler + Cryoperm JTWPA
//     -> Dual Post-Isolators -> NbTi -> 4 K LPF -> 4 K LNF HEMT -> CuNi -> 300 K
//   - Close-coupled 3-layer cutaway Cryoperm / Al / Eccosorb shield + side-SMP box
//   - Coplanar Rogers PCB interposer + Nb/Ta ground plane w/ etched sapphire
//     CPWs, 7 edge launch pads, Al wirebonds, unequal λ/4 hangers, grounded
//     silvery Al/AlOₓ dc-SQUIDs, separate capacitive XY & shorted inductive Z
//   - Exact 9-state (2-qutrit) RK4 Motzoi DRAG X_π + 40 ns |11⟩↔|02⟩ CZ solver!
// ============================================================================

import * as THREE from "three";
import {
    cadMat,
    getGoldPlateDiskTexture,
    getAluminumPlateDiskTexture,
    getSuperconductingChipTexture,
    getCryoPcbInterposerTexture,
    getResonatorMeanderPoints,
    SUPERCONDUCTING_CHIP_LAYOUT,
    createQuantumShellMaterial,
    applyQuantumShellTheme,
    createGlowingParticle
} from "../materials.js";
import { makeLabel3D } from "../scene-manager.js";
import {
    TRANSMON_ALPHA_MHZ,
    TRANSMON_CZ_DURATION_NS,
    createTwoQutritState,
    evaluateDragEnvelope,
    observeTwoQutritState,
    stepTwoQutritRK4
} from "../../physics/quantum-solvers.js";

function makeMiniatureBlochSphere(accentHex) {
    const group = new THREE.Group();
    const shellMat = new THREE.MeshBasicMaterial({ color: accentHex, wireframe: true, transparent: true, opacity: 0.28 });
    const shell = new THREE.Mesh(
        new THREE.SphereGeometry(0.24, 14, 10),
        shellMat
    );
    const equatorMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.78 });
    const equator = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.009, 6, 26),
        equatorMat
    );
    equator.rotation.x = Math.PI / 2;
    group.add(shell, equator);

    const vecGroup = new THREE.Group();
    const vecMat = cadMat(accentHex, { emissive: accentHex, emissiveIntensity: 0.48 });
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.19, 8), vecMat);
    shaft.position.y = 0.095;
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.040, 0.082, 8), vecMat);
    tip.position.y = 0.215;
    vecGroup.add(shaft, tip);
    group.add(vecGroup);

    const leakMat = createQuantumShellMaterial(0xf97316, 0.0);
    const leakShell = new THREE.Mesh(new THREE.SphereGeometry(0.31, 14, 12), leakMat);
    leakShell.userData.noRaycast = true;
    leakShell.visible = false;
    group.add(leakShell);

    return { group, vecGroup, shellMat, equatorMat, vecMat, leakMat, leakShell };
}

function buildPolylineRibbon(pts2d, y, width, height, material) {
    const group = new THREE.Group();
    for (let i = 0; i < pts2d.length - 1; i++) {
        const [x0, z0] = pts2d[i];
        const [x1, z1] = pts2d[i + 1];
        const dx = x1 - x0;
        const dz = z1 - z0;
        const len = Math.hypot(dx, dz);
        if (len < 1e-5) continue;
        const seg = new THREE.Mesh(new THREE.BoxGeometry(len + width * 0.45, height, width), material);
        seg.position.set((x0 + x1) * 0.5, y, (z0 + z1) * 0.5);
        seg.rotation.y = -Math.atan2(dz, dx);
        group.add(seg);
    }
    return group;
}

export function buildSuperconductingScene(root, initialParams = {}, anatomy = null) {
    const initPsi = createTwoQutritState();
    const state = {
        driveFreq: initialParams.driveFreq ?? 0,
        pulsePower: initialParams.pulsePower ?? 45,
        gateProgress: 0.0,
        gateRunning: true,
        readoutProgress: 0.0,
        psi: initPsi,
        lastObs: observeTwoQutritState(initPsi),
        peakOmegaMHz: 70.7,
        isLight: false
    };

    const reg = (info, obj, pinPos) => anatomy?.registerPart(info, obj, pinPos);
    const L = SUPERCONDUCTING_CHIP_LAYOUT;

    // =========================================================================
    // HIGH-CONTRAST LIGHT STUDIO & DARK LAB CAD MATERIAL PALETTE
    // =========================================================================
    const solidGoldMat = cadMat(0xeab324, { shininess: 48, specular: 0xfff3c4 });
    const plateTopGoldMat = cadMat(0xffffff, { map: getGoldPlateDiskTexture(), shininess: 42, specular: 0xfff3c4 });
    const plateSideGoldMat = cadMat(0xcf9416, { shininess: 46, specular: 0xffe699 });
    const plateTopAlMat = cadMat(0xffffff, { map: getAluminumPlateDiskTexture(), shininess: 46, specular: 0xf1f5f9 });
    const plateSideAlMat = cadMat(0x9aa8ba, { shininess: 48, specular: 0xe2e8f0 });
    const brassMat = cadMat(0xd9a31e, { shininess: 46, specular: 0xfff0b3 });
    const copperMat = cadMat(0xc86432, { shininess: 45, specular: 0xffd5b8 });
    const sinterSilverMat = cadMat(0xd4dde8, { shininess: 56, specular: 0xffffff });
    const stainlessMat = cadMat(0x94a3b8, { shininess: 52, specular: 0xe2e8f0 });
    const darkSteelMat = cadMat(0x64748b, { shininess: 48, specular: 0xcbd5e1 });
    const g10Mat = cadMat(0x6d8c5a, { shininess: 24, specular: 0xa7c495 });
    const coaxCuNiMat = cadMat(0x8e9fb3, { shininess: 44, specular: 0xe2e8f0 });
    const nbtiFluxMat = cadMat(0x3b82f6, { emissive: 0x1d4ed8, emissiveIntensity: 0.18, shininess: 52, specular: 0xbfdbfe });
    const nbtiReadoutMat = cadMat(0x06b6d4, { emissive: 0x0891b2, emissiveIntensity: 0.24, shininess: 58, specular: 0xcffafe });
    const cryopermMat = cadMat(0x475569, { side: THREE.DoubleSide, shininess: 44, specular: 0x94a3b8 });
    const superAlShieldMat = cadMat(0xcbd5e1, { side: THREE.DoubleSide, shininess: 50, specular: 0xf8fafc });
    const eccosorbMat = cadMat(0x1e293b, { side: THREE.DoubleSide });
    const kaptonMat = cadMat(0xd97706, { shininess: 28, specular: 0xfde68a });
    const teflonMat = cadMat(0xf1f5f9, { shininess: 20 });
    const pcbSideMat = cadMat(0x19322d, { shininess: 24 });
    const sapphireSideMat = cadMat(0x0f172a, { shininess: 40 });
    const alFilmMat = cadMat(0xe2e8f0, { emissive: 0x475569, emissiveIntensity: 0.16, shininess: 65, specular: 0xffffff });
    const nbBaseMat = cadMat(0x5ea2d8, { emissive: 0x0369a1, emissiveIntensity: 0.20, shininess: 54, specular: 0xe0f2fe });

    // =========================================================================
    // LEFT ASSEMBLY: BLUEFORS-PROPORTIONED DILUTION CRYOSTAT (x = -1.72)
    // =========================================================================
    const fridgeX = -1.72;
    const fridgeGroup = new THREE.Group();
    fridgeGroup.position.set(fridgeX, 0, 0);
    root.add(fridgeGroup);

    // Canonical stage geometry (Bluefors nearly-cylindrical hierarchy)
    const stage300 = { label: "300 K", y: 3.25, r: 1.98, h: 0.14 };
    const cryoStages = [
        { key: "50K",   label: "50 K",   y: 2.52, r: 1.80, h: 0.09, isAl: true,  lip: true },
        { key: "4K",    label: "4 K",    y: 1.66, r: 1.60, h: 0.09, isAl: false, lip: true },
        { key: "Still", label: "0.8 K",  y: 0.80, r: 1.44, h: 0.09, isAl: false, lip: true },
        { key: "CP",    label: "100 mK", y: 0.04, r: 1.36, h: 0.08, isAl: false, lip: false },
        { key: "MXC",   label: "15 mK",  y: -0.72, r: 1.42, h: 0.11, isAl: false, lip: true }
    ];
    const [st50, st4, stStill, stCP, stMXC] = cryoStages;
    const mxcTopY = stMXC.y + stMXC.h * 0.5;   // -0.665
    const mxcBotY = stMXC.y - stMXC.h * 0.5;   // -0.775
    const st4TopY = st4.y + st4.h * 0.5;       //  1.705
    const st50TopY = st50.y + st50.h * 0.5;    //  2.565
    const stStillTopY = stStill.y + stStill.h * 0.5; // 0.845

    // Shared coordinates for off-center subsystems & vertical LOS harps
    const ptX = 0.58;
    const ptZ = -0.52;
    const duX = -0.22;
    const duZ = -0.45;
    const hemtX = 0.78;
    const hemtZ = 0.58;
    const roOutTopX = 0.80;
    const roOutTopZ = 0.58;
    const pumpLineX = 1.06;
    const pumpLineZ = -0.14;
    const dcLineX = 1.10;
    const dcLineZ = 0.14;

    // 4 XY Drive & Readout-IN lines (left-front LOS harp)
    const xyRoInSlots = [
        { name: "Q2 XY", x: -1.14, z: 0.22 },
        { name: "Q1 XY", x: -1.07, z: 0.36 },
        { name: "Aux XY", x: -0.98, z: 0.49 },
        { name: "RO IN", x: -0.87, z: 0.60 }
    ];
    // 3 Z Fast-Flux lines (left-rear LOS harp)
    const zFluxSlots = [
        { name: "Q1 Z",      x: -1.14, z: -0.14 },
        { name: "Coupler Z", x: -1.06, z: -0.30 },
        { name: "Q2 Z",      x: -0.96, z: -0.45 }
    ];
    // Shared LOS slot centers & rotation angles (exact alignment between plate cutouts, clamp bars & coax harps!)
    const xyBarAngle = Math.atan2(xyRoInSlots[3].z - xyRoInSlots[0].z, xyRoInSlots[3].x - xyRoInSlots[0].x);
    const xyBarCx = (xyRoInSlots[0].x + xyRoInSlots[3].x) * 0.5;
    const xyBarCz = (xyRoInSlots[0].z + xyRoInSlots[3].z) * 0.5;
    const zBarAngle = Math.atan2(zFluxSlots[2].z - zFluxSlots[0].z, zFluxSlots[2].x - zFluxSlots[0].x);
    const zBarCx = (zFluxSlots[0].x + zFluxSlots[2].x) * 0.5;
    const zBarCz = (zFluxSlots[0].z + zFluxSlots[2].z) * 0.5;

    // =========================================================================
    // PART 1: PULSE-TUBE CRYOCOOLER (Cryomech PT415-RM / PT420-RM) & 300 K FLANGE
    // =========================================================================
    const pulseTubeGroup = new THREE.Group();

    // 300 K Vacuum Flange + stepped lower bolt-circle bezel (strictly below top face — zero Z-fighting!)
    const topFlange = new THREE.Mesh(
        new THREE.CylinderGeometry(stage300.r, stage300.r, stage300.h, 32),
        stainlessMat
    );
    topFlange.position.y = stage300.y;
    const flangeBezel = new THREE.Mesh(
        new THREE.CylinderGeometry(stage300.r + 0.045, stage300.r + 0.045, 0.06, 32),
        darkSteelMat
    );
    flangeBezel.position.y = stage300.y - 0.025;
    pulseTubeGroup.add(topFlange, flangeBezel);

    // Off-center rear-right PT415-RM / PT420-RM above 300 K: ISO flange + bellows + warm manifold + 2 ⁴He hoses
    const ptIsoFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.08, 20), darkSteelMat);
    ptIsoFlange.position.set(ptX, 3.36, ptZ);
    pulseTubeGroup.add(ptIsoFlange);

    // Corrugated vibration-isolation bellows (6 alternating rings)
    for (let b = 0; b < 6; b++) {
        const bellowsRing = new THREE.Mesh(
            new THREE.CylinderGeometry(b % 2 === 0 ? 0.25 : 0.21, b % 2 === 0 ? 0.21 : 0.25, 0.055, 18),
            b % 2 === 0 ? stainlessMat : darkSteelMat
        );
        bellowsRing.position.set(ptX, 3.43 + b * 0.052, ptZ);
        pulseTubeGroup.add(bellowsRing);
    }

    // Warm cryocooler manifold cylinder + top cap (remote rotary valve fed via flex hoses)
    const ptWarmBody = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.25, 0.30, 20), stainlessMat);
    ptWarmBody.position.set(ptX, 3.88, ptZ);
    const ptWarmCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.07, 20), darkSteelMat);
    ptWarmCap.position.set(ptX, 4.06, ptZ);
    pulseTubeGroup.add(ptWarmBody, ptWarmCap);

    // 2 curved braided ⁴He flex hoses arching off-cryostat into a vibration-isolated Remote Rotary Valve (-RM)
    // Positioned cleanly OUTSIDE the 300 K flange rim (r = 2.36 > 2.025) & rear-offset clear of QPU left SMA launcher!
    const valveX = ptX + 1.38;
    const valveZ = ptZ - 0.80;
    const valveY = 4.00;
    const remoteValveBox = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.32), darkSteelMat);
    remoteValveBox.position.set(valveX, valveY, valveZ);
    const valveMotorCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 14), stainlessMat);
    valveMotorCyl.rotation.z = Math.PI / 2;
    valveMotorCyl.position.set(valveX + 0.16, valveY, valveZ);
    // Compact elastomer-damped remote isolation mount plate grounded on a floor-mounted vibration-isolation stanchion
    const valveDamper = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.22), eccosorbMat);
    valveDamper.position.set(valveX, valveY - 0.155, valveZ);
    const valveMountPlate = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.036, 0.36), stainlessMat);
    valveMountPlate.position.set(valveX + 0.03, valveY - 0.195, valveZ);

    // Grounded off-cryostat vibration-isolation stanchion (r = 2.53 > 2.025 flange rim, worldX = +0.32 cleanly clear of QPU SMA +0.62!)
    const rmFloorY = -2.65;
    const rmColX = valveX + 0.08;
    const rmColZ = valveZ - 0.18;
    const rmColTopY = valveY - 0.215;
    const rmColBotY = rmFloorY + 0.055;
    const rmColH = rmColTopY - rmColBotY;
    const rmColumn = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.054, rmColH, 12), darkSteelMat);
    rmColumn.position.set(rmColX, rmColBotY + rmColH * 0.5, rmColZ);
    const rmFootPlate = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.055, 0.38), darkSteelMat);
    rmFootPlate.position.set(rmColX, rmFloorY + 0.0275, rmColZ);
    const rmFootPad = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.020, 0.34), eccosorbMat);
    rmFootPad.position.set(rmColX, rmFloorY + 0.062, rmColZ);
    const rmColCap = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.07, 12), stainlessMat);
    rmColCap.position.set(rmColX, rmColTopY, rmColZ);
    [1.66, -0.72].forEach(ry => {
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.06, 12), stainlessMat);
        collar.position.set(rmColX, ry, rmColZ);
        pulseTubeGroup.add(collar);
    });
    // Horizontal isolation bracket arm + angled gusset brace linking column cleanly beneath valveMountPlate
    const rmArmStart = new THREE.Vector3(rmColX, rmColTopY, rmColZ);
    const rmArmEnd = new THREE.Vector3(valveX + 0.03, rmColTopY, valveZ);
    const rmArmVec = rmArmEnd.clone().sub(rmArmStart);
    const rmArm = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.055, rmArmVec.length() + 0.08), darkSteelMat);
    rmArm.position.copy(rmArmStart).addScaledVector(rmArmVec, 0.5);
    rmArm.rotation.y = Math.atan2(rmArmVec.x, rmArmVec.z);
    const rmGussetStart = new THREE.Vector3(rmColX, rmColTopY - 0.34, rmColZ);
    const rmGussetEnd = new THREE.Vector3(valveX + 0.03, rmColTopY - 0.02, valveZ);
    const rmGussetVec = rmGussetEnd.clone().sub(rmGussetStart);
    const rmGusset = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, rmGussetVec.length(), 8), stainlessMat);
    rmGusset.position.copy(rmGussetStart).addScaledVector(rmGussetVec, 0.5);
    rmGusset.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), rmGussetVec.clone().normalize());

    pulseTubeGroup.add(
        remoteValveBox, valveMotorCyl, valveDamper, valveMountPlate,
        rmColumn, rmFootPlate, rmFootPad, rmColCap, rmArm, rmGusset
    );

    [-0.08, 0.08].forEach((dzOff, idx) => {
        const hoseCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(ptX + 0.18, 3.90 + idx * 0.06, ptZ + dzOff),
            new THREE.Vector3(ptX + 0.62, 4.30 + idx * 0.05, THREE.MathUtils.lerp(ptZ, valveZ, 0.35) + dzOff),
            new THREE.Vector3(ptX + 1.04, 4.26 + idx * 0.03, THREE.MathUtils.lerp(ptZ, valveZ, 0.74) + dzOff),
            new THREE.Vector3(valveX - 0.12, valveY + 0.04 + idx * 0.05, valveZ + dzOff)
        ]);
        const hoseMesh = new THREE.Mesh(
            new THREE.TubeGeometry(hoseCurve, 18, 0.034, 7, false),
            idx === 0 ? stainlessMat : darkSteelMat
        );
        const fitting = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.07, 8), brassMat);
        fitting.rotation.z = Math.PI / 2;
        fitting.position.set(valveX - 0.13, valveY + 0.04 + idx * 0.05, valveZ + dzOff);
        pulseTubeGroup.add(hoseMesh, fitting);
    });

    // Inside Cryostat (300 K -> 4 K ONLY! Never below 4 K!): wider regenerator + slimmer parallel pulse tube
    const ptSpanH = stage300.y - st4TopY - 0.08;
    const ptSpanMidY = (stage300.y + st4TopY + 0.08) * 0.5;
    const ptRegenTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.115, 0.115, ptSpanH, 16),
        stainlessMat
    );
    ptRegenTube.position.set(ptX - 0.09, ptSpanMidY, ptZ);
    const ptPulseTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.062, 0.062, ptSpanH, 12),
        darkSteelMat
    );
    ptPulseTube.position.set(ptX + 0.11, ptSpanMidY, ptZ + 0.03);
    pulseTubeGroup.add(ptRegenTube, ptPulseTube);

    // 50 K 1st-Stage OFHC Cu block + flexible braided copper thermal straps bolted to 50 K Al plate
    const pt50Block = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.14, 0.24), copperMat);
    pt50Block.position.set(ptX, st50TopY + 0.11, ptZ);
    pulseTubeGroup.add(pt50Block);

    // 4 K 2nd-Stage OFHC Cu block + flexible braided copper thermal straps bolted to 4 K gold plate
    const pt4Block = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.24), copperMat);
    pt4Block.position.set(ptX, st4TopY + 0.11, ptZ);
    pulseTubeGroup.add(pt4Block);

    function addBraidedCuStraps(baseX, plateTopY, baseZ, sideDir) {
        [-0.07, 0.07].forEach(zOff => {
            const strapCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(baseX + sideDir * 0.15, plateTopY + 0.11, baseZ + zOff),
                new THREE.Vector3(baseX + sideDir * 0.30, plateTopY + 0.14, baseZ + zOff),
                new THREE.Vector3(baseX + sideDir * 0.42, plateTopY + 0.03, baseZ + zOff)
            ]);
            const strap = new THREE.Mesh(new THREE.TubeGeometry(strapCurve, 10, 0.024, 5, false), copperMat);
            const lug = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.04, 0.08), solidGoldMat);
            lug.position.set(baseX + sideDir * 0.44, plateTopY + 0.02, baseZ + zOff);
            pulseTubeGroup.add(strap, lug);
        });
    }
    addBraidedCuStraps(ptX, st50TopY, ptZ, 1);
    addBraidedCuStraps(ptX, st50TopY, ptZ, -1);
    addBraidedCuStraps(ptX, st4TopY, ptZ, 1);
    addBraidedCuStraps(ptX, st4TopY, ptZ, -1);

    // Aligned 300 K Vacuum Feedthrough Ports directly over real internal harnesses:
    // 1) Left-front XY / Readout-IN LOS multi-coax breakout flange
    const xyBreakout = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.34, 0.10, 16), darkSteelMat);
    xyBreakout.position.set(-1.02, 3.37, 0.42);
    pulseTubeGroup.add(xyBreakout);
    xyRoInSlots.forEach(s => {
        const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 6), brassMat);
        sma.position.set(s.x, 3.45, s.z);
        pulseTubeGroup.add(sma);
    });

    // 2) Left-rear Z Fast-Flux LOS multi-coax breakout flange
    const zBreakout = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.30, 0.10, 16), darkSteelMat);
    zBreakout.position.set(-1.05, 3.37, -0.30);
    pulseTubeGroup.add(zBreakout);
    zFluxSlots.forEach(s => {
        const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.16, 6), brassMat);
        sma.position.set(s.x, 3.45, s.z);
        pulseTubeGroup.add(sma);
    });

    // 3) Front-right Readout-OUT LOS flange + Right-rear TWPA Pump SMA feedthrough
    const roOutFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.10, 12), darkSteelMat);
    roOutFlange.position.set(roOutTopX, 3.37, roOutTopZ);
    const roOutSma = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.16, 6), brassMat);
    roOutSma.position.set(roOutTopX, 3.45, roOutTopZ);
    const pumpSma = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, 0.16, 6), brassMat);
    pumpSma.position.set(pumpLineX, 3.42, pumpLineZ);
    pulseTubeGroup.add(roOutFlange, roOutSma, pumpSma);

    // 4) Rear-left ISO-K63 Still Pumping Port + ³He Condensing Return Port aligned over Dilution Unit
    const isoStillPort = new THREE.Mesh(new THREE.CylinderGeometry(0.20, 0.22, 0.22, 16), stainlessMat);
    isoStillPort.position.set(duX, 3.43, duZ);
    const isoStillCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.05, 16), darkSteelMat);
    isoStillCollar.position.set(duX, 3.54, duZ);
    const he3ReturnPort = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.062, 0.16, 10), brassMat);
    he3ReturnPort.position.set(duX - 0.20, 3.40, duZ + 0.10);
    pulseTubeGroup.add(isoStillPort, isoStillCollar, he3ReturnPort);

    // 5) Right-rear DC Fischer Hermetic Feedthrough aligned over Kapton DC loom
    const dcFeedFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.16, 12), darkSteelMat);
    dcFeedFlange.position.set(dcLineX, 3.40, dcLineZ);
    const dcCap = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.10, 10), kaptonMat);
    dcCap.position.set(dcLineX, 3.51, dcLineZ);
    pulseTubeGroup.add(dcFeedFlange, dcCap);

    fridgeGroup.add(pulseTubeGroup);
    reg({
        id: "pulse-tube",
        name: "Pulse-Tube Cryocooler (PT415/420-RM) & 300 K Flange",
        stage: "Room-Temp Vacuum Flange → 50 K & 4 K Pre-Cooling",
        realWorldLook: "Off-center stainless ISO flange with corrugated vibration bellows and twin curved braided ⁴He flex hoses leading to a remote rotary valve motor, plus aligned multi-coax LOS breakout flanges, an ISO-K63 Still pumping port, and a DC Fischer feedthrough.",
        physics: "Closed-cycle ⁴He pulse-tube regenerator + pulse tube pre-cool ONLY the 50 K (1st stage) and 4 K (2nd stage) plates via flexible braided OFHC copper thermal straps—isolating mechanical pulse vibrations from the lower mK stages.",
        focusOffset: [2.4, 0.8, 3.8]
    }, pulseTubeGroup, [fridgeX + ptX, 4.02, -0.18]);

    // =========================================================================
    // PART 2: MULTI-STAGE CRYOGENIC PLATES & G-10CR / STAINLESS ISOLATION
    // =========================================================================
    const stagesGroup = new THREE.Group();
    const goldPlateMats = [plateSideGoldMat, plateTopGoldMat, plateSideGoldMat];
    const alPlateMats = [plateSideAlMat, plateTopAlMat, plateSideAlMat];

    cryoStages.forEach(st => {
        const plate = new THREE.Mesh(
            new THREE.CylinderGeometry(st.r, st.r, st.h, 32),
            st.isAl ? alPlateMats : goldPlateMats
        );
        plate.position.y = st.y;
        stagesGroup.add(plate);

        // Stepped radiation-shield mounting shoulder on lower outer rim (strictly below plate top — zero Z-fighting!)
        if (st.lip) {
            const lipRing = new THREE.Mesh(
                new THREE.CylinderGeometry(st.r + 0.044, st.r + 0.044, 0.032, 32),
                st.isAl ? plateSideAlMat : plateSideGoldMat
            );
            lipRing.position.y = st.y - st.h * 0.5 + 0.022;
            stagesGroup.add(lipRing);
        }

        // Aligned LOS (Line-of-Sight) cutout grommet bezels matching EXACT coax harp centers & angles!
        [
            [xyBarCx, xyBarCz, 0.56, 0.16, -xyBarAngle],
            [zBarCx,  zBarCz,  0.46, 0.15, -zBarAngle],
            [roOutTopX, roOutTopZ, 0.16, 0.16, 0.0],
            [1.06, 0.01, 0.22, 0.42, 0.0]
        ].forEach(([lx, lz, lw, ld, rot]) => {
            if (Math.hypot(lx, lz) < st.r - 0.10) {
                const bezel = new THREE.Mesh(new THREE.BoxGeometry(lw, st.h + 0.012, ld), eccosorbMat);
                bezel.position.set(lx, st.y, lz);
                bezel.rotation.y = rot;
                stagesGroup.add(bezel);
            }
        });

        // Mechanically decoupled clearance aperture in 50 K Al plate for the PT415/420-RM tubes
        // (thermally linked ONLY by flexible braided OFHC copper straps — zero rigid vibration path!)
        if (st.key === "50K") {
            const ptClearRim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, st.h + 0.014, 18), darkSteelMat);
            ptClearRim.position.set(ptX, st.y, ptZ);
            const ptClearHole = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.205, st.h + 0.020, 18), eccosorbMat);
            ptClearHole.position.set(ptX, st.y, ptZ);
            stagesGroup.add(ptClearRim, ptClearHole);
        }
    });

    // Vertical Structural Support Columns (authentic Bluefors 3-column tripod, leaving the front viewing window open!):
    // Upper (300 K -> 50 K -> 4 K): thin-walled stainless steel tubes at r = 1.46
    // Lower (4 K -> Still -> CP -> MXC): olive-sage G-10CR fiberglass tubes at r = 1.24 w/ metallic end-collars
    const colAngles = [
        (14 * Math.PI) / 180,
        (132 * Math.PI) / 180,
        (264 * Math.PI) / 180
    ];
    const upperColSpans = [
        [stage300.y - stage300.h * 0.5, st50TopY],
        [st50.y - st50.h * 0.5, st4TopY]
    ];
    const lowerColSpans = [
        [st4.y - st4.h * 0.5, stStillTopY],
        [stStill.y - stStill.h * 0.5, stCP.y + stCP.h * 0.5],
        [stCP.y - stCP.h * 0.5, mxcTopY]
    ];

    colAngles.forEach(ang => {
        const ux = Math.cos(ang) * 1.46;
        const uz = Math.sin(ang) * 1.46;
        upperColSpans.forEach(([yHi, yLo]) => {
            const h = yHi - yLo;
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, h, 10), stainlessMat);
            col.position.set(ux, (yHi + yLo) * 0.5, uz);
            const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 10), darkSteelMat);
            cTop.position.set(ux, yHi - 0.025, uz);
            const cBot = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.064, 0.05, 10), darkSteelMat);
            cBot.position.set(ux, yLo + 0.025, uz);
            stagesGroup.add(col, cTop, cBot);
        });

        const lx = Math.cos(ang) * 1.22;
        const lz = Math.sin(ang) * 1.22;
        lowerColSpans.forEach(([yHi, yLo]) => {
            const h = yHi - yLo;
            const col = new THREE.Mesh(new THREE.CylinderGeometry(0.040, 0.040, h, 10), g10Mat);
            col.position.set(lx, (yHi + yLo) * 0.5, lz);
            const cTop = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.055, 10), brassMat);
            cTop.position.set(lx, yHi - 0.028, lz);
            const cBot = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.055, 10), brassMat);
            cBot.position.set(lx, yLo + 0.028, lz);
            stagesGroup.add(col, cTop, cBot);
        });
    });

    fridgeGroup.add(stagesGroup);
    reg({
        id: "gold-plates",
        name: "Multi-Stage Cryogenic Plates & G-10/SS Columns",
        stage: "50 K Al → 4 K → 0.8 K Still → 100 mK CP → 15 mK MXC",
        realWorldLook: "Nearly cylindrical Bluefors-style decks: stock brushed aluminum at 50 K and gold-plated OFHC copper from 4 K down to the thick Mixing Chamber (custom all-gold showpieces like IBM System One also exist). Thin-walled stainless columns span 300 K→4 K; olive-sage G-10CR fiberglass columns isolate 4 K→15 mK.",
        physics: "Stepped thermal anchoring with Cold Plate slightly inset inside the Still radiation shield cuts radiative (∝ T⁴) and conductive heat loads by >10,000× so the 15 mK MXC reaches $k_B T \\ll \\hbar\\omega_{01}$.",
        focusOffset: [3.2, 0.7, 4.8]
    }, stagesGroup, [fridgeX - 0.92, st50.y + 0.06, 1.54]);

    // Compact right-rim stage temperature labels (toggle cleanly with [L], clear of Pins 1–12 & QPU)
    if (typeof document !== "undefined") {
        [stage300, ...cryoStages].forEach(st => {
            const lbl = makeLabel3D(st.label);
            if (lbl.element) {
                lbl.element.classList.add("lab-temp-label");
            }
            lbl.position.set(fridgeX + st.r + 0.14, st.y, 0.10);
            root.add(lbl);
        });
    }

    // =========================================================================
    // PART 3: 4-CLASS CRYOGENIC COAX HARPS & DC KAPTON LOOM
    // PART 4: FLUSH CRYOGENIC SMA ATTENUATOR BANKS & OFHC CU CLAMP BARS
    // PART 5: FLUSH MXC INLINE ECCOSORB IR & Z-FLUX LOW-PASS FILTERS
    // =========================================================================
    const coaxGroup = new THREE.Group();
    const attenGroup = new THREE.Group();
    const irGroup = new THREE.Group();

    const hexAttenGeo = new THREE.CylinderGeometry(0.044, 0.044, 0.20, 6);
    const smaNutGeo = new THREE.CylinderGeometry(0.030, 0.030, 0.050, 6);
    const irBodyGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.165, 10);
    const irCoreGeo = new THREE.CylinderGeometry(0.036, 0.036, 0.105, 8);
    const fluxLpfGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.145, 8);

    // Helper: horizontal gold-plated OFHC copper clamp bar bolted flush on a stage plate
    function addClampBar(targetGroup, x, y, z, w, h, d, rotY) {
        const bar = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), solidGoldMat);
        bar.position.set(x, y, z);
        bar.rotation.y = rotY;
        targetGroup.add(bar);
        // Tiny stainless mounting bolts strictly OUTSIDE the outer attenuators/filters!
        [-w * 0.44, w * 0.44].forEach(ox => {
            const bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, h + 0.03, 6), stainlessMat);
            bolt.position.set(x + Math.cos(rotY) * ox, y + 0.01, z - Math.sin(rotY) * ox);
            targetGroup.add(bolt);
        });
    }

    // Flush OFHC copper clamp bars for XY / Readout-IN attenuators (4 K, Still, MXC) & MXC IR filters
    addClampBar(attenGroup, xyBarCx, st4.y - 0.07, xyBarCz, 0.68, 0.075, 0.12, -xyBarAngle);
    addClampBar(attenGroup, xyBarCx, stStill.y - 0.07, xyBarCz, 0.68, 0.075, 0.12, -xyBarAngle);
    addClampBar(attenGroup, xyBarCx, mxcTopY + 0.045, xyBarCz, 0.68, 0.085, 0.12, -xyBarAngle);
    addClampBar(irGroup, xyBarCx, mxcBotY - 0.048, xyBarCz, 0.70, 0.078, 0.13, -xyBarAngle);

    // Flush OFHC copper clamp bars for Z Fast-Flux: 4 K-only attenuators + MXC low-pass/IR filters
    addClampBar(attenGroup, zBarCx, st4.y - 0.07, zBarCz, 0.56, 0.075, 0.12, -zBarAngle);
    addClampBar(irGroup, zBarCx, mxcBotY - 0.048, zBarCz, 0.56, 0.072, 0.12, -zBarAngle);

    // Class 1: XY Drive & Readout-IN Harp (4 lines, medium steel CuNi/SS 300 K -> MXC -> gold shield top bulkhead -> side-SMP QPU box)
    let q1XyCurve = null;
    let roInCurve = null;
    const miniXySmpZs = [0.00, 0.05, 0.10, 0.15];
    const miniZFluxSmpZs = [-0.15, -0.10, -0.05];

    xyRoInSlots.forEach((s, idx) => {
        // Gentle radial outward S-loop offset for cryogenic thermal contraction relief
        const outX = s.x * 1.06;
        const outZ = s.z * 1.06;
        const inX = s.x * 0.94;
        const inZ = s.z * 0.94;
        const boxZ = miniXySmpZs[idx];

        const pts = [
            new THREE.Vector3(s.x, stage300.y, s.z),
            new THREE.Vector3(s.x, st50.y, s.z),
            new THREE.Vector3(outX, (st50.y + st4.y) * 0.5, outZ), // thermal S-loop
            new THREE.Vector3(s.x, st4.y, s.z),
            new THREE.Vector3(s.x, stStill.y, s.z),
            new THREE.Vector3(inX, (stStill.y + stCP.y) * 0.5, inZ), // thermal S-loop
            new THREE.Vector3(s.x, stCP.y, s.z),
            new THREE.Vector3(outX, (stCP.y + stMXC.y) * 0.5, outZ), // thermal S-loop
            new THREE.Vector3(s.x, stMXC.y, s.z),
            new THREE.Vector3(s.x, mxcBotY - 0.195, s.z),            // exits flush MXC IR filter bottom SMA (y = -0.97, ABOVE Cryoperm!)
            new THREE.Vector3(-0.77, -0.955, 0.08 + idx * 0.045),    // enters baffled brass bulkhead in heavy GOLD top flange collar!
            new THREE.Vector3(-0.52, -1.035, boxZ),                  // exits internal light-tight top baffle inside shield
            new THREE.Vector3(-0.50, -1.61, boxZ),                   // drops cleanly along inner Eccosorb wall
            new THREE.Vector3(-0.30, -1.67, boxZ)                    // exact 1-to-1 horizontal side-perimeter SMP/SMA!
        ];
        const curve = new THREE.CatmullRomCurve3(pts);
        coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.017, 5, false), coaxCuNiMat));

        if (idx === 1) q1XyCurve = curve;
        if (idx === 3) roInCurve = curve;

        // Vertical hexagonal SMA attenuators bolted FLUSH at 4 K, Still, and 15 mK MXC (60-70 dB total!)
        [st4.y - 0.11, stStill.y - 0.11, mxcTopY + 0.07].forEach(ay => {
            const att = new THREE.Mesh(hexAttenGeo, brassMat);
            att.position.set(s.x, ay, s.z);
            attenGroup.add(att);
        });

        // Vertical QMC-CRYOIRF-style gold-plated OFHC Cu Eccosorb IR filter clamped flush below MXC
        // with small cutaway inspection window showing internal matte-black Eccosorb CR-110/124 absorber
        const irY = mxcBotY - 0.105;
        const irHousing = new THREE.Mesh(irBodyGeo, solidGoldMat);
        irHousing.position.set(s.x, irY, s.z);
        const irCutaway = new THREE.Mesh(irCoreGeo, eccosorbMat);
        irCutaway.position.set(s.x - 0.017, irY, s.z + 0.023);
        const irNutTop = new THREE.Mesh(smaNutGeo, brassMat);
        irNutTop.position.set(s.x, irY + 0.095, s.z);
        const irNutBot = new THREE.Mesh(smaNutGeo, brassMat);
        irNutBot.position.set(s.x, irY - 0.095, s.z);
        irGroup.add(irHousing, irCutaway, irNutTop, irNutBot);
    });

    // Class 2: Z Fast-Flux Harp (3 lines: CuNi/SS 300 K -> 4 K atten, switching to steel-blue NbTi 4 K -> MXC!)
    let q1FluxCurve = null;
    let couplerFluxCurve = null;

    zFluxSlots.forEach((s, idx) => {
        const outX = s.x * 1.06;
        const outZ = s.z * 1.06;
        const inX = s.x * 0.94;
        const inZ = s.z * 0.94;
        const boxZ = miniZFluxSmpZs[idx];

        // Upper segment (300 K -> 4 K): CuNi/SS
        const upperPts = [
            new THREE.Vector3(s.x, stage300.y, s.z),
            new THREE.Vector3(s.x, st50.y, s.z),
            new THREE.Vector3(outX, (st50.y + st4.y) * 0.5, outZ),
            new THREE.Vector3(s.x, st4.y - 0.16, s.z)
        ];
        const upperCurve = new THREE.CatmullRomCurve3(upperPts);
        coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(upperCurve, 18, 0.017, 5, false), coaxCuNiMat));

        // 4 K-ONLY low-value (10–20 dB) SMA attenuator flush in 4 K clamp bar
        const att4K = new THREE.Mesh(hexAttenGeo, brassMat);
        att4K.position.set(s.x, st4.y - 0.11, s.z);
        attenGroup.add(att4K);

        // Lower segment (4 K -> MXC -> gold shield top bulkhead -> QPU box): superconducting steel-blue NbTi!
        const lowerPts = [
            new THREE.Vector3(s.x, st4.y - 0.16, s.z),
            new THREE.Vector3(s.x, stStill.y, s.z),
            new THREE.Vector3(inX, (stStill.y + stCP.y) * 0.5, inZ),
            new THREE.Vector3(s.x, stCP.y, s.z),
            new THREE.Vector3(outX, (stCP.y + stMXC.y) * 0.5, outZ),
            new THREE.Vector3(s.x, stMXC.y, s.z),
            new THREE.Vector3(s.x, mxcBotY - 0.175, s.z),            // exits flush MXC flux LPF (y = -0.95, ABOVE Cryoperm!)
            new THREE.Vector3(-0.75, -0.945, -0.22 + idx * 0.05),    // enters rear-left baffled brass bulkhead in GOLD top flange!
            new THREE.Vector3(-0.48, -1.035, boxZ),                  // exits internal light-tight top baffle inside shield
            new THREE.Vector3(-0.46, -1.61, boxZ),
            new THREE.Vector3(-0.30, -1.67, boxZ)                    // exact 1-to-1 horizontal side-perimeter SMP/SMA!
        ];
        const lowerCurve = new THREE.CatmullRomCurve3(lowerPts);
        coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lowerCurve, 32, 0.017, 5, false), nbtiFluxMat));

        // Compact MXC low-pass / IR filter on each Z fast-flux line (clamped flush below MXC!)
        const lpf = new THREE.Mesh(fluxLpfGeo, brassMat);
        lpf.position.set(s.x, mxcBotY - 0.095, s.z);
        irGroup.add(lpf);

        // Combined full-length curve for Stage 2 CZ pulse animation
        const fullFluxCurve = new THREE.CatmullRomCurve3([...upperPts, ...lowerPts.slice(1)]);
        if (idx === 0) q1FluxCurve = fullFluxCurve;
        if (idx === 1) couplerFluxCurve = fullFluxCurve;
    });

    // Class 3: Lossless Readout-OUT Chain (0 dB attenuation!)
    // Bright ice-cyan NbTi STRICTLY 15 mK MXC -> 4 K HEMT; switches to silver CuNi/SS 4 K -> 300 K!
    // Exact order: QPU Side SMP -> Gold Shield Bulkhead -> Pre-Isolator -> Dir. Coupler -> Cryoperm JTWPA -> Dual Post-Isolators -> 4 K LPF -> 4 K HEMT -> 300 K
    const roOutNbtiPts = [
        new THREE.Vector3(0.30, -1.67, 0.04),   // QPU box right side SMP/SMA
        new THREE.Vector3(0.50, -1.56, 0.12),   // Curves cleanly inside right Eccosorb wall
        new THREE.Vector3(0.48, -1.035, 0.20),  // Right internal baffled top bulkhead
        new THREE.Vector3(0.79, -0.94, 0.30),   // Exits brass bulkhead port on GOLD top flange collar!
        new THREE.Vector3(0.46, -0.88, 0.80),   // Sweeps cleanly OUTSIDE gold collar (r = 0.92 > 0.84!)
        new THREE.Vector3(-0.22, -0.86, 0.88),  // Clean under-MXC superconducting run (r = 0.91 > 0.84!)
        new THREE.Vector3(-0.64, -0.82, 0.72),  // Approaches front-left Pre-Isolator from outside collar
        new THREE.Vector3(-0.64, -0.55, 0.66),  // Pre-TWPA Isolator (LNF-CIC4_8A)
        new THREE.Vector3(-0.45, -0.49, 0.72),  // Jumper -> Directional Coupler
        new THREE.Vector3(-0.26, -0.57, 0.74),  // Directional Pump Coupler
        new THREE.Vector3(-0.04, -0.51, 0.75),  // Jumper -> JTWPA
        new THREE.Vector3(0.18, -0.56, 0.72),   // Cryoperm-Shielded JTWPA (+20 dB)
        new THREE.Vector3(0.49, -0.49, 0.65),   // Jumper -> Dual Post-Isolators
        new THREE.Vector3(0.76, -0.54, 0.54),   // Dual Post-Isolators (LNF-CICIC4_8A)
        new THREE.Vector3(0.76, -0.30, 0.54),   // Exits top SMA of Dual Post-Isolators
        new THREE.Vector3(0.82, stCP.y, 0.58),  // Lossless NbTi up through Cold Plate (S-loop)
        new THREE.Vector3(0.75, stStill.y, 0.56), // Through Still plate
        new THREE.Vector3(0.81, 1.24, 0.59),    // Thermal contraction S-loop
        new THREE.Vector3(hemtX, st4.y, hemtZ), // Through 4 K plate
        new THREE.Vector3(hemtX, st4TopY + 0.08, hemtZ), // 4 K Inline Pump-Rejection LPF
        new THREE.Vector3(hemtX, st4TopY + 0.28, hemtZ)  // 4 K LNF HEMT input SMA
    ];
    const roOutNbtiCurve = new THREE.CatmullRomCurve3(roOutNbtiPts);
    coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(roOutNbtiCurve, 62, 0.021, 6, false), nbtiReadoutMat));

    // Upper Readout-OUT segment (4 K HEMT output -> 50 K -> 300 K): switches to CuNi/SS because NbTi T_c ≈ 9.2 K!
    const roOutUpperPts = [
        new THREE.Vector3(hemtX, st4TopY + 0.53, hemtZ), // 4 K LNF HEMT top output SMA
        new THREE.Vector3(0.79, 2.36, 0.58),
        new THREE.Vector3(roOutTopX, st50.y, roOutTopZ), // Centered cleanly in 50 K LOS grommet
        new THREE.Vector3(0.83, 2.90, 0.60),             // Gentle thermal contraction S-loop
        new THREE.Vector3(roOutTopX, stage300.y, roOutTopZ) // 300 K Readout-OUT vacuum bulkhead
    ];
    const roOutUpperCurve = new THREE.CatmullRomCurve3(roOutUpperPts);
    coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(roOutUpperCurve, 20, 0.020, 6, false), coaxCuNiMat));

    // Unified continuous curve for Stage 3 Readout-OUT pulse animation + exact JTWPA & 4 K HEMT u-thresholds
    const readoutOutFullCurve = new THREE.CatmullRomCurve3([...roOutNbtiPts, ...roOutUpperPts]);
    function findCurveParamNear(curve, targetPos) {
        let bestU = 0;
        let bestD = Infinity;
        for (let i = 0; i <= 140; i++) {
            const u = i / 140;
            const d = curve.getPointAt(u).distanceTo(targetPos);
            if (d < bestD) { bestD = d; bestU = u; }
        }
        return bestU;
    }
    const uTwpaGain = findCurveParamNear(readoutOutFullCurve, new THREE.Vector3(0.18, -0.56, 0.72));
    const uHemtGain = findCurveParamNear(readoutOutFullCurve, new THREE.Vector3(hemtX, st4TopY + 0.53, hemtZ));

    // Class 4: TWPA Pump Line (attenuated CuNi/SS down right-rear LOS into 15 mK Directional Coupler's coupled port)
    const pumpPts = [
        new THREE.Vector3(pumpLineX, stage300.y, pumpLineZ),
        new THREE.Vector3(pumpLineX, st50.y, pumpLineZ),
        new THREE.Vector3(pumpLineX + 0.04, (st50.y + st4.y) * 0.5, pumpLineZ),
        new THREE.Vector3(pumpLineX, st4.y, pumpLineZ),
        new THREE.Vector3(pumpLineX, stStill.y, pumpLineZ),
        new THREE.Vector3(pumpLineX - 0.04, (stStill.y + stCP.y) * 0.5, pumpLineZ),
        new THREE.Vector3(pumpLineX, stCP.y, pumpLineZ),
        new THREE.Vector3(pumpLineX, mxcTopY + 0.08, pumpLineZ),
        new THREE.Vector3(0.92, mxcTopY + 0.08, 0.24),   // Sweeps neatly across MXC behind JTWPA
        new THREE.Vector3(0.24, mxcTopY + 0.08, 0.36),
        new THREE.Vector3(-0.26, mxcTopY + 0.09, 0.62)   // Enters Directional Coupler's rear coupled port!
    ];
    coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pumpPts), 36, 0.015, 5, false), coaxCuNiMat));
    // Compact inline attenuators on TWPA Pump line at 4 K, Still, MXC (~−70 to −80 dBm pump at MXC)
    [st4.y - 0.11, stStill.y - 0.11, mxcTopY + 0.08].forEach(py => {
        const pAtt = new THREE.Mesh(hexAttenGeo, brassMat);
        pAtt.scale.set(0.82, 0.88, 0.82);
        pAtt.position.set(pumpLineX, py, pumpLineZ);
        attenGroup.add(pAtt);
    });

    // Class 5: DC / Thermometry Woven Kapton Harness (300 K Fischer -> aligned right-rear LOS -> 4 K HEMT Nano-D -> MXC RuO₂)
    const dcMainCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(dcLineX, stage300.y, dcLineZ),
        new THREE.Vector3(1.10, st50.y, 0.14),
        new THREE.Vector3(1.08, st4TopY + 0.28, 0.16),
        new THREE.Vector3(1.06, st4.y, 0.14),
        new THREE.Vector3(1.06, stStill.y, 0.12),
        new THREE.Vector3(1.04, stCP.y, 0.08),
        new THREE.Vector3(1.02, mxcTopY + 0.04, 0.02)
    ]);
    coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(dcMainCurve, 28, 0.020, 4, false), kaptonMat));
    // Kapton tap branching cleanly into 4 K HEMT's side 9-pin Nano-D connector
    const hemtDcTap = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.08, st4TopY + 0.28, 0.16),
        new THREE.Vector3(1.04, st4TopY + 0.34, 0.38),
        new THREE.Vector3(hemtX + 0.16, st4TopY + 0.34, hemtZ)
    ]);
    coaxGroup.add(new THREE.Mesh(new THREE.TubeGeometry(hemtDcTap, 10, 0.016, 4, false), kaptonMat));
    // Tiny MXC RuO₂ resistive thermometer block bolted flush on right-rear MXC
    const ruo2Block = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.06, 0.12), copperMat);
    ruo2Block.position.set(1.02, mxcTopY + 0.03, 0.02);
    const ruo2Sensor = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.05), eccosorbMat);
    ruo2Sensor.position.set(1.02, mxcTopY + 0.068, 0.02);
    coaxGroup.add(ruo2Block, ruo2Sensor);

    fridgeGroup.add(coaxGroup, attenGroup, irGroup);

    reg({
        id: "coax-looms",
        name: "4-Class Cryogenic Coax Harps & DC Loom",
        stage: "XY/RO-IN · Z-Flux (NbTi) · RO-OUT (NbTi→CuNi) · Pump · DC",
        realWorldLook: "Vertical LOS harnesses with thermal-contraction S-loops: steel CuNi/SS XY & Readout-IN lines (front-left), steel-blue NbTi Z fast-flux lines below 4 K (rear-left), bright ice-cyan NbTi Readout-OUT strictly 15 mK→4 K switching back to CuNi/SS above 4 K, right-rear TWPA pump coax, and an amber Kapton DC/RuO₂ ribbon.",
        physics: "Lossy CuNi/SS limits heat conduction from 300 K; superconducting NbTi (T_c ≈ 9.2 K) is used strictly at ≤4 K—on Readout-OUT to preserve single-photon signals without loss, and on Z fast-flux lines to prevent mK I²R Joule heating during mA CZ pulses.",
        focusOffset: [-2.1, 0.35, 3.0]
    }, coaxGroup, [fridgeX - 1.26, 0.44, 0.56]);

    reg({
        id: "sma-attenuators",
        name: "Cryogenic SMA Attenuator Banks & OFHC Cu Bars",
        stage: "Flush Thermalization at 4 K, Still & 15 mK MXC",
        realWorldLook: "Hexagonal gold/brass SMA attenuators clamped flush inside machined gold-plated OFHC copper bars bolted directly to the 4 K, Still, and 15 mK MXC decks (Z-flux lines are attenuated at 4 K only; Readout-OUT has 0 dB!).",
        physics: "60–70 dB total cold attenuation on XY/Readout-IN—with the final 20–30 dB anchored at 15 mK MXC—suppresses 300 K Bose–Einstein noise (~960–1,250 photons at 5–6.5 GHz) down to ~10⁻³–10⁻² thermal photons.",
        focusOffset: [-1.8, -0.45, 2.7]
    }, attenGroup, [fridgeX - 1.22, st4.y - 0.12, 0.54]);

    reg({
        id: "ir-filters",
        name: "MXC Inline Eccosorb IR & Z-Flux Low-Pass Filters",
        stage: "15 mK Pair-Breaking (>90 GHz) & Flux Filtering",
        realWorldLook: "Solid gold-plated OFHC copper QMC-CRYOIRF-style coaxial barrels clamped flush under the 15 mK MXC plate (shown with a cutaway inspection window revealing internal matte-black Eccosorb CR-110/124 epoxy), paired with compact brass low-pass filters on the Z-flux lines.",
        physics: "Iron-loaded Eccosorb absorbs >90 GHz (≈ 2Δ_Al / h) stray infrared photons so they cannot break Cooper pairs into quasiparticles inside the Al/AlOₓ junctions, while Z-flux LPFs block high-frequency noise while passing ns CZ pulses.",
        focusOffset: [-1.85, -0.45, 2.55]
    }, irGroup, [fridgeX - 1.18, mxcBotY - 0.11, 0.62]);

    // =========================================================================
    // PART 6: ³He/⁴He DILUTION UNIT & SINTERED-SILVER HEAT EXCHANGERS
    // =========================================================================
    const dilutionGroup = new THREE.Group();

    // Wide stainless Still Pumping Tube rising cleanly from Still chamber to 300 K ISO-K63 port
    const stillPumpH = stage300.y - (stStillTopY + 0.42);
    const stillPumpTube = new THREE.Mesh(
        new THREE.CylinderGeometry(0.125, 0.125, stillPumpH, 16),
        stainlessMat
    );
    stillPumpTube.position.set(duX, stStillTopY + 0.42 + stillPumpH * 0.5, duZ);
    dilutionGroup.add(stillPumpTube);

    // 4 K Condenser cylinder, 300 K -> 4 K ³He return capillary & coiled main flow impedance into Still
    const he3CapH = stage300.y - (st4TopY + 0.25);
    const he3ReturnCapillary = new THREE.Mesh(
        new THREE.CylinderGeometry(0.022, 0.022, he3CapH, 8),
        stainlessMat
    );
    he3ReturnCapillary.position.set(duX - 0.20, st4TopY + 0.25 + he3CapH * 0.5, duZ + 0.10);
    const condenser = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.26, 12), copperMat);
    condenser.position.set(duX - 0.20, st4TopY + 0.14, duZ + 0.10);
    const impPts = [];
    for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const a = u * Math.PI * 2 * 3.0;
        impPts.push(new THREE.Vector3(duX - 0.20 + Math.cos(a) * 0.065, st4.y - 0.02 - u * 0.44, duZ + 0.10 + Math.sin(a) * 0.065));
    }
    impPts.push(new THREE.Vector3(duX - 0.10, stStillTopY + 0.42, duZ + 0.05));
    const mainImpedance = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(impPts), 24, 0.014, 4, false),
        copperMat
    );
    dilutionGroup.add(he3ReturnCapillary, condenser, mainImpedance);

    // Still Chamber (~800 mK) bolted flush onto Still plate + resistive heater band
    const stillPot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.44, 18), copperMat);
    stillPot.position.set(duX, stStillTopY + 0.22, duZ);
    const stillHeaterBand = new THREE.Mesh(new THREE.CylinderGeometry(0.232, 0.232, 0.065, 18), kaptonMat);
    stillHeaterBand.position.set(duX, stStillTopY + 0.19, duZ);
    dilutionGroup.add(stillPot, stillHeaterBand);

    // Collared circular cutout in Cold Plate for continuous helical counter-flow HX
    const cpHxCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, stCP.h + 0.025, 18), brassMat);
    cpHxCollar.position.set(duX, stCP.y, duZ);
    const cpHxHole = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, stCP.h + 0.032, 18), eccosorbMat);
    cpHxHole.position.set(duX, stCP.y, duZ);
    dilutionGroup.add(cpHxCollar, cpHxHole);

    // Continuous Helical Counter-Flow Heat Exchanger (Still bottom -> through collared CP cutout -> Step HXs)
    const hxPts = [];
    for (let i = 0; i <= 36; i++) {
        const u = i / 36;
        const a = u * Math.PI * 2 * 4.0;
        hxPts.push(new THREE.Vector3(duX + Math.cos(a) * 0.17, stStill.y - 0.04 - u * 0.82, duZ + Math.sin(a) * 0.17));
    }
    const hxCoil = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hxPts), 32, 0.028, 5, false),
        copperMat
    );
    dilutionGroup.add(hxCoil);

    // 3 Stacked Metallic Sintered-Silver Discrete Step Heat Exchangers (CP -> MXC, overcoming T⁻³ Kapitza resistance!)
    [-0.10, -0.20, -0.30].forEach((sy, idx) => {
        const silverBody = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.052, 16), sinterSilverMat);
        silverBody.position.set(duX, sy, duZ);
        const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 16), copperMat);
        capTop.position.set(duX, sy + 0.030, duZ);
        const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.012, 16), copperMat);
        capBot.position.set(duX, sy - 0.030, duZ);
        dilutionGroup.add(silverBody, capTop, capBot);

        // Twin interconnecting stainless/copper capillaries between step exchangers and MXC vessel
        [-0.08, 0.08].forEach(ox => {
            const riser = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.05, 6), stainlessMat);
            riser.position.set(duX + ox, sy - 0.052, duZ + (idx % 2 === 0 ? 0.04 : -0.04));
            dilutionGroup.add(riser);
        });
    });

    // Mixing Chamber (MXC) Vessel bolted flush onto MXC plate
    const mxcPot = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.30, 18), solidGoldMat);
    mxcPot.position.set(duX, mxcTopY + 0.15, duZ);
    const mxcCap = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.035, 18), copperMat);
    mxcCap.position.set(duX, mxcTopY + 0.31, duZ);
    dilutionGroup.add(mxcPot, mxcCap);

    fridgeGroup.add(dilutionGroup);
    reg({
        id: "dilution-unit",
        name: "³He/⁴He Dilution Unit & Sintered-Silver HXs",
        stage: "Off-Center Cooling Engine (300 K Pump → 0.8 K → 15 mK)",
        realWorldLook: "Rear-left stainless Still pumping tube rising straight to the 300 K ISO-K63 port, 4 K condenser + impedance coil, copper Still chamber with heater band, continuous helical counter-flow HX through the Cold Plate, and 3 stacked metallic sintered-silver step HXs feeding the MXC vessel.",
        physics: "Pumping the Still drives ³He across the quantum phase boundary into superfluid ⁴He inside the Mixing Chamber; high-surface-area sintered-silver discrete exchangers overcome the severe T⁻³ Kapitza thermal boundary resistance below 100 mK.",
        focusOffset: [2.2, 0.4, 3.6]
    }, dilutionGroup, [fridgeX + duX + 0.14, 0.42, duZ + 0.44]);

    // =========================================================================
    // PART 7: 4 K HEMT LOW-NOISE AMPLIFIER (LNF-LNC4_8C) & PUMP-REJECTION LPF
    // =========================================================================
    const hemtGroup = new THREE.Group();
    hemtGroup.position.set(hemtX, st4TopY, hemtZ);

    // Bare OFHC copper L-bracket bolted flush onto 4 K plate (slim profile clearing 4 K PT straps behind!)
    const hemtBracketFoot = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.036, 0.20), copperMat);
    hemtBracketFoot.position.set(0, 0.018, -0.02);
    const hemtBracketBack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.48, 0.040), copperMat);
    hemtBracketBack.position.set(0, 0.26, -0.10);
    hemtGroup.add(hemtBracketFoot, hemtBracketBack);

    // Compact inline 4 K Pump-Rejection Low-Pass Filter right below HEMT bottom female SMA
    const hemtLpf = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.13, 8), brassMat);
    hemtLpf.position.set(0, 0.10, 0);
    const hemtInSma = new THREE.Mesh(smaNutGeo, solidGoldMat);
    hemtInSma.position.set(0, 0.185, 0);
    hemtGroup.add(hemtLpf, hemtInSma);

    // Single high-detail gold-plated machined aluminum LNF-LNC4_8C module (cloned mat for +40 dB readout glow!)
    const hemtBodyMat = solidGoldMat.clone();
    const lnfBody = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.34, 0.15), hemtBodyMat);
    lnfBody.position.set(0, 0.36, 0);
    const lnfLid = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.30, 0.025), brassMat);
    lnfLid.position.set(0, 0.36, 0.08);
    const lnfLabel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.07, 0.01), eccosorbMat);
    lnfLabel.position.set(0, 0.37, 0.095);
    const hemtOutSma = new THREE.Mesh(smaNutGeo, brassMat);
    hemtOutSma.position.set(0, 0.545, 0);

    // Side 9-pin Nano-D connector mating directly to the amber Kapton DC bias ribbon
    const nanoD = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.08), darkSteelMat);
    nanoD.position.set(0.16, 0.34, 0);
    hemtGroup.add(lnfBody, lnfLid, lnfLabel, hemtOutSma, nanoD);

    fridgeGroup.add(hemtGroup);
    reg({
        id: "hemt-amp",
        name: "4 K HEMT Amplifier (LNF-LNC4_8C) & Pump-Rejection LPF",
        stage: "4 K Stage (+40 dB Readout Gain, ~2 K Noise Temp)",
        realWorldLook: "A gold-plated machined-aluminum Low Noise Factory (LNF) module bolted on an OFHC copper L-bracket flush on the 4 K plate, with a bottom inline pump-rejection LPF receiving cyan NbTi, top silver CuNi/SS output to 300 K, and a side 9-pin Nano-D Kapton DC bias tap.",
        physics: "Boosts readout signals by ~40 dB with ~1.5–2 K noise temperature after the 4 K LPF rejects the strong TWPA pump tone; anchored at 4 K so its ~4–8 mW bias dissipation cannot warm the 15 mK MXC.",
        focusOffset: [2.0, 0.4, 3.0]
    }, hemtGroup, [fridgeX + hemtX + 0.12, st4TopY + 0.42, hemtZ + 0.26]);

    // =========================================================================
    // PART 8: 15 mK CRYOGENIC FERRITE CIRCULATORS / ISOLATORS (PRE- & POST-TWPA)
    // =========================================================================
    const circGroup = new THREE.Group();

    function buildIsolatorUnit(x, z, isDual) {
        const g = new THREE.Group();
        g.position.set(x, mxcTopY, z);
        const w = isDual ? 0.28 : 0.21;
        const h = isDual ? 0.24 : 0.18;
        // Flush gold-plated OFHC copper mounting foot
        const foot = new THREE.Mesh(new THREE.BoxGeometry(w + 0.06, 0.035, 0.20), solidGoldMat);
        foot.position.y = 0.018;
        // Slim gold-plated copper ferrite circulator housing + recessed top cover
        const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.14), brassMat);
        body.position.y = 0.035 + h * 0.5;
        const cover = new THREE.Mesh(new THREE.BoxGeometry(w - 0.04, h - 0.04, 0.02), solidGoldMat);
        cover.position.set(0, 0.035 + h * 0.5, 0.075);
        g.add(foot, body, cover);

        // Physical Port-3 Cryogenic 50 Ω SMA Terminator Cap(s) (turns 3-port circulator into 1-way isolator!)
        const termOffsets = isDual ? [-0.065, 0.065] : [0];
        termOffsets.forEach(tx => {
            const sma = new THREE.Mesh(smaNutGeo, brassMat);
            sma.rotation.x = Math.PI / 2;
            sma.position.set(tx, 0.035 + h * 0.5, 0.095);
            const termCap = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.075, 6), eccosorbMat);
            termCap.rotation.x = Math.PI / 2;
            termCap.position.set(tx, 0.035 + h * 0.5, 0.145);
            g.add(sma, termCap);
        });

        // Signal SMA ports
        const topPort = new THREE.Mesh(smaNutGeo, brassMat);
        topPort.position.set(0, 0.035 + h + 0.025, 0);
        g.add(topPort);
        return g;
    }

    // Single Pre-TWPA Isolator (LNF-CIC4_8A, front-left MXC) + Dual Post-TWPA Isolator (LNF-CICIC4_8A, front-right MXC)
    const preIsolator = buildIsolatorUnit(-0.64, 0.66, false);
    const postDualIsolator = buildIsolatorUnit(0.76, 0.54, true);
    circGroup.add(preIsolator, postDualIsolator);
    fridgeGroup.add(circGroup);

    reg({
        id: "circulators",
        name: "15 mK Cryogenic Ferrite Isolators (Pre- & Post-TWPA)",
        stage: "15 mK MXC Outside QPU Shield (LNF-CIC / CICIC)",
        realWorldLook: "Slim gold-plated copper 3-port microwave housings with black cryogenic 50 Ω SMA terminator caps on Port 3: a single pre-TWPA isolator (front-left MXC) and a dual post-TWPA isolator (front-right MXC), bolted flush outside the QPU magnetic shield.",
        physics: "Terminating Port 3 of each magnetized ferrite circulator into a cold 50 Ω load creates ~20 dB (pre) + ~36–40 dB (dual post) reverse isolation—blocking TWPA pump leakage and 4 K HEMT thermal noise. Permanent ferrite magnets stay strictly outside the QPU's Cryoperm/Al shield so stray B-fields don't flux-bias the qubits.",
        focusOffset: [2.0, 0.4, 3.0]
    }, circGroup, [fridgeX + 0.84, mxcTopY + 0.28, 0.72]);

    // =========================================================================
    // PART 9: 15 mK JOSEPHSON TWPA QUANTUM PREAMP & DIRECTIONAL PUMP COUPLER
    // =========================================================================
    const twpaGroup = new THREE.Group();

    // Cryogenic Directional Pump Coupler (front-center-left MXC, combines QPU signal + ~−70 to −80 dBm pump)
    const dirCoupler = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.13), solidGoldMat);
    dirCoupler.position.set(-0.26, mxcTopY + 0.08, 0.74);
    const dirFoot = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.03, 0.16), copperMat);
    dirFoot.position.set(-0.26, mxcTopY + 0.015, 0.74);
    // Isolated port 50 Ω cold terminator cap on front of directional coupler
    const dirTerm = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.06, 6), eccosorbMat);
    dirTerm.rotation.x = Math.PI / 2;
    dirTerm.position.set(-0.26, mxcTopY + 0.08, 0.83);
    twpaGroup.add(dirFoot, dirCoupler, dirTerm);

    // Dark satin Cryoperm-shielded JTWPA housing (front-center MXC) w/ unmistakable front-top cutaway showing gold TWPA package inside!
    const jtwpaBase = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.035, 0.26), copperMat);
    jtwpaBase.position.set(0.18, mxcTopY + 0.018, 0.72);
    // Open front-top Cryoperm cutaway: rear wall, left/right cheeks, and low front sill
    const jtwpaRearWall = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.20, 0.045), cryopermMat);
    jtwpaRearWall.position.set(0.18, mxcTopY + 0.135, 0.625);
    const jtwpaSideL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.20, 0.23), cryopermMat);
    jtwpaSideL.position.set(0.18 - 0.183, mxcTopY + 0.135, 0.72);
    const jtwpaSideR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.20, 0.23), cryopermMat);
    jtwpaSideR.position.set(0.18 + 0.183, mxcTopY + 0.135, 0.72);
    const jtwpaFrontSill = new THREE.Mesh(new THREE.BoxGeometry(0.31, 0.075, 0.040), cryopermMat);
    jtwpaFrontSill.position.set(0.18, mxcTopY + 0.072, 0.815);
    const jtwpaTopRearLip = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.026, 0.09), darkSteelMat);
    jtwpaTopRearLip.position.set(0.18, mxcTopY + 0.228, 0.65);
    // Gleaming gold-plated OFHC copper JTWPA chip box clearly visible inside the Cryoperm cutaway!
    const jtwpaInnerMat = solidGoldMat.clone();
    const jtwpaInnerPkg = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.125, 0.145), jtwpaInnerMat);
    jtwpaInnerPkg.position.set(0.18, mxcTopY + 0.125, 0.725);
    const jtwpaLid = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.022, 0.115), brassMat);
    jtwpaLid.position.set(0.18, mxcTopY + 0.195, 0.725);
    twpaGroup.add(jtwpaBase, jtwpaRearWall, jtwpaSideL, jtwpaSideR, jtwpaFrontSill, jtwpaTopRearLip, jtwpaInnerPkg, jtwpaLid);

    fridgeGroup.add(twpaGroup);
    reg({
        id: "twpa",
        name: "15 mK Josephson TWPA & Directional Pump Coupler",
        stage: "15 mK Quantum-Limited Preamp (+20 dB Gain)",
        realWorldLook: "A gold cryogenic directional coupler (combining the QPU readout signal with an attenuated ~−70 to −80 dBm pump tone) feeding a dark gunmetal Cryoperm-shielded JTWPA box (front-top cutaway reveals the gold copper TWPA package inside).",
        physics: "A dispersion-engineered metamaterial of >2,000 Josephson junctions amplifies broadband multiplexed readout signals by ~20 dB near the Heisenberg half-photon noise limit; its own Cryoperm shield blocks stray flux from adjacent isolators.",
        focusOffset: [2.0, 0.4, 3.0]
    }, twpaGroup, [fridgeX + 0.16, mxcTopY + 0.28, 0.94]);

    // =========================================================================
    // PART 10: CLOSE-COUPLED 3-LAYER CUTAWAY MAGNETIC/IR SHIELD & COLD-FINGER BOX
    // =========================================================================
    const shieldGroup = new THREE.Group();

    // Heavy stepped gold-plated OFHC copper top flange + coaxial feedthrough manifold bolted TIGHT under MXC!
    // (All coax enters via light-tight baffled radial bulkheads in this gold manifold — ZERO piercing of Cryoperm walls!)
    const shieldFlangeUpper = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.08, 32), solidGoldMat);
    shieldFlangeUpper.position.y = mxcBotY - 0.04; // -0.775 to -0.855
    const shieldManifold = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.78, 0.16, 32), solidGoldMat);
    shieldManifold.position.y = mxcBotY - 0.16;    // -0.855 to -1.015
    shieldGroup.add(shieldFlangeUpper, shieldManifold);

    // External light-tight brass radial bulkhead bosses on the gold manifold collar (left-front XY, left-rear Z, right-front RO-OUT)
    [
        [-0.78, -0.955, 0.15, 0.14, 0.09, 0.26, 0.18],
        [-0.76, -0.945, -0.17, 0.14, 0.09, 0.22, -0.22],
        [0.76, -0.94, 0.29, 0.14, 0.09, 0.14, -0.36]
    ].forEach(([bx, by, bz, bw, bh, bd, ry]) => {
        const boss = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), brassMat);
        boss.position.set(bx, by, bz);
        boss.rotation.y = ry;
        shieldGroup.add(boss);
    });

    // Internal baffled light-tight vertical top bulkhead entry collars inside the shield ceiling
    [[-0.52, 0.08], [-0.48, -0.10], [0.48, 0.20]].forEach(([bx, bz]) => {
        const baffle = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.06, 12), brassMat);
        baffle.position.set(bx, -1.035, bz);
        shieldGroup.add(baffle);
    });

    // True 3-Layer Cutaway Concentric Shield starting cleanly below the gold manifold collar (y = -1.015):
    //   Outer: dark gunmetal Cryoperm (0x475569)
    //   Middle: brushed Superconducting Al (0xcbd5e1)
    //   Inner: matte-black Eccosorb light-tight IR liner (0x1e293b)
    const canH = 1.10;
    const canTopY = mxcBotY - 0.24;          // -1.015
    const canY = canTopY - canH * 0.5;       // -1.565 (bottom at -2.115, 0.51 above floor -2.65!)
    const cutStart = Math.PI * 0.30;
    const cutLen = Math.PI * 1.40;
    const cutEnd = cutStart + cutLen;

    function addThickCutawayLayer(rOut, rIn, h, yCenter, mat) {
        const outer = new THREE.Mesh(new THREE.CylinderGeometry(rOut, rOut, h, 28, 1, true, cutStart, cutLen), mat);
        const inner = new THREE.Mesh(new THREE.CylinderGeometry(rIn, rIn, h, 28, 1, true, cutStart, cutLen), mat);
        outer.position.y = yCenter;
        inner.position.y = yCenter;
        shieldGroup.add(outer, inner);

        // Vertical cutaway edge-thickness strips so all 3 walls read unmistakably in cross-section!
        const wallT = Math.max(0.016, rOut - rIn);
        const rMid = (rOut + rIn) * 0.5;
        [cutStart, cutEnd].forEach(ang => {
            const edgeStrip = new THREE.Mesh(new THREE.BoxGeometry(wallT, h, 0.018), mat);
            // CylinderGeometry angle θ maps to (sin θ, cos θ) in Three.js!
            edgeStrip.position.set(Math.sin(ang) * rMid, yCenter, Math.cos(ang) * rMid);
            edgeStrip.rotation.y = ang + Math.PI * 0.5;
            shieldGroup.add(edgeStrip);
        });
    }

    addThickCutawayLayer(0.78, 0.752, canH, canY, cryopermMat);
    addThickCutawayLayer(0.70, 0.676, canH - 0.03, canY, superAlShieldMat);
    addThickCutawayLayer(0.63, 0.610, canH - 0.06, canY, eccosorbMat);

    // Matching 3-layer stepped cutaway bottom caps (Outer Cryoperm + Middle Brushed Al + Inner Eccosorb!)
    const botCapOuter = new THREE.Mesh(
        new THREE.CylinderGeometry(0.78, 0.78, 0.045, 28, 1, false, cutStart, cutLen),
        cryopermMat
    );
    botCapOuter.position.y = canTopY - canH - 0.012;
    const botCapMid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.70, 0.70, 0.032, 28, 1, false, cutStart, cutLen),
        superAlShieldMat
    );
    botCapMid.position.y = canTopY - canH + 0.012;
    const botCapInner = new THREE.Mesh(
        new THREE.CylinderGeometry(0.63, 0.63, 0.028, 28, 1, false, cutStart, cutLen),
        eccosorbMat
    );
    botCapInner.position.y = canTopY - canH + 0.032;
    shieldGroup.add(botCapOuter, botCapMid, botCapInner);

    // Heavy vertical gold-plated OFHC copper Cold Finger + horizontal mounting cradle
    const coldFinger = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.80, 0.09), solidGoldMat);
    coldFinger.position.set(0, -1.40, -0.32);
    const mountCradle = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.070, 0.54), solidGoldMat);
    mountCradle.position.set(0, -1.78, -0.02);

    // Compact gold-plated copper QPU sample box (half-cutaway lid cleanly ABOVE die + 1-to-1 horizontal side SMPs!)
    const miniBoxBase = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.10, 0.42), solidGoldMat);
    miniBoxBase.position.set(0, -1.69, 0.00);
    const miniRearWall = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.065, 0.04), brassMat);
    miniRearWall.position.set(0, -1.615, -0.19);
    const miniBoxHalfLid = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.028, 0.19), brassMat);
    miniBoxHalfLid.position.set(0, -1.572, -0.115); // bottom at -1.586, strictly ABOVE miniDie top (-1.608)!
    const miniPcb = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.020, 0.34), pcbSideMat);
    miniPcb.position.set(0, -1.630, 0.00);
    const miniDie = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.014, 0.22), cadMat(0xa4b5c8, { shininess: 48 }));
    miniDie.position.set(0, -1.615, 0.00);

    // 7 left + 1 right horizontal side-perimeter SMP/SMA connectors aligned 1-to-1 with every coax line!
    [...miniZFluxSmpZs, ...miniXySmpZs].forEach(sz => {
        const leftSmp = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.019, 0.07, 6), brassMat);
        leftSmp.rotation.z = Math.PI / 2;
        leftSmp.position.set(-0.30, -1.67, sz);
        shieldGroup.add(leftSmp);
    });
    const rightSmp = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 6), brassMat);
    rightSmp.rotation.z = Math.PI / 2;
    rightSmp.position.set(0.30, -1.67, 0.04);

    shieldGroup.add(coldFinger, mountCradle, miniBoxBase, miniRearWall, miniBoxHalfLid, miniPcb, miniDie, rightSmp);
    fridgeGroup.add(shieldGroup);

    reg({
        id: "cryoperm-shield",
        name: "Close-Coupled 3-Layer Magnetic/IR Shield & QPU Box",
        stage: "15 mK Cryoperm · Superconducting Al · Eccosorb Can",
        realWorldLook: "Bolted tightly beneath the 15 mK MXC flange via a heavy gold OFHC copper collar (no light-leaking gap). Cutaway shows all 3 walls: outer dark Cryoperm, middle brushed Al, inner matte-black Eccosorb liner, plus an internal gold cold-finger QPU box with horizontal side-perimeter SMP/SMA edge connectors.",
        physics: "Nested high-µ Cryoperm and Meissner-expelling Al attenuate Earth's ~50 µT field by >1,000× against SQUID flux noise, while the inner Eccosorb coat and baffled top bulkhead collars block pair-breaking blackbody IR photons.",
        focusOffset: [2.2, 0.4, 3.4]
    }, shieldGroup, [fridgeX - 0.86, -1.56, 0.46]);

    // =========================================================================
    // RIGHT ASSEMBLY: MICRO-ZOOM PLANAR SAPPHIRE QPU STAGE (x = +2.72)
    // Pure X-pitch (0.45 rad, zero yaw/roll) so the QPU package sits dead-level
    // and horizontally symmetric beside the 15 mK MXC / Cryoperm shield zone!
    // =========================================================================
    const qpuGroup = new THREE.Group();
    qpuGroup.position.set(2.72, -1.12, 0.25);
    qpuGroup.rotation.set(0.45, 0, 0);
    root.add(qpuGroup);
    qpuGroup.updateMatrixWorld(true);

    // Dashed zoom callout line linking the internal mini QPU box to the Micro-Zoom QPU Stage
    const qpuLeftAnchor = qpuGroup.localToWorld(new THREE.Vector3(-1.87, 0.0, 0.0));
    const zoomLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(fridgeX + 0.34, -1.58, 0.14),
        qpuLeftAnchor
    ]);
    const zoomLine = new THREE.Line(
        zoomLineGeo,
        new THREE.LineDashedMaterial({ color: 0x38bdf8, dashSize: 0.14, gapSize: 0.09, transparent: true, opacity: 0.78 })
    );
    zoomLine.computeLineDistances();
    root.add(zoomLine);

    // =========================================================================
    // PART 11: WIREBONDED QPU SAMPLE BOX, ROGERS PCB INTERPOSER & λ/4 RESONATORS
    // =========================================================================
    const pkgGroup = new THREE.Group();

    // Gold-plated OFHC copper QPU sample box base + flush symmetric machined perimeter frame
    const chassisBase = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.14, 2.74), solidGoldMat);
    pkgGroup.add(chassisBase);
    // Clean machined outer chassis rim (flush just below PCB top y=+0.140 so 50 Ω traces meet SMP launchers cleanly!)
    const rimBack = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.064, 0.13), brassMat);
    rimBack.position.set(0, 0.102, -1.305);
    const rimLeft = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.064, 2.48), brassMat);
    rimLeft.position.set(-1.80, 0.102, 0);
    const rimRight = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.064, 2.48), brassMat);
    rimRight.position.set(1.80, 0.102, 0);
    const rimFront = new THREE.Mesh(new THREE.BoxGeometry(3.74, 0.064, 0.13), brassMat);
    rimFront.position.set(0, 0.102, 1.305);
    pkgGroup.add(rimBack, rimLeft, rimRight, rimFront);

    // 4 stainless M2 hex-socket corner screws aligned EXACTLY to the 4 Rogers PCB screw pads [±1.54, ±1.06]!
    [[-1.54, -1.06], [1.54, -1.06], [-1.54, 1.06], [1.54, 1.06]].forEach(([sx, sz]) => {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.055, 12), stainlessMat);
        screw.position.set(sx, 0.158, sz);
        const hexSocket = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, 0.014, 6), eccosorbMat);
        hexSocket.position.set(sx, 0.184, sz);
        pkgGroup.add(screw, hexSocket);
    });

    // Dark emerald-slate Rogers RO4350B/TMM10i Cryogenic PCB Interposer (top at y = +0.140)
    const pcbTopMat = cadMat(0xffffff, { map: getCryoPcbInterposerTexture(), shininess: 32, specular: 0x334155 });
    const pcbInterposer = new THREE.Mesh(
        new THREE.BoxGeometry(L.pcbW, 0.070, L.pcbD),
        [pcbSideMat, pcbSideMat, pcbTopMat, pcbSideMat, pcbSideMat, pcbSideMat]
    );
    pcbInterposer.position.y = 0.105;
    pkgGroup.add(pcbInterposer);

    // Coplanar Recessed Sapphire Die (top at y = +0.145, cleanly 0.005 above Rogers PCB top y = +0.140 — zero Z-flicker!)
    const dieTopMat = cadMat(0xffffff, { map: getSuperconductingChipTexture(), shininess: 46, specular: 0xe2e8f0 });
    const sapphireChip = new THREE.Mesh(
        new THREE.BoxGeometry(L.dieW, 0.060, L.dieD),
        [sapphireSideMat, sapphireSideMat, dieTopMat, sapphireSideMat, sapphireSideMat, sapphireSideMat]
    );
    sapphireChip.position.y = 0.115;
    pkgGroup.add(sapphireChip);

    // 7 Perimeter Gold SMP/SMA Edge-Launch Connectors aligned strictly to the 7 PCB 50 Ω traces!
    function addEdgeLauncher(port) {
        const lg = new THREE.Group();
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 0.22, 6), brassMat);
        const bodyFlange = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.10), solidGoldMat);
        const diel = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 10), teflonMat);
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 6), solidGoldMat);
        // Gold center-pin microstrip launch tab bridging cleanly ABOVE PCB top (bottom y = 0.144 > 0.140)
        const launchTab = new THREE.Mesh(
            port.side === "bottom"
                ? new THREE.BoxGeometry(0.034, 0.012, 0.18)
                : new THREE.BoxGeometry(0.18, 0.012, 0.034),
            solidGoldMat
        );

        if (port.side === "left") {
            barrel.rotation.z = Math.PI / 2;
            diel.rotation.z = Math.PI / 2;
            pin.rotation.z = Math.PI / 2;
            barrel.position.set(-0.14, 0, 0);
            diel.position.set(-0.25, 0, 0);
            pin.position.set(-0.26, 0, 0);
            launchTab.position.set(0.12, 0.026, 0);
            lg.position.set(-1.84, 0.124, port.pcbZ);
        } else if (port.side === "right") {
            barrel.rotation.z = Math.PI / 2;
            diel.rotation.z = Math.PI / 2;
            pin.rotation.z = Math.PI / 2;
            barrel.position.set(0.14, 0, 0);
            diel.position.set(0.25, 0, 0);
            pin.position.set(0.26, 0, 0);
            launchTab.position.set(-0.12, 0.026, 0);
            lg.position.set(1.84, 0.124, port.pcbZ);
        } else {
            barrel.rotation.x = Math.PI / 2;
            diel.rotation.x = Math.PI / 2;
            pin.rotation.x = Math.PI / 2;
            barrel.position.set(0, 0, 0.14);
            diel.position.set(0, 0, 0.25);
            pin.position.set(0, 0, 0.26);
            launchTab.position.set(0, 0.026, -0.12);
            lg.position.set(port.pcbX, 0.124, 1.35);
        }
        lg.add(bodyFlange, barrel, diel, pin, launchTab);
        pkgGroup.add(lg);
    }
    Object.values(L.ports).forEach(addEdgeLauncher);

    // Silvery Superconducting Aluminum Wirebonds:
    // 1) 7 Signal Wirebonds bridging die tapered 50 Ω launch pads ONLY to matching PCB 50 Ω traces!
    function addAlWirebond(x0, z0, x1, z1, peakLift = 0.055) {
        const arc = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(x0, 0.147, z0),
            new THREE.Vector3((x0 + x1) * 0.5, 0.147 + peakLift, (z0 + z1) * 0.5),
            new THREE.Vector3(x1, 0.142, z1)
        );
        pkgGroup.add(new THREE.Mesh(new THREE.TubeGeometry(arc, 8, 0.0085, 4, false), alFilmMat));
    }
    Object.values(L.ports).forEach(p => {
        if (p.side === "left") addAlWirebond(p.dieX + 0.05, p.dieZ, p.dieX - 0.10, p.dieZ);
        else if (p.side === "right") addAlWirebond(p.dieX - 0.05, p.dieZ, p.dieX + 0.10, p.dieZ);
        else addAlWirebond(p.dieX, p.dieZ - 0.05, p.dieX, p.dieZ + 0.10);
    });
    // 2) Perimeter Ground-Stitching Al Wirebonds (strictly ground-plane to PCB ground-via ring, NEVER touching signals!)
    [-1.18, -0.78, -0.26, 0.26, 0.78, 1.18].forEach(gx => {
        addAlWirebond(gx, -0.83, gx, -0.96, 0.042);
    });
    [-0.78, -0.26, 0.26, 0.78].forEach(gx => {
        addAlWirebond(gx, 0.83, gx, 0.96, 0.042);
    });
    [-0.20, 0.22, 0.62].forEach(gz => {
        addAlWirebond(-1.25, gz, -1.39, gz, 0.042);
        addAlWirebond(1.25, gz, 1.39, gz, 0.042);
    });

    // Horizontal CPW Readout Feedline (3D metallic relief) + Al Airbridge Crossovers!
    const readoutFeedMat = nbBaseMat.clone();
    const cpwFeed = new THREE.Mesh(new THREE.BoxGeometry(2.50, 0.014, 0.044), readoutFeedMat);
    cpwFeed.position.set(0, 0.153, L.feedZ);
    pkgGroup.add(cpwFeed);

    // Silvery Al airbridges hopping cleanly over the CPW feedline to suppress slotline modes
    [-1.02, -0.34, 0.0, 0.34, 1.02].forEach(ax => {
        const abCurve = new THREE.QuadraticBezierCurve3(
            new THREE.Vector3(ax, 0.147, L.feedZ - 0.068),
            new THREE.Vector3(ax, 0.186, L.feedZ),
            new THREE.Vector3(ax, 0.147, L.feedZ + 0.068)
        );
        pkgGroup.add(new THREE.Mesh(new THREE.TubeGeometry(abCurve, 8, 0.008, 4, false), alFilmMat));
    });

    // 3D-Relief Unequal-Length λ/4 Hanger Resonators (shorted inductive elbow -> Manhattan meander -> open U-claw)
    const res1Mat = nbBaseMat.clone();
    const res2Mat = nbBaseMat.clone();

    function addQuarterWaveRelief(qx, rungs, amp, mat) {
        const pts = getResonatorMeanderPoints(qx, rungs, amp);
        pkgGroup.add(buildPolylineRibbon(pts, 0.153, 0.022, 0.012, mat));
        // Open-ended capacitive U-claw wrapping Xmon's top arm
        const clawPts = [
            [qx - 0.128, -0.128],
            [qx - 0.128, -0.245],
            [qx + 0.128, -0.245],
            [qx + 0.128, -0.128]
        ];
        pkgGroup.add(buildPolylineRibbon(clawPts, 0.153, 0.026, 0.013, mat));
    }
    addQuarterWaveRelief(L.q1X, 5, 0.145, res1Mat); // Q1 longer λ/4 resonator (lower f_r1 ≈ 6.8 GHz)
    addQuarterWaveRelief(L.q2X, 3, 0.105, res2Mat); // Q2 shorter λ/4 resonator (higher f_r2 ≈ 7.1 GHz)

    qpuGroup.add(pkgGroup);

    // =========================================================================
    // PART 12: XMON TRANSMONS, GROUNDED Al/AlOₓ SQUIDs, XY/Z LINES & COUPLER
    // =========================================================================
    const qubitGroup = new THREE.Group();

    // Helper: Grounded silvery-white Al/AlOₓ dc-SQUID loop with two dark AlOₓ junction notches
    function buildGroundedSquid(xPos, zTop, zGround) {
        const sg = new THREE.Group();
        const spanZ = zGround - zTop;
        const zMid = (zTop + zGround) * 0.5;
        const loopHalfW = 0.032;

        // Top lead from Xmon/coupler arm & bottom ground-plane anchor bar
        const topLead = new THREE.Mesh(new THREE.BoxGeometry(loopHalfW * 2 + 0.016, 0.014, 0.018), alFilmMat);
        topLead.position.set(xPos, 0.154, zTop + 0.008);
        const botAnchor = new THREE.Mesh(new THREE.BoxGeometry(loopHalfW * 2 + 0.028, 0.014, 0.024), alFilmMat);
        botAnchor.position.set(xPos, 0.154, zGround);
        sg.add(topLead, botAnchor);

        // Left & right silvery Al loop arms, each interrupted by a visible dark AlOₓ Josephson barrier notch!
        [-loopHalfW, loopHalfW].forEach(lx => {
            const armUp = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, spanZ * 0.42), alFilmMat);
            armUp.position.set(xPos + lx, 0.154, zTop + spanZ * 0.22);
            const jjNotch = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.016, 0.016), eccosorbMat);
            jjNotch.position.set(xPos + lx, 0.155, zMid);
            const armDn = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.014, spanZ * 0.42), alFilmMat);
            armDn.position.set(xPos + lx, 0.154, zGround - spanZ * 0.22);
            sg.add(armUp, jjNotch, armDn);
        });
        return sg;
    }

    function makeXmon(xPos, accentHex) {
        const g = new THREE.Group();
        const padMat = nbBaseMat.clone();
        // Cross-shaped Xmon capacitor island centered inside dark etched sapphire moat
        const hArm = new THREE.Mesh(new THREE.BoxGeometry(L.crossSpan, 0.022, L.crossArmW), padMat);
        hArm.position.set(xPos, 0.158, L.qubitZ);
        const vArm = new THREE.Mesh(new THREE.BoxGeometry(L.crossArmW, 0.022, L.crossSpan), padMat);
        vArm.position.set(xPos, 0.158, L.qubitZ);
        g.add(hArm, vArm);

        // Grounded silvery-white Al/AlOₓ dc-SQUID bridging bottom arm directly into Nb/Ta ground plane!
        const squid = buildGroundedSquid(xPos, L.qubitZ + L.crossSpan * 0.5, L.qubitZ + L.crossSpan * 0.5 + 0.088);
        g.add(squid);

        // Elevated miniature Bloch sphere (local y = 0.74) on subtle translucent stem (never blocks U-claws/meanders!)
        const stemMat = new THREE.MeshBasicMaterial({ color: accentHex, transparent: true, opacity: 0.34 });
        const stem = new THREE.Mesh(
            new THREE.CylinderGeometry(0.007, 0.007, 0.36, 6),
            stemMat
        );
        stem.position.set(xPos, 0.34, L.qubitZ);
        g.add(stem);

        const bloch = makeMiniatureBlochSphere(accentHex);
        bloch.group.position.set(xPos, 0.74, L.qubitZ);
        g.add(bloch.group);

        return { group: g, padMat, stemMat, bloch };
    }

    const q1 = makeXmon(L.q1X, 0x38bdf8);
    const q2 = makeXmon(L.q2X, 0x14b8a6);
    qubitGroup.add(q1.group, q2.group);

    // Separate Open-Ended Capacitive XY Drive Stubs (Q1 left outer arm, Q2 right outer arm)
    const q1XyMat = cadMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.18, shininess: 48 });
    const q2XyMat = nbBaseMat.clone();
    qubitGroup.add(buildPolylineRibbon([
        [L.ports.q1Xy.dieX, L.ports.q1Xy.dieZ - 0.04],
        [-1.04, 0.72],
        [-1.12, 0.60],
        [-1.12, L.qubitZ],
        [-1.04, L.qubitZ]
    ], 0.153, 0.024, 0.012, q1XyMat));
    // Open capacitive T-stub head (strictly separated from Q1 outer arm!)
    const q1XyTip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.013, 0.076), q1XyMat);
    q1XyTip.position.set(-1.036, 0.153, L.qubitZ);
    qubitGroup.add(q1XyTip);

    qubitGroup.add(buildPolylineRibbon([
        [L.ports.q2Xy.dieX, L.ports.q2Xy.dieZ - 0.04],
        [1.04, 0.72],
        [1.12, 0.60],
        [1.12, L.qubitZ],
        [1.04, L.qubitZ]
    ], 0.153, 0.024, 0.012, q2XyMat));
    const q2XyTip = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.013, 0.076), q2XyMat);
    q2XyTip.position.set(1.036, 0.153, L.qubitZ);
    qubitGroup.add(q2XyTip);

    // Separate Shorted-to-Ground Inductive Z-Flux T-Hooks (beside, NEVER touching SQUIDs!)
    const q1ZMat = cadMat(0x60a5fa, { emissive: 0x1d4ed8, emissiveIntensity: 0.18, shininess: 48 });
    const couplerZMat = cadMat(0xf472b6, { emissive: 0xbe185d, emissiveIntensity: 0.22, shininess: 48 });
    const q2ZMat = cadMat(0x60a5fa, { emissive: 0x1d4ed8, emissiveIntensity: 0.18, shininess: 48 });

    qubitGroup.add(buildPolylineRibbon([
        [L.ports.q1Z.dieX, L.ports.q1Z.dieZ - 0.04],
        [-0.52, 0.54],
        [-0.76, 0.54]
    ], 0.153, 0.024, 0.012, q1ZMat));
    qubitGroup.add(buildPolylineRibbon([
        [L.ports.couplerZ.dieX, L.ports.couplerZ.dieZ - 0.04],
        [0.00, 0.70],
        [0.08, 0.60],
        [0.08, 0.39],
        [-0.12, 0.39]
    ], 0.153, 0.024, 0.012, couplerZMat));
    qubitGroup.add(buildPolylineRibbon([
        [L.ports.q2Z.dieX, L.ports.q2Z.dieZ - 0.04],
        [0.52, 0.54],
        [0.76, 0.54]
    ], 0.153, 0.024, 0.012, q2ZMat));

    // Central Flux-Tunable Transmon Coupler Island (rose-magenta planar island in its own moat + grounded silvery Al/AlOₓ SQUID; NO floating torus!)
    const couplerMat = cadMat(0xe85d9e, { emissive: 0xbe185d, emissiveIntensity: 0.30, shininess: 46, specular: 0xfbcfe8 });
    const couplerBar = new THREE.Mesh(new THREE.BoxGeometry(L.couplerW, 0.022, L.couplerD), couplerMat);
    couplerBar.position.set(L.couplerX, 0.158, L.qubitZ);
    const couplerStem = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.24), couplerMat);
    couplerStem.position.set(L.couplerX, 0.158, L.qubitZ - 0.01);
    const couplerSquid = buildGroundedSquid(L.couplerX, L.qubitZ + 0.11, L.qubitZ + 0.195);
    qubitGroup.add(couplerBar, couplerStem, couplerSquid);

    qpuGroup.add(qubitGroup);

    // Floating 3D micro-zoom inset badge cleanly ABOVE the back chassis rim & Bloch spheres (auto-hidden from behind/below!)
    const qpuBadge = makeLabel3D("Planar Sapphire Xmon QPU", "Nb/Ta-on-Sapphire · Rogers PCB");
    qpuBadge.position.set(0, 0.34, -1.60);
    qpuGroup.add(qpuBadge);

    // Compute Pin 11, Pin 12 & centered QPU focusTarget cleanly in world coordinates via localToWorld
    qpuGroup.updateMatrixWorld(true);
    const pin11World = qpuGroup.localToWorld(new THREE.Vector3(-1.38, 0.22, -0.82));
    const qpuCenterWorld = qpuGroup.localToWorld(new THREE.Vector3(0.0, 0.16, 0.0));
    const pin12World = qpuGroup.localToWorld(new THREE.Vector3(0.00, 0.24, -0.18));

    reg({
        id: "qpu-package",
        name: "Wirebonded QPU Box, Rogers PCB & λ/4 Resonators",
        stage: "Micro-Zoom Planar Die (10 mm × 10 mm)",
        realWorldLook: "Gold-plated OFHC copper chassis with 7 perimeter SMP/SMA edge-launchers, dark emerald-slate Rogers RO4350B PCB interposer, coplanar recessed Nb/Ta-on-sapphire die with 7 aligned tapered launch pads and silvery Al wirebonds, Al airbridges across the CPW readout feedline, and two unequal-length λ/4 hanger resonators (shorted elbow → meander → open U-claw).",
        physics: "Unequal resonator lengths multiplex Q1 and Q2 at distinct frequencies (f_r1 ≠ f_r2); dispersive state-dependent shifts ±χ enable single-shot QND readout up the lossless NbTi chain (100+ qubit arrays like Google Willow move control wiring to a 3D flip-chip interposer via indium bumps).",
        focusTarget: [qpuCenterWorld.x, qpuCenterWorld.y, qpuCenterWorld.z],
        focusOffset: [0.0, 2.45, 4.35]
    }, pkgGroup, [pin11World.x, pin11World.y, pin11World.z]);

    reg({
        id: "xmon-coupler",
        name: "Xmon Transmons, Grounded Al/AlOₓ SQUIDs & Coupler",
        stage: "9-State 2-Qutrit DRAG X_π + 40 ns CZ Core",
        realWorldLook: "Cross-shaped Nb/Ta Xmon islands and a rose-tinted central tunable transmon coupler inside dark etched sapphire moats—each bridged to ground by a silvery Al/AlOₓ dc-SQUID (two dark oxide junctions), approached separately by open-ended capacitive XY drive stubs and shorted-to-ground inductive Z-flux T-hooks.",
        physics: "Stage 1 drives a Motzoi DRAG X_π pulse through Q1's capacitive XY stub (cancelling |2⟩ leakage); Stage 2 pulses the central coupler's Z-flux hook to modulate g_eff(t) while Q1/Q2 sit at (or are flux-tuned via their Z lines to) the ω_01^(1) − ω_01^(2) ≈ α_2 resonance for a 40 ns |11⟩↔|02⟩ CZ swap.",
        focusOffset: [0.0, 1.8, 3.2]
    }, qubitGroup, [pin12World.x, pin12World.y, pin12World.z]);

    // =========================================================================
    // STAGE-DISTINCT PULSE VISUALIZATION ORBS (STAGE 1 DRAG / STAGE 2 CZ / STAGE 3 READOUT)
    // =========================================================================
    const xyDriveOrb = createGlowingParticle(0x38bdf8, 0.048, 0.38);
    xyDriveOrb.group.visible = false;
    fridgeGroup.add(xyDriveOrb.group);

    const couplerFluxOrb = createGlowingParticle(0xf472b6, 0.048, 0.38);
    couplerFluxOrb.group.visible = false;
    fridgeGroup.add(couplerFluxOrb.group);

    const q1FluxOrb = createGlowingParticle(0x60a5fa, 0.040, 0.30);
    q1FluxOrb.group.visible = false;
    fridgeGroup.add(q1FluxOrb.group);

    const roInOrb = createGlowingParticle(0x2dd4bf, 0.044, 0.34);
    roInOrb.group.visible = false;
    fridgeGroup.add(roInOrb.group);

    const roOutOrb = createGlowingParticle(0x10b981, 0.052, 0.44);
    roOutOrb.group.visible = false;
    fridgeGroup.add(roOutOrb.group);

    const chipRoOrb = createGlowingParticle(0x34d399, 0.042, 0.34);
    chipRoOrb.group.visible = false;
    qpuGroup.add(chipRoOrb.group);

    const upAxis = new THREE.Vector3(0, 1, 0);
    const tmpVec = new THREE.Vector3();
    const _camToStage = new THREE.Vector3();
    const _stageFrontNormal = new THREE.Vector3(0, Math.cos(0.45), Math.sin(0.45));

    const pulseOrbThemeConfigs = [
        { orb: xyDriveOrb,     darkHalo: 0x38bdf8, lightHalo: 0x0284c7, lightCore: 0x38bdf8 },
        { orb: couplerFluxOrb, darkHalo: 0xf472b6, lightHalo: 0xdb2777, lightCore: 0xf472b6 },
        { orb: q1FluxOrb,      darkHalo: 0x60a5fa, lightHalo: 0x2563eb, lightCore: 0x60a5fa },
        { orb: roInOrb,        darkHalo: 0x2dd4bf, lightHalo: 0x0d9488, lightCore: 0x2dd4bf },
        { orb: roOutOrb,       darkHalo: 0x10b981, lightHalo: 0x059669, lightCore: 0x10b981 },
        { orb: chipRoOrb,      darkHalo: 0x34d399, lightHalo: 0x059669, lightCore: 0x10b981 }
    ];

    function applySceneTheme(theme) {
        state.isLight = theme === "light";
        const isL = state.isLight;

        pulseOrbThemeConfigs.forEach(({ orb, darkHalo, lightHalo, lightCore }) => {
            orb.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
            orb.spriteMat.color.setHex(isL ? lightHalo : darkHalo);
            orb.spriteMat.opacity = isL ? 0.94 : 0.90;
            orb.spriteMat.needsUpdate = true;
            orb.coreMat.color.setHex(isL ? lightCore : 0xffffff);
        });

        [
            { q: q1, darkHex: 0x38bdf8, lightHex: 0x0284c7 },
            { q: q2, darkHex: 0x14b8a6, lightHex: 0x0f766e }
        ].forEach(({ q, darkHex, lightHex }) => {
            const hex = isL ? lightHex : darkHex;
            applyQuantumShellTheme(q.bloch.leakMat, isL, 0xf97316, 0xea580c);
            q.bloch.shellMat.color.setHex(hex);
            q.bloch.shellMat.opacity = isL ? 0.42 : 0.28;
            q.bloch.equatorMat.color.setHex(hex);
            q.bloch.equatorMat.opacity = isL ? 0.90 : 0.78;
            q.bloch.vecMat.color.setHex(hex);
            q.bloch.vecMat.emissive.setHex(hex);
            q.bloch.vecMat.emissiveIntensity = isL ? 0.30 : 0.48;
            q.stemMat.color.setHex(hex);
            q.stemMat.opacity = isL ? 0.54 : 0.34;
        });

        zoomLine.material.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
        zoomLine.material.opacity = isL ? 0.85 : 0.78;
    }

    function orientBlochArrow(bloch, bx, by, bz, p2, elapsed) {
        // Right-handed mapping: (bx, by, bz) -> Three.js (X = bx, Y = bz, Z = -by)
        tmpVec.set(bx, bz, -by);
        const norm = tmpVec.length();
        if (norm > 1e-4) {
            tmpVec.divideScalar(norm);
            bloch.vecGroup.quaternion.setFromUnitVectors(upAxis, tmpVec);
        }
        bloch.vecGroup.scale.setScalar(Math.max(0.16, Math.min(1.0, norm)));
        bloch.leakMat.uniforms.uTime.value = elapsed;
        bloch.leakMat.uniforms.uOpacity.value = Math.min(0.85, p2 * 2.2);
        bloch.leakShell.visible = p2 > 0.002;
        bloch.leakShell.scale.setScalar(0.95 + p2 * 0.55);
    }

    function computePeakOmegaMHz() {
        // 10% -> 24.9 MHz (40 ns), 45% default -> 70.7 MHz (14.1 ns), 100% -> 173 MHz (5.8 ns)
        return 18 + Math.pow(Math.max(0.1, state.pulsePower / 100), 1.35) * 155;
    }

    function restartGateSequence() {
        state.psi.set(createTwoQutritState());
        state.lastObs = observeTwoQutritState(state.psi);
        state.peakOmegaMHz = computePeakOmegaMHz();
        state.gateProgress = 0.0;
        state.gateRunning = true;
        state.readoutProgress = 0.0;
    }

    // Calibrated peak coupler strength for exact 40 ns |11⟩↔|02⟩ 2π CZ swap:
    // ∫ 2√2 g_eff(t) dt = 2π with g_eff = gPeak sin²(πu) => gPeak = √2 π / t_CZ (rad/ns)
    const gPeakCZMHz = ((Math.SQRT2 * Math.PI) / TRANSMON_CZ_DURATION_NS) / (2 * Math.PI * 1e-3);

    return {
        setTheme(theme) {
            applySceneTheme(theme);
        },
        setParam(id, val) {
            state[id] = val;
            restartGateSequence();
        },
        triggerGate() {
            restartGateSequence();
        },
        getTelemetry() {
            const o = state.lastObs;
            const stageTag = state.gateRunning
                ? (state.gateProgress < 0.5 ? "DRAG" : "CZ")
                : (state.readoutProgress > 0 ? "RO" : "Done");
            return [
                { label: `Q1 P(|1⟩) [${stageTag}]`, value: `${(o.q1.p1 * 100).toFixed(1)}%`, warn: !state.gateRunning && o.q1.p1 < 0.85 },
                { label: "Total |2⟩ Leak", value: `${(o.totalLeak * 100).toFixed(2)}%`, warn: (!state.gateRunning && o.totalLeak > 0.02) || o.q1.p2 > 0.04 },
                { label: "Q2 ⟨σ_x⟩ (CZ)", value: `${o.q2.bx >= 0 ? "+" : ""}${o.q2.bx.toFixed(2)}`, warn: !state.gateRunning && o.q2.bx > -0.7 }
            ];
        },
        update(dt, elapsed, camera) {
            let dragEnvVis = 0;
            let czEnvVis = 0;

            if (state.gateRunning && dt > 0) {
                const prevProg = state.gateProgress;
                // Total animated gate sequence spans ~2.6 s (1.3 s Stage 1 DRAG X_π + 1.3 s Stage 2 CZ)
                const nextProg = Math.min(1.0, prevProg + dt * 0.38);
                state.gateProgress = nextProg;
                state.peakOmegaMHz = computePeakOmegaMHz();

                // Stage 1: [0.0, 0.5] -> Smooth raised-cosine Motzoi DRAG X_π pulse on Q1
                if (prevProg < 0.5) {
                    const s0 = prevProg * 2;
                    const s1 = Math.min(1.0, nextProg * 2);
                    const ds = s1 - s0;
                    if (ds > 0) {
                        const sMid = 0.5 * (s0 + s1);
                        const env = evaluateDragEnvelope(sMid, state.peakOmegaMHz, TRANSMON_ALPHA_MHZ, 0.5);
                        const dtNs = ds * env.tgNs;
                        state.lastObs = stepTwoQutritRK4(
                            state.psi,
                            dtNs,
                            state.driveFreq,
                            env.omegaXMHz,
                            env.omegaYMHz,
                            0
                        );
                        dragEnvVis = Math.sin(Math.PI * sMid) ** 2;
                    }
                }

                // Stage 2: [0.5, 1.0] -> 40 ns flux-tunable coupler |11⟩ ↔ |02⟩ CZ exchange
                if (nextProg > 0.5) {
                    const u0 = Math.max(0.0, (prevProg - 0.5) * 2);
                    const u1 = Math.min(1.0, (nextProg - 0.5) * 2);
                    const du = u1 - u0;
                    if (du > 0) {
                        const uMid = 0.5 * (u0 + u1);
                        const sin2U = Math.sin(Math.PI * uMid) ** 2;
                        const dtNs = du * TRANSMON_CZ_DURATION_NS;
                        state.lastObs = stepTwoQutritRK4(
                            state.psi,
                            dtNs,
                            0,
                            0,
                            0,
                            gPeakCZMHz * sin2U
                        );
                        czEnvVis = sin2U;
                    }
                }

                if (nextProg >= 1.0) {
                    state.gateRunning = false;
                    state.readoutProgress = 0.001; // Launch Stage 3 Dispersive Readout!
                }
            } else if (state.gateRunning) {
                // Paused mid-gate: preserve Stage 1 DRAG or Stage 2 CZ envelope cleanly!
                if (state.gateProgress < 0.5) {
                    const sCur = Math.min(1.0, state.gateProgress * 2);
                    dragEnvVis = Math.sin(Math.PI * sCur) ** 2;
                } else {
                    const uCur = Math.min(1.0, (state.gateProgress - 0.5) * 2);
                    czEnvVis = Math.sin(Math.PI * uCur) ** 2;
                }
            } else if (state.readoutProgress > 0 && dt > 0) {
                state.readoutProgress += dt * 0.42;
                if (state.readoutProgress >= 1.0) state.readoutProgress = 0;
            }

            const obs = state.lastObs;
            orientBlochArrow(q1.bloch, obs.q1.bx, obs.q1.by, obs.q1.bz, obs.q1.p2, elapsed);
            orientBlochArrow(q2.bloch, obs.q2.bx, obs.q2.by, obs.q2.bz, obs.q2.p2, elapsed);

            // Stage 1: DRAG X_π microwave pulse down Q1 XY Drive coax (attenuating across 4 K / Still / MXC)
            const inStage1 = state.gateRunning && state.gateProgress > 0 && state.gateProgress < 0.5;
            xyDriveOrb.group.visible = inStage1 && Boolean(q1XyCurve);
            if (xyDriveOrb.group.visible) {
                const u = Math.min(1, state.gateProgress * 2);
                xyDriveOrb.group.position.copy(q1XyCurve.getPointAt(u));
                const attenScale = 0.48 * (1 - 0.58 * u) + 0.12 * dragEnvVis;
                xyDriveOrb.halo.scale.set(attenScale, attenScale, 1);
            }

            // Stage 2: 40 ns CZ fast-flux pulse down Z-Flux NbTi harp (Coupler Z + Q1 Z resonance tuning)
            const inStage2 = state.gateRunning && state.gateProgress >= 0.5;
            couplerFluxOrb.group.visible = inStage2 && Boolean(couplerFluxCurve);
            q1FluxOrb.group.visible = inStage2 && Boolean(q1FluxCurve);
            if (inStage2) {
                const u = Math.min(1, (state.gateProgress - 0.5) * 2);
                if (couplerFluxCurve) {
                    couplerFluxOrb.group.position.copy(couplerFluxCurve.getPointAt(u));
                    const s = 0.36 + 0.16 * czEnvVis;
                    couplerFluxOrb.halo.scale.set(s, s, 1);
                }
                if (q1FluxCurve) {
                    const uQ = Math.min(1, u * 1.15);
                    q1FluxOrb.group.position.copy(q1FluxCurve.getPointAt(uQ));
                    const s = 0.28 + 0.10 * czEnvVis;
                    q1FluxOrb.halo.scale.set(s, s, 1);
                }
            }

            // Stage 3: Dispersive Readout (Readout-IN down -> CPW feedline & λ/4 resonators -> Readout-OUT chain!)
            const rp = state.readoutProgress;
            const inRoIn = rp > 0 && rp <= 0.28;
            const inRoChip = rp >= 0.22 && rp <= 0.52;
            const inRoOut = rp >= 0.44 && rp <= 1.0;

            roInOrb.group.visible = inRoIn && Boolean(roInCurve);
            if (roInOrb.group.visible) {
                const u = Math.min(1, rp / 0.28);
                roInOrb.group.position.copy(roInCurve.getPointAt(u));
                const s = 0.44 * (1 - 0.60 * u);
                roInOrb.halo.scale.set(s, s, 1);
            }

            let chipRoVis = 0;
            chipRoOrb.group.visible = inRoChip;
            if (inRoChip) {
                const u = Math.min(1, Math.max(0, (rp - 0.22) / 0.30));
                chipRoOrb.group.position.set(-1.26 + u * 2.52, 0.178, L.feedZ);
                chipRoVis = Math.sin(Math.PI * u);
                const s = 0.30 + 0.14 * chipRoVis;
                chipRoOrb.halo.scale.set(s, s, 1);
            }

            let twpaBoostVis = 0;
            let hemtBoostVis = 0;
            roOutOrb.group.visible = inRoOut;
            if (inRoOut) {
                const u = Math.min(1, Math.max(0, (rp - 0.44) / 0.56));
                roOutOrb.group.position.copy(readoutOutFullCurve.getPointAt(u));
                // Small at QPU -> +20 dB boost right after JTWPA (uTwpaGain) -> +40 dB boost right after 4 K HEMT (uHemtGain)
                const gainScale = u >= uHemtGain ? 0.64 : (u >= uTwpaGain ? 0.44 : 0.24);
                roOutOrb.halo.scale.set(gainScale, gainScale, 1);
                twpaBoostVis = Math.exp(-Math.pow((u - uTwpaGain) / 0.08, 2));
                hemtBoostVis = Math.exp(-Math.pow((u - uHemtGain) / 0.08, 2));
            }
            jtwpaInnerMat.emissive.setHex(0x10b981);
            jtwpaInnerMat.emissiveIntensity = twpaBoostVis * 0.95;
            hemtBodyMat.emissive.setHex(0x38bdf8);
            hemtBodyMat.emissiveIntensity = hemtBoostVis * 0.90;

            // Highlight matching on-chip circuit elements for each stage!
            q1XyMat.emissiveIntensity = 0.16 + (inStage1 ? 1.45 * dragEnvVis : 0);
            couplerZMat.emissiveIntensity = 0.18 + (inStage2 ? 1.55 * czEnvVis : 0);
            q1ZMat.emissiveIntensity = 0.16 + (inStage2 ? 0.95 * czEnvVis : 0);

            readoutFeedMat.emissiveIntensity = 0.18 + chipRoVis * 1.15;
            res1Mat.emissiveIntensity = 0.18 + chipRoVis * (0.55 + obs.q1.p1 * 0.90);
            res2Mat.emissiveIntensity = 0.18 + chipRoVis * (0.55 + (obs.q2.bx < 0 ? 0.85 : 0.35));

            q1.padMat.emissiveIntensity = 0.20 + obs.q1.p1 * 0.55 + obs.q1.p2 * 0.95;
            q1.padMat.emissive.setHex(obs.q1.p2 > 0.03 ? 0xf97316 : 0x0284c7);
            q2.padMat.emissiveIntensity = 0.20 + (obs.q2.bx < 0 ? 0.48 : 0.16) + obs.q2.p2 * 0.85;
            q2.padMat.emissive.setHex(obs.q2.p2 > 0.08 ? 0xf97316 : 0x0d9488);
            couplerMat.emissiveIntensity = 0.28 + czEnvVis * 1.45;

            // Auto-hide QPU micro-zoom floating badge cleanly from rear 180° & underside views!
            if (camera) {
                _camToStage.subVectors(camera.position, qpuGroup.position);
                qpuBadge.visible = _camToStage.dot(_stageFrontNormal) > 0.0 && _camToStage.z > -1.0;
            }
        }
    };
}
