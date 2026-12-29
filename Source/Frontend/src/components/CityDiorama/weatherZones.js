// Local weather over parts of the island, for trips that span several towns: a cloud
// (grey when it rains) with rain or snow under it, or a warm glow where it is sunny.
const MAX_ZONES = 3;
const CLOUD_Y = 6.4; // above the pins, so the cloud is not hidden behind them

export const createZones = (THREE, { root, track, low, haloTex }) => {
    const dummy = new THREE.Object3D();
    const perZone = low ? 80 : 170;
    const pos = new Float32Array(MAX_ZONES * perZone * 6);
    const rainGeo = track(new THREE.BufferGeometry());
    rainGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage));
    const rain = new THREE.LineSegments(rainGeo, track(new THREE.LineBasicMaterial({ color: 0xe6f1ff, transparent: true, opacity: 0.7, depthWrite: false })));
    const drops = Array.from({ length: MAX_ZONES * perZone }, () => ({ a: Math.random() * 6.283, d: Math.sqrt(Math.random()), y: Math.random(), v: 0.85 + Math.random() * 0.3 }));

    const glowMat = track(new THREE.MeshBasicMaterial({ map: haloTex, color: 0xffd873, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false }));
    const glows = new THREE.InstancedMesh(track(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), glowMat, MAX_ZONES);

    rain.renderOrder = 7;
    glows.renderOrder = 3;
    [rain, glows].forEach((m) => { m.frustumCulled = false; m.visible = false; root.add(m); });

    let zones = [];
    return {
        set(regions) {
            zones = regions.slice(0, MAX_ZONES);
            glows.visible = zones.length > 0;
            rain.visible = zones.some((z) => z.weather.rain > 0);
        },
        /** Clouds go to the island's shared `soft` clouds, their shadows to the `shades` list. */
        update(t, dt, camera, reduced, soft, shades) {
            if (!zones.length) return;
            const k = reduced ? 0.3 : 1;
            for (let i = 0; i < MAX_ZONES; i += 1) {
                const z = zones[i];
                const w = z ? z.weather : null;
                const cover = w ? Math.min(1, w.cover ?? 0) : 0;
                const size = w && cover > 0.12 ? 0.6 + cover * 0.6 : 0;
                const drift = Math.sin(t * 0.22 * k + i * 2) * 0.45;
                if (size) {
                    const heavy = Math.min(1, (w.dark || 0) * 1.7);
                    const x = z.x + drift;
                    soft.add(x, CLOUD_Y, z.z, { size: size * 1.55, flat: 0.78, yaw: 0.2 - i * 0.2, shape: 0, seed: i * 2.3, opacity: 0.82, rain: heavy, cover });
                    soft.add(x + size * 1.1, CLOUD_Y + 0.35, z.z - 0.7, { size: size, flat: 0.72, yaw: -0.25, shape: 1, seed: 4 + i, opacity: 0.7, rain: heavy, cover });
                    shades.push({ x: x + 0.3, y: CLOUD_Y, z: z.z, rx: size * 2.2, rz: size * 1.4, k: 1, seed: i });
                }
                const sunny = w && cover < 0.4 ? 1 - cover : 0;
                dummy.position.set(z ? z.x : 0, 0.15, z ? z.z : 0);
                const g = sunny ? z.r * 2.6 * (1 + Math.sin(t * 1.1 + i) * 0.04) : 0.0001;
                dummy.scale.set(g, 1, g);
                dummy.updateMatrix();
                glows.setMatrixAt(i, dummy.matrix);

                const wet = w ? Math.round(perZone * Math.min(1, w.rain || 0)) : 0;
                const snow = w && w.snow;
                const speed = snow ? 0.2 : 1.6;
                const len = snow ? 0.05 : 0.42;
                for (let n = 0; n < perZone; n += 1) {
                    const o = (i * perZone + n) * 6;
                    if (n >= wet) { pos.fill(0, o, o + 6); continue; }
                    const d = drops[i * perZone + n];
                    d.y -= speed * d.v * dt;
                    if (d.y < 0) d.y += 1;
                    const x = z.x + drift + Math.cos(d.a) * d.d * 1.5;
                    const zz = z.z + Math.sin(d.a) * d.d * 1.0;
                    const y = d.y * (CLOUD_Y - 0.2);
                    pos[o] = x; pos[o + 1] = y; pos[o + 2] = zz;
                    pos[o + 3] = x - len * 0.12; pos[o + 4] = y + len; pos[o + 5] = zz;
                }
            }
            glows.instanceMatrix.needsUpdate = true;
            rainGeo.getAttribute('position').needsUpdate = true;
        },
    };
};
