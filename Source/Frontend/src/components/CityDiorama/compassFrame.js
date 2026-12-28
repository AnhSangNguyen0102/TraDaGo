// The brass compass the island rests on. It is the same for every trip: only its heading
// changes, so the letters always point to the real directions of the map.
import { CLIFF_BOTTOM } from './islandGeometry';

const INNER = 0.88;
const OUTER = 1.17;
export const FRAME_RADIUS = 1.2; // outer edge, in island radii

const LETTERS = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };

/** Dial as a strip: x = 360° − bearing (left to right for a viewer outside), y = inner → outer. */
const dialTexture = (THREE, low, anisotropy) => {
    const W = low ? 2048 : 4096;
    const H = W / 20;
    const cv = document.createElement('canvas');
    cv.width = W;
    cv.height = H;
    const g = cv.getContext('2d');
    const base = g.createLinearGradient(0, 0, 0, H);
    [[0, '#7a5a2c'], [0.22, '#b48a48'], [0.5, '#d2aa62'], [0.86, '#c39a53'], [1, '#e6c583']].forEach(([o, c]) => base.addColorStop(o, c));
    g.fillStyle = base;
    g.fillRect(0, 0, W, H);
    // patina: soft light and dark smudges
    for (let i = 0; i < 420; i += 1) {
        const x = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const y = (Math.sin(i * 78.233) * 12543.123) % 1;
        g.fillStyle = i % 2 ? 'rgba(92, 62, 24, 0.07)' : 'rgba(255, 232, 170, 0.08)';
        g.beginPath();
        g.ellipse(Math.abs(x) * W, Math.abs(y) * H, H * (0.2 + (i % 7) * 0.06), H * 0.09, 0, 0, Math.PI * 2);
        g.fill();
    }
    const ink = '#4a3213';
    const px = W / 360;
    const put = (bearing, draw) => {
        const x = ((360 - bearing) % 360) * px;
        // drawn twice so marks on the seam are not cut
        [x, x - W, x + W].forEach((cx) => { if (cx > -W * 0.05 && cx < W * 1.05) { g.save(); g.translate(cx, 0); draw(); g.restore(); } });
    };
    g.strokeStyle = ink;
    g.lineWidth = Math.max(1, H * 0.014);
    [0.4, 0.93].forEach((y) => { g.beginPath(); g.moveTo(0, H * y); g.lineTo(W, H * y); g.stroke(); });
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    for (let b = 0; b < 360; b += 2) {
        const major = b % 10 === 0;
        put(b, () => {
            g.fillStyle = ink;
            const h = major ? 0.17 : 0.09;
            g.fillRect(-px * (major ? 0.16 : 0.08), H * (0.93 - h), px * (major ? 0.32 : 0.16), H * h);
        });
    }
    for (let b = 0; b < 360; b += 15) {
        put(b, () => {
            const letter = LETTERS[b];
            g.fillStyle = ink;
            if (letter) {
                const big = letter.length === 1;
                g.font = `700 ${Math.round(H * (big ? 0.42 : 0.3))}px Georgia, 'Times New Roman', serif`;
                g.shadowColor = 'rgba(255, 236, 184, 0.9)';
                g.shadowOffsetY = H * 0.012;
                g.fillText(letter, 0, H * 0.56);
                g.shadowColor = 'transparent';
                // pointer of the compass rose, reaching out from under the island
                g.beginPath();
                g.moveTo(-px * (big ? 3.4 : 2), H * 0.02);
                g.lineTo(px * (big ? 3.4 : 2), H * 0.02);
                g.lineTo(0, H * (big ? 0.36 : 0.3));
                g.closePath();
                g.fillStyle = big ? '#5b3d17' : '#8a6530';
                g.fill();
            } else {
                g.font = `600 ${Math.round(H * 0.18)}px Georgia, 'Times New Roman', serif`;
                g.fillText(String(b), 0, H * 0.6);
            }
        });
    }
    // the island shades the inner edge
    const shade = g.createLinearGradient(0, 0, 0, H * 0.4);
    shade.addColorStop(0, 'rgba(40, 24, 6, 0.55)');
    shade.addColorStop(1, 'rgba(40, 24, 6, 0)');
    g.fillStyle = shade;
    g.fillRect(0, 0, W, H * 0.4);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.anisotropy = anisotropy;
    return tex;
};

const gearGeometry = (THREE, radius, teeth) => {
    const shape = new THREE.Shape();
    const step = (Math.PI * 2) / teeth;
    for (let i = 0; i < teeth; i += 1) {
        const a = i * step;
        [[0, 0.86], [0.16, 1], [0.42, 1], [0.58, 0.86]].forEach(([f, r], k) => {
            const x = Math.cos(a + f * step) * r * radius;
            const y = Math.sin(a + f * step) * r * radius;
            if (i === 0 && k === 0) shape.moveTo(x, y); else shape.lineTo(x, y);
        });
    }
    shape.closePath();
    for (let i = 0; i < 5; i += 1) {
        const a = (i / 5) * Math.PI * 2;
        const hole = new THREE.Path();
        hole.absarc(Math.cos(a) * radius * 0.48, Math.sin(a) * radius * 0.48, radius * 0.18, 0, Math.PI * 2, true);
        shape.holes.push(hole);
    }
    return new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 1, curveSegments: 8 }).rotateX(-Math.PI / 2);
};

export const createCompassFrame = (THREE, { R, low = false, anisotropy = 1 }) => {
    const group = new THREE.Group();
    group.position.y = CLIFF_BOTTOM;
    const trash = [];
    const track = (x) => { trash.push(x); return x; };

    // dial
    const n = low ? 90 : 180;
    const pos = [];
    const uv = [];
    const at = (i, outer) => {
        const theta = (i / n) * Math.PI * 2; // 0 = +x
        const r = R * (outer ? OUTER : INNER);
        // bearing = 90° + theta while the frame is unturned; u runs against it
        return { p: [Math.cos(theta) * r, 0, Math.sin(theta) * r], t: [0.75 - i / n, outer ? 0 : 1] };
    };
    for (let i = 0; i < n; i += 1) {
        [at(i, false), at(i + 1, true), at(i, true), at(i, false), at(i + 1, false), at(i + 1, true)]
            .forEach((v) => { pos.push(...v.p); uv.push(...v.t); });
    }
    const dialGeo = track(new THREE.BufferGeometry());
    dialGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    dialGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    dialGeo.computeVertexNormals();
    const map = track(dialTexture(THREE, low, anisotropy));
    const dial = new THREE.Mesh(dialGeo, track(new THREE.MeshLambertMaterial({ map })));
    dial.receiveShadow = !low;

    // raised lip, side wall and underside
    const brass = track(new THREE.MeshPhongMaterial({ color: 0xc09552, specular: 0xffe2a0, shininess: 34 }));
    const profile = [[OUTER - 0.004, -0.02], [OUTER, 0.07], [OUTER + 0.012, 0.1], [OUTER + 0.024, 0.07], [OUTER + 0.028, -0.06], [OUTER + 0.022, -0.12],
        [OUTER + 0.022, -0.4], [OUTER + 0.03, -0.46], [OUTER + 0.016, -0.56], [INNER, -0.6]]
        .map(([r, y]) => new THREE.Vector2(r * R, y));
    const body = new THREE.Mesh(track(new THREE.LatheGeometry(profile.reverse(), low ? 72 : 128)), brass);

    // clockwork peeking out from under the cliff
    const gearMat = track(new THREE.MeshPhongMaterial({ color: 0xa8792f, specular: 0xffdf9a, shininess: 26 }));
    const gears = [[157, 0.985, 1.0, 14, 1], [146.3, 1.0, 0.8, 11, -14 / 11], [21, 0.99, 0.95, 13, 1]].map(([bearing, r, size, teeth, ratio]) => {
        const theta = ((bearing - 90) * Math.PI) / 180;
        const mesh = new THREE.Mesh(track(gearGeometry(THREE, size, teeth)), gearMat);
        mesh.position.set(Math.cos(theta) * R * r, 0.03, Math.sin(theta) * R * r);
        mesh.receiveShadow = !low;
        group.add(mesh);
        return { mesh, ratio };
    });
    group.add(dial, body);

    return {
        group,
        setHeading(degrees) { group.rotation.y = ((degrees || 0) * Math.PI) / 180; },
        update(t, reduced) {
            if (reduced) return;
            gears.forEach((g) => { g.mesh.rotation.y = t * 0.12 * g.ratio; });
        },
        dispose() { trash.forEach((x) => x.dispose()); },
    };
};
