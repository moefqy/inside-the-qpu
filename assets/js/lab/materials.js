// ============================================================================
// ULTRA-FAST TECHNICAL CAD MATERIAL & LIGHTWEIGHT SHADER LIBRARY
// Zero heavy PBR cubemaps/clearcoat/iridescence. Uses crisp MeshLambertMaterial
// & MeshPhongMaterial + lightweight 256px procedural maps for locked 60 FPS!
// ============================================================================

import * as THREE from "three";

const texCache = new Map();

function makeCanvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
}

function getCached(key, builder) {
    if (texCache.has(key)) return texCache.get(key);
    const val = builder();
    texCache.set(key, val);
    return val;
}

// Clean matte/satin CAD material factory (5x-8x faster than MeshPhysicalMaterial!)
export function cadMat(colorHex, opts = {}) {
    if (opts.shininess || opts.specular) {
        return new THREE.MeshPhongMaterial({
            color: colorHex,
            specular: opts.specular ?? 0x334155,
            shininess: opts.shininess ?? 38,
            emissive: opts.emissive ?? 0x000000,
            emissiveIntensity: opts.emissiveIntensity ?? 1.0,
            map: opts.map ?? null,
            transparent: Boolean(opts.transparent),
            opacity: opts.opacity ?? 1.0,
            side: opts.side ?? THREE.FrontSide,
            depthWrite: opts.depthWrite ?? true
        });
    }
    return new THREE.MeshLambertMaterial({
        color: colorHex,
        emissive: opts.emissive ?? 0x000000,
        emissiveIntensity: opts.emissiveIntensity ?? 1.0,
        map: opts.map ?? null,
        transparent: Boolean(opts.transparent),
        opacity: opts.opacity ?? 1.0,
        side: opts.side ?? THREE.FrontSide,
        depthWrite: opts.depthWrite ?? true
    });
}

// 1. Clean 256px Top-Face Gold Disk Texture (ONLY for circular fridge plate tops!)
export function getGoldPlateDiskTexture() {
    return getCached("gold-plate-disk-fast", () => {
        const size = 256;
        const canvas = makeCanvas(size, size);
        const ctx = canvas.getContext("2d");
        if (ctx) {
            const cx = size / 2;
            const cy = size / 2;
            const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.5);
            grad.addColorStop(0.0, "#fde068");
            grad.addColorStop(0.65, "#ebb934");
            grad.addColorStop(1.0, "#d49b1e");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, size, size);

            // Subtle concentric lathe rings
            ctx.strokeStyle = "rgba(255, 250, 210, 0.20)";
            ctx.lineWidth = 1;
            for (let r = 18; r < size * 0.48; r += 12) {
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Crisp M4 perimeter mounting holes
            ctx.fillStyle = "rgba(92, 58, 10, 0.55)";
            for (let k = 0; k < 16; k++) {
                const a = (k / 16) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(cx + Math.cos(a) * size * 0.43, cy + Math.sin(a) * size * 0.43, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1b. Clean 256px Top-Face Brushed Aluminum Plate Disk Texture (Stock Bluefors 50 K stage)
export function getAluminumPlateDiskTexture() {
    return getCached("al-plate-disk-fast", () => {
        const size = 256;
        const canvas = makeCanvas(size, size);
        const ctx = canvas.getContext("2d");
        if (ctx) {
            const cx = size / 2;
            const cy = size / 2;
            const grad = ctx.createRadialGradient(cx, cy, 8, cx, cy, size * 0.5);
            grad.addColorStop(0.0, "#dce4ee");
            grad.addColorStop(0.62, "#becad8");
            grad.addColorStop(1.0, "#9aa9bc");
            ctx.fillStyle = grad;
            ctx.fillRect(0, 0, size, size);

            // Subtle concentric CNC machining rings
            for (let r = 16; r < size * 0.48; r += 10) {
                ctx.strokeStyle = r % 20 === 0 ? "rgba(255, 255, 255, 0.28)" : "rgba(51, 65, 85, 0.14)";
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.stroke();
            }

            // Crisp M4 perimeter mounting holes
            ctx.fillStyle = "rgba(30, 41, 59, 0.58)";
            for (let k = 0; k < 16; k++) {
                const a = (k / 16) * Math.PI * 2;
                ctx.beginPath();
                ctx.arc(cx + Math.cos(a) * size * 0.43, cy + Math.sin(a) * size * 0.43, 2.5, 0, Math.PI * 2);
                ctx.fill();
            }
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// Shared planar superconducting die & Rogers PCB interposer coordinate map
// (guarantees exact alignment between 2D lithography trenches, PCB traces,
// wirebonds, SMP/SMA edge launchers, and 3D relief circuit elements!)
export const SUPERCONDUCTING_CHIP_LAYOUT = {
    dieW: 2.60,
    dieD: 1.76,
    pcbW: 3.44,
    pcbD: 2.48,
    feedZ: -0.60,
    q1X: -0.66,
    q2X: 0.66,
    couplerX: 0.0,
    qubitZ: 0.10,
    crossSpan: 0.56,
    crossArmW: 0.11,
    couplerW: 0.36,
    couplerD: 0.14,
    ports: {
        roIn:     { side: "left",   dieX: -1.30, dieZ: -0.60, pcbX: -1.72, pcbZ: -0.60 },
        roOut:    { side: "right",  dieX:  1.30, dieZ: -0.60, pcbX:  1.72, pcbZ: -0.60 },
        q1Xy:     { side: "bottom", dieX: -1.04, dieZ:  0.88, pcbX: -1.24, pcbZ:  1.24 },
        q1Z:      { side: "bottom", dieX: -0.52, dieZ:  0.88, pcbX: -0.62, pcbZ:  1.24 },
        couplerZ: { side: "bottom", dieX:  0.00, dieZ:  0.88, pcbX:  0.00, pcbZ:  1.24 },
        q2Z:      { side: "bottom", dieX:  0.52, dieZ:  0.88, pcbX:  0.62, pcbZ:  1.24 },
        q2Xy:     { side: "bottom", dieX:  1.04, dieZ:  0.88, pcbX:  1.24, pcbZ:  1.24 }
    }
};

// Helper: exact planar λ/4 hanger resonator centerline points (shared by 2D litho & 3D relief!)
// Starts shorted to ground parallel to the feedline -> Manhattan horizontal meander -> U-claw stem
export function getResonatorMeanderPoints(qx, rungs = 5, amp = 0.145) {
    const pts = [];
    const elbowZ = -0.515;
    const isLeft = qx < 0;
    // Shorted inductive coupling elbow runs parallel to feedline toward the outer side
    const shortX = qx + (isLeft ? 0.175 : -0.165);
    let side = isLeft ? -1 : 1;
    const startX = qx + side * amp;
    pts.push([shortX, elbowZ], [startX, elbowZ]);

    const zStart = -0.470;
    const zEnd = -0.305;
    const stepZ = rungs > 1 ? (zEnd - zStart) / (rungs - 1) : 0;
    for (let r = 0; r < rungs; r++) {
        const z = zStart + r * stepZ;
        pts.push([qx + side * amp, z]);
        side = -side;
        pts.push([qx + side * amp, z]);
    }
    pts.push([qx + side * amp, -0.275], [qx, -0.275], [qx, -0.245]);
    return pts;
}

// 1c. Planar Superconducting Die Lithography Texture (Nb/Ta Ground Plane + Etched Sapphire CPWs)
export function getSuperconductingChipTexture() {
    return getCached("superconducting-chip-litho-v3", () => {
        const cw = 512;
        const ch = 352;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");
        const L = SUPERCONDUCTING_CHIP_LAYOUT;

        if (ctx) {
            const toX = x => ((x / L.dieW) + 0.5) * cw;
            const toY = z => ((z / L.dieD) + 0.5) * ch;
            const scX = dx => (dx / L.dieW) * cw;
            const scY = dz => (dz / L.dieD) * ch;

            // Medium pewter-silver metallic Nb/Ta ground plane (high contrast in Light Studio & Dark Lab)
            const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
            bgGrad.addColorStop(0.0, "#b0c0d2");
            bgGrad.addColorStop(0.5, "#a4b5c8");
            bgGrad.addColorStop(1.0, "#94a6ba");
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, cw, ch);

            // Subtle Abrikosov vortex-pinning flux-trapping hole grid in quiet ground plane
            ctx.fillStyle = "rgba(30, 41, 59, 0.14)";
            for (let gx = 14; gx < cw - 12; gx += 16) {
                for (let gy = 14; gy < ch - 12; gy += 16) {
                    ctx.fillRect(gx, gy, 2, 2);
                }
            }

            // Crisp dark etched outer dicing street rim
            ctx.strokeStyle = "#1e293b";
            ctx.lineWidth = 4;
            ctx.strokeRect(2, 2, cw - 4, ch - 4);

            const TRENCH = "#0f172a";
            const METAL = "#b8c7d9";
            const PAD_METAL = "#cfdbe8";

            // Helper: draw Ground-Gap-Signal-Gap-Ground CPW path
            function drawCpw(points, trenchW = 10, signalW = 4.2, capStart = "butt", capEnd = "butt") {
                if (points.length < 2) return;
                ctx.lineJoin = "round";
                ctx.strokeStyle = TRENCH;
                ctx.lineWidth = trenchW;
                ctx.lineCap = capEnd === "open" ? "square" : "butt";
                ctx.beginPath();
                ctx.moveTo(toX(points[0][0]), toY(points[0][1]));
                for (let i = 1; i < points.length; i++) ctx.lineTo(toX(points[i][0]), toY(points[i][1]));
                ctx.stroke();

                ctx.strokeStyle = METAL;
                ctx.lineWidth = signalW;
                ctx.lineCap = capStart === "short" ? "square" : "butt";
                ctx.beginPath();
                ctx.moveTo(toX(points[0][0]), toY(points[0][1]));
                for (let i = 1; i < points.length; i++) ctx.lineTo(toX(points[i][0]), toY(points[i][1]));
                ctx.stroke();
            }

            // Helper: draw tapered 50 Ω Nb/Al edge launch pad ONLY where actual traces hit perimeter
            function drawLaunchPad(port) {
                const px = toX(port.dieX);
                const py = toY(port.dieZ);
                ctx.save();
                ctx.translate(px, py);
                if (port.side === "left") ctx.rotate(0);
                else if (port.side === "right") ctx.rotate(Math.PI);
                else if (port.side === "bottom") ctx.rotate(-Math.PI / 2);

                // Dark etched isolation moat around launch pad
                ctx.fillStyle = TRENCH;
                ctx.beginPath();
                ctx.moveTo(0, -14);
                ctx.lineTo(19, -14);
                ctx.lineTo(30, -5.5);
                ctx.lineTo(30, 5.5);
                ctx.lineTo(19, 14);
                ctx.lineTo(0, 14);
                ctx.closePath();
                ctx.fill();

                // Tapered metallic 50 Ω Nb/Al wirebond landing pad
                ctx.fillStyle = PAD_METAL;
                ctx.beginPath();
                ctx.moveTo(2, -9.5);
                ctx.lineTo(17, -9.5);
                ctx.lineTo(29, -2.5);
                ctx.lineTo(29, 2.5);
                ctx.lineTo(17, 9.5);
                ctx.lineTo(2, 9.5);
                ctx.closePath();
                ctx.fill();

                ctx.restore();
            }

            // 1. Horizontal CPW Readout Feedline (left Readout IN -> right Readout OUT)
            drawCpw([[L.ports.roIn.dieX, L.feedZ], [L.ports.roOut.dieX, L.feedZ]], 13, 5.2);

            // 2. Etched Sapphire Cross Moats around Q1 & Q2 Xmons (drawn before U-claw so claw prongs stay crisp!)
            function drawXmonMoat(qx) {
                const pad = 0.064;
                const hW = L.crossSpan + pad * 2;
                const hH = L.crossArmW + pad * 2;
                ctx.fillStyle = TRENCH;
                ctx.fillRect(toX(qx - hW / 2), toY(L.qubitZ - hH / 2), scX(hW), scY(hH));
                ctx.fillRect(toX(qx - hH / 2), toY(L.qubitZ - hW / 2), scX(hH), scY(hW));
                ctx.strokeStyle = "rgba(56, 189, 248, 0.22)";
                ctx.lineWidth = 1;
                ctx.strokeRect(toX(qx - hW / 2) + 1, toY(L.qubitZ - hH / 2) + 1, scX(hW) - 2, scY(hH) - 2);
                ctx.strokeRect(toX(qx - hH / 2) + 1, toY(L.qubitZ - hW / 2) + 1, scX(hH) - 2, scY(hW) - 2);
            }
            drawXmonMoat(L.q1X);
            drawXmonMoat(L.q2X);

            // 3. Etched Sapphire Moat around Central Flux-Tunable Coupler Island
            const cMoatW = L.couplerW + 0.13;
            const cMoatD = L.couplerD + 0.14;
            ctx.fillStyle = TRENCH;
            ctx.fillRect(toX(L.couplerX - cMoatW / 2), toY(L.qubitZ - cMoatD / 2), scX(cMoatW), scY(cMoatD));
            ctx.fillRect(toX(L.couplerX - 0.11), toY(L.qubitZ - 0.18), scX(0.22), scY(0.36));
            ctx.strokeStyle = "rgba(244, 114, 182, 0.26)";
            ctx.lineWidth = 1;
            ctx.strokeRect(toX(L.couplerX - cMoatW / 2) + 1, toY(L.qubitZ - cMoatD / 2) + 1, scX(cMoatW) - 2, scY(cMoatD) - 2);

            // 4. Unequal-Length λ/4 Hanger Resonators (shorted inductive elbow -> Manhattan meander -> open U-claw)
            function drawQuarterWaveHanger(qx, rungs, amp) {
                const pts = getResonatorMeanderPoints(qx, rungs, amp);
                const clawPts = [
                    [qx - 0.128, -0.128],
                    [qx - 0.128, -0.245],
                    [qx + 0.128, -0.245],
                    [qx + 0.128, -0.128]
                ];

                // Paint BOTH etched sapphire trenches FIRST so the U-claw trench never erases the meander stem!
                ctx.lineJoin = "round";
                ctx.strokeStyle = TRENCH;
                ctx.lineWidth = 8.2;
                ctx.lineCap = "butt";
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();

                ctx.strokeStyle = TRENCH;
                ctx.lineWidth = 10.5;
                ctx.lineCap = "square";
                ctx.beginPath();
                ctx.moveTo(toX(clawPts[0][0]), toY(clawPts[0][1]));
                for (let i = 1; i < clawPts.length; i++) ctx.lineTo(toX(clawPts[i][0]), toY(clawPts[i][1]));
                ctx.stroke();

                // Paint metallic center conductors SECOND: shorted inductive elbow -> meander -> open U-claw
                ctx.strokeStyle = METAL;
                ctx.lineWidth = 3.4;
                ctx.lineCap = "butt";
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0] + (qx < 0 ? 0.03 : -0.03)), toY(pts[0][1]));
                for (let i = 0; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();

                ctx.strokeStyle = METAL;
                ctx.lineWidth = 3.6;
                ctx.lineCap = "butt";
                ctx.beginPath();
                ctx.moveTo(toX(clawPts[0][0]), toY(clawPts[0][1]));
                for (let i = 1; i < clawPts.length; i++) ctx.lineTo(toX(clawPts[i][0]), toY(clawPts[i][1]));
                ctx.stroke();
            }
            drawQuarterWaveHanger(L.q1X, 5, 0.145); // Longer λ/4 resonator (f_r1 ≈ 6.8 GHz)
            drawQuarterWaveHanger(L.q2X, 3, 0.105); // Shorter λ/4 resonator (f_r2 ≈ 7.1 GHz)

            // 5. Open-Ended Capacitive XY Drive Stubs (Q1 left outer arm, Q2 right outer arm)
            drawCpw([
                [L.ports.q1Xy.dieX, L.ports.q1Xy.dieZ],
                [-1.04, 0.72],
                [-1.12, 0.60],
                [-1.12, L.qubitZ],
                [-1.04, L.qubitZ]
            ], 9.5, 3.8, "butt", "open");
            // Open capacitive gap box at stub tip (strictly separated from Q1 moat)
            ctx.fillStyle = TRENCH;
            ctx.fillRect(toX(-1.055), toY(L.qubitZ - 0.065), scX(0.055), scY(0.13));
            ctx.fillStyle = METAL;
            ctx.fillRect(toX(-1.05), toY(L.qubitZ - 0.036), scX(0.025), scY(0.072));

            drawCpw([
                [L.ports.q2Xy.dieX, L.ports.q2Xy.dieZ],
                [1.04, 0.72],
                [1.12, 0.60],
                [1.12, L.qubitZ],
                [1.04, L.qubitZ]
            ], 9.5, 3.8, "butt", "open");
            ctx.fillStyle = TRENCH;
            ctx.fillRect(toX(1.00), toY(L.qubitZ - 0.065), scX(0.055), scY(0.13));
            ctx.fillStyle = METAL;
            ctx.fillRect(toX(1.025), toY(L.qubitZ - 0.036), scX(0.025), scY(0.072));

            // 6. Shorted-to-Ground Inductive Z-Flux T-Hooks (beside, NEVER touching SQUIDs!)
            function drawFluxHook(pts, shortTipX, hookZ) {
                drawCpw(pts, 9.0, 3.6, "butt", "butt");
                // Short the horizontal hook tip cleanly into the metallic Nb/Ta ground plane
                ctx.strokeStyle = METAL;
                ctx.lineWidth = 3.6;
                ctx.beginPath();
                ctx.moveTo(toX(pts[pts.length - 1][0]), toY(hookZ));
                ctx.lineTo(toX(shortTipX), toY(hookZ));
                ctx.stroke();
            }
            // Q1 Z flux hook (below Q1 SQUID at z ≈ 0.43)
            drawFluxHook([[L.ports.q1Z.dieX, L.ports.q1Z.dieZ], [-0.52, 0.54], [-0.73, 0.54]], -0.77, 0.54);
            // Coupler Z flux hook (clearly separated below Coupler SQUID ground anchor at z ≈ 0.295!)
            drawFluxHook([[L.ports.couplerZ.dieX, L.ports.couplerZ.dieZ], [0.00, 0.70], [0.08, 0.60], [0.08, 0.39], [-0.09, 0.39]], -0.13, 0.39);
            // Q2 Z flux hook (below Q2 SQUID at z ≈ 0.43)
            drawFluxHook([[L.ports.q2Z.dieX, L.ports.q2Z.dieZ], [0.52, 0.54], [0.73, 0.54]], 0.77, 0.54);

            // 7. Draw ONLY the 7 real tapered 50 Ω edge launch pads (NO fake 40-pin CMOS border!)
            Object.values(L.ports).forEach(drawLaunchPad);
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1d. Cryogenic Rogers RO4350B/TMM10i PCB Interposer Texture (7 Gold 50 Ω CPW Fan-Out Traces + Via Fence)
export function getCryoPcbInterposerTexture() {
    return getCached("cryo-pcb-interposer-v2", () => {
        const cw = 512;
        const ch = 368;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");
        const L = SUPERCONDUCTING_CHIP_LAYOUT;

        if (ctx) {
            const toX = x => ((x / L.pcbW) + 0.5) * cw;
            const toY = z => ((z / L.pcbD) + 0.5) * ch;
            const scX = dx => (dx / L.pcbW) * cw;
            const scY = dz => (dz / L.pcbD) * ch;

            // Dark emerald-slate Rogers RO4350B / TMM10i laminate
            ctx.fillStyle = "#1e3a34";
            ctx.fillRect(0, 0, cw, ch);

            // Subtle fiberglass weave & dark-copper ground pour framing
            ctx.strokeStyle = "rgba(15, 23, 42, 0.22)";
            ctx.lineWidth = 1;
            for (let i = 0; i < cw; i += 10) {
                ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, ch); ctx.stroke();
            }
            for (let j = 0; j < ch; j += 10) {
                ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(cw, j); ctx.stroke();
            }

            // Perimeter gold ground-plane border trace
            ctx.strokeStyle = "#b58d2a";
            ctx.lineWidth = 3;
            ctx.strokeRect(6, 6, cw - 12, ch - 12);

            // Recessed sapphire die cavity outline in center
            const cavW = L.dieW + 0.05;
            const cavD = L.dieD + 0.05;
            ctx.fillStyle = "#0b141a";
            ctx.fillRect(toX(-cavW / 2), toY(-cavD / 2), scX(cavW), scY(cavD));
            ctx.strokeStyle = "#d4a738";
            ctx.lineWidth = 2;
            ctx.strokeRect(toX(-cavW / 2) - 2, toY(-cavD / 2) - 2, scX(cavW) + 4, scY(cavD) + 4);

            // Perimeter ground-stitching via fence around PCB rim and die cavity
            function drawVia(vx, vy, r = 2.4) {
                ctx.fillStyle = "#d9ad3b";
                ctx.beginPath();
                ctx.arc(vx, vy, r, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#0f1e1b";
                ctx.beginPath();
                ctx.arc(vx, vy, r * 0.48, 0, Math.PI * 2);
                ctx.fill();
            }
            const bottomPortXs = Object.values(L.ports).filter(p => p.side === "bottom").map(p => p.dieX);
            for (let x = -1.52; x <= 1.52; x += 0.16) {
                drawVia(toX(x), toY(-1.12));
                drawVia(toX(x), toY(-0.97));
                if (bottomPortXs.every(px => Math.abs(x - px) > 0.14)) {
                    drawVia(toX(x), toY(0.98), 2.1);
                }
            }
            for (let z = -0.96; z <= 0.96; z += 0.16) {
                if (Math.abs(z - L.feedZ) > 0.14) {
                    drawVia(toX(-1.54), toY(z));
                    drawVia(toX(1.54), toY(z));
                    drawVia(toX(-1.41), toY(z), 2.1);
                    drawVia(toX(1.41), toY(z), 2.1);
                }
            }

            // 7 Gold 50 Ω CPW Fan-Out Traces connecting perimeter SMP/SMA launchers to die cavity
            function drawPcbCpw(x0, z0, x1, z1, side) {
                const pts = [[x0, z0]];
                if (side === "bottom" && Math.abs(x0 - x1) > 0.01) {
                    pts.push([x0, z0 - 0.08], [x1, z1 + 0.08]);
                }
                pts.push([x1, z1]);

                // Dark etched Rogers dielectric CPW gaps
                ctx.strokeStyle = "#0d1f1b";
                ctx.lineWidth = 11;
                ctx.lineCap = "butt";
                ctx.lineJoin = "round";
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();

                // Gold 50 Ω center trace
                ctx.strokeStyle = "#eab939";
                ctx.lineWidth = 5.2;
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();
            }

            Object.values(L.ports).forEach(p => {
                const dieEdgeX = p.side === "left" ? p.dieX - 0.02 : p.side === "right" ? p.dieX + 0.02 : p.dieX;
                const dieEdgeZ = p.side === "bottom" ? p.dieZ + 0.02 : p.dieZ;
                drawPcbCpw(p.pcbX, p.pcbZ, dieEdgeX, dieEdgeZ, p.side);
            });

            // 4 corner M2 mounting screw pads
            [[-1.54, -1.06], [1.54, -1.06], [-1.54, 1.06], [1.54, 1.06]].forEach(([sx, sz]) => {
                drawVia(toX(sx), toY(sz), 7.5);
            });
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1e. Planar QCCD Surface-Electrode Trap & Bowtie CPGA Shared Layout (Single Source of Truth)
export const QCCD_SURFACE_TRAP_LAYOUT = {
    cpgaW: 3.30,
    cpgaD: 2.34,
    dieW: 2.26,
    dieD: 1.48,
    slotHalfW: 0.44,
    slotHalfD: 0.055,
    rfRailZ: 0.175,
    rfRailW: 0.115,
    bondXs: [-0.95, -0.74, -0.53, -0.32, -0.11, 0.11, 0.32, 0.53, 0.74, 0.95]
};

// 1f. Planar Gold-on-Quartz QCCD Surface-Electrode Trap Die Texture (512×340)
export function getQccdSurfaceTrapTexture() {
    return getCached("qccd-surface-trap-v2", () => {
        const cw = 512;
        const ch = 340;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");
        const Q = QCCD_SURFACE_TRAP_LAYOUT;

        if (ctx) {
            const toX = x => ((x / Q.dieW) + 0.5) * cw;
            const toY = z => ((z / Q.dieD) + 0.5) * ch;
            const scX = dx => (dx / Q.dieW) * cw;
            const scY = dz => (dz / Q.dieD) * ch;

            // Dark etched fused-quartz / high-resistivity Si dielectric substrate (lithographic trenches)
            ctx.fillStyle = "#0e1726";
            ctx.fillRect(0, 0, cw, ch);

            // Subtle gold electroplated metallic gradient helper
            const goldGrad = ctx.createLinearGradient(0, 0, cw, ch);
            goldGrad.addColorStop(0.0, "#f5cc4d");
            goldGrad.addColorStop(0.5, "#e6b42c");
            goldGrad.addColorStop(1.0, "#d49e1c");

            const rfGoldGrad = ctx.createLinearGradient(0, 0, cw, 0);
            rfGoldGrad.addColorStop(0.0, "#fbbf24");
            rfGoldGrad.addColorStop(0.5, "#fde047");
            rfGoldGrad.addColorStop(1.0, "#f59e0b");

            // Outer gold ground perimeter guard border
            ctx.strokeStyle = "#c8961e";
            ctx.lineWidth = 4;
            ctx.strokeRect(3, 3, cw - 6, ch - 6);

            // 1) Central axial ground/shim electrode strip split cleanly around the X-junction!
            ctx.fillStyle = "#b89028";
            ctx.fillRect(toX(-1.02), toY(-0.075), scX(0.92), scY(0.15)); // left arm around loading slot
            ctx.fillRect(toX(0.10), toY(-0.075), scX(0.92), scY(0.15));  // right gate/memory arm
            // Central X-junction micro-shim island (leaves continuous dark RF-null cross-channel open!)
            ctx.fillRect(toX(-0.045), toY(-0.045), scX(0.09), scY(0.09));

            // 2) Twin High-Voltage Gold RF Rails forming a TRUE open-channel QCCD X-Junction!
            // Each quadrant RF rail bends cleanly 90° from horizontal (z = ±rfRailZ) into vertical (x = ±0.105)
            // leaving an unobstructed dark RF-null cross through (0, 0) for vertical & horizontal shuttling!
            const jxInner = 0.068;
            const jxOuter = 0.148;
            const rfInnerZ = Q.rfRailZ - Q.rfRailW * 0.5; // 0.1175
            const rfOuterZ = Q.rfRailZ + Q.rfRailW * 0.5; // 0.2325
            [-1, 1].forEach(sx => {
                [-1, 1].forEach(sz => {
                    ctx.fillStyle = rfGoldGrad;
                    ctx.beginPath();
                    ctx.moveTo(toX(sx * 1.04), toY(sz * rfOuterZ));
                    ctx.lineTo(toX(sx * jxOuter), toY(sz * rfOuterZ));
                    ctx.lineTo(toX(sx * jxOuter), toY(sz * 0.44));
                    ctx.lineTo(toX(sx * jxInner), toY(sz * 0.44));
                    ctx.lineTo(toX(sx * jxInner), toY(sz * rfInnerZ));
                    ctx.lineTo(toX(sx * 1.04), toY(sz * rfInnerZ));
                    ctx.closePath();
                    ctx.fill();

                    // Subtle specular highlight along horizontal RF rail arm
                    ctx.fillStyle = "rgba(255, 251, 235, 0.28)";
                    const hx0 = Math.min(toX(sx * 1.04), toX(sx * jxInner));
                    const hw = Math.abs(toX(sx * 1.04) - toX(sx * jxInner));
                    const hy = sz < 0 ? toY(-Q.rfRailZ - Q.rfRailW * 0.34) : toY(Q.rfRailZ - Q.rfRailW * 0.10);
                    ctx.fillRect(hx0, hy, hw, scY(Q.rfRailW * 0.22));
                });
            });

            // 3) Through-wafer dark atomic loading slot (right along the central axis, left-of-center loading zone)
            const slotX = -0.56;
            const slotW = 0.52;
            ctx.fillStyle = "#040810";
            ctx.fillRect(toX(slotX - slotW * 0.5), toY(-Q.slotHalfD), scX(slotW), scY(Q.slotHalfD * 2));
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1.4;
            ctx.strokeRect(toX(slotX - slotW * 0.5), toY(-Q.slotHalfD), scX(slotW), scY(Q.slotHalfD * 2));

            // Gate / Memory zone subtle optical-axis reticle on right arm
            ctx.strokeStyle = "rgba(56, 189, 248, 0.48)";
            ctx.lineWidth = 1.2;
            ctx.setLineDash([4, 3]);
            ctx.strokeRect(toX(0.22), toY(-0.09), scX(0.68), scY(0.18));
            ctx.setLineDash([]);

            // 4) 10 pairs of segmented outer Gold DC shuttling electrodes + fan-out routing to perimeter bond pads
            Q.bondXs.forEach(bx => {
                // Step back cleanly behind the vertical X-junction RF rails near x = ±0.11
                const nearJunction = Math.abs(bx) < 0.18;
                [-1, 1].forEach(dir => {
                    const yInner = dir * (nearJunction ? 0.46 : 0.265);
                    const yOuter = dir * 0.50;
                    const yPad = dir * 0.64;

                    // Segmented gold DC electrode block
                    ctx.fillStyle = goldGrad;
                    const yTop = Math.min(toY(yInner), toY(yOuter));
                    const segH = Math.abs(toY(yOuter) - toY(yInner));
                    ctx.fillRect(toX(bx - 0.082), yTop, scX(0.164), segH);

                    // Crisp fan-out neck to perimeter wirebond landing pad
                    const yNeckTop = Math.min(toY(yOuter), toY(yPad));
                    ctx.fillRect(toX(bx - 0.036), yNeckTop, scX(0.072), Math.abs(toY(yPad) - toY(yOuter)));

                    // Perimeter wirebond landing pad
                    ctx.fillStyle = "#fde68a";
                    ctx.fillRect(toX(bx - 0.062), toY(yPad) - 7, scX(0.124), 14);
                });
            });

            // Left & Right RF feed pads on die short edges
            [-1.04, 1.04].forEach(ex => {
                [-Q.rfRailZ, Q.rfRailZ].forEach(rz => {
                    ctx.fillStyle = "#fde68a";
                    ctx.fillRect(toX(ex) - 8, toY(rz) - 8, 16, 16);
                });
            });
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1g. Cutout Bowtie CPGA Ceramic Carrier Texture with Integrated Si Trench Capacitors (512×364)
export function getBowtieCpgaTexture() {
    return getCached("bowtie-cpga-v2", () => {
        const cw = 512;
        const ch = 364;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");
        const Q = QCCD_SURFACE_TRAP_LAYOUT;

        if (ctx) {
            const toX = x => ((x / Q.cpgaW) + 0.5) * cw;
            const toY = z => ((z / Q.cpgaD) + 0.5) * ch;
            const scX = dx => (dx / Q.cpgaW) * cw;
            const scY = dz => (dz / Q.cpgaD) * ch;

            // Dark slate-black co-fired alumina ceramic CPGA substrate
            ctx.fillStyle = "#222938";
            ctx.fillRect(0, 0, cw, ch);

            // Subtle machined ceramic grain lines
            ctx.strokeStyle = "rgba(148, 163, 184, 0.09)";
            ctx.lineWidth = 1;
            for (let i = 0; i < cw; i += 14) {
                ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, ch); ctx.stroke();
            }

            // Gold metallized ground seal-ring around perimeter (interrupted at ±X bowtie laser-clearance slots!)
            ctx.strokeStyle = "#d4a738";
            ctx.lineWidth = 4;
            ctx.strokeRect(8, 8, cw - 16, ch - 16);

            // Bowtie optical laser-clearance recessed channels along ±X trap axis (grazing beam access!)
            ctx.fillStyle = "#0b111c";
            ctx.fillRect(0, toY(-0.095), toX(-1.14), scY(0.19));
            ctx.fillRect(toX(1.14), toY(-0.095), cw - toX(1.14), scY(0.19));

            // Central recessed die well
            ctx.fillStyle = "#0b111c";
            ctx.fillRect(toX(-Q.dieW * 0.5 - 0.04), toY(-Q.dieD * 0.5 - 0.04), scX(Q.dieW + 0.08), scY(Q.dieD + 0.08));
            ctx.strokeStyle = "#eab939";
            ctx.lineWidth = 2;
            ctx.strokeRect(toX(-Q.dieW * 0.5 - 0.05), toY(-Q.dieD * 0.5 - 0.05), scX(Q.dieW + 0.10), scY(Q.dieD + 0.10));

            // Top & bottom banks of CPGA gold bond fingers + integrated Si trench RF-filter capacitors!
            Q.bondXs.forEach(bx => {
                [-1, 1].forEach(dir => {
                    const padZ = dir * 0.87;
                    const capZ = dir * 1.03;

                    // Gold CPGA bond finger
                    ctx.fillStyle = "#eab939";
                    ctx.fillRect(toX(bx - 0.055), toY(padZ) - 6, scX(0.11), 12);

                    // Integrated silicon trench RF-filter capacitor chip (silvery-blue Si + gold end-caps)
                    ctx.fillStyle = "#cbd5e1";
                    ctx.fillRect(toX(bx - 0.068), toY(capZ) - 5, scX(0.136), 10);
                    ctx.fillStyle = "#334155";
                    ctx.fillRect(toX(bx - 0.042), toY(capZ) - 5, scX(0.084), 10);
                });
            });

            // Left & Right heavy gold RF launch buses on bowtie wings
            [-1, 1].forEach(side => {
                [-Q.rfRailZ, Q.rfRailZ].forEach(rz => {
                    const xStart = side * 1.20;
                    const xEnd = side * 1.56;
                    ctx.fillStyle = "#f5be35";
                    ctx.fillRect(Math.min(toX(xStart), toX(xEnd)), toY(rz) - 7, Math.abs(toX(xEnd) - toX(xStart)), 14);
                });
            });

            // 4 corner titanium/stainless hold-down screw bosses
            [[-1.46, -0.98], [1.46, -0.98], [-1.46, 0.98], [1.46, 0.98]].forEach(([sx, sz]) => {
                ctx.fillStyle = "#d4a738";
                ctx.beginPath();
                ctx.arc(toX(sx), toY(sz), 10, 0, Math.PI * 2);
                ctx.fill();
                ctx.fillStyle = "#111827";
                ctx.beginPath();
                ctx.arc(toX(sx), toY(sz), 4.5, 0, Math.PI * 2);
                ctx.fill();
            });
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1h. Reconfigurable Zoned Neutral-Atom QPU Focal Plane Layout (Single Source of Truth)
export const NEUTRAL_ATOM_ZONED_LAYOUT = {
    frameW: 3.30,
    frameD: 2.34,
    planeW: 3.10,
    planeD: 2.14,
    texW: 512,
    texH: 364,
    scaleBarPx: 84,
    scaleBarUm: 50,
    worldPerUm: ((84 / 512) * 3.10) / 50, // 0.010171875 world/µm (isolation channel 0.66 / 0.010172 = 64.9 µm > 50 µm!)
    storage:    { xMin: -1.44, xMax: -0.66, zMin: -0.76, zMax: 0.72 },
    entangling: { xMin: -0.52, xMax:  0.20, zMin: -0.76, zMax: 0.72 },
    readout:    { xMin:  0.86, xMax:  1.44, zMin: -0.76, zMax: 0.72 },
    storageCols: [-1.34, -1.16, -0.98, -0.80],
    storageRows: [-0.54, -0.18, 0.18, 0.54],
    entanglingSlmCols: [-0.38, -0.02],
    entanglingRows: [-0.54, -0.18, 0.18, 0.54],
    aodRestCols: [-1.25, -0.89],
    readoutCols: [0.98, 1.15, 1.32],
    readoutRows: [-0.48, -0.16, 0.16, 0.48]
};

// 1i. Crisp Procedural Focal-Plane Reticle for Zoned Neutral-Atom QPU (512×364)
export function getNeutralAtomZonedQpuTexture() {
    return getCached("neutral-atom-zoned-qpu-v2", () => {
        const Z = NEUTRAL_ATOM_ZONED_LAYOUT;
        const cw = Z.texW;
        const ch = Z.texH;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");

        if (ctx) {
            const toX = x => ((x / Z.planeW) + 0.5) * cw;
            const toY = z => ((z / Z.planeD) + 0.5) * ch;
            const scX = dx => (dx / Z.planeW) * cw;
            const scY = dz => (dz / Z.planeD) * ch;

            // Deep dark optical-microscope darkfield focal plane (high contrast in Light Studio & Dark Lab!)
            const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
            bgGrad.addColorStop(0.0, "#0b1322");
            bgGrad.addColorStop(0.5, "#0f1a2e");
            bgGrad.addColorStop(1.0, "#0a111f");
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, cw, ch);

            // Subtle optical microscope reticle grid
            ctx.strokeStyle = "rgba(148, 163, 184, 0.09)";
            ctx.lineWidth = 1;
            for (let gx = 16; gx < cw; gx += 16) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, ch); ctx.stroke();
            }
            for (let gy = 16; gy < ch; gy += 16) {
                ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cw, gy); ctx.stroke();
            }

            // Outer optical-field frame border
            ctx.strokeStyle = "rgba(56, 189, 248, 0.32)";
            ctx.lineWidth = 2;
            ctx.strokeRect(8, 8, cw - 16, ch - 16);

            // --- ZONE 1 (LEFT): STORAGE ZONE (Static 852 nm SLM Lattice) ---
            const sX0 = toX(Z.storage.xMin), sY0 = toY(Z.storage.zMin);
            const sW = scX(Z.storage.xMax - Z.storage.xMin), sH = scY(Z.storage.zMax - Z.storage.zMin);
            ctx.fillStyle = "rgba(239, 68, 68, 0.09)";
            ctx.fillRect(sX0, sY0, sW, sH);
            ctx.strokeStyle = "rgba(248, 113, 113, 0.65)";
            ctx.lineWidth = 1.6;
            ctx.strokeRect(sX0, sY0, sW, sH);

            // Static 852 nm SLM trap crosshairs & faint Gaussian trap spots
            Z.storageCols.forEach(cx => {
                Z.storageRows.forEach(rz => {
                    const px = toX(cx), py = toY(rz);
                    const rg = ctx.createRadialGradient(px, py, 0, px, py, 7.0);
                    rg.addColorStop(0.0, "rgba(248, 113, 113, 0.52)");
                    rg.addColorStop(0.5, "rgba(239, 68, 68, 0.16)");
                    rg.addColorStop(1.0, "rgba(239, 68, 68, 0.0)");
                    ctx.fillStyle = rg;
                    ctx.beginPath();
                    ctx.arc(px, py, 7.0, 0, Math.PI * 2);
                    ctx.fill();

                    ctx.strokeStyle = "rgba(252, 165, 165, 0.55)";
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(px - 3.5, py); ctx.lineTo(px + 3.5, py);
                    ctx.moveTo(px, py - 3.5); ctx.lineTo(px, py + 3.5);
                    ctx.stroke();
                });
            });

            // --- AOD SHUTTLING CORRIDOR ARROWS (Storage <-> Entangling) ---
            const arrowYList = [-0.36, 0.0, 0.36];
            ctx.strokeStyle = "rgba(251, 146, 60, 0.78)";
            ctx.fillStyle = "rgba(251, 146, 60, 0.84)";
            ctx.lineWidth = 1.5;
            arrowYList.forEach(az => {
                const y = toY(az);
                const xL = toX(Z.storage.xMax + 0.02);
                const xR = toX(Z.entangling.xMin - 0.02);
                ctx.beginPath();
                ctx.moveTo(xL, y);
                ctx.lineTo(xR, y);
                ctx.stroke();
                ctx.beginPath();
                ctx.moveTo(xR, y);
                ctx.lineTo(xR - 5, y - 3.2);
                ctx.lineTo(xR - 5, y + 3.2);
                ctx.closePath();
                ctx.fill();
            });

            // --- ZONE 2 (CENTER): ENTANGLING ZONE (Global 420 / 1013 nm Rydberg Sheet) ---
            const eX0 = toX(Z.entangling.xMin), eY0 = toY(Z.entangling.zMin);
            const eW = scX(Z.entangling.xMax - Z.entangling.xMin), eH = scY(Z.entangling.zMax - Z.entangling.zMin);
            const rydGrad = ctx.createLinearGradient(eX0, eY0, eX0 + eW, eY0 + eH);
            rydGrad.addColorStop(0.0, "rgba(56, 189, 248, 0.16)");
            rydGrad.addColorStop(0.5, "rgba(45, 212, 191, 0.12)");
            rydGrad.addColorStop(1.0, "rgba(244, 63, 94, 0.15)");
            ctx.fillStyle = rydGrad;
            ctx.fillRect(eX0, eY0, eW, eH);
            ctx.strokeStyle = "rgba(45, 212, 191, 0.78)";
            ctx.lineWidth = 1.8;
            ctx.strokeRect(eX0, eY0, eW, eH);

            // Subtle Rydberg 420/1013 nm global sheet inner boundary
            ctx.save();
            ctx.setLineDash([5, 4]);
            ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
            ctx.lineWidth = 1.2;
            ctx.strokeRect(eX0 + 5, eY0 + 5, eW - 10, eH - 10);
            ctx.restore();

            // Static SLM gate-pair anchor reticles (live scaled 3D rings render dynamic R_b!)
            Z.entanglingSlmCols.forEach(cx => {
                Z.entanglingRows.forEach(rz => {
                    const px = toX(cx), py = toY(rz);
                    ctx.strokeStyle = "rgba(45, 212, 191, 0.45)";
                    ctx.lineWidth = 1;
                    ctx.beginPath();
                    ctx.moveTo(px - 4.5, py); ctx.lineTo(px + 4.5, py);
                    ctx.moveTo(px, py - 4.5); ctx.lineTo(px, py + 4.5);
                    ctx.stroke();

                    ctx.fillStyle = "rgba(248, 113, 113, 0.45)";
                    ctx.beginPath();
                    ctx.arc(px, py, 2.8, 0, Math.PI * 2);
                    ctx.fill();
                });
            });

            // --- OPTICAL ISOLATION BUFFER (>50 µm strictly wider than the 50 µm scale bar!) ---
            const gapX0 = toX(Z.entangling.xMax + 0.02);
            const gapX1 = toX(Z.readout.xMin - 0.02);
            const gapMidX = (gapX0 + gapX1) * 0.5;
            const gapMidY = eY0 + eH * 0.5;
            ctx.fillStyle = "rgba(15, 23, 42, 0.55)";
            ctx.fillRect(gapX0, eY0, gapX1 - gapX0, eH);

            // Double-headed dimension line spanning the >50 µm optical isolation channel
            ctx.strokeStyle = "rgba(148, 163, 184, 0.65)";
            ctx.fillStyle = "rgba(148, 163, 184, 0.72)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(gapX0 + 5, gapMidY);
            ctx.lineTo(gapX1 - 5, gapMidY);
            ctx.stroke();
            // Left & right arrowheads
            ctx.beginPath();
            ctx.moveTo(gapX0 + 3, gapMidY); ctx.lineTo(gapX0 + 9, gapMidY - 3); ctx.lineTo(gapX0 + 9, gapMidY + 3); ctx.closePath(); ctx.fill();
            ctx.beginPath();
            ctx.moveTo(gapX1 - 3, gapMidY); ctx.lineTo(gapX1 - 9, gapMidY - 3); ctx.lineTo(gapX1 - 9, gapMidY + 3); ctx.closePath(); ctx.fill();

            ctx.font = "bold 9.5px monospace";
            ctx.fillStyle = "#cbd5e1";
            ctx.textAlign = "center";
            ctx.fillText(">50 µm", gapMidX, gapMidY - 10);
            ctx.font = "9px monospace";
            ctx.fillStyle = "#94a3b8";
            ctx.fillText("ISOLATION", gapMidX, gapMidY + 16);

            // --- ZONE 3 (RIGHT): READOUT ZONE (Isolated Local 780 nm Imaging Reticle) ---
            const rX0 = toX(Z.readout.xMin), rY0 = toY(Z.readout.zMin);
            const rW = scX(Z.readout.xMax - Z.readout.xMin), rH = scY(Z.readout.zMax - Z.readout.zMin);
            ctx.fillStyle = "rgba(56, 189, 248, 0.11)";
            ctx.fillRect(rX0, rY0, rW, rH);
            ctx.strokeStyle = "rgba(56, 189, 248, 0.78)";
            ctx.lineWidth = 1.6;
            ctx.strokeRect(rX0, rY0, rW, rH);

            // Local 780 nm fluorescence imaging box & ancilla sites
            Z.readoutCols.forEach(cx => {
                Z.readoutRows.forEach(rz => {
                    const px = toX(cx), py = toY(rz);
                    ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
                    ctx.lineWidth = 1;
                    ctx.strokeRect(px - 6, py - 6, 12, 12);
                    ctx.fillStyle = "rgba(56, 189, 248, 0.45)";
                    ctx.beginPath();
                    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
                    ctx.fill();
                });
            });

            // --- CRISP ZONE HEADERS & TECHNICAL FOOTER / SELF-CONSISTENT SCALE BAR ---
            ctx.textAlign = "center";
            ctx.font = "bold 11.5px monospace";
            ctx.fillStyle = "#fca5a5";
            ctx.fillText("STORAGE", sX0 + sW * 0.5, sY0 - 11);
            ctx.fillStyle = "#5eead4";
            ctx.fillText("ENTANGLING", eX0 + eW * 0.5, eY0 - 11);
            ctx.fillStyle = "#7dd3fc";
            ctx.fillText("READOUT", rX0 + rW * 0.5, rY0 - 11);

            ctx.font = "10px monospace";
            ctx.fillStyle = "#cbd5e1";
            ctx.fillText("852 nm SLM Grid", sX0 + sW * 0.5, sY0 + sH + 16);
            ctx.fillText("420/1013 nm + R_b", eX0 + eW * 0.5, eY0 + eH + 16);
            ctx.fillText("Local 780 nm", rX0 + rW * 0.5, rY0 + rH + 16);

            // Crisp 50 µm optical scale bar (84 px < 109 px isolation channel -> strictly self-consistent!)
            const barW = Z.scaleBarPx;
            const barX = cw - 102;
            const barY = ch - 20;
            ctx.strokeStyle = "#e2e8f0";
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(barX, barY);
            ctx.lineTo(barX + barW, barY);
            ctx.moveTo(barX, barY - 4);
            ctx.lineTo(barX, barY + 4);
            ctx.moveTo(barX + barW, barY - 4);
            ctx.lineTo(barX + barW, barY + 4);
            ctx.stroke();
            ctx.font = "bold 9.5px monospace";
            ctx.fillStyle = "#e2e8f0";
            ctx.textAlign = "right";
            ctx.fillText("50 µm", barX - 7, barY + 3.5);
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1j. Single-Source-of-Truth Si₃N₄ Photonic QPU Die Layout (512×364)
//     Guarantees exact 1:1 alignment between 2D foundry lithography (SSCs,
//     1.00×0.40 µm active MZI, deep air trenches, 4-mode Clements mesh,
//     zero-crossing double-interleaved spiral, focused apodized Bragg tap)
//     and 3D relief waveguides, couplers, TiN heater, wirebonds & photons!
export const PHOTONIC_PIC_LAYOUT = {
    frameW: 3.44,
    frameD: 2.48,
    dieW: 3.04,
    dieD: 2.16,
    texW: 512,
    texH: 364,
    // Strictly north/south non-optical edges for gold wirebond pads (ZERO pads on left/right optical facets!)
    northPadZ: -0.96,
    southPadZ: 0.96,
    northPadXs: [-1.14, -0.90, -0.66, -0.42, -0.18, 0.18, 0.42, 0.66, 0.90, 1.14],
    southPadXs: [-1.14, -0.90, -0.66, -0.42, -0.18, 0.18, 0.42, 0.66, 0.90, 1.14],
    // Upper active 1.00×0.40 µm Si₃N₄ dual-rail MZI
    mziMidZ: -0.42,
    mziPortZ0: -0.64,
    mziPortZ1: -0.20,
    mziArmZ0: -0.66,
    mziArmZ1: -0.18,
    bs1X: -0.78,
    bs2X: 0.78,
    bsHalfLen: 0.14,
    bsPinchHalfZ: 0.036,
    heaterX0: -0.36,
    heaterX1: 0.36,
    heaterZ: -0.66,
    dummyHeaterZ: -0.18,
    trenchOuterZ: -0.755,
    trenchInnerZ: -0.565,
    // Lower-left 4-mode Clements universal MZI mesh (6 MZI cells across 4 columns)
    clementsModeZs: [0.22, 0.37, 0.52, 0.67],
    clementsCols: [
        { x: -1.08, pairs: [[0, 1], [2, 3]] },
        { x: -0.72, pairs: [[1, 2]] },
        { x: -0.36, pairs: [[0, 1], [2, 3]] },
        { x: 0.00, pairs: [[1, 2]] }
    ],
    // Lower-right zero-crossing double-interleaved spiral + focused curved apodized Bragg grating tap
    spiralCx: 0.67,
    spiralCz: 0.58,
    spiralR0: 0.044,
    spiralRMax: 0.210,
    spiralThetaMax: 4.5 * Math.PI,
    braggApexX: 1.03,
    braggCenterZ: 0.60
};

// Shared smooth cosine S-bend rail generator for Active Dual-Rail MZI (overshoot-free!)
export function getPhotonicMziRailPoints(isUpper) {
    const P = PHOTONIC_PIC_LAYOUT;
    const zPort = isUpper ? P.mziPortZ0 : P.mziPortZ1;
    const zPinch = P.mziMidZ + (isUpper ? -P.bsPinchHalfZ : P.bsPinchHalfZ);
    const zArm = isUpper ? P.mziArmZ0 : P.mziArmZ1;
    const pts = [];

    function addStraight(x0, x1, z, steps = 4) {
        for (let i = 0; i <= steps; i++) {
            const x = x0 + ((x1 - x0) * i) / steps;
            if (pts.length === 0 || Math.hypot(x - pts[pts.length - 1][0], z - pts[pts.length - 1][1]) > 1e-5) {
                pts.push([x, z]);
            }
        }
    }
    function addSBend(x0, z0, x1, z1, steps = 10) {
        for (let i = 1; i <= steps; i++) {
            const t = i / steps;
            const x = x0 + (x1 - x0) * t;
            const z = z0 + (z1 - z0) * 0.5 * (1 - Math.cos(Math.PI * t));
            pts.push([x, z]);
        }
    }

    const halfDie = P.dieW * 0.5; // 1.52
    addStraight(-halfDie, -1.24, zPort, 3);
    addSBend(-1.24, zPort, P.bs1X - P.bsHalfLen, zPinch, 9);
    addStraight(P.bs1X - P.bsHalfLen, P.bs1X + P.bsHalfLen, zPinch, 4);
    addSBend(P.bs1X + P.bsHalfLen, zPinch, P.heaterX0, zArm, 9);
    addStraight(P.heaterX0, P.heaterX1, zArm, 8);
    addSBend(P.heaterX1, zArm, P.bs2X - P.bsHalfLen, zPinch, 9);
    addStraight(P.bs2X - P.bsHalfLen, P.bs2X + P.bsHalfLen, zPinch, 4);
    addSBend(P.bs2X + P.bsHalfLen, zPinch, 1.24, zPort, 9);
    addStraight(1.24, halfDie, zPort, 3);
    return pts;
}

// Shared zero-crossing double-interleaved Archimedean/Euler spiral points (inward arm at θ,
// C¹ inner S-turn inside r < r0, outward arm at θ + π -> mathematically zero self-intersections!)
export function getPhotonicSpiralPoints() {
    const P = PHOTONIC_PIC_LAYOUT;
    const cx = P.spiralCx;
    const cz = P.spiralCz;
    const r0 = P.spiralR0;
    const rMax = P.spiralRMax;
    const thetaMax = P.spiralThetaMax;
    const k = (rMax - r0) / thetaMax;
    const pts = [];

    // 1) Inward arm: θ from thetaMax -> 0 (enters tangentially at top (cx, cz - rMax) heading +x)
    const armSteps = 96;
    for (let i = 0; i <= armSteps; i++) {
        const th = thetaMax * (1 - i / armSteps);
        const r = r0 + k * th;
        pts.push([cx + r * Math.cos(th), cz - r * Math.sin(th)]);
    }

    // 2) Smooth C¹ central S-turn inside r < r0 connecting (+r0, 0) heading +z to (-r0, 0) heading +z
    const sSteps = 14;
    for (let i = 1; i <= sSteps; i++) {
        const a = (i / sSteps) * Math.PI;
        pts.push([cx + 0.5 * r0 + 0.5 * r0 * Math.cos(a), cz + 0.5 * r0 * Math.sin(a)]);
    }
    for (let i = 1; i <= sSteps; i++) {
        const b = (i / sSteps) * Math.PI;
        pts.push([cx - 0.5 * r0 + 0.5 * r0 * Math.cos(b), cz - 0.5 * r0 * Math.sin(b)]);
    }

    // 3) Outward arm at angle θ + π: θ from 0 -> thetaMax (exits tangentially at bottom (cx, cz + rMax) heading +x)
    for (let i = 1; i <= armSteps; i++) {
        const th = thetaMax * (i / armSteps);
        const r = r0 + k * th;
        pts.push([cx - r * Math.cos(th), cz + r * Math.sin(th)]);
    }

    return pts;
}

// 1k. High-Contrast 512×364 Procedural Foundry Si₃N₄ Photonic QPU Die Texture
export function getPhotonicPicDieTexture() {
    return getCached("photonic-pic-die-v1", () => {
        const P = PHOTONIC_PIC_LAYOUT;
        const cw = P.texW;
        const ch = P.texH;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");

        if (ctx) {
            const toX = x => ((x / P.dieW) + 0.5) * cw;
            const toY = z => ((z / P.dieD) + 0.5) * ch;
            const scX = dx => (dx / P.dieW) * cw;
            const scY = dz => (dz / P.dieD) * ch;

            // Rich deep sapphire-indigo SiO₂-clad Si₃N₄ wafer substrate (crisp thin-film interference sheen)
            const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
            bgGrad.addColorStop(0.0, "#151a38");
            bgGrad.addColorStop(0.45, "#1c234d");
            bgGrad.addColorStop(1.0, "#131936");
            ctx.fillStyle = bgGrad;
            ctx.fillRect(0, 0, cw, ch);

            // Subtle lithography reticle micro-grid
            ctx.strokeStyle = "rgba(129, 140, 248, 0.10)";
            ctx.lineWidth = 1;
            for (let gx = 16; gx < cw; gx += 16) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, ch); ctx.stroke();
            }
            for (let gy = 16; gy < ch; gy += 16) {
                ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cw, gy); ctx.stroke();
            }

            // Clean cleaved/diced optical facet polish strips on LEFT & RIGHT edges (ZERO gold pads!)
            ctx.fillStyle = "rgba(56, 189, 248, 0.14)";
            ctx.fillRect(0, 0, 5, ch);
            ctx.fillRect(cw - 5, 0, 5, ch);
            ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
            ctx.lineWidth = 1.5;
            ctx.beginPath();
            ctx.moveTo(1.5, 0); ctx.lineTo(1.5, ch);
            ctx.moveTo(cw - 1.5, 0); ctx.lineTo(cw - 1.5, ch);
            ctx.stroke();

            // Subtle horizontal zone divider between Active MZI (top) and Clements + Spiral (bottom)
            ctx.save();
            ctx.setLineDash([4, 4]);
            ctx.strokeStyle = "rgba(148, 163, 184, 0.22)";
            ctx.lineWidth = 1;
            ctx.beginPath();
            ctx.moveTo(12, toY(0.04));
            ctx.lineTo(cw - 12, toY(0.04));
            ctx.stroke();
            ctx.restore();

            // Helper: draw inverse-taper spot-size converter (SSC) cleanly at left or right optical facet
            function drawSscTaper(isRight, z) {
                const edgeX = isRight ? P.dieW * 0.5 : -P.dieW * 0.5;
                const innerX = isRight ? edgeX - 0.18 : edgeX + 0.18;
                const ex = toX(edgeX);
                const ix = toX(innerX);
                const cy = toY(z);
                // Mode-expansion cladding envelope (SiO₂ suspended/oxide SSC horn)
                ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
                ctx.beginPath();
                ctx.moveTo(ex, cy - 5.5);
                ctx.lineTo(ix, cy - 2.0);
                ctx.lineTo(ix, cy + 2.0);
                ctx.lineTo(ex, cy + 5.5);
                ctx.closePath();
                ctx.fill();
                // Narrow inverse-tapered Si₃N₄ core tip (~150 nm tip expanding to 1.00 µm core!)
                ctx.fillStyle = "#7dd3fc";
                ctx.beginPath();
                ctx.moveTo(ex, cy - 0.8);
                ctx.lineTo(ix, cy - 2.0);
                ctx.lineTo(ix, cy + 2.0);
                ctx.lineTo(ex, cy + 0.8);
                ctx.closePath();
                ctx.fill();
            }

            // 1. Gold Wirebond Contact Pads STRICTLY on North & South Non-Optical Edges!
            function drawBondPad(px, pz) {
                const cx = toX(px);
                const cy = toY(pz);
                ctx.fillStyle = "#926c15";
                ctx.fillRect(cx - 10, cy - 8, 20, 16);
                ctx.fillStyle = "#f5c842";
                ctx.fillRect(cx - 8.5, cy - 6.5, 17, 13);
                ctx.fillStyle = "#fef08a";
                ctx.fillRect(cx - 5.5, cy - 3.5, 11, 7);
            }
            P.northPadXs.forEach(px => drawBondPad(px, P.northPadZ));
            P.southPadXs.forEach(px => drawBondPad(px, P.southPadZ));

            // 2. Deep Etched Thermal Isolation Air Trenches flanking the upper active TiN heater arm!
            function drawAirTrench(x0, x1, zCenter, hWorld) {
                const rx = toX(x0);
                const rw = scX(x1 - x0);
                const rh = scY(hWorld);
                const ry = toY(zCenter) - rh * 0.5;
                ctx.fillStyle = "#03060f";
                ctx.fillRect(rx, ry, rw, rh);
                ctx.strokeStyle = "rgba(125, 211, 252, 0.55)";
                ctx.lineWidth = 1.2;
                ctx.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1);
            }
            drawAirTrench(P.heaterX0 - 0.02, P.heaterX1 + 0.02, P.trenchOuterZ, 0.072);
            drawAirTrench(P.heaterX0 - 0.02, P.heaterX1 + 0.02, P.trenchInnerZ, 0.072);

            // 3. Upper Active 1.00 × 0.40 µm Si₃N₄ Dual-Rail MZI Waveguides
            function strokePath(pts, color, width) {
                if (pts.length < 2) return;
                ctx.strokeStyle = color;
                ctx.lineWidth = width;
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();
            }

            const upperPts = getPhotonicMziRailPoints(true);
            const lowerPts = getPhotonicMziRailPoints(false);
            // Soft cladding glow + crisp bright Si₃N₄ waveguide core
            strokePath(upperPts, "rgba(56, 189, 248, 0.34)", 7.0);
            strokePath(lowerPts, "rgba(56, 189, 248, 0.34)", 7.0);
            strokePath(upperPts, "#38bdf8", 3.2);
            strokePath(lowerPts, "#38bdf8", 3.2);

            // Subtle directional coupler inspection outlines at BS1 & BS2
            [P.bs1X, P.bs2X].forEach(bx => {
                ctx.save();
                ctx.setLineDash([3, 3]);
                ctx.strokeStyle = "rgba(244, 114, 182, 0.65)";
                ctx.lineWidth = 1.1;
                ctx.strokeRect(
                    toX(bx - P.bsHalfLen - 0.03),
                    toY(P.mziMidZ - 0.095),
                    scX((P.bsHalfLen + 0.03) * 2),
                    scY(0.19)
                );
                ctx.restore();
            });

            // Gold heater feed traces from north pads (-0.42 & +0.42) cleanly down to upper TiN phase shifter
            ctx.strokeStyle = "#eab939";
            ctx.lineWidth = 3.2;
            [P.heaterX0, P.heaterX1].forEach((hx, idx) => {
                const padX = idx === 0 ? -0.42 : 0.42;
                ctx.beginPath();
                ctx.moveTo(toX(padX), toY(P.northPadZ + 0.05));
                ctx.lineTo(toX(padX), toY(-0.83));
                ctx.lineTo(toX(hx), toY(-0.83));
                ctx.lineTo(toX(hx), toY(P.heaterZ));
                ctx.stroke();
            });
            // Active TiN micro-heater strip over upper arm & passive thermal-balance dummy trace over lower arm
            ctx.fillStyle = "#f59e0b";
            ctx.fillRect(toX(P.heaterX0), toY(P.heaterZ) - 3.0, scX(P.heaterX1 - P.heaterX0), 6.0);
            ctx.fillStyle = "#64748b";
            ctx.fillRect(toX(P.heaterX0), toY(P.dummyHeaterZ) - 2.2, scX(P.heaterX1 - P.heaterX0), 4.4);

            // Active MZI left & right inverse-taper SSCs
            drawSscTaper(false, P.mziPortZ0);
            drawSscTaper(false, P.mziPortZ1);
            drawSscTaper(true, P.mziPortZ0);
            drawSscTaper(true, P.mziPortZ1);

            // 4. Lower-Left 4-Mode Clements Universal MZI Mesh (Exact 6 MZI cells in 4 columns!)
            const mZs = P.clementsModeZs;
            const halfDie = P.dieW * 0.5;
            const meshStartX = -1.26;
            const meshEndX = 0.22;

            // Left facet SSCs + lead-in guides for all 4 Clements modes
            mZs.forEach((mz, idx) => {
                drawSscTaper(false, mz);
                strokePath([[-halfDie, mz], [meshStartX, mz]], "#22d3ee", 2.0);
                // Mode 0 exits clean straight to right-facet SSC; Modes 2 & 3 end at compact drop monitors
                if (idx === 0) {
                    strokePath([[meshEndX, mz], [halfDie, mz]], "#22d3ee", 2.0);
                    drawSscTaper(true, mz);
                } else if (idx === 1) {
                    // Mode 1 connects tangentially right into the TOP of the zero-crossing spiral!
                    strokePath([[meshEndX, mz], [P.spiralCx, mz]], "#22d3ee", 2.0);
                } else {
                    strokePath([[meshEndX, mz], [0.33, mz]], "#22d3ee", 2.0);
                    ctx.fillStyle = "#64748b";
                    ctx.fillRect(toX(0.32), toY(mz) - 3, 7, 6);
                }
            });

            // Draw each Clements column (pairs in that column get a full 2-DC + internal heater MZI cell;
            // idle modes pass straight through as delay-matched rails!)
            const colCenters = P.clementsCols.map(c => c.x);
            P.clementsCols.forEach((col, cIdx) => {
                const xLeft = cIdx === 0 ? meshStartX : (colCenters[cIdx - 1] + col.x) * 0.5;
                const xRight = cIdx === P.clementsCols.length - 1 ? meshEndX : (col.x + colCenters[cIdx + 1]) * 0.5;
                const paired = new Set();

                col.pairs.forEach(([mA, mB]) => {
                    paired.add(mA);
                    paired.add(mB);
                    const zA = mZs[mA];
                    const zB = mZs[mB];
                    const zMid = (zA + zB) * 0.5;
                    const zPinA = zMid - 0.017;
                    const zPinB = zMid + 0.017;
                    const cellW = xRight - xLeft;
                    const xDC1a = xLeft + cellW * 0.16;
                    const xDC1b = xLeft + cellW * 0.30;
                    const xArmA = xLeft + cellW * 0.42;
                    const xArmB = xLeft + cellW * 0.58;
                    const xDC2a = xLeft + cellW * 0.70;
                    const xDC2b = xLeft + cellW * 0.84;

                    const pTop = [
                        [xLeft, zA], [xDC1a, zPinA], [xDC1b, zPinA],
                        [xArmA, zA], [xArmB, zA],
                        [xDC2a, zPinA], [xDC2b, zPinA], [xRight, zA]
                    ];
                    const pBot = [
                        [xLeft, zB], [xDC1a, zPinB], [xDC1b, zPinB],
                        [xArmA, zB], [xArmB, zB],
                        [xDC2a, zPinB], [xDC2b, zPinB], [xRight, zB]
                    ];
                    strokePath(pTop, "#38bdf8", 1.9);
                    strokePath(pBot, "#38bdf8", 1.9);

                    // Miniature amber/gold TiN phase shifter bar on internal upper arm + south bias trace tick
                    ctx.fillStyle = "#f59e0b";
                    ctx.fillRect(toX(xArmA) - 1, toY(zA) - 2.3, Math.max(8, scX(xArmB - xArmA) + 2), 4.6);
                    // External phase shifter dash at cell exit
                    ctx.fillStyle = "#eab939";
                    ctx.fillRect(toX(xDC2b) + 2, toY(zA) - 1.8, 6, 3.6);
                });

                // Straight pass-through rails for modes not paired in this column
                for (let m = 0; m < 4; m++) {
                    if (!paired.has(m)) {
                        strokePath([[xLeft, mZs[m]], [xRight, mZs[m]]], "#22d3ee", 1.9);
                    }
                }
            });

            // Subtle south fan-out bus traces from south wirebond pads up toward Clements mesh
            ctx.strokeStyle = "rgba(234, 185, 57, 0.45)";
            ctx.lineWidth = 1.4;
            [-1.14, -0.90, -0.66, -0.42, -0.18].forEach(px => {
                ctx.beginPath();
                ctx.moveTo(toX(px), toY(P.southPadZ - 0.05));
                ctx.lineTo(toX(px), toY(0.76));
                ctx.stroke();
            });

            // 5. Lower-Right Zero-Crossing Double-Interleaved Archimedean/Euler Spiral
            const spiralPts = getPhotonicSpiralPoints();
            strokePath(spiralPts, "rgba(56, 189, 248, 0.28)", 4.0);
            strokePath(spiralPts, "#38bdf8", 1.85);

            // Exit waveguide from bottom of spiral (cx, cz + rMax) smoothly S-bending to focused Bragg tap apex!
            const spExit = spiralPts[spiralPts.length - 1];
            const braggLead = [];
            for (let i = 0; i <= 14; i++) {
                const t = i / 14;
                const bx = spExit[0] + (P.braggApexX - spExit[0]) * t;
                const bz = spExit[1] + (P.braggCenterZ - spExit[1]) * 0.5 * (1 - Math.cos(Math.PI * t));
                braggLead.push([bx, bz]);
            }
            strokePath(braggLead, "#38bdf8", 2.0);

            // 6. Focused Curved Apodized Bragg Grating Coupler Tap (concentric circular arcs!)
            const apexX = toX(P.braggApexX);
            const apexY = toY(P.braggCenterZ);
            const fanSpread = 0.46; // ±26° focusing sector
            const rFanOuter = scX(0.35);

            // Silicon-nitride focusing taper wedge
            ctx.fillStyle = "rgba(56, 189, 248, 0.24)";
            ctx.beginPath();
            ctx.moveTo(apexX, apexY);
            ctx.arc(apexX, apexY, rFanOuter, -fanSpread, fanSpread);
            ctx.closePath();
            ctx.fill();
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 1.2;
            ctx.stroke();

            // 11 Apodized concentric curved Bragg etch grooves (duty cycle tapers from thin near apex -> wider at back!)
            for (let g = 0; g < 11; g++) {
                const frac = g / 10;
                const rad = scX(0.08 + frac * 0.25);
                ctx.strokeStyle = g % 2 === 0 ? "#f5c842" : "#0b1126";
                ctx.lineWidth = 1.4 + frac * 1.4;
                ctx.beginPath();
                ctx.arc(apexX, apexY, rad, -fanSpread * 0.92, fanSpread * 0.92);
                ctx.stroke();
            }

            // 7. Crisp Foundry Die Micro-Labels (high legibility, zero overlap)
            ctx.font = "bold 9px monospace";
            ctx.fillStyle = "rgba(226, 232, 240, 0.88)";
            ctx.textAlign = "left";
            ctx.fillText("ACTIVE MZI · 1.0×0.4 µm Si₃N₄", toX(-1.42), toY(-0.80));
            ctx.fillStyle = "rgba(253, 224, 71, 0.90)";
            ctx.textAlign = "center";
            ctx.fillText("TiN + AIR TRENCHES", toX(0.0), toY(-0.39));
            ctx.fillStyle = "rgba(244, 114, 182, 0.92)";
            ctx.fillText("BS₁", toX(P.bs1X), toY(-0.27));
            ctx.fillText("BS₂", toX(P.bs2X), toY(-0.27));
            ctx.fillStyle = "rgba(186, 230, 253, 0.88)";
            ctx.textAlign = "left";
            ctx.fillText("4-MODE CLEMENTS MESH (6 MZI)", toX(-1.42), toY(0.14));
            ctx.textAlign = "center";
            ctx.fillText("0-CROSS SPIRAL", toX(P.spiralCx), toY(0.32));
            ctx.fillText("BRAGG TAP", toX(P.braggApexX + 0.18), toY(0.37));
            // Port tags near facets
            ctx.font = "bold 8.5px monospace";
            ctx.fillStyle = "#7dd3fc";
            ctx.textAlign = "left";
            ctx.fillText("IN₀", 8, toY(P.mziPortZ0) - 6);
            ctx.fillText("IN₁", 8, toY(P.mziPortZ1) + 12);
            ctx.textAlign = "right";
            ctx.fillText("D₀", cw - 8, toY(P.mziPortZ0) - 6);
            ctx.fillText("D₁", cw - 8, toY(P.mziPortZ1) + 12);
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1l. Single-Source-of-Truth Vertical Non-Magnetic Rogers RO4350B Sample Puck Layout
//     Shared between the 512px procedural PCB texture and 3D SMP launchers, BeCu/Ti
//     corner screws, recessed ²⁸Si/SiGe die, Nano-D DC header, and Al-Si/Au wirebonds!
export const SILICON_PUCK_LAYOUT = {
    puckW: 0.64,
    puckH: 0.78,
    dieW: 0.21,
    dieH: 0.21,
    dieCy: 0.00,
    texW: 512,
    texH: 512,
    // Top-edge non-magnetic SMP coaxial launchers (exact alignment with 3D SMP barrels!)
    smpEdsrX: -0.19,       // Dedicated AC-coupled 50 Ω 11.2 GHz EDSR CPW
    smpBasebandX: 0.00,    // Fast-baseband ΔV_B / plunger line -> SMD RC bias-tee
    smpRfSetX: 0.19,       // 230 MHz RF-SET reflectometry -> 470 nH SMD tank inductor
    // Bottom-edge non-magnetic Nano-D DC gate header
    nanoDY: -0.34,
    // 4 Corner non-magnetic BeCu/Ti M1.6 mounting screw pads
    screwCoords: [
        [-0.26,  0.33],
        [ 0.26,  0.33],
        [-0.26, -0.33],
        [ 0.26, -0.33]
    ],
    // Discrete SMD component positions (local puck X, Y)
    inductorPos: [0.19, -0.02],   // 470 nH non-magnetic ceramic/NbTiN tank inductor beside SET ohmic drain
    biasTeeC: [0.00, 0.21],       // 10–100 nF NP0/C0G fast-baseband coupling capacitor bank
    biasTeeR: [-0.068, -0.20]     // 1–10 MΩ DC bias resistor bank feeding fast-baseband lines from Nano-D
};

// 1m. High-Contrast 512px Procedural Vertical Non-Magnetic Rogers RO4350B Sample Puck Texture
//     Depicts: slotted/segmented Cu ground plane (eddy-current suppression during B₀ ramps),
//     dedicated AC-coupled 50 Ω 11.2 GHz EDSR CPW, separate SMD RC bias-tees strictly on
//     fast-baseband plunger/barrier lines, 470 nH non-magnetic ceramic/NbTiN tank inductor
//     wired beside the SET ohmic drain, recessed ²⁸Si/SiGe die cavity & Al-Si/Au bond pads.
export function getSiliconPcbPuckTexture() {
    return getCached("silicon-rogers-puck-v2", () => {
        const P = SILICON_PUCK_LAYOUT;
        const cw = P.texW;
        const ch = P.texH;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");

        if (ctx) {
            const toX = x => ((x / P.puckW) + 0.5) * cw;
            const toY = y => (0.5 - (y / P.puckH)) * ch;
            const scX = dx => (dx / P.puckW) * cw;
            const scY = dy => (dy / P.puckH) * ch;

            // 1. Dark Rogers RO4350B Hydrocarbon-Ceramic Dielectric Substrate
            ctx.fillStyle = "#162d28";
            ctx.fillRect(0, 0, cw, ch);

            // Subtle woven ceramic-PTFE laminate micro-grid
            ctx.strokeStyle = "rgba(15, 23, 42, 0.28)";
            ctx.lineWidth = 1;
            for (let gx = 0; gx < cw; gx += 12) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, ch); ctx.stroke();
            }
            for (let gy = 0; gy < ch; gy += 12) {
                ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cw, gy); ctx.stroke();
            }

            // 2. Slotted / Segmented Immersion-Gold Copper Ground Plane (eddy-current suppression during B₀ ramps!)
            ctx.fillStyle = "rgba(180, 138, 42, 0.24)";
            ctx.fillRect(14, 14, cw - 28, ch - 28);
            ctx.strokeStyle = "#caa034";
            ctx.lineWidth = 3;
            ctx.strokeRect(10, 10, cw - 20, ch - 20);

            // Prominent dark milled radial/axial eddy-current isolation slits segmenting the Cu ground pours!
            ctx.fillStyle = "#0b1715";
            // Left & right horizontal radial slits
            [-0.20, -0.09, 0.09, 0.22].forEach(sy => {
                ctx.fillRect(12, toY(sy) - 3.5, scX(0.115), 7);
                ctx.fillRect(cw - 12 - scX(0.115), toY(sy) - 3.5, scX(0.115), 7);
            });
            // Upper & lower vertical axial segmentation slits cleanly separating RF/DC sectors (zero SMD collision!)
            [-0.122, 0.122].forEach(sx => {
                ctx.fillRect(toX(sx) - 3.5, 12, 7, scY(0.145));
                ctx.fillRect(toX(sx) - 3.5, ch - 12 - scY(0.135), 7, scY(0.135));
            });

            // Helper: draw gold-plated ground stitching via
            function drawVia(vx, vy, r = 3.2) {
                ctx.fillStyle = "#e4b73a";
                ctx.beginPath(); ctx.arc(vx, vy, r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#0b1715";
                ctx.beginPath(); ctx.arc(vx, vy, r * 0.45, 0, Math.PI * 2); ctx.fill();
            }

            // Helper: draw 50 Ω Coplanar Waveguide trace (dark isolation gaps + gold center conductor)
            function drawCpwPath(pts, gapW = 14, traceW = 6.2, traceCol = "#f0c23e") {
                if (pts.length < 2) return;
                ctx.lineCap = "butt";
                ctx.lineJoin = "round";
                ctx.strokeStyle = "#0a1614";
                ctx.lineWidth = gapW;
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();

                ctx.strokeStyle = traceCol;
                ctx.lineWidth = traceW;
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();
            }

            // Helper: draw realistic 0402/0603 SMD component (NP0 MLCC cap, MΩ resistor, or 470 nH inductor)
            function drawSmd(cx, cy, wPx, hPx, bodyCol, endCol = "#e2e8f0", coils = false) {
                const px = toX(cx);
                const py = toY(cy);
                // Solder pads
                ctx.fillStyle = "#d4a632";
                ctx.fillRect(px - wPx * 0.56, py - hPx * 0.58, wPx * 1.12, hPx * 1.16);
                // Component body
                ctx.fillStyle = bodyCol;
                ctx.fillRect(px - wPx * 0.5, py - hPx * 0.5, wPx, hPx);
                // Metallic end caps (vertical orientation if hPx > wPx)
                ctx.fillStyle = endCol;
                if (hPx >= wPx) {
                    const cap = Math.max(4, hPx * 0.20);
                    ctx.fillRect(px - wPx * 0.5, py - hPx * 0.5, wPx, cap);
                    ctx.fillRect(px - wPx * 0.5, py + hPx * 0.5 - cap, wPx, cap);
                    if (coils) {
                        ctx.strokeStyle = "#d97706";
                        ctx.lineWidth = 2.0;
                        for (let k = -2; k <= 2; k++) {
                            const wy = py + k * (hPx * 0.11);
                            ctx.beginPath();
                            ctx.moveTo(px - wPx * 0.44, wy);
                            ctx.lineTo(px + wPx * 0.44, wy + 2.5);
                            ctx.stroke();
                        }
                    }
                } else {
                    const cap = Math.max(4, wPx * 0.20);
                    ctx.fillRect(px - wPx * 0.5, py - hPx * 0.5, cap, hPx);
                    ctx.fillRect(px + wPx * 0.5 - cap, py - hPx * 0.5, cap, hPx);
                }
            }

            // 3. Dedicated AC-Coupled 50 Ω 11.2 GHz EDSR CPW Line (Top-Left SMP -> DC-Block Cap -> Die Left Edge)
            drawCpwPath([
                [P.smpEdsrX, 0.39],
                [P.smpEdsrX, 0.04],
                [-0.115, 0.04]
            ], 16, 7.0, "#f59e0b");
            // Ground-stitching via fence flanking the 11.2 GHz EDSR CPW
            for (let vy = 0.14; vy <= 0.34; vy += 0.06) {
                drawVia(toX(P.smpEdsrX - 0.036), toY(vy), 2.5);
                drawVia(toX(P.smpEdsrX + 0.036), toY(vy), 2.5);
            }
            // Dedicated AC-coupling DC-block SMD capacitor drawn AFTER trace (strictly on EDSR line!)
            drawSmd(P.smpEdsrX, 0.22, 16, 24, "#b47b44", "#e2e8f0");

            // 4. Fast-Baseband Plunger/Barrier Lines + Separate SMD RC Bias-Tees (Traces FIRST, SMDs SECOND!)
            //    4a) Upper fast-baseband AC coupling traces from top-center SMP -> 3-way plunger/barrier manifold
            drawCpwPath([
                [P.smpBasebandX, 0.39],
                [P.smpBasebandX, 0.115]
            ], 14, 5.8, "#f0c23e");
            [-0.068, 0.068].forEach(bx => {
                drawCpwPath([
                    [P.smpBasebandX, 0.285],
                    [bx, 0.285],
                    [bx, 0.115]
                ], 9, 3.6, "#eab939");
            });
            //    4b) Lower DC bias traces from bottom Nano-D header -> 3 fast-baseband plunger/barrier nodes
            const rY = P.biasTeeR[1];
            const cY = P.biasTeeC[1];
            [-0.068, 0.00, 0.068].forEach(bx => {
                drawCpwPath([
                    [bx, P.nanoDY],
                    [bx, -0.115]
                ], 10, 3.6, "#d9a92f");
            });
            //    4c) Draw separate SMD NP0/C0G coupling capacitors (C ~ 10-100 nF) & 1-10 MΩ bias resistors ON TOP of traces!
            [-0.068, 0.00, 0.068].forEach((bx, idx) => {
                const isCenter = idx === 1;
                drawSmd(bx, cY, isCenter ? 16 : 13, isCenter ? 24 : 21, "#c2874b", "#f1f5f9");
                drawSmd(bx, rY, 13, 24, "#1e293b", "#cbd5e1");
            });

            // 5. 230 MHz RF-SET Reflectometry Line + 470 nH Non-Magnetic Ceramic/NbTiN SMD Tank Inductor
            //    Wired STRICTLY from top-right RF-SET SMP -> 470 nH SMD tank inductor -> Right SET Ohmic Drain Pad!
            drawCpwPath([
                [P.smpRfSetX, 0.39],
                [P.smpRfSetX, -0.02],
                [0.115, -0.02]
            ], 16, 6.4, "#f472b6");
            // 470 nH non-magnetic white ceramic / wire-wound NbTiN SMD tank inductor beside SET ohmic drain!
            drawSmd(P.inductorPos[0], P.inductorPos[1], 24, 42, "#f1f5f9", "#cbd5e1", true);

            // 6. Top Non-Magnetic SMP Launch Pads & Bottom Nano-D DC Connector Pad Row
            [P.smpEdsrX, P.smpBasebandX, P.smpRfSetX].forEach(sx => {
                const px = toX(sx);
                ctx.fillStyle = "#e6b834";
                ctx.fillRect(px - 18, 4, 36, 18);
                ctx.fillStyle = "#0a1614";
                ctx.fillRect(px - 11, 4, 22, 16);
                ctx.fillStyle = "#fde047";
                ctx.fillRect(px - 5, 4, 10, 18);
            });

            // Bottom Nano-D 15-pin DC Gate Header Pad Bar
            ctx.fillStyle = "#1e293b";
            ctx.fillRect(toX(-0.15), toY(P.nanoDY) - 10, scX(0.30), 22);
            ctx.strokeStyle = "#d4a738";
            ctx.lineWidth = 2;
            ctx.strokeRect(toX(-0.15), toY(P.nanoDY) - 10, scX(0.30), 22);
            for (let p = -5; p <= 5; p++) {
                ctx.fillStyle = "#f5c842";
                ctx.fillRect(toX(p * 0.024) - 3, toY(P.nanoDY) - 5, 6, 11);
            }

            // 7. Recessed ²⁸Si/SiGe Die Cavity + Normal-State Al-Si / Au Wirebond Pads
            const cavW = scX(P.dieW + 0.036);
            const cavH = scY(P.dieH + 0.036);
            const cavX = toX(0) - cavW * 0.5;
            const cavY = toY(P.dieCy) - cavH * 0.5;

            ctx.fillStyle = "#091318";
            ctx.fillRect(cavX, cavY, cavW, cavH);
            ctx.strokeStyle = "#eab939";
            ctx.lineWidth = 2.5;
            ctx.strokeRect(cavX - 1.5, cavY - 1.5, cavW + 3, cavH + 3);

            // Inner crystalline ²⁸Si/SiGe die face
            const dieWpx = scX(P.dieW);
            const dieHpx = scY(P.dieH);
            const dieGrad = ctx.createLinearGradient(toX(-0.10), toY(0.10), toX(0.10), toY(-0.10));
            dieGrad.addColorStop(0.0, "#143d45");
            dieGrad.addColorStop(0.5, "#1b555c");
            dieGrad.addColorStop(1.0, "#0f2e36");
            ctx.fillStyle = dieGrad;
            ctx.fillRect(toX(0) - dieWpx * 0.5, toY(P.dieCy) - dieHpx * 0.5, dieWpx, dieHpx);

            // Tiny overlapping gate crosshair detail at center of die
            ctx.strokeStyle = "rgba(52, 211, 153, 0.72)";
            ctx.lineWidth = 2;
            ctx.strokeRect(toX(0) - 20, toY(P.dieCy) - 14, 40, 28);
            ctx.fillStyle = "#34d399";
            ctx.beginPath(); ctx.arc(toX(0) - 7, toY(P.dieCy), 3.5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = "#38bdf8";
            ctx.beginPath(); ctx.arc(toX(0) + 7, toY(P.dieCy), 3.5, 0, Math.PI * 2); ctx.fill();

            // Perimeter Normal-State Al-Si / Au Wirebond Landing Pads around die cavity
            for (let k = -2; k <= 2; k++) {
                const off = k * 24;
                // Top & bottom pads
                ctx.fillStyle = "#f5d061";
                ctx.fillRect(toX(0) + off - 5, cavY - 13, 10, 9);
                ctx.fillRect(toX(0) + off - 5, cavY + cavH + 4, 10, 9);
                // Left & right pads
                ctx.fillRect(cavX - 13, toY(P.dieCy) + off - 5, 9, 10);
                ctx.fillRect(cavX + cavW + 4, toY(P.dieCy) + off - 5, 9, 10);
            }

            // 8. Four Corner Non-Magnetic BeCu / Ti Mounting Screw Pads
            P.screwCoords.forEach(([sx, sy]) => {
                drawVia(toX(sx), toY(sy), 13);
            });

            // 9. Crisp High-Contrast Silkscreen Micro-Labels (zero overlap with rim or 3D Nano-D!)
            ctx.font = "bold 12px monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#fde68a";
            ctx.fillText("11.2G EDSR", toX(P.smpEdsrX), toY(0.32));
            ctx.fillStyle = "#f8fafc";
            ctx.fillText("ΔV_B", toX(P.smpBasebandX), toY(0.32));
            ctx.fillStyle = "#f9a8d4";
            ctx.fillText("RF-SET", toX(P.smpRfSetX), toY(0.32));

            ctx.font = "bold 11px monospace";
            ctx.fillStyle = "#f8fafc";
            ctx.fillText("470nH", toX(P.inductorPos[0]), toY(P.inductorPos[1] - 0.10));
            ctx.fillStyle = "#e2e8f0";
            ctx.fillText("RC BIAS-T", toX(0.0), toY(-0.278));
            ctx.fillStyle = "#cbd5e1";
            ctx.font = "bold 10px monospace";
            ctx.fillText("RO4350B", toX(-0.215), toY(-0.26));
            ctx.fillText("SLOTTED", toX(0.215), toY(-0.26));
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 1n. Single-Source-of-Truth Vertical Non-Magnetic Rogers RO4350B Topological Sample Puck Layout
//     Shared between the 512px procedural PCB texture and 3D SMP launchers, BeCu/Ti corner screws,
//     recessed vertical InP/InAs–Al die (3.0 µm Al strip aligned with 6 T Z-solenoid!), off-chip
//     115 nH NbTiN spiral resonator chiplet (776.5 MHz), 20 kΩ SMD bias-tee, Nano-D & wirebonds!
export const TOPOLOGICAL_PUCK_LAYOUT = {
    puckW: 0.64,
    puckH: 0.78,
    texW: 512,
    texH: 512,
    // Recessed vertical InP/InAs–Al hybrid die cavity (shifted slightly left to sit beside NbTiN chiplet!)
    dieCx: -0.075,
    dieCy: 0.00,
    dieW: 0.19,
    dieH: 0.25,
    // Adjacent off-chip 115 nH NbTiN spiral resonator chiplet (776.5 MHz, wirebonded to QD2 plunger!)
    spiralPos: [0.165, 0.01],
    spiralW: 0.155,
    spiralH: 0.195,
    // 20 kΩ SMD bias-tee on resonator DC/RF line
    biasTeeC: [0.165, 0.205],
    biasTeeR: [0.165, -0.185],
    // Top-edge non-magnetic SMP coaxial launchers (exact alignment with 3D SMP barrels!)
    smpCutterX: -0.165,    // Fast-baseband C_L / C_R tunnel-cutter pulse coax
    smpRfResX: 0.165,      // 776.5 MHz RF reflectometry coax -> 115 nH NbTiN spiral chiplet
    // Bottom-edge non-magnetic Nano-D DC gate header (from 15 mK QFilter-II loom)
    nanoDY: -0.34,
    // 4 Corner non-magnetic BeCu/Ti M1.6 mounting screw pads
    screwCoords: [
        [-0.26,  0.33],
        [ 0.26,  0.33],
        [-0.26, -0.33],
        [ 0.26, -0.33]
    ]
};

// 1o. High-Contrast 512px Procedural Vertical Non-Magnetic Rogers RO4350B Topological Sample Puck Texture
//     Depicts: slotted ENIG gold ground plane + thermal stitching vias, recessed vertical InP/InAs–Al
//     die cavity with vertical 3.0 µm Al strip aligned with 6 T Z-solenoid axis, off-chip 115 nH
//     NbTiN spiral resonator chiplet (776.5 MHz) wirebonded to QD2 plunger, 20 kΩ SMD bias-tee,
//     top SMP launchers, bottom Nano-D DC header, and BeCu/Ti corner screw bosses.
export function getTopologicalPcbPuckTexture() {
    return getCached("topological-rogers-puck-v1", () => {
        const P = TOPOLOGICAL_PUCK_LAYOUT;
        const cw = P.texW;
        const ch = P.texH;
        const canvas = makeCanvas(cw, ch);
        const ctx = canvas.getContext("2d");

        if (ctx) {
            const toX = x => ((x / P.puckW) + 0.5) * cw;
            const toY = y => (0.5 - (y / P.puckH)) * ch;
            const scX = dx => (dx / P.puckW) * cw;
            const scY = dy => (dy / P.puckH) * ch;

            // 1. Dark Non-Magnetic Rogers RO4350B Ceramic-Hydrocarbon Substrate
            ctx.fillStyle = "#192622";
            ctx.fillRect(0, 0, cw, ch);

            // Subtle woven ceramic laminate micro-grid
            ctx.strokeStyle = "rgba(15, 23, 42, 0.30)";
            ctx.lineWidth = 1;
            for (let gx = 0; gx < cw; gx += 12) {
                ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, ch); ctx.stroke();
            }
            for (let gy = 0; gy < ch; gy += 12) {
                ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(cw, gy); ctx.stroke();
            }

            // 2. Slotted ENIG Immersion-Gold Copper Ground Plane (eddy-current suppression during 6-1-1 T ramps!)
            ctx.fillStyle = "rgba(202, 152, 42, 0.28)";
            ctx.fillRect(14, 14, cw - 28, ch - 28);
            ctx.strokeStyle = "#d9a938";
            ctx.lineWidth = 3.2;
            ctx.strokeRect(10, 10, cw - 20, ch - 20);

            // Milled radial & axial eddy-current isolation slits segmenting the ENIG Cu ground plane
            ctx.fillStyle = "#0b1412";
            [-0.21, -0.08, 0.08, 0.21].forEach(sy => {
                ctx.fillRect(12, toY(sy) - 3.5, scX(0.085), 7);
                ctx.fillRect(cw - 12 - scX(0.068), toY(sy) - 3.5, scX(0.068), 7);
            });
            // Central vertical isolation slit separating left cutter/die sector from right 776.5 MHz RF sector
            ctx.fillRect(toX(0.055) - 3.0, 12, 6, scY(0.155));
            ctx.fillRect(toX(0.055) - 3.0, ch - 12 - scY(0.155), 6, scY(0.155));

            function drawVia(vx, vy, r = 3.0) {
                ctx.fillStyle = "#ebc042";
                ctx.beginPath(); ctx.arc(vx, vy, r, 0, Math.PI * 2); ctx.fill();
                ctx.fillStyle = "#0b1412";
                ctx.beginPath(); ctx.arc(vx, vy, r * 0.45, 0, Math.PI * 2); ctx.fill();
            }

            function drawCpwPath(pts, gapW = 14, traceW = 6.0, traceCol = "#f2c43d") {
                if (pts.length < 2) return;
                ctx.lineCap = "butt";
                ctx.lineJoin = "round";
                ctx.strokeStyle = "#0a1311";
                ctx.lineWidth = gapW;
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();

                ctx.strokeStyle = traceCol;
                ctx.lineWidth = traceW;
                ctx.beginPath();
                ctx.moveTo(toX(pts[0][0]), toY(pts[0][1]));
                for (let i = 1; i < pts.length; i++) ctx.lineTo(toX(pts[i][0]), toY(pts[i][1]));
                ctx.stroke();
            }

            function drawSmd(cx, cy, wPx, hPx, bodyCol, endCol = "#e2e8f0", label = "") {
                const px = toX(cx);
                const py = toY(cy);
                ctx.fillStyle = "#d9a938";
                ctx.fillRect(px - wPx * 0.56, py - hPx * 0.58, wPx * 1.12, hPx * 1.16);
                ctx.fillStyle = bodyCol;
                ctx.fillRect(px - wPx * 0.5, py - hPx * 0.5, wPx, hPx);
                ctx.fillStyle = endCol;
                const cap = Math.max(4, hPx * 0.22);
                ctx.fillRect(px - wPx * 0.5, py - hPx * 0.5, wPx, cap);
                ctx.fillRect(px - wPx * 0.5, py + hPx * 0.5 - cap, wPx, cap);
                if (label) {
                    ctx.font = "bold 9px monospace";
                    ctx.fillStyle = "#f8fafc";
                    ctx.textAlign = "center";
                    ctx.fillText(label, px, py + 3);
                }
            }

            // Thermal ground-stitching via fences along left/right margins & top/bottom RF launch
            for (let vy = -0.24; vy <= 0.24; vy += 0.06) {
                drawVia(toX(-0.27), toY(vy), 2.5);
                drawVia(toX(0.27), toY(vy), 2.5);
            }
            for (let vx = -0.20; vx <= 0.20; vx += 0.05) {
                if (Math.abs(vx - P.smpCutterX) > 0.045 && Math.abs(vx - P.smpRfResX) > 0.045) {
                    drawVia(toX(vx), toY(0.32), 2.4);
                }
            }

            // 3. Top-Left Fast-Baseband Cutter-Pulse 50 Ω CPW Line (C_L / C_R -> InP die top/left pads)
            drawCpwPath([
                [P.smpCutterX, 0.39],
                [P.smpCutterX, 0.165],
                [P.dieCx - 0.04, 0.165],
                [P.dieCx - 0.04, 0.13]
            ], 14, 6.2, "#a78bfa");
            // Ground-stitching vias flanking cutter CPW
            for (let vy = 0.20; vy <= 0.34; vy += 0.055) {
                drawVia(toX(P.smpCutterX - 0.036), toY(vy), 2.3);
                drawVia(toX(P.smpCutterX + 0.036), toY(vy), 2.3);
            }

            // 4. Top-Right 776.5 MHz RF Reflectometry CPW Line -> Coupling Cap -> Off-Chip 115 nH NbTiN Spiral Chiplet
            //    + 20 kΩ SMD Bias-Tee Resistor feeding DC gate bias from bottom Nano-D!
            drawCpwPath([
                [P.smpRfResX, 0.39],
                [P.smpRfResX, 0.11]
            ], 16, 6.6, "#38bdf8");
            for (let vy = 0.23; vy <= 0.34; vy += 0.055) {
                drawVia(toX(P.smpRfResX - 0.036), toY(vy), 2.3);
                drawVia(toX(P.smpRfResX + 0.036), toY(vy), 2.3);
            }
            // DC bias trace from bottom Nano-D -> 20 kΩ SMD bias-tee -> NbTiN resonator DC tap!
            drawCpwPath([
                [0.09, P.nanoDY],
                [0.09, -0.255],
                [P.biasTeeR[0], -0.255],
                [P.biasTeeR[0], -0.09]
            ], 11, 4.2, "#eab939");

            // Draw SMDs ON TOP of traces: NP0 RF coupling cap (top) + 20 kΩ bias-tee resistor (bottom)
            drawSmd(P.biasTeeC[0], P.biasTeeC[1], 18, 26, "#b47b44", "#f1f5f9");
            drawSmd(P.biasTeeR[0], P.biasTeeR[1], 18, 28, "#1e293b", "#cbd5e1", "20k");

            // Quiet DC gate fan-out lines from bottom Nano-D (QFilter-II) to lower InP die bond pads
            [-0.145, -0.11, -0.075, -0.04, -0.005].forEach(dx => {
                drawCpwPath([
                    [dx, P.nanoDY],
                    [dx, -0.135]
                ], 7.5, 2.8, "#d9a938");
            });

            // 5. Top Non-Magnetic SMP Launch Pads & Bottom Nano-D 15-Pin DC Header
            [P.smpCutterX, P.smpRfResX].forEach(sx => {
                const px = toX(sx);
                ctx.fillStyle = "#e6b834";
                ctx.fillRect(px - 19, 4, 38, 19);
                ctx.fillStyle = "#0a1311";
                ctx.fillRect(px - 11, 4, 22, 16);
                ctx.fillStyle = "#fde047";
                ctx.fillRect(px - 5, 4, 10, 19);
            });

            ctx.fillStyle = "#1e293b";
            ctx.fillRect(toX(-0.16), toY(P.nanoDY) - 10, scX(0.32), 22);
            ctx.strokeStyle = "#d9a938";
            ctx.lineWidth = 2;
            ctx.strokeRect(toX(-0.16), toY(P.nanoDY) - 10, scX(0.32), 22);
            for (let p = -5; p <= 5; p++) {
                ctx.fillStyle = "#f5c842";
                ctx.fillRect(toX(p * 0.025) - 3, toY(P.nanoDY) - 5, 6, 11);
            }

            // 6. Recessed Vertical InP/InAs–Al Hybrid Die Cavity (3.0 µm Al strip aligned VERTICALLY with 6 T Z-solenoid!)
            const cavW = scX(P.dieW + 0.036);
            const cavH = scY(P.dieH + 0.036);
            const cavX = toX(P.dieCx) - cavW * 0.5;
            const cavY = toY(P.dieCy) - cavH * 0.5;
            ctx.fillStyle = "#080e17";
            ctx.fillRect(cavX, cavY, cavW, cavH);
            ctx.strokeStyle = "#eab939";
            ctx.lineWidth = 2.5;
            ctx.strokeRect(cavX - 1.5, cavY - 1.5, cavW + 3, cavH + 3);

            // Inner crystalline InP/InAs–Al die face
            const dieWpx = scX(P.dieW);
            const dieHpx = scY(P.dieH);
            const dieX0 = toX(P.dieCx) - dieWpx * 0.5;
            const dieY0 = toY(P.dieCy) - dieHpx * 0.5;
            const dieGrad = ctx.createLinearGradient(dieX0, dieY0, dieX0 + dieWpx, dieY0 + dieHpx);
            dieGrad.addColorStop(0.0, "#1c2a44");
            dieGrad.addColorStop(0.5, "#25395a");
            dieGrad.addColorStop(1.0, "#152136");
            ctx.fillStyle = dieGrad;
            ctx.fillRect(dieX0, dieY0, dieWpx, dieHpx);

            // Mirror-bright VERTICAL 3.0 µm epitaxial Al strip aligned strictly along +Y (6 T Z-solenoid axis!)
            const stripX = toX(P.dieCx) - 12;
            ctx.fillStyle = "#e2e8f0";
            ctx.fillRect(stripX - 3.5, dieY0 + 24, 7, dieHpx - 48);
            // Grounded Al stub extending left from center of strip
            ctx.fillRect(dieX0 + 10, toY(P.dieCy) - 4, stripX - (dieX0 + 10), 8);
            // Golden endpoint MZM glow ticks at top/bottom of vertical strip
            ctx.fillStyle = "#fbbf24";
            ctx.beginPath(); ctx.arc(stripX, dieY0 + 28, 4.5, 0, Math.PI * 2); ctx.fill();
            ctx.beginPath(); ctx.arc(stripX, dieY0 + dieHpx - 28, 4.5, 0, Math.PI * 2); ctx.fill();
            // Miniature TQDI loop (QD1-QD2-QD3) on right side of strip facing NbTiN spiral chiplet
            ctx.strokeStyle = "#38bdf8";
            ctx.lineWidth = 2.0;
            ctx.beginPath();
            ctx.moveTo(stripX + 3, dieY0 + 28);
            ctx.lineTo(stripX + 26, dieY0 + 44);
            ctx.lineTo(stripX + 32, toY(P.dieCy));
            ctx.lineTo(stripX + 26, dieY0 + dieHpx - 44);
            ctx.lineTo(stripX + 3, dieY0 + dieHpx - 28);
            ctx.stroke();
            // QD2 plunger bond pad on right rim of InP die
            ctx.fillStyle = "#fbbf24";
            ctx.fillRect(dieX0 + dieWpx - 10, toY(P.dieCy) - 6, 10, 12);

            // Perimeter gold wirebond landing pads around InP die cavity
            for (let k = -2; k <= 2; k++) {
                const off = k * 24;
                ctx.fillStyle = "#f5d061";
                ctx.fillRect(toX(P.dieCx) + off - 4, cavY - 11, 8, 8);
                ctx.fillRect(toX(P.dieCx) + off - 4, cavY + cavH + 3, 8, 8);
                ctx.fillRect(cavX - 11, toY(P.dieCy) + off - 4, 8, 8);
            }

            // 7. Adjacent Off-Chip 115 nH NbTiN Spiral Resonator Chiplet (776.5 MHz, wirebonded to QD2!)
            const spW = scX(P.spiralW);
            const spH = scY(P.spiralH);
            const spX = toX(P.spiralPos[0]) - spW * 0.5;
            const spY = toY(P.spiralPos[1]) - spH * 0.5;
            ctx.fillStyle = "#0e1526";
            ctx.fillRect(spX - 3, spY - 3, spW + 6, spH + 6);
            ctx.strokeStyle = "#a78bfa";
            ctx.lineWidth = 2.2;
            ctx.strokeRect(spX - 2, spY - 2, spW + 4, spH + 4);
            // Sapphire/Si chiplet body
            ctx.fillStyle = "#172038";
            ctx.fillRect(spX, spY, spW, spH);

            // Crisp 5-turn planar NbTiN spiral inductor trace
            const scx = toX(P.spiralPos[0]);
            const scy = toY(P.spiralPos[1]);
            ctx.strokeStyle = "#cbd5e1";
            ctx.lineWidth = 3.0;
            ctx.beginPath();
            const turns = 4.75;
            const segs = 120;
            for (let i = 0; i <= segs; i++) {
                const u = i / segs;
                const ang = u * Math.PI * 2 * turns;
                const rx = 5 + u * (spW * 0.41 - 5);
                const ry = 5 + u * (spH * 0.40 - 5);
                const px = scx + Math.cos(ang) * rx;
                const py = scy + Math.sin(ang) * ry;
                if (i === 0) ctx.moveTo(px, py);
                else ctx.lineTo(px, py);
            }
            ctx.stroke();
            // Gold center-pad & left wirebond pad toward QD2 plunger!
            ctx.fillStyle = "#fbbf24";
            ctx.fillRect(spX + 2, scy - 6, 10, 12);
            // Visible gold wirebond bridge connecting InP die QD2 pad -> NbTiN spiral chiplet pad
            ctx.strokeStyle = "#fde047";
            ctx.lineWidth = 2.4;
            ctx.beginPath();
            ctx.moveTo(dieX0 + dieWpx - 2, toY(P.dieCy));
            ctx.quadraticCurveTo((dieX0 + dieWpx + spX) * 0.5, toY(P.dieCy) - 10, spX + 6, scy);
            ctx.stroke();

            // 8. Four Corner Non-Magnetic BeCu / Ti Mounting Screw Pads
            P.screwCoords.forEach(([sx, sy]) => {
                drawVia(toX(sx), toY(sy), 13);
            });

            // 9. Crisp High-Contrast Silkscreen Micro-Labels (zero overlap with SMP barrels, traces, chiplet or SMDs!)
            ctx.font = "bold 10.5px monospace";
            ctx.textAlign = "center";
            ctx.fillStyle = "#ddd6fe";
            ctx.fillText("CUTTER", toX(-0.075), toY(0.285));
            ctx.fillStyle = "#7dd3fc";
            ctx.fillText("776.5MHz", toX(0.055), toY(0.245));

            ctx.font = "bold 9.5px monospace";
            ctx.fillStyle = "#fde68a";
            ctx.fillText("InP/InAs-Al", toX(P.dieCx), toY(-0.205));
            ctx.fillStyle = "#e2e8f0";
            ctx.fillText("115nH", toX(0.065), toY(0.130));
            ctx.fillStyle = "#cbd5e1";
            ctx.font = "bold 9px monospace";
            ctx.fillText("RO4350B", toX(-0.215), toY(-0.275));
            ctx.fillText("20kΩ", toX(0.232), toY(-0.192));
        }

        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 2. Clean 256px Wafer Lithography Texture (Sapphire QPU, Photonic PIC, Silicon CMOS)
export function getWaferLithographyTexture(variant = "sapphire") {
    return getCached(`wafer-fast-${variant}`, () => {
        const size = 256;
        const canvas = makeCanvas(size, size);
        const ctx = canvas.getContext("2d");
        if (ctx) {
            ctx.fillStyle = variant === "photonic"
                ? "#1b1c48"
                : variant === "silicon"
                ? "#192233"
                : "#121f38";
            ctx.fillRect(0, 0, size, size);

            ctx.strokeStyle = variant === "photonic"
                ? "rgba(129, 140, 248, 0.22)"
                : "rgba(56, 189, 248, 0.20)";
            ctx.lineWidth = 1;
            for (let i = 0; i <= size; i += 16) {
                ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, size); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(size, i); ctx.stroke();
            }

            // Perimeter gold wirebond contact pads
            ctx.fillStyle = "#f4c430";
            for (let i = 16; i < size - 16; i += 16) {
                ctx.fillRect(i, 3, 6, 8);
                ctx.fillRect(i, size - 11, 6, 8);
                ctx.fillRect(3, i, 8, 6);
                ctx.fillRect(size - 11, i, 8, 6);
            }
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
    });
}

// 3. Lightweight 256px Optical Breadboard Floor Texture (Thorlabs M6 Grid)
export function getOpticalBreadboardTexture(theme = "dark") {
    return getCached(`breadboard-fast-${theme}`, () => {
        const size = 256;
        const canvas = makeCanvas(size, size);
        const ctx = canvas.getContext("2d");
        if (ctx) {
            const isLight = theme === "light";
            ctx.fillStyle = isLight ? "#e6ecf3" : "#0b1019";
            ctx.fillRect(0, 0, size, size);

            const cell = size / 8;
            ctx.fillStyle = isLight ? "#b4c0cf" : "#182234";
            for (let gx = 0; gx < 8; gx++) {
                for (let gy = 0; gy < 8; gy++) {
                    ctx.beginPath();
                    ctx.arc((gx + 0.5) * cell, (gy + 0.5) * cell, 2.6, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(9, 9);
        return tex;
    });
}

// 3b. Clean Technical CAD Grid Floor Texture (for Cryostat & Nanoscale Semiconductor Scenes)
export function getCadGridFloorTexture(theme = "dark") {
    return getCached(`cad-grid-fast-${theme}`, () => {
        const size = 256;
        const canvas = makeCanvas(size, size);
        const ctx = canvas.getContext("2d");
        if (ctx) {
            const isLight = theme === "light";
            ctx.fillStyle = isLight ? "#e8eef5" : "#0a0f18";
            ctx.fillRect(0, 0, size, size);

            // Subtle minor grid lines
            ctx.strokeStyle = isLight ? "rgba(100, 116, 139, 0.14)" : "rgba(148, 163, 184, 0.08)";
            ctx.lineWidth = 1;
            const step = size / 8;
            for (let i = 0; i <= 8; i++) {
                const p = i * step + 0.5;
                ctx.beginPath(); ctx.moveTo(p, 0); ctx.lineTo(p, size); ctx.stroke();
                ctx.beginPath(); ctx.moveTo(0, p); ctx.lineTo(size, p); ctx.stroke();
            }

            // Crisp major CAD tile border
            ctx.strokeStyle = isLight ? "rgba(71, 85, 105, 0.24)" : "rgba(56, 189, 248, 0.14)";
            ctx.lineWidth = 1.5;
            ctx.strokeRect(0.75, 0.75, size - 1.5, size - 1.5);
        }
        const tex = new THREE.CanvasTexture(canvas);
        tex.colorSpace = THREE.SRGBColorSpace;
        tex.wrapS = THREE.RepeatWrapping;
        tex.wrapT = THREE.RepeatWrapping;
        tex.repeat.set(9, 9);
        return tex;
    });
}

// 4. Soft Radial Glow Sprite Texture (64px — ultra-cheap GPU blend!)
export function getGlowSpriteTexture() {
    return getCached("glow-sprite-fast", () => {
        const size = 64;
        const canvas = makeCanvas(size, size);
        const ctx = canvas.getContext("2d");
        if (ctx) {
            const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
            g.addColorStop(0.0, "rgba(255,255,255,1.0)");
            g.addColorStop(0.30, "rgba(255,255,255,0.75)");
            g.addColorStop(0.65, "rgba(255,255,255,0.20)");
            g.addColorStop(1.0, "rgba(255,255,255,0.0)");
            ctx.fillStyle = g;
            ctx.fillRect(0, 0, size, size);
        }
        return new THREE.CanvasTexture(canvas);
    });
}

// 5. Lightweight Volumetric Laser Beam Shader (no bloom pass required; theme-aware!)
export function createVolumetricLaserMaterial(hexColor, opacity = 0.45, waveSpeed = 6.0) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: new THREE.Color(hexColor) },
            uOpacity: { value: opacity },
            uTime: { value: 0 },
            uSpeed: { value: waveSpeed },
            uLightMode: { value: 0.0 }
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
            varying vec3 vNormal;
            varying vec3 vViewDir;
            varying vec2 vUv;
            void main() {
                float facing = abs(dot(normalize(vNormal), normalize(vViewDir)));
                float core = facing * facing;
                float endFade = smoothstep(0.0, 0.10, vUv.y) * smoothstep(1.0, 0.90, vUv.y);
                float shimmer = 0.90 + 0.10 * sin(vUv.y * 22.0 - uTime * uSpeed);
                float whiteMix = mix(0.50, 0.14, uLightMode);
                vec3 col = mix(uColor, vec3(1.0), core * core * whiteMix);
                float alphaBoost = mix(1.0, 1.28, uLightMode);
                gl_FragColor = vec4(col, min(0.95, core * endFade * shimmer * uOpacity * alphaBoost));
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
}

// Helper: switch volumetric laser shader cleanly between Dark Lab (Additive) & Light Studio (Normal)
export function applyLaserTheme(mat, isLight, darkHex, lightHex) {
    if (!mat || !mat.uniforms) return;
    if (mat.uniforms.uColor) mat.uniforms.uColor.value.setHex(isLight ? lightHex : darkHex);
    if (mat.uniforms.uLightMode) mat.uniforms.uLightMode.value = isLight ? 1.0 : 0.0;
    mat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.needsUpdate = true;
}

// 6. Lightweight Fresnel Quantum Wavefunction Shell Shader (backward-compatible & theme-aware!)
export function createQuantumShellMaterial(hexColor, opacity = 0.35) {
    return new THREE.ShaderMaterial({
        uniforms: {
            uColor: { value: new THREE.Color(hexColor) },
            uOpacity: { value: opacity },
            uTime: { value: 0 },
            uLightMode: { value: 0.0 }
        },
        vertexShader: `
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
                vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
                vNormal = normalize(normalMatrix * normal);
                vViewDir = normalize(-mvPos.xyz);
                gl_Position = projectionMatrix * mvPos;
            }
        `,
        fragmentShader: `
            uniform vec3 uColor;
            uniform float uOpacity;
            uniform float uLightMode;
            varying vec3 vNormal;
            varying vec3 vViewDir;
            void main() {
                float rim = 1.0 - abs(dot(normalize(vNormal), normalize(vViewDir)));
                float whiteMix = mix(0.25, 0.05, uLightMode);
                float alphaBoost = mix(1.0, 1.42, uLightMode);
                float alpha = min(0.92, (0.18 + 0.82 * rim * rim) * uOpacity * alphaBoost);
                gl_FragColor = vec4(mix(uColor, vec3(1.0), rim * whiteMix), alpha);
            }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
    });
}

// Helper: switch quantum shell shader cleanly between Dark Lab (Additive) & Light Studio (Normal)
export function applyQuantumShellTheme(mat, isLight, darkHex, lightHex) {
    if (!mat || !mat.uniforms) return;
    if (mat.uniforms.uColor && darkHex !== undefined && lightHex !== undefined) {
        mat.uniforms.uColor.value.setHex(isLight ? lightHex : darkHex);
    }
    if (mat.uniforms.uLightMode) mat.uniforms.uLightMode.value = isLight ? 1.0 : 0.0;
    mat.blending = isLight ? THREE.NormalBlending : THREE.AdditiveBlending;
    mat.needsUpdate = true;
}

// 7. Low-Poly Hyperboloid Gaussian Optical Tweezer Beam Geometry
export function createGaussianBeamGeometry(waistRadius = 0.042, rayleighRange = 0.28, halfHeight = 1.48, radialSegments = 10) {
    const pts = [];
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
        const y = -halfHeight + (2 * halfHeight * i) / steps;
        const r = waistRadius * Math.sqrt(1 + Math.pow(y / rayleighRange, 2));
        pts.push(new THREE.Vector2(r, y));
    }
    return new THREE.LatheGeometry(pts, radialSegments);
}

// 8. Lightweight Glowing Particle Orb (Core + Radial Sprite Aura)
export function createGlowingParticle(hexColor, coreRadius = 0.095, haloScale = 0.56) {
    const group = new THREE.Group();
    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const core = new THREE.Mesh(new THREE.SphereGeometry(coreRadius, 10, 10), coreMat);

    const spriteMat = new THREE.SpriteMaterial({
        map: getGlowSpriteTexture(),
        color: new THREE.Color(hexColor),
        transparent: true,
        opacity: 0.90,
        blending: THREE.AdditiveBlending,
        depthWrite: false
    });
    const halo = new THREE.Sprite(spriteMat);
    halo.scale.set(haloScale, haloScale, 1);

    group.add(core, halo);
    return { group, core, coreMat, halo, spriteMat };
}
