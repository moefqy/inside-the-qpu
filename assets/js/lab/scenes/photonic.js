// ============================================================================
// 3D SCENE 4: PHOTONIC INTEGRATED QUANTUM CHIP LAB (12 PRECISION PARTS)
// Mechanically grounded 2.5D folded quantum-optics bench + bottom-up 0.8 K
// cutaway SNSPD cryostat + dead-level symmetric right-hand Micro-Zoom Si₃N₄
// Photonic QPU Die (unified with Superconducting / Trapped Ions / Neutral Atoms):
//   1. 775 nm Pumped Type-II PPKTP SPDC Pair Source (oven, dichroic + pump
//      dump, 3.0 nm Gaussian BPF, PBS)
//   2. Motorized HOM Optical Delay Trombone (moves 1:1 with Δτ ∈ [-2.5,+2.5] ps),
//      λ/2 V→H waveplate, dual launchers & 3-paddle FPCs ("Mickey Mouse ears")
//   3. 300 K TEC-Stabilized Si₃N₄ PIC Submount (grounded finned heatsink,
//      white alumina Peltier w/ visible Bi₂Te₃ pellets + DC leads, OFHC gold
//      submount, green heater PCB, Samtec/FFC header, N/S wirebonds ONLY)
//   4. 8° Si V-Groove + Pyrex Lid FAUs w/ UV-epoxy beads, grounded 3-axis
//      Thorlabs stages & blue PM-1550 relay fibers (green FC/APC boots)
//      crossing the open 300 K → 0.8 K thermal break into side bulkhead
//   5. Grounded 5 m / 25 ns Yellow SMF-28 Time-Multiplexed Fiber Delay Spool
//   6. Grounded Bottom-Up 0.8 K Cutaway Cryostat (noRaycast glass, 300 K SS,
//      40 K brushed Al shield, 4 K fiber thermalization coils, 0.8 K sorption
//      gold plate + clean .lab-temp-label stage tags)
//   7. 0.8 K Meandering Amorphous MoSi/WSi Threshold SNSPDs (D₀, D₁) in gold
//      OFHC ferrule blocks w/ zirconia ferrules & cryo SMP coax pigtails
//   8. Cryo-Top SMA RF Feedthroughs → DC+RF Bias-Tees → LNAs → Grounded
//      Benchtop FPGA Time Tagger (200 ps) w/ live synced D₀/D₁/Coinc LEDs
//   9. Dead-Level Symmetric Micro-Zoom Si₃N₄ QPU Die (clean optical facets,
//      N/S wirebonds, 4-mode Clements mesh, 0-crossing spiral, Bragg tap)
//  10. 50:50 Evanescent Directional Couplers (BS₁, BS₂) w/ theme-aware halos
//  11. Deep Air-Trenched TiN Thermo-Optic Phase Shifter (P_π = 18 mW, ΔT_π =
//      39.9 K) + lower-arm thermal-balance dummy trace (vs cryo BTO Pockels)
//  12. Unified-Timeline 1550 nm SWIR False-Color Wavepackets (HOM stagger →
//      true coherent NOON superposition w/ 2φ shimmer → exact SNSPD click!)
// ============================================================================

import * as THREE from "three";
import {
    cadMat,
    PHOTONIC_PIC_LAYOUT,
    getPhotonicMziRailPoints,
    getPhotonicSpiralPoints,
    getPhotonicPicDieTexture,
    getGoldPlateDiskTexture,
    getAluminumPlateDiskTexture,
    createVolumetricLaserMaterial,
    applyLaserTheme,
    createGlowingParticle
} from "../materials.js";
import { makeLabel3D } from "../scene-manager.js";
import { evaluatePhotonicLab } from "../../physics/quantum-solvers.js";

function createWaveguideRibbon(curve, width = 0.048, height = 0.022, segments = 68) {
    const positions = [];
    const indices = [];
    const up = new THREE.Vector3(0, 1, 0);
    const side = new THREE.Vector3();
    const hw = width * 0.5;
    const hh = height * 0.5;

    for (let i = 0; i <= segments; i++) {
        const u = i / segments;
        const p = curve.getPointAt(u);
        const t = curve.getTangentAt(u);
        side.crossVectors(up, t);
        if (side.lengthSq() < 1e-8) side.set(0, 0, 1);
        else side.normalize();

        positions.push(
            p.x - side.x * hw, p.y - hh, p.z - side.z * hw,
            p.x + side.x * hw, p.y - hh, p.z + side.z * hw,
            p.x + side.x * hw, p.y + hh, p.z + side.z * hw,
            p.x - side.x * hw, p.y + hh, p.z - side.z * hw
        );

        if (i < segments) {
            const a = i * 4;
            const b = (i + 1) * 4;
            indices.push(a + 2, b + 2, b + 3, a + 2, b + 3, a + 3);
            indices.push(a + 1, b + 1, b + 2, a + 1, b + 2, a + 2);
            indices.push(a + 3, b + 3, b + 0, a + 3, b + 0, a + 0);
            indices.push(a + 0, b + 0, b + 1, a + 0, b + 1, a + 1);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
}

function addBoltRing(parent, cx, y, cz, radius, count, boltR, boltH, mat) {
    const geo = new THREE.CylinderGeometry(boltR, boltR, boltH, 6);
    for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const m = new THREE.Mesh(geo, mat);
        m.position.set(cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius);
        parent.add(m);
    }
}

function makeBeamBetween(pA, pB, rA, rB, mat, segs = 10) {
    const dir = pB.clone().sub(pA);
    const len = Math.max(0.01, dir.length());
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rB, rA, len, segs, 1, true), mat);
    mesh.position.copy(pA).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    mesh.userData.noRaycast = true;
    return mesh;
}

function updateBeamBetween(mesh, pA, pB) {
    const dir = pB.clone().sub(pA);
    const len = Math.max(0.008, dir.length());
    mesh.position.copy(pA).addScaledVector(dir, 0.5);
    mesh.scale.set(1, len, 1);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

export function buildPhotonicScene(root, initialParams = {}, anatomy = null) {
    const initPhi = Number.isFinite(initialParams.phaseShift) ? initialParams.phaseShift : 90;
    const initDelay = Number.isFinite(initialParams.homDelay) ? initialParams.homDelay : 0.0;

    const state = {
        phaseShift: initPhi,
        homDelay: initDelay,
        photonProgress: 0.06,
        burstSpeed: 0.24,
        shotOutcome: "20",
        shotCounted: false,
        stats: { shots: 0, nBunched: 0, nCoinc: 0 },
        lastOptics: evaluatePhotonicLab(initPhi, initDelay),
        isLight: false
    };

    const reg = (info, obj, pinPos) => anatomy?.registerPart(info, obj, pinPos);
    const P = PHOTONIC_PIC_LAYOUT;

    // Grounded Optical Breadboard & Bench Constants
    const FLOOR_Y = -2.65;
    const BENCH_Z = 0.75;
    const BEAM_Y = -1.65;

    // =========================================================================
    // HIGH-CONTRAST LIGHT STUDIO & DARK LAB CAD MATERIAL PALETTE
    // =========================================================================
    const stainlessMat = cadMat(0xc4d0de, { shininess: 56, specular: 0xf1f5f9, side: THREE.DoubleSide });
    const silverMetalMat = cadMat(0xdce5f0, { shininess: 64, specular: 0xffffff });
    const darkSteelMat = cadMat(0x526175, { shininess: 46, specular: 0xcbd5e1 });
    const gunmetalMat = cadMat(0x3a4759, { shininess: 40, specular: 0x94a3b8 });
    const anodizedMat = cadMat(0x232d3d, { shininess: 30, specular: 0x64748b });
    const copperMat = cadMat(0xd6733e, { shininess: 50, specular: 0xffdec2 });
    const brassMat = cadMat(0xdca724, { shininess: 50, specular: 0xfff0b8 });
    const goldMat = cadMat(0xf2c138, { shininess: 54, specular: 0xfff5cc });
    const goldPlateTopMat = cadMat(0xffffff, { map: getGoldPlateDiskTexture(), shininess: 46, specular: 0xfff5cc });
    const goldPlateSideMat = cadMat(0xcf9416, { shininess: 48, specular: 0xffe699 });
    const alPlateTopMat = cadMat(0xffffff, { map: getAluminumPlateDiskTexture(), shininess: 46, specular: 0xf1f5f9 });
    const alPlateSideMat = cadMat(0x9aa8ba, { shininess: 48, specular: 0xe2e8f0, side: THREE.DoubleSide });
    const pcbGreenMat = cadMat(0x0d6b4e, { shininess: 30, specular: 0x6ee7b7 });
    const ceramicAluminaMat = cadMat(0xf1f5f9, { shininess: 22, specular: 0xffffff });
    const zirconiaMat = cadMat(0xf8fafc, { shininess: 45, specular: 0xffffff });
    const g10Mat = cadMat(0x6d8c5a, { shininess: 24, specular: 0xa7c495 });
    const biTePelletMat = cadMat(0x334155, { shininess: 42, specular: 0x94a3b8 });
    const bluePmFiberMat = cadMat(0x2563eb, { shininess: 36, specular: 0x93c5fd });
    const greenApcBootMat = cadMat(0x16a34a, { shininess: 34, specular: 0x86efac });
    const yellowSmfMat = cadMat(0xeab308, { shininess: 34, specular: 0xfef08a });
    const redFiberMat = cadMat(0xdc2626, { shininess: 30, specular: 0xfca5a5 });
    const blackWireMat = cadMat(0x1e293b, { shininess: 24, specular: 0x64748b });
    const ffcGreyMat = cadMat(0xcbd5e1, { shininess: 20, specular: 0xf8fafc });
    const silicaFiberMat = cadMat(0xe0f2fe, { transparent: true, opacity: 0.80, shininess: 65 });
    const pyrexLidMat = cadMat(0xbae6fd, { transparent: true, opacity: 0.44, shininess: 72, specular: 0xffffff, depthWrite: false });
    const uvEpoxyMat = cadMat(0x38bdf8, { transparent: true, opacity: 0.56, emissive: 0x0284c7, emissiveIntensity: 0.22, depthWrite: false });
    const mirrorFaceMat = cadMat(0xe2e8f0, { emissive: 0x38bdf8, emissiveIntensity: 0.14, shininess: 85, specular: 0xffffff });
    const arOpticMat = cadMat(0x38bdf8, { transparent: true, opacity: 0.42, shininess: 75, specular: 0xffffff, depthWrite: false });
    const dichroicMat = cadMat(0xf472b6, { transparent: true, opacity: 0.50, side: THREE.DoubleSide, depthWrite: false, emissive: 0xdb2777, emissiveIntensity: 0.25 });
    const ppktpCrystalMat = cadMat(0xfda4af, { transparent: true, opacity: 0.78, emissive: 0xe11d48, emissiveIntensity: 0.38, shininess: 80, specular: 0xffffff });
    const pbsCubeMat = cadMat(0x93c5fd, { transparent: true, opacity: 0.36, shininess: 85, specular: 0xffffff, depthWrite: false });
    const darkTrenchMat = cadMat(0x03060f, { shininess: 12 });
    const dummyTinMat = cadMat(0x64748b, { shininess: 38, specular: 0x94a3b8 });
    const wgMat = cadMat(0x38bdf8, { emissive: 0x0284c7, emissiveIntensity: 0.38, shininess: 52, specular: 0xe0f2fe });
    const pickInvisibleMat = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.0, depthWrite: false });

    // Grounded Bench Post / Pedestal Helpers (EVERY mount hits FLOOR_Y = -2.65 solidly!)
    function addGroundedPost(parent, x, topY, z, rTop = 0.044, rBot = 0.056, footR = 0.13) {
        const footH = 0.07;
        const postBotY = FLOOR_Y + footH * 0.8;
        const postH = Math.max(0.05, topY - postBotY);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, postH, 10), stainlessMat);
        post.position.set(x, postBotY + postH * 0.5, z);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(rBot * 1.45, rBot * 1.45, 0.12, 10), anodizedMat);
        collar.position.set(x, FLOOR_Y + footH + 0.06, z);
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(footR * 0.90, footR, footH, 12), anodizedMat);
        foot.position.set(x, FLOOR_Y + footH * 0.5, z);
        parent.add(post, collar, foot);
    }

    function addGroundedMirror(parent, x, y, z, rotY, mirrorW = 0.22, mirrorH = 0.22) {
        const g = new THREE.Group();
        g.position.set(x, y, z);
        g.rotation.y = rotY;
        const back = new THREE.Mesh(new THREE.BoxGeometry(mirrorW + 0.05, mirrorH + 0.05, 0.055), anodizedMat);
        back.position.z = -0.025;
        const face = new THREE.Mesh(new THREE.BoxGeometry(mirrorW, mirrorH, 0.024), mirrorFaceMat);
        face.position.z = 0.012;
        const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.06, 8), brassMat);
        knob.rotation.x = Math.PI / 2;
        knob.position.set(mirrorW * 0.35, mirrorH * 0.35, -0.075);
        g.add(back, face, knob);
        parent.add(g);
        addGroundedPost(parent, x, y - mirrorH * 0.5 - 0.02, z, 0.038, 0.048, 0.11);
        return g;
    }

    // Shared volumetric laser materials (all theme-aware via applyLaserTheme!)
    const pump775Mat = createVolumetricLaserMaterial(0xdc2626, 0.72, 9.0);
    const spdc1550Mat = createVolumetricLaserMaterial(0xf472b6, 0.44, 6.0);
    const trombone1550Mat = createVolumetricLaserMaterial(0x38bdf8, 0.44, 6.5);
    const evanescentMat1 = createVolumetricLaserMaterial(0x38bdf8, 0.24, 10.0);
    const evanescentMat2 = createVolumetricLaserMaterial(0xf472b6, 0.24, 10.0);

    // =========================================================================
    // PART 1: 775 nm PUMPED TYPE-II PPKTP SPDC PAIR SOURCE (x ∈ [-4.85, -3.25])
    // =========================================================================
    const spdcGroup = new THREE.Group();

    // 1a) 775 nm Deep-Red Pump Fiber Collimator (x = -4.78)
    const pumpCol = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.088, 0.28, 14), gunmetalMat);
    pumpCol.rotation.z = Math.PI / 2;
    pumpCol.position.set(-4.74, BEAM_Y, BENCH_Z);
    const pumpRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.088, 0.016, 6, 16),
        cadMat(0xdc2626, { emissive: 0xb91c1c, emissiveIntensity: 0.45 })
    );
    pumpRing.rotation.y = Math.PI / 2;
    pumpRing.position.set(-4.63, BEAM_Y, BENCH_Z);
    const pumpApc = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.038, 0.10, 8), greenApcBootMat);
    pumpApc.rotation.z = Math.PI / 2;
    pumpApc.position.set(-4.92, BEAM_Y, BENCH_Z);
    addGroundedPost(spdcGroup, -4.74, BEAM_Y - 0.08, BENCH_Z, 0.044, 0.056, 0.13);

    // Red-jacketed 775 nm pump fiber curving down to grounded bench bulkhead
    const pumpFiberCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.96, BEAM_Y, BENCH_Z),
        new THREE.Vector3(-5.16, BEAM_Y - 0.18, BENCH_Z + 0.16),
        new THREE.Vector3(-5.10, FLOOR_Y + 0.42, BENCH_Z + 0.30),
        new THREE.Vector3(-4.96, FLOOR_Y + 0.08, BENCH_Z + 0.28)
    ]);
    const pumpFiber = new THREE.Mesh(new THREE.TubeGeometry(pumpFiberCurve, 18, 0.017, 6, false), redFiberMat);
    const pumpBlk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.14), anodizedMat);
    pumpBlk.position.set(-4.96, FLOOR_Y + 0.045, BENCH_Z + 0.28);
    spdcGroup.add(pumpCol, pumpRing, pumpApc, pumpFiber, pumpBlk);

    // 1b) TEC Crystal Oven + Visible Type-II PPKTP Crystal (x = -4.28)
    const ovenX = -4.28;
    const ovenHeatsink = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.16, 0.42), anodizedMat);
    ovenHeatsink.position.set(ovenX, BEAM_Y - 0.20, BENCH_Z);
    const ovenBodyBot = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.34), copperMat);
    ovenBodyBot.position.set(ovenX, BEAM_Y - 0.095, BENCH_Z);
    const ovenBodyTop = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.34), brassMat);
    ovenBodyTop.position.set(ovenX, BEAM_Y + 0.105, BENCH_Z);
    const ovenBackWall = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.14, 0.09), copperMat);
    ovenBackWall.position.set(ovenX, BEAM_Y + 0.01, BENCH_Z - 0.125);
    // Visible glowing Type-II PPKTP crystal bar inside the open front oven slot!
    const ppktpCrystal = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.075, 0.11), ppktpCrystalMat);
    ppktpCrystal.position.set(ovenX, BEAM_Y, BENCH_Z + 0.02);
    const ovenCapL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.30), brassMat);
    ovenCapL.position.set(ovenX - 0.22, BEAM_Y + 0.01, BENCH_Z);
    const ovenCapR = ovenCapL.clone();
    ovenCapR.position.x = ovenX + 0.22;
    addGroundedPost(spdcGroup, ovenX, BEAM_Y - 0.27, BENCH_Z, 0.056, 0.070, 0.16);
    spdcGroup.add(ovenHeatsink, ovenBodyBot, ovenBodyTop, ovenBackWall, ppktpCrystal, ovenCapL, ovenCapR);

    // 1c) 775/1550 nm Dichroic Mirror (45° at x = -3.82) + Grounded Finned Pump Dump (z = 0.36)
    const dichX = -3.82;
    const dichFrame = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.024, 8, 20), anodizedMat);
    dichFrame.position.set(dichX, BEAM_Y, BENCH_Z);
    dichFrame.rotation.y = -Math.PI / 4;
    const dichGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, 0.022, 18), dichroicMat);
    dichGlass.rotation.x = Math.PI / 2;
    dichGlass.rotation.z = Math.PI / 4;
    dichGlass.position.set(dichX, BEAM_Y, BENCH_Z);
    addGroundedPost(spdcGroup, dichX, BEAM_Y - 0.14, BENCH_Z, 0.038, 0.048, 0.11);

    // Finned anodized 775 nm pump beam dump catching the reflected -Z pump ray!
    const dumpZ = BENCH_Z - 0.40;
    const dumpCan = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.22, 12), anodizedMat);
    dumpCan.rotation.x = Math.PI / 2;
    dumpCan.position.set(dichX, BEAM_Y, dumpZ);
    for (let f = -1; f <= 1; f++) {
        const fin = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.024, 12), darkSteelMat);
        fin.rotation.x = Math.PI / 2;
        fin.position.set(dichX, BEAM_Y, dumpZ - 0.05 + f * 0.05);
        spdcGroup.add(fin);
    }
    addGroundedPost(spdcGroup, dichX, BEAM_Y - 0.11, dumpZ, 0.040, 0.050, 0.12);
    spdcGroup.add(dichFrame, dichGlass, dumpCan);

    // 1d) 3.0 nm Gaussian Bandpass Filter (BPF, x = -3.56) -> sets σ_t = 0.5006 ps, HOM FWHM = 1.667 ps!
    const bpfX = -3.56;
    const bpfRing = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.026, 8, 20), brassMat);
    bpfRing.rotation.y = Math.PI / 2;
    bpfRing.position.set(bpfX, BEAM_Y, BENCH_Z);
    const bpfGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.022, 16), arOpticMat);
    bpfGlass.rotation.z = Math.PI / 2;
    bpfGlass.position.set(bpfX, BEAM_Y, BENCH_Z);
    addGroundedPost(spdcGroup, bpfX, BEAM_Y - 0.13, BENCH_Z, 0.036, 0.046, 0.10);
    spdcGroup.add(bpfRing, bpfGlass);

    // 1e) Polarizing Beam Splitter (PBS) Cube (x = -3.32) separating Type-II H (+X) & V (-Z)!
    const pbsX = -3.32;
    const pbsPlatform = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.28), anodizedMat);
    pbsPlatform.position.set(pbsX, BEAM_Y - 0.135, BENCH_Z);
    const pbsCube = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.22), pbsCubeMat);
    pbsCube.position.set(pbsX, BEAM_Y, BENCH_Z);
    const pbsDiag = new THREE.Mesh(new THREE.PlaneGeometry(0.29, 0.21), dichroicMat);
    pbsDiag.position.set(pbsX, BEAM_Y, BENCH_Z);
    pbsDiag.rotation.y = Math.PI / 4;
    const pbsEdges = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.BoxGeometry(0.22, 0.22, 0.22)),
        new THREE.LineBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.72 })
    );
    pbsEdges.position.set(pbsX, BEAM_Y, BENCH_Z);
    addGroundedPost(spdcGroup, pbsX, BEAM_Y - 0.16, BENCH_Z, 0.042, 0.052, 0.12);
    spdcGroup.add(pbsPlatform, pbsCube, pbsDiag, pbsEdges);

    // Steering mirror at (-3.32, BEAM_Y, 0.44) sending PBS V-arm +X into HOM trombone!
    const ARM0_Z = 0.44;
    const ARM1_Z = 0.80;
    addGroundedMirror(spdcGroup, pbsX, BEAM_Y, ARM0_Z, Math.PI / 4, 0.18, 0.18);

    // 775 nm pump beams & collinear 1550 nm SPDC beam (all noRaycast!)
    const pumpBeamMain = makeBeamBetween(
        new THREE.Vector3(-4.60, BEAM_Y, BENCH_Z),
        new THREE.Vector3(dichX, BEAM_Y, BENCH_Z),
        0.024, 0.024, pump775Mat
    );
    const pumpBeamDump = makeBeamBetween(
        new THREE.Vector3(dichX, BEAM_Y, BENCH_Z),
        new THREE.Vector3(dichX, BEAM_Y, dumpZ + 0.10),
        0.022, 0.026, pump775Mat
    );
    const spdcCollinearBeam = makeBeamBetween(
        new THREE.Vector3(ovenX + 0.19, BEAM_Y, BENCH_Z),
        new THREE.Vector3(pbsX, BEAM_Y, BENCH_Z),
        0.022, 0.022, spdc1550Mat
    );
    const spdcPbsVLeg = makeBeamBetween(
        new THREE.Vector3(pbsX, BEAM_Y, BENCH_Z),
        new THREE.Vector3(pbsX, BEAM_Y, ARM0_Z),
        0.018, 0.018, trombone1550Mat
    );
    spdcGroup.add(pumpBeamMain, pumpBeamDump, spdcCollinearBeam, spdcPbsVLeg);
    root.add(spdcGroup);

    reg({
        id: "spdc-source",
        name: "775 nm Pumped Type-II PPKTP SPDC Pair Source",
        stage: "300 K Optical Bench · 1550 nm Degenerate Pair Source",
        realWorldLook: "Red-fiber 775 nm pump collimator driving a copper/brass TEC-stabilized Type-II PPKTP crystal oven, followed by a 45° 775/1550 nm dichroic + finned pump dump, 3.0 nm Gaussian bandpass filter, and polarizing beam splitter (PBS).",
        physics: "Quasi-phase-matched χ⁽²⁾ Type-II SPDC generates orthogonal H+V 1550 nm photon pairs. The 3.0 nm Gaussian BPF fixes Δν_FWHM = 374.35 GHz (transform-limited σ_t = 0.5006 ps), directly setting the 1.667 ps HOM dip FWHM.",
        focusOffset: [1.6, 1.35, 3.2]
    }, spdcGroup, [-4.28, -1.04, 0.92]);

    // =========================================================================
    // PART 2: MOTORIZED HOM OPTICAL DELAY STAGE, λ/2 WAVEPLATE & 3-PADDLE FPCs
    //         (x ∈ [-3.05, -1.55], carriage moves 1-to-1 with state.homDelay!)
    // =========================================================================
    const homGroup = new THREE.Group();

    // 2a) Fixed 45° trombone entry & exit mirrors along Arm 0 (z = 0.44)
    const TROMB_X0 = -2.76;
    const TROMB_X1 = -2.32;
    const TROMB_CX = (TROMB_X0 + TROMB_X1) * 0.5; // -2.54
    addGroundedMirror(homGroup, TROMB_X0, BEAM_Y, ARM0_Z, -Math.PI * 0.75, 0.17, 0.17);
    addGroundedMirror(homGroup, TROMB_X1, BEAM_Y, ARM0_Z, Math.PI * 0.75, 0.17, 0.17);

    // 2b) Grounded Motorized Micrometer Linear Delay Rail (along Z at x = -2.54, z ∈ [-0.30, +0.26])
    const stageBaseH = 0.14;
    const stageTopY = BEAM_Y - 0.16; // -1.81
    const stageRail = new THREE.Mesh(new THREE.BoxGeometry(0.64, stageBaseH, 0.66), anodizedMat);
    stageRail.position.set(TROMB_CX, stageTopY - stageBaseH * 0.5, -0.02);
    // Twin precision stainless linear guide shafts + central leadscrew
    [-0.24, 0.24].forEach(ox => {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), silverMetalMat);
        shaft.rotation.x = Math.PI / 2;
        shaft.position.set(TROMB_CX + ox, stageTopY + 0.015, -0.02);
        homGroup.add(shaft);
    });
    const leadScrew = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.68, 8), brassMat);
    leadScrew.rotation.x = Math.PI / 2;
    leadScrew.position.set(TROMB_CX, stageTopY + 0.015, -0.04);
    // Motorized micrometer actuator barrel on the -Z rear end of the linear rail
    const microActuator = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.26, 14), darkSteelMat);
    microActuator.rotation.x = Math.PI / 2;
    microActuator.position.set(TROMB_CX, stageTopY - 0.02, -0.46);
    const microDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.14, 14), silverMetalMat);
    microDrum.rotation.x = Math.PI / 2;
    microDrum.position.set(TROMB_CX, stageTopY - 0.02, -0.62);
    const microCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.035, 14), brassMat);
    microCollar.rotation.x = Math.PI / 2;
    microCollar.position.set(TROMB_CX, stageTopY - 0.02, -0.35);

    // Solid grounded pedestal column under the linear delay stage to FLOOR_Y = -2.65!
    const stagePedH = (stageTopY - stageBaseH) - FLOOR_Y;
    const stagePed = new THREE.Mesh(new THREE.BoxGeometry(0.56, stagePedH, 0.56), gunmetalMat);
    stagePed.position.set(TROMB_CX, FLOOR_Y + stagePedH * 0.5, -0.02);
    const stageFoot = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.07, 0.72), anodizedMat);
    stageFoot.position.set(TROMB_CX, FLOOR_Y + 0.035, -0.02);
    homGroup.add(stageRail, leadScrew, microActuator, microDrum, microCollar, stagePed, stageFoot);

    // 2c) Moving Retroreflector Trombone Carriage (translates cleanly along Z with homDelay!)
    const TROMB_BASE_Z = 0.00;
    const delayCarriageGroup = new THREE.Group();
    delayCarriageGroup.position.set(TROMB_CX, BEAM_Y, TROMB_BASE_Z);
    const carriagePlate = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.065, 0.24), silverMetalMat);
    carriagePlate.position.set(0, -0.125, 0);
    // Twin 45° rooftop retroreflector mirrors forming a precision 90° U-turn
    [-0.22, 0.22].forEach((ox, idx) => {
        const mGrp = new THREE.Group();
        mGrp.position.set(ox, 0, 0);
        mGrp.rotation.y = idx === 0 ? Math.PI / 4 : -Math.PI / 4;
        const mBack = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.21, 0.048), anodizedMat);
        mBack.position.z = -0.024;
        const mFace = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.18, 0.020), mirrorFaceMat);
        mFace.position.z = 0.010;
        const mStem = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.030, 0.09, 8), brassMat);
        mStem.position.set(0, -0.085, -0.02);
        mGrp.add(mBack, mFace, mStem);
        delayCarriageGroup.add(mGrp);
    });
    homGroup.add(delayCarriageGroup);

    // Dynamic free-space beams through Arm 0 trombone (stretch/compress live with carriage!)
    const arm0InBeam = makeBeamBetween(
        new THREE.Vector3(pbsX, BEAM_Y, ARM0_Z),
        new THREE.Vector3(TROMB_X0, BEAM_Y, ARM0_Z),
        0.016, 0.016, trombone1550Mat
    );
    const trombLegIn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 8, 1, true), trombone1550Mat);
    trombLegIn.userData.noRaycast = true;
    const trombCross = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 8, 1, true), trombone1550Mat);
    trombCross.userData.noRaycast = true;
    const trombLegOut = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 8, 1, true), trombone1550Mat);
    trombLegOut.userData.noRaycast = true;
    const arm0OutBeam = makeBeamBetween(
        new THREE.Vector3(TROMB_X1, BEAM_Y, ARM0_Z),
        new THREE.Vector3(-1.86, BEAM_Y, ARM0_Z),
        0.016, 0.016, trombone1550Mat
    );
    homGroup.add(arm0InBeam, trombLegIn, trombCross, trombLegOut, arm0OutBeam);

    // 2d) λ/2 Half-Waveplate (V → H / TE₀) in Brass Rotation Collar at x = -2.08, z = ARM0_Z
    const hwpX = -2.08;
    const hwpMount = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.024, 8, 20), brassMat);
    hwpMount.rotation.y = Math.PI / 2;
    hwpMount.position.set(hwpX, BEAM_Y, ARM0_Z);
    const hwpGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.020, 16), arOpticMat);
    hwpGlass.rotation.z = Math.PI / 2;
    hwpGlass.position.set(hwpX, BEAM_Y, ARM0_Z);
    addGroundedPost(homGroup, hwpX, BEAM_Y - 0.12, ARM0_Z, 0.034, 0.044, 0.10);
    homGroup.add(hwpMount, hwpGlass);

    // 2e) Lower Reference Arm 1 (H-arm) steering into Arm 1 fiber launcher (z = ARM1_Z = 0.80)
    const arm1Beam = makeBeamBetween(
        new THREE.Vector3(pbsX, BEAM_Y, BENCH_Z),
        new THREE.Vector3(-1.86, BEAM_Y, ARM1_Z),
        0.016, 0.016, spdc1550Mat
    );
    homGroup.add(arm1Beam);

    // 2f) Dual Aspheric PM-1550 Fiber Launchers (x = -1.86, z = 0.44 & 0.80) w/ Green 8° FC/APC Boots!
    [ARM0_Z, ARM1_Z].forEach(lz => {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.072, 0.22, 12), gunmetalMat);
        barrel.rotation.z = Math.PI / 2;
        barrel.position.set(-1.86, BEAM_Y, lz);
        const lensRim = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 14), brassMat);
        lensRim.rotation.y = Math.PI / 2;
        lensRim.position.set(-1.97, BEAM_Y, lz);
        const apcBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.022, 0.11, 8), greenApcBootMat);
        apcBoot.rotation.z = Math.PI / 2;
        apcBoot.position.set(-1.70, BEAM_Y, lz);
        addGroundedPost(homGroup, -1.86, BEAM_Y - 0.07, lz, 0.036, 0.046, 0.10);
        homGroup.add(barrel, lensRim, apcBoot);
    });

    // 2g) Twin 3-Paddle Fiber Polarization Controllers ("Mickey Mouse Ears") at x = -1.48, z = 0.34 & 0.90!
    function buildThreePaddleFpc(fx, fz) {
        const g = new THREE.Group();
        const baseBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.055, 0.11), anodizedMat);
        baseBar.position.set(fx, BEAM_Y - 0.15, fz);
        g.add(baseBar);
        addGroundedPost(g, fx, BEAM_Y - 0.18, fz, 0.038, 0.048, 0.11);
        [-0.10, 0.0, 0.10].forEach((ox, idx) => {
            const paddle = new THREE.Group();
            paddle.position.set(fx + ox, BEAM_Y - 0.12, fz);
            paddle.rotation.z = (idx - 1) * 0.28;
            paddle.rotation.y = (idx - 1) * 0.24;
            const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.016, 0.09, 6), silverMetalMat);
            stem.position.y = 0.045;
            const ear = new THREE.Mesh(new THREE.TorusGeometry(0.078, 0.016, 8, 18), anodizedMat);
            ear.position.y = 0.155;
            const fiberLoop = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.010, 6, 18), bluePmFiberMat);
            fiberLoop.position.y = 0.155;
            paddle.add(stem, ear, fiberLoop);
            g.add(paddle);
        });
        return g;
    }
    homGroup.add(buildThreePaddleFpc(-1.46, 0.36), buildThreePaddleFpc(-1.46, 0.94));
    root.add(homGroup);

    reg({
        id: "hom-delay-fpc",
        name: "HOM Motorized Optical Delay Stage & 3-Paddle FPCs",
        stage: "Sub-Picosecond Δτ Overlap (−2.5..+2.5 ps) & TE₀ Polarization",
        realWorldLook: "Grounded motorized micrometer trombone stage moving live with Δτ, a brass λ/2 waveplate (V→H), dual aspheric fiber launchers with green 8° FC/APC boots, and iconic 3-paddle ('Mickey Mouse ear') fiber polarization controllers on blue PM-1550 patch cords.",
        physics: "Matches optical path length within <100 µm so the two 3.0 nm wavepackets overlap temporally inside BS₁: V(Δτ) = V_max exp(−Δτ² / 4σ_t²) with 1.667 ps dip FWHM, while λ/2 + FPCs lock both rails to chip TE₀ mode.",
        focusOffset: [1.5, 1.45, 3.2]
    }, homGroup, [-2.62, -1.32, 0.72]);

    // =========================================================================
    // PART 3: 300 K Si₃N₄ PIC SUBMOUNT, PELTIER TEC & HEATER-DRIVER PCB (x = -0.15)
    //         Strictly grounded to FLOOR_Y = -2.65; N/S wirebonds ONLY!
    // =========================================================================
    const picSubGroup = new THREE.Group();
    const PIC_X = -0.15;
    const PIC_DIE_W = 0.84;
    const PIC_DIE_D = 0.60;

    // 3a) Grounded Finned Black-Anodized Heatsink (y = -2.65 .. -2.14)
    const hsBase = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 1.08), anodizedMat);
    hsBase.position.set(PIC_X, FLOOR_Y + 0.08, BENCH_Z);
    const hsTop = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.08, 1.04), gunmetalMat);
    hsTop.position.set(PIC_X, -2.18, BENCH_Z);
    picSubGroup.add(hsBase, hsTop);
    for (let f = -5; f <= 5; f++) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.28, 1.04), anodizedMat);
        fin.position.set(PIC_X + f * 0.125, FLOOR_Y + 0.30, BENCH_Z);
        picSubGroup.add(fin);
    }

    // 3b) White Alumina Peltier TEC Sandwich w/ Visible Bi₂Te₃ Pellets + Red/Black DC Leads (y = -2.14 .. -1.94)
    const tecBot = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.042, 0.84), ceramicAluminaMat);
    tecBot.position.set(PIC_X, -2.12, BENCH_Z);
    const tecTop = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.042, 0.84), ceramicAluminaMat);
    tecTop.position.set(PIC_X, -1.96, BENCH_Z);
    picSubGroup.add(tecBot, tecTop);
    for (let px = -3; px <= 3; px++) {
        [-0.34, 0.34].forEach(pz => {
            const pellet = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.115, 0.075), biTePelletMat);
            pellet.position.set(PIC_X + px * 0.145, -2.04, BENCH_Z + pz);
            picSubGroup.add(pellet);
        });
    }
    // Red & Black TEC DC power leads curving cleanly down to grounded bench terminal block
    const tecTerm = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.16), anodizedMat);
    tecTerm.position.set(PIC_X - 0.38, FLOOR_Y + 0.04, BENCH_Z + 0.72);
    picSubGroup.add(tecTerm);
    [[-0.04, redFiberMat], [0.04, blackWireMat]].forEach(([ox, mat]) => {
        const leadCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(PIC_X - 0.32 + ox, -2.04, BENCH_Z + 0.42),
            new THREE.Vector3(PIC_X - 0.35 + ox, -2.26, BENCH_Z + 0.62),
            new THREE.Vector3(PIC_X - 0.38 + ox, FLOOR_Y + 0.08, BENCH_Z + 0.72)
        ]);
        picSubGroup.add(new THREE.Mesh(new THREE.TubeGeometry(leadCurve, 12, 0.014, 6, false), mat));
    });

    // 3c) Gold-Plated OFHC Copper Submount (y = -1.94 .. -1.80)
    const ofhcBlock = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.14, 0.90), goldMat);
    ofhcBlock.position.set(PIC_X, -1.87, BENCH_Z);
    picSubGroup.add(ofhcBlock);

    // 3d) Green Heater-Driver PCB (y = -1.80 .. -1.72) + Samtec/FFC Ribbon Header + Flat Ribbon Cable
    const driverPcb = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.075, 1.06), pcbGreenMat);
    driverPcb.position.set(PIC_X, -1.762, BENCH_Z);
    const ffcHeader = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.085, 0.13), anodizedMat);
    ffcHeader.position.set(PIC_X + 0.18, -1.69, BENCH_Z + 0.45);
    // Flat grey FFC ribbon curving smoothly down onto the optical breadboard
    const ffcCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(PIC_X + 0.18, -1.69, BENCH_Z + 0.51),
        new THREE.Vector3(PIC_X + 0.18, -1.92, BENCH_Z + 0.72),
        new THREE.Vector3(PIC_X + 0.18, FLOOR_Y + 0.03, BENCH_Z + 0.78),
        new THREE.Vector3(PIC_X + 0.18, FLOOR_Y + 0.02, BENCH_Z + 1.06)
    ]);
    const ffcRibbon = new THREE.Mesh(createWaveguideRibbon(ffcCurve, 0.40, 0.014, 24), ffcGreyMat);
    picSubGroup.add(driverPcb, ffcHeader, ffcRibbon);

    // 3e) Recessed 300 K Si₃N₄ PIC Die (top surface exact at BEAM_Y = -1.65!)
    const picDieTex = getPhotonicPicDieTexture();
    const picDieTopMat = cadMat(0xffffff, { map: picDieTex, shininess: 48, specular: 0x94a3b8 });
    const picDieSideMat = cadMat(0x131936, { shininess: 35 });
    const benchPicDie = new THREE.Mesh(
        new THREE.BoxGeometry(PIC_DIE_W, 0.075, PIC_DIE_D),
        [picDieSideMat, picDieSideMat, picDieTopMat, picDieSideMat, picDieSideMat, picDieSideMat]
    );
    benchPicDie.position.set(PIC_X, BEAM_Y - 0.0375, BENCH_Z);
    picSubGroup.add(benchPicDie);

    // 3f) Gold Wirebonds STRICTLY on North (-Z) & South (+Z) Non-Optical Edges! (ZERO on optical facets!)
    [-0.28, -0.14, 0.0, 0.14, 0.28].forEach(ox => {
        [-1, 1].forEach(zSign => {
            const wbCurve = new THREE.CatmullRomCurve3([
                new THREE.Vector3(PIC_X + ox, BEAM_Y + 0.002, BENCH_Z + zSign * 0.27),
                new THREE.Vector3(PIC_X + ox, BEAM_Y + 0.055, BENCH_Z + zSign * 0.34),
                new THREE.Vector3(PIC_X + ox, -1.72, BENCH_Z + zSign * 0.41)
            ]);
            picSubGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wbCurve, 8, 0.006, 4, false), goldMat));
            const pcbPad = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.012, 0.07), goldMat);
            pcbPad.position.set(PIC_X + ox, -1.72, BENCH_Z + zSign * 0.42);
            picSubGroup.add(pcbPad);
        });
    });
    root.add(picSubGroup);

    reg({
        id: "pic-submount-pcb",
        name: "300 K Si₃N₄ PIC Die, Peltier TEC Submount & Heater PCB",
        stage: "Room-Temperature Foundry PIC Thermal & Electronic Carrier",
        realWorldLook: "Grounded finned black heatsink topped by a white alumina Peltier TEC sandwich (visible Bi₂Te₃ pellets + red/black DC leads), gold OFHC submount, green heater-driver PCB with Samtec/FFC ribbon, and gold wirebonds strictly along north/south non-optical edges.",
        physics: "Closed-loop Peltier TEC holds the 300 K Si₃N₄ die to ±0.01 K while dissipating ~18 mW/π thermo-optic heater load far away from the remote 0.8 K SNSPD cryostat (compare PsiQuantum Omega's ~2 K BTO cryo-PIC integration).",
        focusOffset: [1.5, 1.45, 3.0]
    }, picSubGroup, [PIC_X, -1.32, BENCH_Z + 0.62]);

    // =========================================================================
    // PART 4: 8° Si V-GROOVE FAUs, GROUNDED 3-AXIS THORLABS STAGES &
    //         BLUE PM-1550 CRYO RELAY FIBERS (CROSSING OPEN THERMAL BREAK!)
    // =========================================================================
    const fauGroup = new THREE.Group();
    const PIC_LEFT_X = PIC_X - PIC_DIE_W * 0.5;   // -0.57
    const PIC_RIGHT_X = PIC_X + PIC_DIE_W * 0.5;  // +0.27
    const PORT0_Z = BENCH_Z - 0.14;               // +0.61
    const PORT1_Z = BENCH_Z + 0.10;               // +0.85

    function buildFauAndStage(isRight) {
        const g = new THREE.Group();
        const dir = isRight ? 1 : -1;
        const facetX = isRight ? PIC_RIGHT_X : PIC_LEFT_X;

        // 8°-angled etched Si V-groove block + transparent Pyrex lid flush to optical facet!
        const fauLen = 0.24;
        const fauCenterX = facetX + dir * (fauLen * 0.5 + 0.008);
        const siBase = new THREE.Mesh(new THREE.BoxGeometry(fauLen, 0.068, 0.44), darkSteelMat);
        siBase.position.set(fauCenterX, BEAM_Y - 0.036, BENCH_Z);
        const pyrexLid = new THREE.Mesh(new THREE.BoxGeometry(fauLen, 0.044, 0.44), pyrexLidMat);
        pyrexLid.position.set(fauCenterX, BEAM_Y + 0.020, BENCH_Z);
        // Translucent UV-epoxy index-matching glue bead right at the facet!
        const uvBead = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.36, 8), uvEpoxyMat);
        uvBead.rotation.x = Math.PI / 2;
        uvBead.position.set(facetX + dir * 0.008, BEAM_Y + 0.002, BENCH_Z);
        // Green 8° strain-relief boot on outer end of V-groove
        const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.36), greenApcBootMat);
        boot.position.set(facetX + dir * (fauLen + 0.06), BEAM_Y - 0.01, BENCH_Z);

        // Grounded 3-Axis Thorlabs Micro-Positioning Stage (XYZ dovetail stack + brass/silver micrometers!)
        const stX = facetX + dir * 0.38;
        const stTopY = BEAM_Y - 0.075;
        const stArm = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.046, 0.42), anodizedMat);
        stArm.position.set(facetX + dir * 0.24, BEAM_Y - 0.095, BENCH_Z);
        const stBlock = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.32, 0.52), gunmetalMat);
        stBlock.position.set(stX, stTopY - 0.20, BENCH_Z);
        const stSlide = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.06, 0.54), anodizedMat);
        stSlide.position.set(stX, stTopY - 0.16, BENCH_Z);
        // Grounded steel pedestal to FLOOR_Y = -2.65
        const pedTop = stTopY - 0.36;
        const pedH = Math.max(0.10, pedTop - FLOOR_Y);
        const stPed = new THREE.Mesh(new THREE.BoxGeometry(0.36, pedH, 0.44), darkSteelMat);
        stPed.position.set(stX, FLOOR_Y + pedH * 0.5, BENCH_Z);
        const stFoot = new THREE.Mesh(new THREE.BoxGeometry(0.50, 0.07, 0.58), anodizedMat);
        stFoot.position.set(stX, FLOOR_Y + 0.035, BENCH_Z);
        // 3 Precision Micrometer Thimbles (X, Y, Z)
        const micX = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 10), silverMetalMat);
        micX.rotation.z = Math.PI / 2;
        micX.position.set(stX + dir * 0.28, stTopY - 0.18, BENCH_Z);
        const micZ = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.22, 10), silverMetalMat);
        micZ.rotation.x = Math.PI / 2;
        micZ.position.set(stX, stTopY - 0.24, BENCH_Z + 0.34);
        const micY = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.16, 10), brassMat);
        micY.position.set(stX + dir * 0.10, stTopY + 0.03, BENCH_Z + 0.20);

        g.add(siBase, pyrexLid, uvBead, boot, stArm, stBlock, stSlide, stPed, stFoot, micX, micZ, micY);
        return g;
    }
    fauGroup.add(buildFauAndStage(false), buildFauAndStage(true));

    // Input Blue PM-1550 Fibers (Launchers -> FPCs -> Input FAU!)
    const inFiber0Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.66, BEAM_Y, ARM0_Z),
        new THREE.Vector3(-1.46, BEAM_Y + 0.03, 0.36),
        new THREE.Vector3(-1.14, BEAM_Y - 0.01, 0.50),
        new THREE.Vector3(PIC_LEFT_X - 0.29, BEAM_Y, PORT0_Z)
    ]);
    const inFiber1Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.66, BEAM_Y, ARM1_Z),
        new THREE.Vector3(-1.46, BEAM_Y + 0.03, 0.94),
        new THREE.Vector3(-1.14, BEAM_Y - 0.01, 0.90),
        new THREE.Vector3(PIC_LEFT_X - 0.29, BEAM_Y, PORT1_Z)
    ]);
    fauGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(inFiber0Curve, 26, 0.016, 6, false), bluePmFiberMat),
        new THREE.Mesh(new THREE.TubeGeometry(inFiber1Curve, 26, 0.016, 6, false), bluePmFiberMat)
    );

    // Output Blue PM-1550 Relay Fibers crossing the OPEN 300 K -> 0.8 K thermal break
    // directly into the side hermetic green-boot FC/APC bulkhead on the cryostat (+X wall, ZERO glass piercing!)
    const CRYO_X = -0.35;
    const CRYO_Z = -1.55;
    const BULKHEAD_X = CRYO_X + 1.03; // +0.68 (outer +X solid stainless wall of cryostat!)
    const BULKHEAD_Y = -1.62;
    const BULKHEAD_Z0 = CRYO_Z + 0.12; // -1.43
    const BULKHEAD_Z1 = CRYO_Z + 0.28; // -1.27

    const relayFiber0Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(PIC_RIGHT_X + 0.29, BEAM_Y, PORT0_Z),
        new THREE.Vector3(0.96, BEAM_Y - 0.02, 0.42),
        new THREE.Vector3(1.12, BEAM_Y - 0.06, -0.42),
        new THREE.Vector3(1.06, BULKHEAD_Y, -1.28),
        new THREE.Vector3(BULKHEAD_X + 0.14, BULKHEAD_Y, BULKHEAD_Z0),
        new THREE.Vector3(BULKHEAD_X, BULKHEAD_Y, BULKHEAD_Z0)
    ]);
    const relayFiber1Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(PIC_RIGHT_X + 0.29, BEAM_Y, PORT1_Z),
        new THREE.Vector3(1.04, BEAM_Y - 0.04, 0.68),
        new THREE.Vector3(1.20, BEAM_Y - 0.09, -0.34),
        new THREE.Vector3(1.12, BULKHEAD_Y - 0.03, -1.12),
        new THREE.Vector3(BULKHEAD_X + 0.14, BULKHEAD_Y, BULKHEAD_Z1),
        new THREE.Vector3(BULKHEAD_X, BULKHEAD_Y, BULKHEAD_Z1)
    ]);
    fauGroup.add(
        new THREE.Mesh(new THREE.TubeGeometry(relayFiber0Curve, 36, 0.017, 6, false), bluePmFiberMat),
        new THREE.Mesh(new THREE.TubeGeometry(relayFiber1Curve, 36, 0.017, 6, false), bluePmFiberMat)
    );
    root.add(fauGroup);

    reg({
        id: "fiber-array-fau",
        name: "8° Si V-Groove Fiber Arrays (FAUs) & PM-1550 Cryo Relay",
        stage: "Butt-Coupled Edge SSCs → Open 300 K / 0.8 K Thermal Break",
        realWorldLook: "8°-polished silicon V-groove + transparent Pyrex lid fiber arrays with UV-epoxy beads flush to clean optical facets on grounded 3-axis Thorlabs micrometer stages, routing blue PM-1550 relay fibers (green FC/APC boots) across open air straight into the cryostat bulkhead.",
        physics: "8° angle-polished facets suppress back-reflections (>60 dB return loss), inverse-taper SSCs achieve ~0.5–0.6 dB/facet coupling, and low-conductivity silica fibers thermally isolate the 300 K PIC from the 0.8 K SNSPD cryostat.",
        focusOffset: [1.6, 1.35, 3.2]
    }, fauGroup, [0.92, -1.24, 0.24]);

    // =========================================================================
    // PART 5: GROUNDED 5 m / 25 ns YELLOW SMF-28 FIBER DELAY SPOOL (x = -3.85, z = -1.35)
    // =========================================================================
    const spoolGroup = new THREE.Group();
    const SPOOL_X = -3.85;
    const SPOOL_Z = -1.35;
    const SPOOL_CY = -1.46;

    // Grounded anodized aluminum bench spool stand & dual upright cheeks to FLOOR_Y = -2.65
    const spoolFoot = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.08, 0.72), anodizedMat);
    spoolFoot.position.set(SPOOL_X, FLOOR_Y + 0.04, SPOOL_Z);
    spoolGroup.add(spoolFoot);
    [-0.36, 0.36].forEach(ox => {
        const legH = (SPOOL_CY - 0.04) - (FLOOR_Y + 0.08);
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, legH, 0.36), gunmetalMat);
        leg.position.set(SPOOL_X + ox, FLOOR_Y + 0.08 + legH * 0.5, SPOOL_Z);
        spoolGroup.add(leg);
    });

    // Machined flanged fiber drum (angled slightly so yellow coiled fiber bundle pops cleanly!)
    const reelGroup = new THREE.Group();
    reelGroup.position.set(SPOOL_X, SPOOL_CY, SPOOL_Z);
    reelGroup.rotation.y = 0.22;
    const reelCore = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.52, 22), darkSteelMat);
    reelCore.rotation.z = Math.PI / 2;
    const reelAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.86, 12), silverMetalMat);
    reelAxle.rotation.z = Math.PI / 2;
    [-0.27, 0.27].forEach(fx => {
        const flange = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.045, 26), anodizedMat);
        flange.rotation.z = Math.PI / 2;
        flange.position.x = fx;
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.018, 6, 26), silverMetalMat);
        rim.rotation.y = Math.PI / 2;
        rim.position.x = fx + (fx > 0 ? 0.015 : -0.015);
        reelGroup.add(flange, rim);
    });
    // Coiled 5 m / 25 ns yellow-jacket SMF-28 fiber windings across the drum!
    for (let layer = 0; layer < 3; layer++) {
        const rCoil = 0.38 + layer * 0.062;
        for (let t = -4; t <= 4; t++) {
            const coil = new THREE.Mesh(new THREE.TorusGeometry(rCoil, 0.025, 7, 26), yellowSmfMat);
            coil.rotation.y = Math.PI / 2;
            coil.position.x = t * 0.054;
            reelGroup.add(coil);
        }
    }
    spoolGroup.add(reelGroup);

    // Front green FC/APC patch coupler bracket + yellow diagnostic loopback fiber
    const patchBrk = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.12), anodizedMat);
    patchBrk.position.set(SPOOL_X + 0.50, FLOOR_Y + 0.24, SPOOL_Z + 0.28);
    const patchPost = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.18, 8), stainlessMat);
    patchPost.position.set(SPOOL_X + 0.50, FLOOR_Y + 0.12, SPOOL_Z + 0.28);
    [-0.07, 0.07].forEach(ox => {
        const apc = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.12, 8), greenApcBootMat);
        apc.rotation.x = Math.PI / 2;
        apc.position.set(SPOOL_X + 0.50 + ox, FLOOR_Y + 0.24, SPOOL_Z + 0.34);
        spoolGroup.add(apc);
    });
    const spoolPigtail = new THREE.CatmullRomCurve3([
        new THREE.Vector3(SPOOL_X + 0.18, SPOOL_CY - 0.38, SPOOL_Z + 0.32),
        new THREE.Vector3(SPOOL_X + 0.42, -2.08, SPOOL_Z + 0.40),
        new THREE.Vector3(SPOOL_X + 0.50, FLOOR_Y + 0.24, SPOOL_Z + 0.38)
    ]);
    spoolGroup.add(
        patchBrk,
        patchPost,
        new THREE.Mesh(new THREE.TubeGeometry(spoolPigtail, 16, 0.016, 6, false), yellowSmfMat)
    );
    root.add(spoolGroup);

    reg({
        id: "fiber-delay-spool",
        name: "5 m Yellow SMF-28 Time-Multiplexed Fiber Delay Spool",
        stage: "25 ns Low-Loss Optical Memory Buffer Loop (FBQC)",
        realWorldLook: "Grounded anodized benchtop spool neatly wound with ~5 m of yellow-jacketed SMF-28 telecom fiber terminated in green 8° FC/APC bulkhead couplers.",
        physics: "At v_g ≈ 2.04×10⁸ m/s (n_g ≈ 1.468), 5 m of ultra-low-loss SMF-28 (0.18 dB/km) stores flying photonic qubits for ~24.5 ns with <0.001 dB propagation loss—enabling time-multiplexed cluster states (Xanadu Aurora / FBQC interleaving).",
        focusOffset: [1.6, 1.25, 3.2]
    }, spoolGroup, [SPOOL_X, -0.66, SPOOL_Z]);

    // =========================================================================
    // PART 6: GROUNDED BOTTOM-UP 0.8 K CUTAWAY SNSPD CRYOSTAT
    //         (x = -0.35, z = -1.55, y = -2.65 .. +1.55; noRaycast front glass!)
    // =========================================================================
    const cryoGroup = new THREE.Group();
    const R_OUT = 1.02;
    const Y_SKIRT_TOP = -1.46;
    const Y_TOP_FLANGE = 1.42;
    const Y_40K = -1.06;
    const Y_4K = -0.34;
    const Y_08K = 0.34;

    // 6a) Grounded 316L Stainless Base Pedestal Flange & Closed-Cycle Coldhead Skirt (y = -2.65 .. -1.46)
    const cryoBaseFlange = new THREE.Mesh(new THREE.CylinderGeometry(1.12, 1.14, 0.12, 32), stainlessMat);
    cryoBaseFlange.position.set(CRYO_X, FLOOR_Y + 0.06, CRYO_Z);
    addBoltRing(cryoGroup, CRYO_X, FLOOR_Y + 0.13, CRYO_Z, 1.05, 16, 0.026, 0.04, darkSteelMat);

    const cryoLowerSkirt = new THREE.Mesh(new THREE.CylinderGeometry(R_OUT, R_OUT, 1.08, 32), stainlessMat);
    cryoLowerSkirt.position.set(CRYO_X, FLOOR_Y + 0.66, CRYO_Z);
    const cryoLowerCollar = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.08, 0.09, 32), darkSteelMat);
    cryoLowerCollar.position.set(CRYO_X, Y_SKIRT_TOP, CRYO_Z);
    addBoltRing(cryoGroup, CRYO_X, Y_SKIRT_TOP + 0.05, CRYO_Z, 1.03, 14, 0.022, 0.035, silverMetalMat);

    // Side KF25 Vacuum Pump-Out Valve Port on lower -X stainless skirt
    const kfPort = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.24, 14), stainlessMat);
    kfPort.rotation.z = Math.PI / 2;
    kfPort.position.set(CRYO_X - R_OUT - 0.10, -2.05, CRYO_Z + 0.12);
    const kfFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.04, 14), darkSteelMat);
    kfFlange.rotation.z = Math.PI / 2;
    kfFlange.position.set(CRYO_X - R_OUT - 0.22, -2.05, CRYO_Z + 0.12);
    const kfKnob = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.06, 12), anodizedMat);
    kfKnob.position.set(CRYO_X - R_OUT - 0.14, -1.91, CRYO_Z + 0.12);
    cryoGroup.add(cryoBaseFlange, cryoLowerSkirt, cryoLowerCollar, kfPort, kfFlange, kfKnob);

    // 6b) Side Hermetic Green-Boot FC/APC Optical Fiber Bulkhead on lower +X stainless wall!
    const blkPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.44), darkSteelMat);
    blkPlate.position.set(BULKHEAD_X - 0.02, BULKHEAD_Y, (BULKHEAD_Z0 + BULKHEAD_Z1) * 0.5);
    cryoGroup.add(blkPlate);
    [BULKHEAD_Z0, BULKHEAD_Z1].forEach(bz => {
        const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 6), brassMat);
        nut.rotation.z = Math.PI / 2;
        nut.position.set(BULKHEAD_X + 0.05, BULKHEAD_Y, bz);
        const greenBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.024, 0.12, 8), greenApcBootMat);
        greenBoot.rotation.z = Math.PI / 2;
        greenBoot.position.set(BULKHEAD_X + 0.13, BULKHEAD_Y, bz);
        cryoGroup.add(nut, greenBoot);
    });

    // 6c) 300 K Cutaway 316L Stainless Outer Vacuum Cylinder (open front 150° window!) + Bolted Top CF Flange
    // Three.js CylinderGeometry: theta=0 is +Z (front!), so solid rear 210° is [5π/12 .. 19π/12]
    const cutH = Y_TOP_FLANGE - Y_SKIRT_TOP; // 2.88
    const cutMidY = (Y_TOP_FLANGE + Y_SKIRT_TOP) * 0.5;
    const outerRearShell = new THREE.Mesh(
        new THREE.CylinderGeometry(R_OUT, R_OUT, cutH, 28, 1, true, (5 * Math.PI) / 12, (7 * Math.PI) / 6),
        stainlessMat
    );
    outerRearShell.position.set(CRYO_X, cutMidY, CRYO_Z);

    // Milled vertical cutaway edge bezels framing the front viewing window
    [-5 * Math.PI / 12, 5 * Math.PI / 12].forEach(ang => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, cutH, 0.05), darkSteelMat);
        post.position.set(CRYO_X + Math.sin(ang) * R_OUT, cutMidY, CRYO_Z + Math.cos(ang) * R_OUT);
        cryoGroup.add(post);
    });

    // Top Bolted 316L Stainless CF Flange (y = +1.42)
    const cryoTopFlange = new THREE.Mesh(new THREE.CylinderGeometry(1.10, 1.10, 0.11, 32), stainlessMat);
    cryoTopFlange.position.set(CRYO_X, Y_TOP_FLANGE, CRYO_Z);
    const cryoTopLip = new THREE.Mesh(new THREE.CylinderGeometry(1.04, 1.04, 0.05, 32), darkSteelMat);
    cryoTopLip.position.set(CRYO_X, Y_TOP_FLANGE - 0.07, CRYO_Z);
    addBoltRing(cryoGroup, CRYO_X, Y_TOP_FLANGE + 0.065, CRYO_Z, 1.02, 16, 0.024, 0.04, darkSteelMat);

    // Front 150° curved transparent sapphire cutaway glass (STRICTLY noRaycast so clicking hits #7 SNSPDs!)
    const cryoGlassMat = cadMat(0xbae6fd, { transparent: true, opacity: 0.10, side: THREE.DoubleSide, depthWrite: false });
    const cryoGlassGeo = new THREE.CylinderGeometry(R_OUT - 0.008, R_OUT - 0.008, cutH - 0.08, 22, 1, true, -(5 * Math.PI) / 12, (5 * Math.PI) / 6);
    const cryoGlassMesh = new THREE.Mesh(cryoGlassGeo, cryoGlassMat);
    cryoGlassMesh.position.set(CRYO_X, cutMidY, CRYO_Z);
    cryoGlassMesh.userData.noRaycast = true;
    const cryoGlassEdgesMat = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.32 });
    const cryoGlassEdges = new THREE.LineSegments(new THREE.EdgesGeometry(cryoGlassGeo, 28), cryoGlassEdgesMat);
    cryoGlassEdges.position.set(CRYO_X, cutMidY, CRYO_Z);
    cryoGroup.add(outerRearShell, cryoTopFlange, cryoTopLip, cryoGlassMesh, cryoGlassEdges);

    // 6d) Nested 40 K Brushed-Aluminum Stage + Cutaway Radiation Shield
    const alPlateMats = [alPlateSideMat, alPlateTopMat, alPlateSideMat];
    const plate40K = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.08, 28), alPlateMats);
    plate40K.position.set(CRYO_X, Y_40K, CRYO_Z);
    const shield40K = new THREE.Mesh(
        new THREE.CylinderGeometry(0.84, 0.84, 2.22, 24, 1, true, (11 * Math.PI) / 24, (13 * Math.PI) / 12),
        alPlateSideMat
    );
    shield40K.position.set(CRYO_X, Y_40K + 1.11, CRYO_Z);
    // Coldhead 1st-stage stainless turret supporting 40 K plate from bottom skirt
    const coldhead1 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.42, 16), darkSteelMat);
    coldhead1.position.set(CRYO_X, Y_40K - 0.25, CRYO_Z);
    cryoGroup.add(plate40K, shield40K, coldhead1);

    // 6e) 4 K Gold-Plated OFHC Cold Stage + Fiber Thermalization Coils
    const goldPlateMats = [goldPlateSideMat, goldPlateTopMat, goldPlateSideMat];
    const plate4K = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.085, 28), goldPlateMats);
    plate4K.position.set(CRYO_X, Y_4K, CRYO_Z);
    // 3 thin-wall stainless/Ti standoffs connecting 40 K -> 4 K
    [Math.PI * 0.72, Math.PI * 1.12, Math.PI * 1.52].forEach(ang => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.030, 0.030, Y_4K - Y_40K - 0.06, 8), stainlessMat);
        leg.position.set(CRYO_X + Math.sin(ang) * 0.56, (Y_4K + Y_40K) * 0.5, CRYO_Z + Math.cos(ang) * 0.56);
        cryoGroup.add(leg);
    });
    // Twin copper fiber thermalization bobbins wrapped with internal cryo fibers on 4 K plate!
    [-0.28, 0.28].forEach(ox => {
        const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.09, 16), copperMat);
        bob.position.set(CRYO_X + ox, Y_4K + 0.085, CRYO_Z + 0.16);
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.018, 16), goldMat);
        cap.position.set(CRYO_X + ox, Y_4K + 0.135, CRYO_Z + 0.16);
        for (let k = 0; k < 2; k++) {
            const loop = new THREE.Mesh(new THREE.TorusGeometry(0.148, 0.012, 6, 20), bluePmFiberMat);
            loop.rotation.x = Math.PI / 2;
            loop.position.set(CRYO_X + ox, Y_4K + 0.068 + k * 0.032, CRYO_Z + 0.16);
            cryoGroup.add(loop);
        }
        cryoGroup.add(bob, cap);
    });
    cryoGroup.add(plate4K);

    // 6f) 0.8 K Gold-Plated OFHC Sorption Cold Plate + Charcoal Sorption Canister + G-10 Legs
    const plate08K = new THREE.Mesh(new THREE.CylinderGeometry(0.60, 0.60, 0.085, 28), goldPlateMats);
    plate08K.position.set(CRYO_X, Y_08K, CRYO_Z);
    [Math.PI * 0.68, Math.PI * 1.08, Math.PI * 1.48].forEach(ang => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, Y_08K - Y_4K - 0.06, 8), g10Mat);
        leg.position.set(CRYO_X + Math.sin(ang) * 0.46, (Y_08K + Y_4K) * 0.5, CRYO_Z + Math.cos(ang) * 0.46);
        cryoGroup.add(leg);
    });
    const sorpCan = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.34, 16), silverMetalMat);
    sorpCan.position.set(CRYO_X, Y_08K - 0.22, CRYO_Z - 0.22);
    const sorpCap = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.04, 16), copperMat);
    sorpCap.position.set(CRYO_X, Y_08K - 0.05, CRYO_Z - 0.22);
    cryoGroup.add(plate08K, sorpCan, sorpCap);

    // Internal cryo optical fibers from side FC/APC bulkhead -> 4 K thermalization coils -> 0.8 K SNSPD ferrules!
    const D0_X = CRYO_X - 0.24; // -0.59
    const D1_X = CRYO_X + 0.24; // -0.11
    const DET_Z = CRYO_Z + 0.04; // -1.51
    const FERRULE_TOP_Y = Y_08K + 0.48; // +0.82

    const cryoFib0Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(BULKHEAD_X - 0.04, BULKHEAD_Y, BULKHEAD_Z0),
        new THREE.Vector3(CRYO_X + 0.56, -1.04, CRYO_Z - 0.10),
        new THREE.Vector3(CRYO_X - 0.28, Y_4K + 0.10, CRYO_Z + 0.18),
        new THREE.Vector3(D0_X - 0.16, Y_08K + 0.34, DET_Z - 0.10),
        new THREE.Vector3(D0_X, FERRULE_TOP_Y + 0.05, DET_Z),
        new THREE.Vector3(D0_X, Y_08K + 0.22, DET_Z)
    ]);
    const cryoFib1Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(BULKHEAD_X - 0.04, BULKHEAD_Y, BULKHEAD_Z1),
        new THREE.Vector3(CRYO_X + 0.60, -0.98, CRYO_Z + 0.06),
        new THREE.Vector3(CRYO_X + 0.28, Y_4K + 0.10, CRYO_Z + 0.18),
        new THREE.Vector3(D1_X + 0.16, Y_08K + 0.34, DET_Z - 0.10),
        new THREE.Vector3(D1_X, FERRULE_TOP_Y + 0.05, DET_Z),
        new THREE.Vector3(D1_X, Y_08K + 0.22, DET_Z)
    ]);
    const cryoFib0Mesh = new THREE.Mesh(new THREE.TubeGeometry(cryoFib0Curve, 34, 0.013, 6, false), silicaFiberMat);
    const cryoFib1Mesh = new THREE.Mesh(new THREE.TubeGeometry(cryoFib1Curve, 34, 0.013, 6, false), silicaFiberMat);
    cryoFib0Mesh.userData.noRaycast = true; // Never block direct clicks on #7 SNSPDs!
    cryoFib1Mesh.userData.noRaycast = true;
    cryoGroup.add(cryoFib0Mesh, cryoFib1Mesh);
    root.add(cryoGroup);

    // 4 Clean .lab-temp-label Stage Tags along LEFT cryostat rim (zero overlap w/ Micro-Zoom inset or pins!)
    if (typeof document !== "undefined") {
        [
            { text: "0.8 K", y: 0.40 },
            { text: "4 K", y: -0.28 },
            { text: "40 K", y: -0.98 },
            { text: "300 K", y: -1.68 }
        ].forEach(st => {
            const lbl = makeLabel3D(st.text);
            if (lbl.element) lbl.element.classList.add("lab-temp-label");
            lbl.position.set(CRYO_X - R_OUT - 0.14, st.y, CRYO_Z + 0.18);
            root.add(lbl);
        });
    }

    reg({
        id: "snspd-cryostat",
        name: "Bottom-Up 0.8 K Closed-Cycle SNSPD Cutaway Cryostat",
        stage: "300 K Vacuum → 40 K Al → 4 K Fiber Coils → 0.8 K Sorption",
        realWorldLook: "Grounded 316L stainless bottom-up cutaway cryostat with bolted CF/KF flanges, a side hermetic green-boot FC/APC fiber bulkhead, nested 40 K brushed-aluminum radiation shield, 4 K copper fiber thermalization coils, and a gold-plated 0.8 K sorption cold plate.",
        physics: "Sorption-pumped 0.8 K stage cools amorphous MoSi (T_c ≈ 4.5 K) and WSi (T_c ≈ 3.7 K) nanowires deep below T_c/4 to saturate internal detection efficiency while 4 K fiber coils block 300 K thermal blackbody dark counts.",
        focusOffset: [2.2, 0.8, 4.4]
    }, cryoGroup, [CRYO_X + 0.82, 1.38, CRYO_Z + 0.12]);

    // =========================================================================
    // PART 7: 0.8 K MEANDERING AMORPHOUS MoSi/WSi THRESHOLD SNSPDs (D₀, D₁)
    //         Mounted prominently atop the 0.8 K gold cold plate (y = +0.38..+0.86)
    // =========================================================================
    const snspdGroup = new THREE.Group();

    function makeSnspdUnit(ux, colorHex, lightHex, chIdx) {
        const g = new THREE.Group();
        g.position.set(ux, Y_08K + 0.042, DET_Z);

        // Gold-plated OFHC copper self-aligning ferrule mount block
        const block = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.28, 0.34), goldMat);
        block.position.y = 0.14;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.04, 0.36), copperMat);
        cap.position.y = 0.29;
        // Front dark sapphire optical cavity frame revealing the glowing meandering nanowire!
        const cavFrame = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.20, 0.03), anodizedMat);
        cavFrame.position.set(0, 0.14, 0.17);

        // Meandering amorphous MoSi/WSi nanowire pattern on front inspection window
        const wirePts = [];
        for (let i = 0; i <= 14; i++) {
            const frac = i / 14;
            wirePts.push(new THREE.Vector3(-0.095 + frac * 0.19, 0.14 + (i % 2 === 0 ? -0.062 : 0.062), 0.192));
        }
        const wireMat = cadMat(colorHex, { emissive: colorHex, emissiveIntensity: 0.42 });
        const nanowire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(wirePts), 28, 0.0085, 5, false), wireMat);

        // Vertical White Zirconia Ceramic Self-Aligning Ferrule Sleeve
        const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.16, 12), stainlessMat);
        sleeve.position.y = 0.36;
        const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.18, 12), zirconiaMat);
        ferrule.position.y = 0.44;

        // Live click-hotspot glow orb (uniform 1.0x threshold click response, noRaycast!)
        const clickGlow = createGlowingParticle(colorHex, 0.036, 0.01);
        clickGlow.group.position.set(0, 0.16, 0.22);
        clickGlow.group.traverse(c => { c.userData.noRaycast = true; });

        // Cryogenic SMP coaxial connector + slim semi-rigid coax rising to top CF flange SMA feedthroughs!
        const smpPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.09, 8), brassMat);
        smpPlug.position.set(chIdx === 0 ? -0.14 : 0.14, 0.33, -0.08);
        const coaxTopX = chIdx === 0 ? -0.08 : 0.04;
        const coaxCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(chIdx === 0 ? -0.14 : 0.14, 0.36, -0.08),
            new THREE.Vector3(chIdx === 0 ? -0.18 : 0.16, 0.68, -0.12),
            new THREE.Vector3(coaxTopX, Y_TOP_FLANGE - (Y_08K + 0.042), -0.06)
        ]);
        const coaxMesh = new THREE.Mesh(new THREE.TubeGeometry(coaxCurve, 16, 0.014, 6, false), silverMetalMat);

        // Generous invisible pick volume so direct <canvas> clicks through cutaway glass always hit #7!
        const pickBox = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.64, 0.54), pickInvisibleMat);
        pickBox.position.set(0, 0.28, 0.06);

        g.add(block, cap, cavFrame, nanowire, sleeve, ferrule, clickGlow.group, smpPlug, coaxMesh, pickBox);
        snspdGroup.add(g);
        return { group: g, wireMat, clickGlow, darkHex: colorHex, lightHex };
    }

    const det0 = makeSnspdUnit(D0_X, 0xf472b6, 0xdb2777, 0);
    const det1 = makeSnspdUnit(D1_X, 0x38bdf8, 0x0284c7, 1);
    root.add(snspdGroup);

    reg({
        id: "snspd-detectors",
        name: "0.8 K MoSi / WSi Meandering Nanowire SNSPDs (D₀, D₁)",
        stage: "Threshold Click Detectors (η_det = 95% · 98% MoSi / 93% WSi)",
        realWorldLook: "Two gold-plated OFHC copper self-aligning ferrule blocks on the 0.8 K stage with white zirconia ferrules illuminating glowing amorphous MoSi/WSi meandering nanowires and cryogenic SMP coaxial pigtails.",
        physics: "Record SDE reaches 98% (MoSi, Reddy Optica 2020) and 93% (WSi, Marsili 2013); meandering nanowires require polarization matching (fractal geometries remove this). Crucially, threshold SNSPDs are click/no-click—they suffer false single-click contamination η(1−η)P₁,₁ and cannot herald single-photon loss without dual-rail 4-detector decoding or ~12–100 mK PNR/TES.",
        focusOffset: [1.5, 0.85, 3.0]
    }, snspdGroup, [CRYO_X, 0.86, CRYO_Z + 0.34]);

    // =========================================================================
    // PART 8: CRYO-TOP SMA RF FEEDTHROUGHS → DC+RF BIAS-TEES → LNAs →
    //         GROUNDED BENCHTOP FPGA TIME TAGGER (200 ps) w/ LIVE D₀/D₁ LEDs
    // =========================================================================
    const taggerGroup = new THREE.Group();
    const TAG_X = -2.28;
    const TAG_Z = -1.45;
    const TAG_BOT_Y = -1.94;
    const TAG_H = 0.82;
    const TAG_CY = TAG_BOT_Y + TAG_H * 0.5; // -1.53

    // 8a) Cryo-Top SMA Feedthroughs -> Gold/Anodized Bias-Tees -> Silver LNAs
    const rfBracket = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.36), anodizedMat);
    rfBracket.position.set(CRYO_X - 0.62, Y_TOP_FLANGE + 0.09, CRYO_Z - 0.04);
    taggerGroup.add(rfBracket);

    const lnaOutPts = [];
    [0, 1].forEach(idx => {
        const smaX = idx === 0 ? D0_X - 0.08 : D1_X + 0.04;
        const zOff = idx === 0 ? -0.10 : 0.06;
        // Hermetic SMA feedthrough on cryostat top flange
        const sma = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.036, 0.14, 8), brassMat);
        sma.position.set(smaX, Y_TOP_FLANGE + 0.12, CRYO_Z - 0.02 + zOff * 0.4);
        // DC+RF Bias-Tee block (supplies superconducting bias current I_b ≈ 0.9 I_c)
        const btX = CRYO_X - 0.54;
        const biasTee = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.12), brassMat);
        biasTee.position.set(btX, Y_TOP_FLANGE + 0.18, CRYO_Z - 0.04 + zOff);
        // Jumper coax from SMA feedthrough -> Bias-Tee
        const jmpCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(smaX, Y_TOP_FLANGE + 0.18, CRYO_Z - 0.02 + zOff * 0.4),
            new THREE.Vector3((smaX + btX) * 0.5, Y_TOP_FLANGE + 0.32, CRYO_Z - 0.04 + zOff),
            new THREE.Vector3(btX + 0.11, Y_TOP_FLANGE + 0.18, CRYO_Z - 0.04 + zOff)
        ]);
        const jmp = new THREE.Mesh(new THREE.TubeGeometry(jmpCurve, 12, 0.013, 6, false), blackWireMat);
        // Low-Noise Amplifier (LNA, ~45 dB RF gain) chained immediately to Bias-Tee
        const lnaX = CRYO_X - 0.90;
        const lnaBox = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.13), silverMetalMat);
        lnaBox.position.set(lnaX, Y_TOP_FLANGE + 0.18, CRYO_Z - 0.04 + zOff);
        const lnaCoup = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.10, 6), goldMat);
        lnaCoup.rotation.z = Math.PI / 2;
        lnaCoup.position.set((btX + lnaX) * 0.5, Y_TOP_FLANGE + 0.18, CRYO_Z - 0.04 + zOff);
        taggerGroup.add(sma, biasTee, jmp, lnaBox, lnaCoup);

        // Flexible black SMA coax harness sweeping down from LNA output to FPGA Time Tagger!
        const lnaOut = new THREE.Vector3(lnaX - 0.14, Y_TOP_FLANGE + 0.18, CRYO_Z - 0.04 + zOff);
        lnaOutPts.push(lnaOut);
        const fpgaIn = new THREE.Vector3(TAG_X + 0.34 + idx * 0.14, TAG_BOT_Y + TAG_H, TAG_Z + zOff);
        const harness = new THREE.CatmullRomCurve3([
            lnaOut,
            new THREE.Vector3(lnaOut.x - 0.38, Y_TOP_FLANGE + 0.02, CRYO_Z + zOff * 1.1),
            new THREE.Vector3(TAG_X + 0.56 + idx * 0.10, -0.30, TAG_Z + zOff),
            fpgaIn
        ]);
        taggerGroup.add(new THREE.Mesh(new THREE.TubeGeometry(harness, 24, 0.016, 6, false), blackWireMat));
    });

    // 8b) Grounded Benchtop FPGA Time Tagger & Coincidence Counter (x = -2.28, z = -1.45)
    // Solid steel bench pedestal legs grounded squarely at FLOOR_Y = -2.65!
    const pedLegH = TAG_BOT_Y - FLOOR_Y;
    [[-0.50, -0.26], [0.50, -0.26], [-0.50, 0.26], [0.50, 0.26]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.10, pedLegH, 0.10), darkSteelMat);
        leg.position.set(TAG_X + lx, FLOOR_Y + pedLegH * 0.5, TAG_Z + lz);
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.16), anodizedMat);
        foot.position.set(TAG_X + lx, FLOOR_Y + 0.025, TAG_Z + lz);
        taggerGroup.add(leg, foot);
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.24, TAG_H, 0.76), gunmetalMat);
    chassis.position.set(TAG_X, TAG_CY, TAG_Z);
    const frontBezel = new THREE.Mesh(new THREE.BoxGeometry(1.18, TAG_H - 0.08, 0.05), anodizedMat);
    frontBezel.position.set(TAG_X, TAG_CY, TAG_Z + 0.375);
    const topTrim = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 0.78), silverMetalMat);
    topTrim.position.set(TAG_X, TAG_BOT_Y + TAG_H, TAG_Z);

    // Front-panel OLED histogram display window + crisp bar-graph readout
    const oledScreen = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.34, 0.02),
        cadMat(0x0b1220, { emissive: 0x0f172a, emissiveIntensity: 0.6 })
    );
    oledScreen.position.set(TAG_X - 0.22, TAG_CY + 0.06, TAG_Z + 0.40);
    const barHeights = [0.06, 0.10, 0.18, 0.24, 0.16, 0.09, 0.05];
    barHeights.forEach((bh, bi) => {
        const bar = new THREE.Mesh(
            new THREE.BoxGeometry(0.045, bh, 0.015),
            cadMat(bi === 3 ? 0xf472b6 : 0x38bdf8, { emissive: bi === 3 ? 0xdb2777 : 0x0284c7, emissiveIntensity: 0.75 })
        );
        bar.position.set(TAG_X - 0.40 + bi * 0.062, TAG_CY - 0.08 + bh * 0.5, TAG_Z + 0.415);
        taggerGroup.add(bar);
    });

    // Front-panel Brass SMA Inputs (CH0, CH1) + Live Synced D₀ / D₁ / Coinc LEDs!
    const ledD0Mat = cadMat(0xf472b6, { emissive: 0xf472b6, emissiveIntensity: 0.22 });
    const ledD1Mat = cadMat(0x38bdf8, { emissive: 0x38bdf8, emissiveIntensity: 0.22 });
    const ledCoincMat = cadMat(0xfbbf24, { emissive: 0xfbbf24, emissiveIntensity: 0.15 });
    const ledGeo = new THREE.SphereGeometry(0.044, 10, 8);
    const ledD0 = new THREE.Mesh(ledGeo, ledD0Mat);
    ledD0.position.set(TAG_X + 0.22, TAG_CY + 0.16, TAG_Z + 0.41);
    const ledD1 = new THREE.Mesh(ledGeo, ledD1Mat);
    ledD1.position.set(TAG_X + 0.38, TAG_CY + 0.16, TAG_Z + 0.41);
    const ledCoinc = new THREE.Mesh(ledGeo, ledCoincMat);
    ledCoinc.position.set(TAG_X + 0.30, TAG_CY - 0.02, TAG_Z + 0.41);

    [0.22, 0.38].forEach(ox => {
        const port = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.07, 8), brassMat);
        port.rotation.x = Math.PI / 2;
        port.position.set(TAG_X + ox, TAG_CY - 0.22, TAG_Z + 0.41);
        taggerGroup.add(port);
    });

    taggerGroup.add(chassis, frontBezel, topTrim, oledScreen, ledD0, ledD1, ledCoinc);
    root.add(taggerGroup);

    reg({
        id: "time-tagger",
        name: "Cryo-Top Bias-Tees, LNAs & FPGA Time Tagger (200 ps)",
        stage: "RF Readout Chain & Live Coincidence Counter",
        realWorldLook: "Cryostat-top SMA feedthroughs feeding gold DC+RF Bias-Tees and silver LNAs, cabled down to a grounded benchtop FPGA Time Tagger with an OLED histogram display and live D₀ / D₁ / Coincidence channel LEDs.",
        physics: "Bias-Tees inject DC bias (~0.9 I_c) while routing ~50 mV nanowire hotspot pulses through ~45 dB LNAs into a ~200 ps FPGA coincidence window—flashing in exact sync with photon arrival at the 0.8 K SNSPDs.",
        focusOffset: [1.8, 1.25, 3.6]
    }, taggerGroup, [TAG_X, -0.68, TAG_Z + 0.25]);

    // =========================================================================
    // RIGHT-HAND DEAD-LEVEL SYMMETRIC MICRO-ZOOM Si₃N₄ PHOTONIC QPU DIE
    // (position: (3.08, -1.02, 0.25), rotation.set(0.45, 0, 0), frame 3.44×2.48)
    // =========================================================================
    const picZoomGroup = new THREE.Group();
    picZoomGroup.position.set(3.08, -1.02, 0.25);
    picZoomGroup.rotation.set(0.45, 0, 0); // Pure X-pitch, zero yaw/roll => dead-level symmetric!
    root.add(picZoomGroup);
    picZoomGroup.updateMatrixWorld(true);

    // Short unobstructed dashed zoomLine directly from front-right 300 K PIC to inset left edge!
    const zoomLeftAnchor = picZoomGroup.localToWorld(new THREE.Vector3(-P.frameW * 0.5 - 0.08, 0.08, 0.05));
    const zoomLineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(PIC_RIGHT_X, BEAM_Y + 0.02, BENCH_Z),
        zoomLeftAnchor
    ]);
    const zoomLineMat = new THREE.LineDashedMaterial({
        color: 0xf472b6,
        dashSize: 0.13,
        gapSize: 0.08,
        transparent: true,
        opacity: 0.84
    });
    const zoomLine = new THREE.Line(zoomLineGeo, zoomLineMat);
    zoomLine.computeLineDistances();
    root.add(zoomLine);

    // Floating title badge strictly above top rim (auto-hidden cleanly from rear 180° & underside!)
    const picBadge = makeLabel3D("Si₃N₄ Photonic QPU Die", "Dual-Rail MZI · Clements Mesh · ~10 mm");
    picBadge.position.set(0, 0.42, -1.56);
    picZoomGroup.add(picBadge);

    // =========================================================================
    // PART 9: MICRO-ZOOM Si₃N₄ QPU DIE, 4-MODE CLEMENTS MESH,
    //         0-CROSSING DOUBLE-INTERLEAVED SPIRAL & CURVED BRAGG TAP
    // =========================================================================
    const dieMicroGroup = new THREE.Group();

    // Machined anodized/silver optical submount carrier frame (3.44 × 2.48)
    const frameBase = new THREE.Mesh(new THREE.BoxGeometry(P.frameW + 0.14, 0.11, P.frameD + 0.14), gunmetalMat);
    const rimN = new THREE.Mesh(new THREE.BoxGeometry(P.frameW + 0.14, 0.055, 0.10), silverMetalMat);
    rimN.position.set(0, 0.082, -(P.frameD + 0.04) * 0.5);
    const rimS = rimN.clone();
    rimS.position.z = +(P.frameD + 0.04) * 0.5;
    const rimW = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.055, P.frameD - 0.06), darkSteelMat);
    rimW.position.set(-(P.frameW + 0.04) * 0.5, 0.082, 0);
    const rimE = rimW.clone();
    rimE.position.x = +(P.frameW + 0.04) * 0.5;
    dieMicroGroup.add(frameBase, rimN, rimS, rimW, rimE);

    // 4 Corner M2 Stainless Hex Screws
    [[-1.68, -1.20], [1.68, -1.20], [-1.68, 1.20], [1.68, 1.20]].forEach(([sx, sz]) => {
        const screw = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.046, 12), stainlessMat);
        screw.position.set(sx, 0.118, sz);
        const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.014, 6), anodizedMat);
        hex.position.set(sx, 0.144, sz);
        dieMicroGroup.add(screw, hex);
    });

    // Clean Left & Right Optical Facet FAU V-Groove Clamps (ZERO wirebond pads on optical facets!)
    [-1, 1].forEach(side => {
        const fx = side * (P.dieW * 0.5 + 0.09);
        const clamp = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.075, 1.48), anodizedMat);
        clamp.position.set(fx, 0.105, -0.04);
        const lid = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.026, 1.44), pyrexLidMat);
        lid.position.set(fx, 0.155, -0.04);
        dieMicroGroup.add(clamp, lid);
    });

    // Recessed Si₃N₄ PIC Die Slab (3.04 × 2.16, top y = +0.125)
    const DIE_TOP_Y = 0.125;
    const zoomDieSlab = new THREE.Mesh(
        new THREE.BoxGeometry(P.dieW, 0.070, P.dieD),
        [picDieSideMat, picDieSideMat, picDieTopMat, picDieSideMat, picDieSideMat, picDieSideMat]
    );
    zoomDieSlab.position.y = DIE_TOP_Y - 0.035;
    dieMicroGroup.add(zoomDieSlab);

    // Fine Gold Wirebonds strictly along North & South Non-Optical Edges!
    P.northPadXs.forEach(px => {
        const wbN = new THREE.CatmullRomCurve3([
            new THREE.Vector3(px, DIE_TOP_Y + 0.005, P.northPadZ),
            new THREE.Vector3(px, DIE_TOP_Y + 0.082, P.northPadZ - 0.11),
            new THREE.Vector3(px, 0.110, -1.21)
        ]);
        dieMicroGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wbN, 8, 0.0065, 4, false), goldMat));
    });
    P.southPadXs.forEach(px => {
        const wbS = new THREE.CatmullRomCurve3([
            new THREE.Vector3(px, DIE_TOP_Y + 0.005, P.southPadZ),
            new THREE.Vector3(px, DIE_TOP_Y + 0.082, P.southPadZ + 0.11),
            new THREE.Vector3(px, 0.110, 1.21)
        ]);
        dieMicroGroup.add(new THREE.Mesh(new THREE.TubeGeometry(wbS, 8, 0.0065, 4, false), goldMat));
    });

    // 3D Relief Active Dual-Rail Si₃N₄ Waveguides (exact 1:1 with PHOTONIC_PIC_LAYOUT!)
    const upperMziVecs = getPhotonicMziRailPoints(true).map(([x, z]) => new THREE.Vector3(x, DIE_TOP_Y + 0.012, z));
    const lowerMziVecs = getPhotonicMziRailPoints(false).map(([x, z]) => new THREE.Vector3(x, DIE_TOP_Y + 0.012, z));
    const upperMziCurve = new THREE.CatmullRomCurve3(upperMziVecs);
    const lowerMziCurve = new THREE.CatmullRomCurve3(lowerMziVecs);
    dieMicroGroup.add(
        new THREE.Mesh(createWaveguideRibbon(upperMziCurve, 0.036, 0.020, 72), wgMat),
        new THREE.Mesh(createWaveguideRibbon(lowerMziCurve, 0.036, 0.020, 72), wgMat)
    );

    // 3D Micro-Relief Clements MZI Cell Heaters (6 cells in 4 columns!)
    P.clementsCols.forEach(col => {
        col.pairs.forEach(([mA]) => {
            const zA = P.clementsModeZs[mA];
            const miniHtr = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.016, 0.024), brassMat);
            miniHtr.position.set(col.x, DIE_TOP_Y + 0.008, zA);
            dieMicroGroup.add(miniHtr);
        });
    });

    // 3D Micro-Relief Zero-Crossing Double-Interleaved Spiral + Apodized Curved Bragg Grating Ribs
    const spiral3DPts = getPhotonicSpiralPoints().map(([x, z]) => new THREE.Vector3(x, DIE_TOP_Y + 0.008, z));
    dieMicroGroup.add(new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiral3DPts), 120, 0.0085, 5, false),
        wgMat
    ));
    for (let g = 0; g < 6; g++) {
        const rad = 0.09 + (g / 5) * 0.22;
        const arc = new THREE.Mesh(
            new THREE.TorusGeometry(rad, 0.0075, 5, 14, 0.84),
            goldMat
        );
        arc.rotation.x = Math.PI / 2;
        arc.rotation.z = -0.42;
        arc.position.set(P.braggApexX, DIE_TOP_Y + 0.010, P.braggCenterZ);
        dieMicroGroup.add(arc);
    }

    picZoomGroup.add(dieMicroGroup);
    picZoomGroup.updateMatrixWorld(true);
    const pin9World = picZoomGroup.localToWorld(new THREE.Vector3(0.0, 0.14, 1.32));
    reg({
        id: "pic-die-microzoom",
        name: "Micro-Zoom Si₃N₄ QPU Die, 4-Mode Clements Mesh & Spiral",
        stage: "300 mm Foundry Si₃N₄ · Inverse-Taper SSCs · Bragg Tap",
        realWorldLook: "Close-up of the ~10 mm Si₃N₄ foundry die: clean cleaved left/right optical facets with inverse-taper SSCs (gold wirebonds strictly on north/south edges), upper active MZI, lower-left 4-mode Clements universal mesh (6 MZI cells in 4 columns), and lower-right zero-crossing double-interleaved spiral feeding a focused curved apodized Bragg grating tap.",
        physics: "Low-loss (<0.05 dB/cm) 1.00×0.40 µm Si₃N₄ waveguides (Γ = 65%, n_eff = 1.668) pack universal Clements unitary meshes (Optica 2016) and crossing-free Euler/Archimedean spirals onto wafer-scale photonic chips.",
        focusOffset: [0.35, 3.45, 5.45]
    }, dieMicroGroup, [pin9World.x, pin9World.y, pin9World.z]);

    // =========================================================================
    // PART 10: 50:50 EVANESCENT DIRECTIONAL COUPLERS (BS₁, BS₂)
    // =========================================================================
    const couplerGroup = new THREE.Group();
    const evGeo = new THREE.CylinderGeometry(0.092, 0.092, 0.42, 12, 1, true);
    evGeo.rotateZ(Math.PI / 2);

    const ev1 = new THREE.Mesh(evGeo, evanescentMat1);
    ev1.position.set(P.bs1X, DIE_TOP_Y + 0.036, P.mziMidZ);
    ev1.userData.noRaycast = true;
    const ev2 = new THREE.Mesh(evGeo, evanescentMat2);
    ev2.position.set(P.bs2X, DIE_TOP_Y + 0.036, P.mziMidZ);
    ev2.userData.noRaycast = true;

    // 3D relief dual-rail coupling pinch markers + generous invisible pick boxes!
    const dcPickGeo = new THREE.BoxGeometry(0.48, 0.22, 0.34);
    [P.bs1X, P.bs2X].forEach((bx, idx) => {
        const badgePlate = new THREE.Mesh(
            new THREE.BoxGeometry(0.32, 0.016, 0.14),
            cadMat(idx === 0 ? 0x38bdf8 : 0xf472b6, { transparent: true, opacity: 0.35, depthWrite: false })
        );
        badgePlate.position.set(bx, DIE_TOP_Y + 0.016, P.mziMidZ);
        badgePlate.userData.noRaycast = true;

        const pickBox = new THREE.Mesh(dcPickGeo, pickInvisibleMat);
        pickBox.position.set(bx, DIE_TOP_Y + 0.10, P.mziMidZ);
        couplerGroup.add(badgePlate, pickBox);
    });
    couplerGroup.add(ev1, ev2);
    picZoomGroup.add(couplerGroup);

    const pin10World = picZoomGroup.localToWorld(new THREE.Vector3(P.bs1X, 0.28, P.mziMidZ));
    reg({
        id: "directional-couplers",
        name: "50:50 Evanescent Directional Couplers (BS₁, BS₂)",
        stage: "Coupled-Mode Unitary U_DC(π/4) & HOM Bunching",
        realWorldLook: "Parallel pinch zones where the two 1.00×0.40 µm Si₃N₄ waveguides come within ~300 nm so evanescent tails overlap, shown with theme-aware coupling halos.",
        physics: "Each 50:50 directional coupler implements symmetric U_DC(π/4) = (1/√2)[[1, i], [i, 1]]: BS₁ interferes indistinguishable |1,1⟩ photons into the entangled NOON state $(i/\\sqrt{2})(e^{i2\\phi}|2,0\\rangle + |0,2\\rangle)$, and BS₂ converts 2φ back into cos²φ / sin²φ output fringes.",
        focusOffset: [0.35, 2.55, 3.80]
    }, couplerGroup, [pin10World.x, pin10World.y, pin10World.z]);

    // =========================================================================
    // PART 11: TRENCHED TiN THERMO-OPTIC PHASE SHIFTER + DUMMY BALANCE TRACE
    // =========================================================================
    const heaterGroup = new THREE.Group();
    const heaterMat = cadMat(0xf59e0b, { emissive: 0xea580c, emissiveIntensity: 0.45, shininess: 48, specular: 0xfef3c7 });
    const hLen = P.heaterX1 - P.heaterX0; // 0.72
    const hCx = (P.heaterX0 + P.heaterX1) * 0.5;

    // 3D relief TiN heater strip directly above upper MZI arm (L_h = 1.0 mm)
    const tinHeater = new THREE.Mesh(new THREE.BoxGeometry(hLen, 0.032, 0.064), heaterMat);
    tinHeater.position.set(hCx, DIE_TOP_Y + 0.032, P.heaterZ);

    // Twin 3D deep dark etched thermal isolation air trenches flanking the upper arm!
    [P.trenchOuterZ, P.trenchInnerZ].forEach(tz => {
        const trench = new THREE.Mesh(new THREE.BoxGeometry(hLen + 0.04, 0.016, 0.068), darkTrenchMat);
        trench.position.set(hCx, DIE_TOP_Y + 0.004, tz);
        const rim = new THREE.LineSegments(
            new THREE.EdgesGeometry(new THREE.BoxGeometry(hLen + 0.04, 0.018, 0.068)),
            new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.55 })
        );
        rim.position.set(hCx, DIE_TOP_Y + 0.006, tz);
        heaterGroup.add(trench, rim);
    });

    // Gold DC feed traces routing cleanly north from TiN heater to north pads (±0.42)
    [P.heaterX0, P.heaterX1].forEach((hx, idx) => {
        const px = idx === 0 ? -0.42 : 0.42;
        const stub = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.17), goldMat);
        stub.position.set(hx, DIE_TOP_Y + 0.018, P.heaterZ - 0.085);
        const dog = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(px - hx) + 0.036, 0.022, 0.036), goldMat);
        dog.position.set((hx + px) * 0.5, DIE_TOP_Y + 0.018, -0.83);
        const padLink = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.022, 0.13), goldMat);
        padLink.position.set(px, DIE_TOP_Y + 0.018, -0.895);
        heaterGroup.add(stub, dog, padLink);
    });

    // Lower-arm passive thermal-balance dummy TiN strip (unpowered; matches optical loss & thermal symmetry!)
    const dummyTin = new THREE.Mesh(new THREE.BoxGeometry(hLen, 0.022, 0.052), dummyTinMat);
    dummyTin.position.set(hCx, DIE_TOP_Y + 0.026, P.dummyHeaterZ);

    // Generous invisible pick box over TiN heater & air trenches so clicking reliably picks #11!
    const heaterPickBox = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.24, 0.34), pickInvisibleMat);
    heaterPickBox.position.set(hCx, DIE_TOP_Y + 0.11, P.heaterZ);

    heaterGroup.add(tinHeater, dummyTin, heaterPickBox);
    picZoomGroup.add(heaterGroup);

    const pin11World = picZoomGroup.localToWorld(new THREE.Vector3(hCx + 0.14, 0.14, P.trenchInnerZ + 0.06));
    reg({
        id: "phase-shifter",
        name: "Trenched TiN Thermo-Optic Phase Shifter (φ, P_π = 18 mW)",
        stage: "300 K Joule Tuning (~50 µs) vs Cryo BTO Pockels (<1 ns)",
        realWorldLook: "Glowing amber TiN micro-heater above the upper MZI arm flanked by dark deep-etched thermal isolation air trenches, wired north to gold pads, paired with a passive unpowered dummy metal strip on the lower arm for loss/thermal balance.",
        physics: "Self-consistent Maxwell TE₀ 1.00×0.40 µm Si₃N₄ model (Γ = 65%, n_eff = 1.668, dn_eff/dT = 1.94×10⁻⁵ K⁻¹, L_h = 1.0 mm): deep air trenches cut G_th to 0.451 mW/K so ΔT_π = 39.9 K needs P_π = 18.0 mW (~50 µs thermal speed vs PsiQuantum Omega's ~2 K <1 ns BTO Pockels switches).",
        focusOffset: [0.35, 2.50, 3.70]
    }, heaterGroup, [pin11World.x, pin11World.y, pin11World.z]);

    // =========================================================================
    // PART 12: UNIFIED-TIMELINE 1550 nm PHOTON WAVEPACKETS (SWIR FALSE-COLOR)
    //          u ∈ [0, 0.22]: SPDC -> HOM Trombone -> FPC -> Input FAU
    //          u ∈ [0.22, 0.68]: Micro-Zoom MZI (stagger -> coherent NOON w/ 2φ -> outcome)
    //          u ∈ [0.68, 0.95]: Output FAU -> Blue PM-1550 Relay -> Cryo -> SNSPDs
    //          u ∈ [0.95, 1.00]: Exact Nanowire Click + FPGA LEDs + Empirical Counter
    // =========================================================================
    const photonsBenchGroup = new THREE.Group();
    const photonsZoomGroup = new THREE.Group();

    const benchPhotonA = createGlowingParticle(0x38bdf8, 0.056, 0.36);
    const benchPhotonB = createGlowingParticle(0xf472b6, 0.056, 0.36);
    [benchPhotonA.group, benchPhotonB.group].forEach(g => {
        g.traverse(c => { c.userData.noRaycast = true; });
        photonsBenchGroup.add(g);
    });
    root.add(photonsBenchGroup);

    // Micro-Zoom MZI wavepackets: individual photons (entry/exit/distinguishable) + coherent NOON pairs in BOTH arms!
    const mziPhotonA = createGlowingParticle(0x38bdf8, 0.054, 0.34);
    const mziPhotonB = createGlowingParticle(0xf472b6, 0.054, 0.34);
    const noonUpperA = createGlowingParticle(0xf472b6, 0.048, 0.30);
    const noonUpperB = createGlowingParticle(0x38bdf8, 0.048, 0.30);
    const noonLowerA = createGlowingParticle(0xf472b6, 0.048, 0.30);
    const noonLowerB = createGlowingParticle(0x38bdf8, 0.048, 0.30);

    const allPhotonOrbs = [
        benchPhotonA, benchPhotonB,
        mziPhotonA, mziPhotonB,
        noonUpperA, noonUpperB, noonLowerA, noonLowerB
    ];
    [mziPhotonA, mziPhotonB, noonUpperA, noonUpperB, noonLowerA, noonLowerB].forEach(p => {
        p.group.traverse(c => { c.userData.noRaycast = true; });
        photonsZoomGroup.add(p.group);
    });

    // Generous invisible pick tubes strictly along MZI entry/exit rails & lower arm
    // (clear of #10 BS₁/BS₂ boxes and #11 upper TiN heater box -> effortless direct <canvas> pick!)
    function addPickTube(pts3d) {
        const tube = new THREE.Mesh(
            new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts3d), 14, 0.095, 6, false),
            pickInvisibleMat
        );
        photonsZoomGroup.add(tube);
    }
    const pickY = DIE_TOP_Y + 0.085;
    // Entry upper & lower rails (left of BS1)
    addPickTube([new THREE.Vector3(-1.50, pickY, P.mziPortZ0), new THREE.Vector3(-1.10, pickY, P.mziPortZ0)]);
    addPickTube([new THREE.Vector3(-1.50, pickY, P.mziPortZ1), new THREE.Vector3(-1.10, pickY, P.mziPortZ1)]);
    // Exit upper & lower rails (right of BS2)
    addPickTube([new THREE.Vector3(1.10, pickY, P.mziPortZ0), new THREE.Vector3(1.50, pickY, P.mziPortZ0)]);
    addPickTube([new THREE.Vector3(1.10, pickY, P.mziPortZ1), new THREE.Vector3(1.50, pickY, P.mziPortZ1)]);
    // Lower arm straight section (opposite TiN heater)
    addPickTube([new THREE.Vector3(-0.34, pickY, P.mziArmZ1), new THREE.Vector3(0.34, pickY, P.mziArmZ1)]);

    picZoomGroup.add(photonsZoomGroup);

    const pin12World = picZoomGroup.localToWorld(new THREE.Vector3(1.24, 0.26, P.mziPortZ1));
    reg({
        id: "photon-wavepackets",
        name: "1550 nm Two-Photon HOM / NOON Wavepackets (SWIR Overlay)",
        stage: "Coherent NOON Superposition → Exact SNSPD Arrival",
        realWorldLook: "False-color visualization overlay—real 1550 nm telecom photons are completely invisible short-wave infrared (SWIR) light! Wavepackets track across the SPDC/HOM trombone, enter BS₁ staggered by Δτ, evolve as a coherent NOON superposition in BOTH MZI arms (upper arm acquiring 2φ shimmer), and travel via blue PM-1550 fibers to the 0.8 K SNSPDs.",
        physics: "Surviving pair trajectories (η_sys = 70%, η² = 48.9% pair survival) sample exact complex bosonic permanents P₂,₀ = P₀,₂ = ((1+V)/4)sin²φ and P₁,₁ = 1 − ((1+V)/2)sin²φ; press [Space] to launch +20 Monte-Carlo shots and watch live coincidences converge to theory.",
        focusOffset: [0.35, 2.55, 3.80]
    }, photonsZoomGroup, [pin12World.x, pin12World.y, pin12World.z]);

    // Pre-built full output relay curves (Output FAU -> PM-1550 -> FC/APC bulkhead -> 4 K coils -> 0.8 K SNSPDs!)
    const outFull0Curve = new THREE.CatmullRomCurve3([
        ...relayFiber0Curve.getPoints(20),
        ...cryoFib0Curve.getPoints(20).slice(1)
    ]);
    const outFull1Curve = new THREE.CatmullRomCurve3([
        ...relayFiber1Curve.getPoints(20),
        ...cryoFib1Curve.getPoints(20).slice(1)
    ]);
    const inFull1Curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ovenX, BEAM_Y, BENCH_Z),
        new THREE.Vector3(pbsX, BEAM_Y, BENCH_Z),
        new THREE.Vector3(-1.86, BEAM_Y, ARM1_Z),
        ...inFiber1Curve.getPoints(16).slice(1),
        new THREE.Vector3(PIC_LEFT_X, BEAM_Y, PORT1_Z)
    ]);

    // =========================================================================
    // THEME SYNCHRONIZATION (Dark Lab Additive <-> Light Studio Normal)
    // =========================================================================
    function applySceneTheme(theme) {
        state.isLight = theme === "light";
        const isL = state.isLight;

        applyLaserTheme(pump775Mat, isL, 0xef4444, 0xb91c1c);
        applyLaserTheme(spdc1550Mat, isL, 0xf472b6, 0xbe185d);
        applyLaserTheme(trombone1550Mat, isL, 0x38bdf8, 0x0369a1);
        applyLaserTheme(evanescentMat1, isL, 0x38bdf8, 0x0284c7);
        applyLaserTheme(evanescentMat2, isL, 0xf472b6, 0xdb2777);

        cryoGlassMat.opacity = isL ? 0.14 : 0.10;
        cryoGlassEdgesMat.color.setHex(isL ? 0x0284c7 : 0x7dd3fc);
        cryoGlassEdgesMat.opacity = isL ? 0.48 : 0.32;

        zoomLineMat.color.setHex(isL ? 0xdb2777 : 0xf472b6);
        zoomLineMat.opacity = isL ? 0.90 : 0.84;

        allPhotonOrbs.forEach((orb, idx) => {
            const isCyan = (idx % 2 === 0);
            orb.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
            orb.spriteMat.color.setHex(isCyan ? (isL ? 0x0284c7 : 0x38bdf8) : (isL ? 0xdb2777 : 0xf472b6));
            orb.coreMat.color.setHex(isL ? (isCyan ? 0x0369a1 : 0xbe185d) : 0xffffff);
            orb.spriteMat.needsUpdate = true;
        });

        [det0, det1].forEach(d => {
            d.clickGlow.spriteMat.blending = isL ? THREE.NormalBlending : THREE.AdditiveBlending;
            d.clickGlow.spriteMat.color.setHex(isL ? d.lightHex : d.darkHex);
            d.clickGlow.coreMat.color.setHex(isL ? d.lightHex : 0xffffff);
            d.clickGlow.spriteMat.needsUpdate = true;
        });
    }

    // =========================================================================
    // EXACT SHOT SAMPLING & LIVE EMPIRICAL COUNTER
    // =========================================================================
    function sampleExactShot() {
        const opt = state.lastOptics;
        const rOut = Math.random();
        if (rOut < opt.p20) state.shotOutcome = "20";
        else if (rOut < opt.p20 + opt.p02) state.shotOutcome = "02";
        else state.shotOutcome = "11";
        state.shotCounted = false;
    }

    function recordCurrentShot() {
        if (state.shotCounted) return;
        state.shotCounted = true;
        state.stats.shots += 1;
        if (state.shotOutcome === "11") state.stats.nCoinc += 1;
        else state.stats.nBunched += 1;
    }

    sampleExactShot();

    // Dynamic Arm 0 polyline evaluator matching current trombone carriage Z!
    const _tmpVec = new THREE.Vector3();
    const _phaseColor = new THREE.Color();
    const _camToStage = new THREE.Vector3();
    const _stageFrontNormal = new THREE.Vector3(0, Math.cos(0.45), Math.sin(0.45));

    function evalArm0BenchPos(tNorm, carriageZ, outVec) {
        // Piecewise path: SPDC -> PBS -> Steering -> Trombone U-turn -> Launcher -> FPC -> Input FAU
        const pts = [
            new THREE.Vector3(ovenX, BEAM_Y, BENCH_Z),
            new THREE.Vector3(pbsX, BEAM_Y, BENCH_Z),
            new THREE.Vector3(pbsX, BEAM_Y, ARM0_Z),
            new THREE.Vector3(TROMB_X0, BEAM_Y, ARM0_Z),
            new THREE.Vector3(TROMB_X0, BEAM_Y, carriageZ),
            new THREE.Vector3(TROMB_X1, BEAM_Y, carriageZ),
            new THREE.Vector3(TROMB_X1, BEAM_Y, ARM0_Z),
            new THREE.Vector3(-1.86, BEAM_Y, ARM0_Z),
            new THREE.Vector3(-1.46, BEAM_Y + 0.03, 0.36),
            new THREE.Vector3(-1.14, BEAM_Y - 0.01, 0.50),
            new THREE.Vector3(PIC_LEFT_X, BEAM_Y, PORT0_Z)
        ];
        const segLens = [];
        let total = 0;
        for (let i = 0; i < pts.length - 1; i++) {
            const d = pts[i].distanceTo(pts[i + 1]);
            segLens.push(d);
            total += d;
        }
        let target = Math.max(0, Math.min(1, tNorm)) * total;
        for (let i = 0; i < segLens.length; i++) {
            if (target <= segLens[i] || i === segLens.length - 1) {
                const frac = segLens[i] > 1e-6 ? Math.min(1, target / segLens[i]) : 0;
                return outVec.lerpVectors(pts[i], pts[i + 1], frac);
            }
            target -= segLens[i];
        }
        return outVec.copy(pts[pts.length - 1]);
    }

    function setOrbOpacity(orb, alpha) {
        orb.group.visible = alpha > 0.02;
        if (!orb.group.visible) return;
        orb.spriteMat.opacity = Math.min(0.95, alpha * (state.isLight ? 0.96 : 0.90));
        orb.core.scale.setScalar(0.55 + 0.45 * Math.min(1, alpha));
    }

    // Unified Timeline Constants
    const U_BENCH_IN_END = 0.22;
    const U_MZI_END = 0.68;
    const U_CLICK_START = 0.95;

    return {
        setTheme(theme) {
            applySceneTheme(theme);
        },
        setParam(id, val) {
            state[id] = val;
            state.stats = { shots: 0, nBunched: 0, nCoinc: 0 };
            state.photonProgress = 0.0;
            state.burstSpeed = 0.24;
            state.lastOptics = evaluatePhotonicLab(state.phaseShift, state.homDelay);
            sampleExactShot();
        },
        triggerGate() {
            const opt = state.lastOptics;
            for (let k = 0; k < 20; k++) {
                state.stats.shots += 1;
                if (Math.random() < opt.p11) state.stats.nCoinc += 1;
                else state.stats.nBunched += 1;
            }
            state.photonProgress = 0.0;
            state.burstSpeed = 0.38;
            sampleExactShot();
        },
        getTelemetry() {
            const o = state.lastOptics;
            const s = state.stats;
            const empCoinc = s.shots > 0 ? (s.nCoinc / s.shots) * 100 : o.p11 * 100;
            return [
                {
                    label: "HOM V(Δτ) / P₁₁",
                    value: `${(o.V * 100).toFixed(1)}% · ${(o.p11 * 100).toFixed(1)}%`,
                    warn: o.V < 0.70
                },
                {
                    label: "TiN P(φ) / ΔT",
                    value: `${o.heaterPowerMw.toFixed(1)}mW · ${o.deltaTK.toFixed(1)}K`
                },
                {
                    label: s.shots > 0 ? `Coinc (N=${s.shots})` : "η_sys / η²",
                    value: s.shots > 0
                        ? `${empCoinc.toFixed(1)}% · η²=${(o.pairSurvival * 100).toFixed(0)}%`
                        : `${(o.etaSys * 100).toFixed(0)}% · ${(o.pairSurvival * 100).toFixed(1)}%`
                }
            ];
        },
        update(dt, elapsed, camera) {
            // True Pause freeze: dt === 0 freezes u, shader uTime (via frozen elapsed), shimmer & LEDs!
            pump775Mat.uniforms.uTime.value = elapsed;
            spdc1550Mat.uniforms.uTime.value = elapsed;
            trombone1550Mat.uniforms.uTime.value = elapsed;
            evanescentMat1.uniforms.uTime.value = elapsed;
            evanescentMat2.uniforms.uTime.value = elapsed;

            if (dt > 0) {
                state.photonProgress += dt * state.burstSpeed;
                if (state.photonProgress >= U_CLICK_START && !state.shotCounted) {
                    recordCurrentShot();
                }
                if (state.photonProgress >= 1.0) {
                    state.photonProgress = 0.0;
                    state.burstSpeed = 0.24;
                    sampleExactShot();
                }
            }

            const u = state.photonProgress;
            const opt = state.lastOptics;
            const isL = state.isLight;

            // 1. Motorized HOM Optical Delay Carriage moves 1-to-1 with state.homDelay (-2.5 .. +2.5 ps)!
            // Positive Δτ lengthens Arm 0 by pulling the retroreflector carriage further toward -Z!
            const carriageZ = TROMB_BASE_Z - (state.homDelay / 2.5) * 0.22;
            delayCarriageGroup.position.z = carriageZ;
            updateBeamBetween(
                trombLegIn,
                new THREE.Vector3(TROMB_X0, BEAM_Y, ARM0_Z),
                new THREE.Vector3(TROMB_X0, BEAM_Y, carriageZ)
            );
            updateBeamBetween(
                trombCross,
                new THREE.Vector3(TROMB_X0, BEAM_Y, carriageZ),
                new THREE.Vector3(TROMB_X1, BEAM_Y, carriageZ)
            );
            updateBeamBetween(
                trombLegOut,
                new THREE.Vector3(TROMB_X1, BEAM_Y, carriageZ),
                new THREE.Vector3(TROMB_X1, BEAM_Y, ARM0_Z)
            );

            // 2. TiN Thermo-Optic Phase Shifter glow scales with P(φ) = (φ/π)·18.0 mW (0..36 mW)
            const heaterNorm = Math.min(1, opt.heaterPowerMw / 36.0);
            heaterMat.emissiveIntensity = 0.16 + heaterNorm * 1.65;

            // 3. Unified Wavepacket Propagation across Bench & Micro-Zoom MZI!
            const staggerSign = state.homDelay / 2.5; // [-1, +1]
            const wavePulse = 0.32 + 0.06 * Math.sin(elapsed * 12.0);
            let inBS1 = 0;
            let inBS2 = 0;

            // Reset visibility before computing active phase
            allPhotonOrbs.forEach(orb => { orb.group.visible = false; });

            if (u < U_BENCH_IN_END) {
                // Phase A [0.00, 0.22]: SPDC -> HOM Trombone (staggered by Δτ!) -> FPC -> Input FAU
                const tIn = u / U_BENCH_IN_END;
                const tArm0 = Math.max(0, Math.min(1, tIn - staggerSign * 0.09));
                const tArm1 = Math.max(0, Math.min(1, tIn + staggerSign * 0.09));

                evalArm0BenchPos(tArm0, carriageZ, benchPhotonA.group.position);
                benchPhotonB.group.position.copy(inFull1Curve.getPointAt(tArm1));
                setOrbOpacity(benchPhotonA, 1.0);
                setOrbOpacity(benchPhotonB, 1.0);
                benchPhotonA.halo.scale.set(wavePulse * 1.25, wavePulse * 0.85, 1);
                benchPhotonB.halo.scale.set(wavePulse * 1.25, wavePulse * 0.85, 1);
            } else if (u < U_MZI_END) {
                // Phase B [0.22, 0.68]: Micro-Zoom Si₃N₄ MZI (local m ∈ [0, 1])
                //   BS1 is at m ≈ 0.245, TiN heater spans m ∈ [0.38, 0.62], BS2 is at m ≈ 0.755
                const m = (u - U_BENCH_IN_END) / (U_MZI_END - U_BENCH_IN_END);
                const M_BS1 = 0.245;
                const M_BS2 = 0.755;
                inBS1 = Math.exp(-Math.pow((m - M_BS1) / 0.065, 2));
                inBS2 = Math.exp(-Math.pow((m - M_BS2) / 0.065, 2));

                const mY = DIE_TOP_Y + 0.036;
                const mStagger = staggerSign * 0.075;

                if (m < M_BS1) {
                    // Entry into BS1: visible longitudinal stagger proportional to homDelay!
                    const mA = Math.max(0.0, Math.min(M_BS1, m - mStagger * 0.5));
                    const mB = Math.max(0.0, Math.min(M_BS1, m + mStagger * 0.5));
                    const pA = upperMziCurve.getPointAt(mA);
                    const pB = lowerMziCurve.getPointAt(mB);
                    mziPhotonA.group.position.set(pA.x, mY, pA.z);
                    mziPhotonB.group.position.set(pB.x, mY, pB.z);
                    setOrbOpacity(mziPhotonA, 1.0);
                    setOrbOpacity(mziPhotonB, 1.0);
                    mziPhotonA.halo.scale.set(wavePulse * 1.15, wavePulse * 0.82, 1);
                    mziPhotonB.halo.scale.set(wavePulse * 1.15, wavePulse * 0.82, 1);
                } else if (m < M_BS2) {
                    // Mid-MZI: TRUE coherent NOON superposition in BOTH arms weighted by V(Δτ)!
                    //   |ψ_mid⟩ = (i/√2)(e^{i2φ}|2,0⟩ + |0,2⟩)
                    //   Upper arm visibly acquires double-phase 2φ shimmer beneath TiN heater!
                    const V = opt.V;
                    const midProg = (m - M_BS1) / (M_BS2 - M_BS1);
                    const heaterPass = Math.max(0, Math.min(1, (midProg - 0.18) / 0.52));
                    const noonTrail = Math.max(M_BS1, m - 0.032);

                    const pU = upperMziCurve.getPointAt(m);
                    const pUT = upperMziCurve.getPointAt(noonTrail);
                    const pL = lowerMziCurve.getPointAt(m);
                    const pLT = lowerMziCurve.getPointAt(noonTrail);

                    // Coherent NOON paired wavepackets simultaneously occupying BOTH upper & lower arms!
                    const noonVis = Math.max(0, V);
                    noonUpperA.group.position.set(pU.x, mY, pU.z);
                    noonUpperB.group.position.set(pUT.x, mY, pUT.z);
                    noonLowerA.group.position.set(pL.x, mY, pL.z);
                    noonLowerB.group.position.set(pLT.x, mY, pLT.z);

                    // Double-phase 2φ shimmer on upper arm as it passes under heated TiN phase shifter!
                    const accum2Phi = 2 * opt.phi * heaterPass;
                    const shimmerPulse = 1.0 + 0.22 * Math.sin(accum2Phi + elapsed * 10.0) * heaterPass;
                    const baseHue = ((0.88 + (accum2Phi / (2 * Math.PI)) * 0.42) % 1 + 1) % 1;
                    _phaseColor.setHSL(baseHue, 0.92, isL ? 0.44 : 0.66);

                    noonUpperA.spriteMat.color.copy(_phaseColor);
                    noonUpperB.spriteMat.color.copy(_phaseColor);
                    if (isL) {
                        noonUpperA.coreMat.color.copy(_phaseColor);
                        noonUpperB.coreMat.color.copy(_phaseColor);
                    }
                    noonLowerA.spriteMat.color.setHex(isL ? 0x0284c7 : 0x38bdf8);
                    noonLowerB.spriteMat.color.setHex(isL ? 0xdb2777 : 0xf472b6);

                    setOrbOpacity(noonUpperA, noonVis);
                    setOrbOpacity(noonUpperB, noonVis * 0.92);
                    setOrbOpacity(noonLowerA, noonVis);
                    setOrbOpacity(noonLowerB, noonVis * 0.92);

                    const sUp = wavePulse * (0.95 + 0.16 * V) * shimmerPulse;
                    const sLo = wavePulse * (0.95 + 0.16 * V);
                    noonUpperA.halo.scale.set(sUp * 1.15, sUp * 0.85, 1);
                    noonUpperB.halo.scale.set(sUp * 1.05, sUp * 0.78, 1);
                    noonLowerA.halo.scale.set(sLo * 1.15, sLo * 0.85, 1);
                    noonLowerB.halo.scale.set(sLo * 1.05, sLo * 0.78, 1);

                    // Distinguishable classical component (1 - V): staggered independent photons in separate rails!
                    if (1 - V > 0.04) {
                        const mA = Math.max(M_BS1, Math.min(M_BS2, m - mStagger * 0.45));
                        const mB = Math.max(M_BS1, Math.min(M_BS2, m + mStagger * 0.45));
                        const cA = upperMziCurve.getPointAt(mA);
                        const cB = lowerMziCurve.getPointAt(mB);
                        mziPhotonA.group.position.set(cA.x, mY, cA.z);
                        mziPhotonB.group.position.set(cB.x, mY, cB.z);
                        setOrbOpacity(mziPhotonA, 1 - V);
                        setOrbOpacity(mziPhotonB, 1 - V);
                        mziPhotonA.halo.scale.set(wavePulse * 1.05, wavePulse * 0.78, 1);
                        mziPhotonB.halo.scale.set(wavePulse * 1.05, wavePulse * 0.78, 1);
                    }
                } else {
                    // Exit after BS2: exact sampled bosonic outcome (|2,0⟩, |0,2⟩, or |1,1⟩)!
                    const mTrail = Math.max(M_BS2, m - 0.036);
                    if (state.shotOutcome === "20") {
                        const p1 = upperMziCurve.getPointAt(m);
                        const p2 = upperMziCurve.getPointAt(mTrail);
                        mziPhotonA.group.position.set(p1.x, mY, p1.z);
                        mziPhotonB.group.position.set(p2.x, mY, p2.z);
                    } else if (state.shotOutcome === "02") {
                        const p1 = lowerMziCurve.getPointAt(m);
                        const p2 = lowerMziCurve.getPointAt(mTrail);
                        mziPhotonA.group.position.set(p1.x, mY, p1.z);
                        mziPhotonB.group.position.set(p2.x, mY, p2.z);
                    } else {
                        const p1 = upperMziCurve.getPointAt(m);
                        const p2 = lowerMziCurve.getPointAt(m);
                        mziPhotonA.group.position.set(p1.x, mY, p1.z);
                        mziPhotonB.group.position.set(p2.x, mY, p2.z);
                    }
                    setOrbOpacity(mziPhotonA, 1.0);
                    setOrbOpacity(mziPhotonB, 1.0);
                    mziPhotonA.halo.scale.set(wavePulse * 1.15, wavePulse * 0.85, 1);
                    mziPhotonB.halo.scale.set(wavePulse * 1.15, wavePulse * 0.85, 1);
                }
            } else if (u < U_CLICK_START) {
                // Phase C [0.68, 0.95]: Output FAU -> Blue PM-1550 Relay -> Bulkhead -> 4 K Coils -> 0.8 K SNSPDs!
                const tOut = (u - U_MZI_END) / (U_CLICK_START - U_MZI_END);
                const tTrail = Math.max(0, tOut - 0.045);

                if (state.shotOutcome === "20") {
                    benchPhotonA.group.position.copy(outFull0Curve.getPointAt(tOut));
                    benchPhotonB.group.position.copy(outFull0Curve.getPointAt(tTrail));
                } else if (state.shotOutcome === "02") {
                    benchPhotonA.group.position.copy(outFull1Curve.getPointAt(tOut));
                    benchPhotonB.group.position.copy(outFull1Curve.getPointAt(tTrail));
                } else {
                    benchPhotonA.group.position.copy(outFull0Curve.getPointAt(tOut));
                    benchPhotonB.group.position.copy(outFull1Curve.getPointAt(tOut));
                }
                setOrbOpacity(benchPhotonA, 1.0);
                setOrbOpacity(benchPhotonB, 1.0);
                benchPhotonA.halo.scale.set(wavePulse * 1.20, wavePulse * 0.85, 1);
                benchPhotonB.halo.scale.set(wavePulse * 1.20, wavePulse * 0.85, 1);
            }

            // Directional coupler evanescent halos pulse as wavepackets cross BS1 & BS2
            evanescentMat1.uniforms.uOpacity.value = (isL ? 0.22 : 0.16) + inBS1 * (isL ? 0.70 : 0.74);
            evanescentMat2.uniforms.uOpacity.value = (isL ? 0.22 : 0.16) + inBS2 * (isL ? 0.70 : 0.74);

            // 4. Phase D [0.95, 1.00]: Exact Nanowire Arrival -> 0.8 K SNSPD Click + FPGA LEDs!
            //    Threshold click detector fires IDENTICALLY (1.0x) on >=1 photon (never fake 2.0x PNR!)
            const hit = u >= U_CLICK_START
                ? Math.sin(((u - U_CLICK_START) / (1.0 - U_CLICK_START)) * Math.PI)
                : 0;
            const clickD0 = (state.shotOutcome === "20" || state.shotOutcome === "11") ? hit : 0;
            const clickD1 = (state.shotOutcome === "02" || state.shotOutcome === "11") ? hit : 0;
            const clickCoinc = state.shotOutcome === "11" ? hit : 0;

            det0.wireMat.emissiveIntensity = 0.28 + clickD0 * 1.65;
            det1.wireMat.emissiveIntensity = 0.28 + clickD1 * 1.65;
            det0.clickGlow.group.visible = clickD0 > 0.02;
            det1.clickGlow.group.visible = clickD1 > 0.02;
            det0.clickGlow.halo.scale.setScalar(0.01 + clickD0 * 0.52);
            det1.clickGlow.halo.scale.setScalar(0.01 + clickD1 * 0.52);

            // Synchronized FPGA Time Tagger front-panel channel LEDs!
            ledD0Mat.emissiveIntensity = 0.18 + clickD0 * 2.10;
            ledD1Mat.emissiveIntensity = 0.18 + clickD1 * 2.10;
            ledCoincMat.emissiveIntensity = 0.12 + clickCoinc * 2.30;

            // 5. Auto-hide Micro-Zoom floating badge cleanly from rear 180° & underside views!
            if (camera) {
                _camToStage.subVectors(camera.position, picZoomGroup.position);
                picBadge.visible = _camToStage.dot(_stageFrontNormal) > 0.0 && _camToStage.z > -1.0;
            }
        }
    };
}
