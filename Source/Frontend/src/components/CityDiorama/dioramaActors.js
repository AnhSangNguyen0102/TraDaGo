// Living things on the trip island that react to the player:
//  - the mascot, which walks along the route to the place the player picks
//    and plants a "conquered" flag when a place is checked in,
//  - the flags standing on every checked-in place,
//  - a confetti burst for the flag planting,
//  - rain / snow and lightning bolts driven by the city's real weather.
// Everything is built once per world and animated from update(t, dt).
import { buildMascot } from '../Mascot/mascotModel';
import { makePolylineSampler } from './layout';

const MASCOT_S = 0.5;
const FLAG_S = 1.3;
const STAND_Y = 0.14 + 1.72 * MASCOT_S; // holder y with the feet on the ground
const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - ((-2 * t + 2) ** 2) / 2);
const easeOutBack = (t) => {
    const c = 1.9;
    return 1 + (c + 1) * ((t - 1) ** 3) + c * ((t - 1) ** 2);
};
const angleLerp = (a, b, k) => {
    let d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * k;
};

/** Pennant texture: green with a white tick. */
const flagTexture = (THREE, color) => {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 80;
    const g = c.getContext('2d');
    g.fillStyle = color;
    g.fillRect(0, 0, 128, 80);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(0, 0, 128, 12);
    g.strokeStyle = '#ffffff';
    g.lineWidth = 12;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(40, 42);
    g.lineTo(58, 58);
    g.lineTo(90, 24);
    g.stroke();
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
};

export function createActors(THREE, opts) {
    const {
        root, placed, route, terrain, low, track, statuses = [],
        mascotIndex = -1, hiddenFlagIndex = -1,
    } = opts;
    const { R, groundLift } = terrain;
    const rnd = Math.random;

    const spot = (i) => ({ x: placed[i].x + 0.62, z: placed[i].z + 0.62 });
    const flagSpot = (i) => ({ x: placed[i].x + 1.05, z: placed[i].z + 0.72 });

    /* ---------------- flags ---------------- */
    const poleGeo = track(new THREE.CylinderGeometry(0.022, 0.026, 1.0, 8).translate(0, 0.5, 0));
    const tipGeo = track(new THREE.SphereGeometry(0.048, 10, 8));
    const poleMat = track(new THREE.MeshLambertMaterial({ color: 0xfdfbf7 }));
    const tipMat = track(new THREE.MeshLambertMaterial({ color: 0xffc83d, emissive: 0x7a5200, emissiveIntensity: 0.4 }));
    const clothBase = new THREE.PlaneGeometry(0.46, 0.29, 10, 3).translate(0.23, 0, 0);
    track(clothBase);
    const clothMat = track(new THREE.MeshLambertMaterial({ map: track(flagTexture(THREE, '#22a559')), side: THREE.DoubleSide, emissive: 0xffffff, emissiveIntensity: 0.08 }));
    const flags = [];
    const makeFlag = (i) => {
        const group = new THREE.Group();
        const pole = new THREE.Mesh(poleGeo, poleMat);
        const tip = new THREE.Mesh(tipGeo, tipMat);
        tip.position.y = 1.02;
        const geo = track(clothBase.clone());
        const cloth = new THREE.Mesh(geo, clothMat);
        cloth.position.set(0.02, 0.84, 0);
        pole.castShadow = !low;
        cloth.castShadow = !low;
        group.add(pole, tip, cloth);
        const s = flagSpot(i);
        group.position.set(s.x, 0.02, s.z);
        group.rotation.y = -0.5;
        group.scale.setScalar(FLAG_S);
        root.add(group);
        const flag = {
            i, group, cloth, rest: Float32Array.from(geo.getAttribute('position').array),
            unfurl: 1, phase: rnd() * 6, visible: true,
        };
        flags[i] = flag;
        return flag;
    };
    placed.forEach((p, i) => {
        if (statuses[i] === 'done') {
            const f = makeFlag(i);
            if (i === hiddenFlagIndex) { f.group.visible = false; f.visible = false; }
        }
    });

    const waveFlag = (f, t) => {
        const pos = f.cloth.geometry.getAttribute('position');
        const a = pos.array;
        const r = f.rest;
        for (let k = 0; k < a.length; k += 3) {
            const x = r[k];
            const w = x / 0.46;
            a[k] = x * f.unfurl;
            a[k + 1] = r[k + 1] * (0.35 + 0.65 * f.unfurl) - w * w * 0.05 * (1 - f.unfurl);
            a[k + 2] = Math.sin(x * 11 - t * 6.5 + f.phase) * 0.045 * w * f.unfurl;
        }
        pos.needsUpdate = true;
    };

    /* ---------------- confetti ---------------- */
    const CONF_N = low ? 40 : 80;
    const confMat = track(new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }));
    const confetti = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(0.07, 0.11)), confMat, CONF_N);
    confetti.frustumCulled = false;
    const CONF_COLORS = [0xff5d5d, 0xffc83d, 0x3ee08f, 0x45b5ff, 0xb36bff, 0xff8fd0];
    const parts = [];
    const tmpCol = new THREE.Color();
    for (let i = 0; i < CONF_N; i += 1) {
        confetti.setColorAt(i, tmpCol.setHex(CONF_COLORS[i % CONF_COLORS.length]));
        parts.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, rx: 0, ry: 0, wr: 0 });
    }
    root.add(confetti);
    const burst = (x, y, z) => {
        parts.forEach((p) => {
            const a = rnd() * Math.PI * 2;
            const sp = 0.6 + rnd() * 1.6;
            Object.assign(p, {
                life: 1.6 + rnd() * 0.9, x, y, z,
                vx: Math.cos(a) * sp, vy: 2.6 + rnd() * 2.4, vz: Math.sin(a) * sp,
                rx: rnd() * 6, ry: rnd() * 6, wr: 6 + rnd() * 10,
            });
        });
    };

    /* ---------------- mascot ---------------- */
    let mascot = null;
    if (mascotIndex >= 0 && placed[mascotIndex]) {
        const built = buildMascot(THREE);
        built.root.scale.setScalar(MASCOT_S);
        // explorer's hat, over the crest fin
        const felt = track(new THREE.MeshLambertMaterial({ color: 0xd9b57a }));
        const band = track(new THREE.MeshLambertMaterial({ color: 0x8a4f2a }));
        const hat = new THREE.Group();
        [[new THREE.CylinderGeometry(1.12, 1.2, 0.09, 24), 0, felt], [new THREE.CylinderGeometry(0.7, 0.8, 0.2, 20), 0.12, band], [new THREE.SphereGeometry(0.72, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), 0.2, felt]]
            .forEach(([g, y, m]) => { const mesh = new THREE.Mesh(track(g), m); mesh.position.y = y; hat.add(mesh); });
        hat.position.set(0, 0.72, -0.1);
        hat.rotation.x = -0.12;
        built.rig.head.add(hat);
        const holder = new THREE.Group();
        const s = spot(mascotIndex);
        holder.position.set(s.x, STAND_Y, s.z);
        holder.add(built.root);
        built.root.traverse((o) => {
            if (o.isMesh && o.material && o.material.side !== THREE.BackSide) {
                const big = o.parent === built.rig.bodyPivot || o.parent === built.rig.head;
                o.castShadow = !low && big && o.scale.x > 0.5;
            }
        });
        root.add(holder);
        mascot = { ...built, holder, at: mascotIndex, action: null };
    }

    const nearestRouteIdx = (x, z) => {
        let best = 0;
        let bd = Infinity;
        for (let k = 0; k < route.length; k += 1) {
            const d = (route[k][0] - x) ** 2 + (route[k][1] - z) ** 2;
            if (d < bd) { bd = d; best = k; }
        }
        return best;
    };

    /** Walk along the route from where the mascot stands to place i. */
    const walkTo = (i, { instant = false } = {}) => {
        if (!mascot || !placed[i]) return;
        if (mascot.action && mascot.action.type === 'plant') return;
        const { holder } = mascot;
        const target = spot(i);
        const from = { x: holder.position.x, z: holder.position.z };
        const fromStop = placed[mascot.at];
        mascot.at = i;
        if (instant || Math.hypot(target.x - from.x, target.z - from.z) < 0.05) {
            holder.position.set(target.x, STAND_Y, target.z);
            mascot.action = null;
            return;
        }
        let pts = [[from.x, from.z]];
        if (route.length > 2) {
            const ia = nearestRouteIdx(from.x, from.z);
            const ib = nearestRouteIdx(placed[i].x, placed[i].z);
            const seg = ia <= ib ? route.slice(ia, ib + 1) : route.slice(ib, ia + 1).reverse();
            // skip the bits that cut through the landmark buildings at both ends
            pts = pts.concat(seg.filter((p) => Math.hypot(p[0] - placed[i].x, p[1] - placed[i].z) > 0.8
                && (!fromStop || Math.hypot(p[0] - fromStop.x, p[1] - fromStop.z) > 0.8)));
        }
        pts.push([target.x, target.z]);
        const clean = [pts[0]];
        pts.forEach((p) => {
            const q = clean[clean.length - 1];
            if (Math.hypot(p[0] - q[0], p[1] - q[1]) > 0.04) clean.push(p);
        });
        if (clean.length < 2) clean.push([target.x, target.z]);
        const sampler = makePolylineSampler(clean);
        mascot.action = {
            type: 'walk', sampler, t0: null,
            dur: Math.max(0.8, Math.min(3.4, sampler.total / 2.8)),
        };
    };

    /** The mascot plants a flag at place i (or the flag pops up on its own). */
    const plantFlag = (i, onDone) => {
        if (!placed[i]) { onDone && onDone(); return; }
        const flag = flags[i] || makeFlag(i);
        flag.group.visible = false;
        flag.visible = false;
        if (!mascot) {
            flag.pending = { t0: null, onDone };
            return;
        }
        const s = spot(i);
        mascot.at = i;
        mascot.holder.position.set(s.x, STAND_Y, s.z);
        mascot.action = { type: 'plant', t0: null, flag, onDone, burst: false };
    };

    /** A happy hop when the mascot is tapped. */
    const hop = () => {
        if (mascot && !mascot.action) mascot.action = { type: 'hop', t0: null };
    };

    /* ---------------- rain / snow ---------------- */
    const RAIN_N = low ? 280 : 700;
    const rainPos = new Float32Array(RAIN_N * 6);
    const rainGeo = track(new THREE.BufferGeometry());
    rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3).setUsage(THREE.DynamicDrawUsage));
    rainGeo.setDrawRange(0, 0);
    const rainMat = track(new THREE.LineBasicMaterial({ color: 0xdbe9ff, transparent: true, opacity: 0, depthWrite: false }));
    const rain = new THREE.LineSegments(rainGeo, rainMat);
    rain.frustumCulled = false;
    rain.renderOrder = 8;
    root.add(rain);
    const drops = [];
    const TOP = 6.2;
    const spawnDrop = (d, anyHeight) => {
        const a = rnd() * Math.PI * 2;
        const far = Math.sqrt(rnd()) * R * 0.98;
        d.x = Math.cos(a) * far;
        d.z = Math.sin(a) * far;
        d.y = anyHeight ? rnd() * TOP : TOP + rnd() * 1.5;
        d.v = 0.85 + rnd() * 0.3;
    };
    for (let i = 0; i < RAIN_N; i += 1) { const d = {}; spawnDrop(d, true); drops.push(d); }

    /* ---------------- lightning ---------------- */
    const BOLT_N = 14;
    const boltCore = new THREE.InstancedMesh(track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
        track(new THREE.MeshBasicMaterial({ color: 0xf6f9ff, transparent: true, opacity: 1, depthWrite: false })), BOLT_N);
    const boltGlow = new THREE.InstancedMesh(track(new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
        track(new THREE.MeshBasicMaterial({ color: 0x9cc4ff, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false })), BOLT_N);
    [boltCore, boltGlow].forEach((m) => { m.frustumCulled = false; m.visible = false; m.renderOrder = 9; root.add(m); });
    const bolt = { next: 2 + rnd() * 3, t0: -10, flash: 0 };
    const tmpObj = new THREE.Object3D();
    const up = new THREE.Vector3(0, 1, 0);
    const dir = new THREE.Vector3();
    const strike = () => {
        const from = rnd() * Math.PI * 2;
        let x = Math.cos(from) * R * 0.75 * rnd();
        let z = Math.sin(from) * R * 0.75 * rnd();
        let y = 5.6;
        const segs = [];
        const main = 9;
        for (let k = 0; k < main; k += 1) {
            const ny = y - 5.6 / main;
            const nx = x + (rnd() - 0.5) * 0.8;
            const nz = z + (rnd() - 0.5) * 0.5;
            segs.push([x, y, z, nx, Math.max(0, ny), nz, 1]);
            if (k === 3 || k === 5) {
                // a short branch
                segs.push([nx, ny, nz, nx + (rnd() < 0.5 ? -1 : 1) * (0.6 + rnd() * 0.5), ny - 0.9, nz + (rnd() - 0.5) * 0.4, 0.6]);
            }
            x = nx; y = ny; z = nz;
        }
        const place = (mesh, k, s, thick) => {
            const [ax, ay, az, bx, by, bz, w] = s;
            dir.set(bx - ax, by - ay, bz - az);
            const len = dir.length();
            tmpObj.position.set(ax, ay, az);
            tmpObj.quaternion.setFromUnitVectors(up, dir.normalize());
            tmpObj.scale.set(thick * w, len, thick * w);
            tmpObj.updateMatrix();
            mesh.setMatrixAt(k, tmpObj.matrix);
        };
        for (let k = 0; k < BOLT_N; k += 1) {
            const s = segs[k];
            if (s) {
                place(boltCore, k, s, 0.045);
                place(boltGlow, k, s, 0.22);
            } else {
                tmpObj.scale.setScalar(0);
                tmpObj.updateMatrix();
                boltCore.setMatrixAt(k, tmpObj.matrix);
                boltGlow.setMatrixAt(k, tmpObj.matrix);
            }
        }
        boltCore.instanceMatrix.needsUpdate = true;
        boltGlow.instanceMatrix.needsUpdate = true;
    };

    const wx = { rain: 0, snow: false, storm: false, wind: 0.6, rainNow: 0 };
    const setWeather = (w = {}) => {
        wx.rain = w.rain || 0;
        wx.snow = !!w.snow;
        wx.storm = !!w.storm;
        wx.wind = w.wind != null ? w.wind : 0.6;
        rainMat.color.setHex(wx.snow ? 0xffffff : 0xdbe9ff);
    };

    /* ---------------- per frame ---------------- */
    const v3 = new THREE.Vector3();
    const update = (t, dt, camera, reduced) => {
        // flags
        flags.forEach((f) => {
            if (!f) return;
            if (f.pending) {
                // no mascot: the flag springs up by itself
                if (f.pending.t0 == null) {
                    f.pending.t0 = t;
                    f.group.visible = true;
                    f.visible = true;
                    burst(f.group.position.x, 0.6, f.group.position.z);
                }
                const e = t - f.pending.t0;
                f.group.scale.setScalar(FLAG_S * Math.max(0.001, easeOutBack(clamp01(e / 0.5))));
                f.unfurl = 0.25 + 0.75 * clamp01((e - 0.3) / 0.6);
                if (e > 1.4) {
                    const cb = f.pending.onDone;
                    f.pending = null;
                    cb && cb();
                }
            }
            if (f.visible) waveFlag(f, reduced ? t * 0.4 : t);
        });

        // confetti
        let alive = false;
        parts.forEach((p, k) => {
            if (p.life > 0) {
                alive = true;
                p.life -= dt;
                p.vy -= 6.5 * dt;
                p.vx *= 1 - 1.6 * dt;
                p.vz *= 1 - 1.6 * dt;
                if (p.vy < -1.2) p.vy = -1.2; // flutter down
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.z += p.vz * dt;
                p.rx += p.wr * dt;
                p.ry += p.wr * 0.7 * dt;
                tmpObj.position.set(p.x, Math.max(0.03, p.y), p.z);
                tmpObj.rotation.set(p.rx, p.ry, 0);
                tmpObj.scale.setScalar(p.life > 0 ? Math.min(1, p.life * 2) : 0.0001);
            } else {
                tmpObj.scale.setScalar(0.0001);
            }
            tmpObj.updateMatrix();
            confetti.setMatrixAt(k, tmpObj.matrix);
        });
        confetti.instanceMatrix.needsUpdate = true;
        confetti.visible = alive;
        tmpObj.rotation.set(0, 0, 0);

        // mascot
        if (mascot) {
            const { rig, holder } = mascot;
            const a = mascot.action;
            if (a && a.t0 == null) a.t0 = t;
            const e = a ? t - a.t0 : 0;
            let y = STAND_Y;
            let faceCam = true;
            let armL = -(0.55 + Math.sin(t * 2) * 0.05);
            let armR = 0.55 + Math.sin(t * 2) * 0.05;
            let armLX = 0;
            let armRX = 0;
            let legL = 0;
            let legR = 0;
            let squash = 1 + Math.sin(t * 4.8) * 0.015;

            if (a && a.type === 'walk') {
                const p = clamp01(e / (reduced ? a.dur * 0.6 : a.dur));
                const s = a.sampler.at(easeInOut(p));
                const ph = e * 13;
                holder.position.x = s.x;
                holder.position.z = s.z;
                y = STAND_Y + Math.abs(Math.sin(ph)) * 0.07 + groundLift(s.x, s.z);
                holder.rotation.y = angleLerp(holder.rotation.y, s.heading, 1 - Math.exp(-dt * 14));
                faceCam = false;
                legL = Math.sin(ph) * 0.75;
                legR = -legL;
                armLX = -legL * 0.8;
                armRX = legL * 0.8;
                armL = -0.25;
                armR = 0.25;
                if (p >= 1) mascot.action = null;
            } else if (a && a.type === 'hop') {
                y = STAND_Y + Math.max(0, Math.sin((e / 0.55) * Math.PI)) * 0.45;
                armL = -2.4;
                armR = 2.4;
                if (e > 0.6) mascot.action = null;
            } else if (a && a.type === 'plant') {
                const f = a.flag;
                const g = f.group;
                const target = flagSpot(f.i);
                // 0–0.35 pick up the flag, 0.35–0.85 jump with it, 0.85 slam it in,
                // 0.95–1.8 the cloth unfurls, 1.0–2.4 happy hops
                if (e < 0.85) {
                    g.visible = true;
                    f.visible = true;
                    const grow = easeOutBack(clamp01(e / 0.35));
                    const jump = e > 0.35 ? Math.sin(((e - 0.35) / 0.5) * Math.PI) * 0.6 : 0;
                    y = STAND_Y + jump;
                    g.scale.setScalar(FLAG_S * Math.max(0.001, grow));
                    v3.set(0.3, -0.25 + (e > 0.35 ? 0.35 : 0), 0.06).applyAxisAngle(up, holder.rotation.y);
                    g.position.set(holder.position.x + v3.x, y + v3.y - 0.75, holder.position.z + v3.z);
                    f.unfurl = 0.25;
                    armR = e > 0.35 ? 2.7 : 1.3;
                    squash = e < 0.35 ? 1 - Math.sin((e / 0.35) * Math.PI) * 0.12 : 1;
                } else {
                    if (!a.burst) {
                        a.burst = true;
                        burst(target.x, 0.7, target.z);
                    }
                    const slam = clamp01((e - 0.85) / 0.12);
                    g.position.set(target.x, 0.02 + (1 - slam) * 0.35, target.z);
                    g.scale.setScalar(FLAG_S);
                    f.unfurl = 0.25 + 0.75 * easeOutBack(clamp01((e - 0.95) / 0.85));
                    if (e < 1.05) squash = 0.82 + clamp01((e - 0.85) / 0.2) * 0.18;
                    const he = e - 1.0;
                    if (he > 0 && he < 1.4) {
                        y = STAND_Y + Math.abs(Math.sin(he * Math.PI * 2.2)) * 0.32 * (1 - he / 1.6);
                        armL = -2.5 - Math.sin(t * 14) * 0.25;
                        armR = 2.5 + Math.sin(t * 14) * 0.25;
                    }
                    if (e > 2.6) {
                        const cb = a.onDone;
                        mascot.action = null;
                        cb && cb();
                    }
                }
            } else {
                // idle: breathe, sway, wave now and then
                const waving = t % 7 > 5.2;
                y = STAND_Y + Math.abs(Math.sin(t * 2.4)) * 0.05 * (reduced ? 0.3 : 1);
                if (waving) armR = 2.5 + Math.sin(t * 12) * 0.35;
            }

            holder.position.y = y;
            if (faceCam) {
                v3.set(camera.position.x - holder.position.x, 0, camera.position.z - holder.position.z);
                const want = Math.atan2(v3.x, v3.z) + (a ? 0 : Math.sin(t * 0.7) * 0.25);
                holder.rotation.y = angleLerp(holder.rotation.y, want, 1 - Math.exp(-dt * 6));
            }
            rig.armL.rotation.set(armLX, 0, armL);
            rig.armR.rotation.set(armRX, 0, armR);
            rig.legL.rotation.set(legL, 0, 0);
            rig.legR.rotation.set(legR, 0, 0);
            rig.head.rotation.set(Math.sin(t * 1.3) * 0.05, faceCam ? Math.sin(t * 0.9) * 0.2 : 0, 0);
            rig.tail.rotation.y = Math.sin(t * (a && a.type === 'walk' ? 9 : 3)) * 0.3;
            const blink = t % 3.7 < 0.12;
            rig.faceEyeL.scale.y = blink ? 0.008 : 0.075;
            rig.faceEyeR.scale.y = blink ? 0.008 : 0.075;
            rig.bodyPivot.scale.set(1 + (1 - squash) * 0.5, squash, 1 + (1 - squash) * 0.5);
        }

        // rain / snow
        wx.rainNow += (wx.rain - wx.rainNow) * (1 - Math.exp(-dt * 1.5));
        const active = Math.round(RAIN_N * wx.rainNow);
        if (active > 0) {
            const speed = wx.snow ? 1.1 : 9.5;
            const len = wx.snow ? 0.05 : 0.38;
            const wind = wx.snow ? 0.25 : wx.wind;
            for (let k = 0; k < active; k += 1) {
                const d = drops[k];
                d.y -= speed * d.v * dt;
                d.x += wind * dt * (wx.snow ? Math.sin(t + k) * 2 : 1);
                if (d.y < 0) spawnDrop(d, false);
                const o = k * 6;
                rainPos[o] = d.x;
                rainPos[o + 1] = d.y;
                rainPos[o + 2] = d.z;
                rainPos[o + 3] = d.x - wind * len * 0.12;
                rainPos[o + 4] = d.y + len;
                rainPos[o + 5] = d.z;
            }
            rainGeo.getAttribute('position').needsUpdate = true;
        }
        rainGeo.setDrawRange(0, active * 2);
        rainMat.opacity = Math.min(0.6, wx.rainNow * 0.75) * (wx.snow ? 1.4 : 1);
        rain.visible = active > 0;

        // lightning
        if (wx.storm && !reduced) {
            if (t > bolt.next) {
                strike();
                bolt.t0 = t;
                bolt.next = t + 3 + rnd() * 5;
            }
        }
        const be = t - bolt.t0;
        const on = be < 0.09 || (be > 0.14 && be < 0.26);
        boltCore.visible = on;
        boltGlow.visible = on;
        bolt.flash = be < 0.5 ? (on ? 1 : 0.35) * (1 - be / 0.5) : 0;
    };

    const dispose = () => {
        if (mascot) mascot.dispose();
    };

    return {
        update,
        dispose,
        walkTo,
        plantFlag,
        hop,
        setWeather,
        get flash() { return bolt.flash; },
        get mascotBusy() { return !!(mascot && mascot.action); },
        mascotWorld: mascot ? mascot.holder.position : null,
    };
}
