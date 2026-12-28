// Tier-1 models: low-poly versions of Vietnam's best known places, matched by name.
// Every other place uses a tier-2 model of its category (buildHero in dioramaBuilder.js).
//
// A model is drawn at the origin on a footprint of about 1.5 × 1.3 units, facing +z,
// and returns its height. `d` offers the drawing helpers created by makeDrawer().
import { normalizeText } from './cityScenes';

const RED = 0xd6402f;
const TILE = 0xa94c34;
const STONE = 0xe6dcc6;
const CREAM = 0xfbeecb;
const GOLD = 0xf0bf48;
const GREEN = 0x6aa543;
const WATER = 0x5bbccb;

/** Drawing helpers over a batch: everything stands on `y` and is centred on x, z. */
export const makeDrawer = (P, b) => {
    const add = (proto) => (x, y, z, w, h, d, color, ry = 0) => b.add(proto, [x, y, z], [w, h, d], ry ? [0, ry, 0] : null, color);
    const d = {
        box: add(P.box), hip: add(P.hip), gable: add(P.gable), cyl: add(P.cyl12), cone: add(P.cone), dome: add(P.dome), blob: add(P.blob1),
        /** free rotation, centred box */
        bar: (x, y, z, w, h, depth, color, rot) => b.add(P.boxC, [x, y, z], [w, h, depth], rot, color),
        columns: (xs, y, z, h, color, size = 0.06) => xs.forEach((x) => b.add(P.box, [x, y, z], [size, h, size], null, color)),
        tree: (x, z, s = 1, color = GREEN) => {
            b.add(P.cyl6, [x, 0, z], [0.07 * s, 0.24 * s, 0.07 * s], null, 0x8b5a3c);
            b.add(P.blob, [x, 0.4 * s, z], [0.42 * s, 0.4 * s, 0.42 * s], [0.4, 0.8, 0], color);
        },
        /** curved Vietnamese roof: tiles, ridge and upturned corners */
        roof: (x, y, z, w, h, depth, color = TILE) => {
            b.add(P.hip, [x, y, z], [w, h, depth], null, color);
            [[-1, 1], [1, 1], [-1, -1], [1, -1]].forEach(([sx, sz]) => b.add(P.cone, [x + sx * w * 0.47, y, z + sz * depth * 0.47],
                [0.07, 0.16, 0.07], [sz * 0.6, 0, -sx * 0.6], color));
        },
    };
    return d;
};

const pagodaTower = (d, levels, wall, roof) => {
    d.box(0, 0, 0, 1.1, 0.12, 1.1, STONE);
    let y = 0.12;
    let s = 0.74;
    for (let i = 0; i < levels; i += 1) {
        const h = 0.24 - i * 0.012;
        d.box(0, y, 0, s * 0.7, h, s * 0.7, wall);
        d.box(0, y + 0.03, s * 0.35 + 0.004, s * 0.2, h * 0.65, 0.02, 0x6b3a22);
        d.hip(0, y + h - 0.01, 0, s * 1.05, 0.13, s * 1.05, roof);
        y += h + 0.07;
        s *= 0.88;
    }
    d.cone(0, y - 0.03, 0, 0.07, 0.3, 0.07, GOLD);
    return y + 0.25;
};

const church = (d, wall, trim, spire) => {
    d.box(0, 0, 0, 1.0, 0.06, 1.3, STONE);
    d.box(0, 0.06, -0.12, 0.62, 0.62, 0.95, wall);
    d.gable(0, 0.68, -0.12, 0.7, 0.32, 0.98, 0x9b5a40);
    [-0.27, 0.27].forEach((x) => {
        d.box(x, 0.06, 0.42, 0.28, 1.16, 0.28, wall);
        d.box(x, 0.75, 0.565, 0.1, 0.24, 0.02, trim);
        d.box(x, 1.22, 0.42, 0.32, 0.05, 0.32, trim);
        if (spire) d.hip(x, 1.27, 0.42, 0.26, 0.5, 0.26, 0x7d8a90);
        else [-0.11, 0.11].forEach((o) => d.cone(x + o, 1.27, 0.5, 0.07, 0.14, 0.07, trim));
    });
    d.box(0, 0.06, 0.4, 0.3, 0.82, 0.22, wall);
    d.cyl(0, 0.52, 0.505, 0.2, 0.02, 0.2, trim);
    d.box(0, 0.06, 0.52, 0.14, 0.28, 0.02, 0x5a3a2a);
    d.box(0, 0.95, 0.42, 0.03, 0.22, 0.03, GOLD);
    d.box(0, 1.06, 0.42, 0.13, 0.03, 0.03, GOLD);
    return spire ? 1.75 : 1.4;
};

export const LANDMARK_MODELS = {
    mausoleum: (d) => {
        const grey = 0xb9b4ab;
        const dark = 0x8d877d;
        d.box(0, 0, 0, 1.6, 0.1, 1.2, STONE);
        d.box(0, 0.1, 0, 1.3, 0.12, 0.95, grey);
        d.box(0, 0.22, 0, 1.1, 0.12, 0.8, 0xc9c4ba);
        d.box(0, 0.34, 0, 0.6, 0.4, 0.46, dark);
        d.columns([-0.4, -0.2, 0, 0.2, 0.4], 0.34, 0.3, 0.42, 0xd8d3c8, 0.08);
        d.columns([-0.4, -0.2, 0, 0.2, 0.4], 0.34, -0.3, 0.42, 0xd8d3c8, 0.08);
        d.box(0, 0.76, 0, 1.06, 0.1, 0.8, grey);
        d.box(0, 0.86, 0, 0.86, 0.09, 0.64, 0xc9c4ba);
        d.box(0, 0.62, 0.36, 0.5, 0.07, 0.03, 0x7a2f2a);
        d.box(0, 0.1, 0.62, 0.36, 0.06, 0.2, 0xb5483a);
        return 1.0;
    },
    flagSquare: (d) => {
        d.box(0, 0, 0, 1.7, 0.05, 1.4, 0xe9ddc0);
        for (let i = -1; i <= 1; i += 1) for (let k = -1; k <= 1; k += 1) d.box(i * 0.54, 0.05, k * 0.44, 0.44, 0.04, 0.34, 0x8fc257);
        d.box(0, 0.05, 0, 0.3, 0.12, 0.3, STONE);
        d.cyl(0, 0.17, 0, 0.05, 1.35, 0.05, 0xf4f1ea);
        d.box(0.26, 1.2, 0, 0.48, 0.3, 0.02, 0xda251d);
        d.box(0.26, 1.3, 0.014, 0.1, 0.1, 0.01, 0xffdf3a);
        d.box(0.26, 1.3, -0.014, 0.1, 0.1, 0.01, 0xffdf3a);
        return 1.55;
    },
    onePillar: (d) => {
        d.cyl(0, 0, 0, 1.5, 0.05, 1.3, STONE);
        d.cyl(0, 0.05, 0, 1.2, 0.02, 1.0, WATER);
        [[-0.4, 0.2], [0.35, 0.3], [0.42, -0.2], [-0.3, -0.3]].forEach(([x, z]) => d.cyl(x, 0.07, z, 0.16, 0.02, 0.16, 0x4f9a45));
        d.cyl(0, 0.05, 0, 0.2, 0.5, 0.2, 0xcfc3a8);
        [0.7, -0.7].forEach((r) => { d.bar(r * 0.32, 0.46, 0, 0.05, 0.34, 0.05, 0x7b4a28, [0, 0, r]); d.bar(0, 0.46, r * 0.32, 0.05, 0.34, 0.05, 0x7b4a28, [-r, 0, 0]); });
        d.box(0, 0.56, 0, 0.72, 0.06, 0.72, 0x8a5530);
        d.box(0, 0.62, 0, 0.5, 0.26, 0.5, CREAM);
        d.columns([-0.28, 0.28], 0.62, 0.28, 0.26, RED, 0.05);
        d.columns([-0.28, 0.28], 0.62, -0.28, 0.26, RED, 0.05);
        d.roof(0, 0.87, 0, 0.98, 0.32, 0.98);
        d.box(0, 0.04, 0.55, 0.2, 0.1, 0.3, STONE);
        d.bar(0, 0.33, 0.46, 0.18, 0.04, 0.6, 0xc9b48c, [0.95, 0, 0]);
        return 1.25;
    },
    /** stops the scenery already shows (Hồ Hoàn Kiếm, cầu Long Biên): a small viewing deck */
    deck: (d) => {
        d.cyl(0, 0, 0, 1.1, 0.08, 1.1, 0xc79a5e);
        [-0.35, 0.35].forEach((x) => { d.box(x, 0.08, -0.3, 0.05, 0.32, 0.05, 0x8a5a34); d.box(x, 0.08, 0.3, 0.05, 0.32, 0.05, 0x8a5a34); });
        d.hip(0, 0.4, 0, 0.95, 0.28, 0.85, 0xd9683f);
        return 0.75;
    },
    turtleTower: (d) => {
        d.blob(0, 0.02, 0, 1.5, 0.34, 1.2, 0x8fc257);
        let y = 0.14;
        [[0.66, 0.4, 0.5], [0.48, 0.32, 0.36], [0.32, 0.26, 0.26]].forEach(([w, h, z]) => {
            d.box(0, y, 0, w, h, z, 0xece2ca);
            d.box(0, y + h - 0.04, 0, w + 0.06, 0.05, z + 0.06, 0xcfc2a4);
            [-0.24, 0, 0.24].forEach((o) => d.box(o * w, y + 0.05, z / 2 + 0.004, w * 0.16, h * 0.55, 0.02, 0x7d6b52));
            y += h;
        });
        d.hip(0, y, 0, 0.4, 0.2, 0.34, TILE);
        d.tree(-0.52, 0.2, 0.7);
        return y + 0.25;
    },
    trussBridge: (d) => {
        d.box(0, 0, 0, 1.7, 0.03, 0.9, WATER);
        d.box(0, 0.3, 0, 1.9, 0.06, 0.4, 0x8b8378);
        const rust = 0x9a6a4a;
        [-0.2, 0.2].forEach((z) => {
            [-0.6, 0, 0.6].forEach((x) => [-1, 1].forEach((s) => d.bar(x + s * 0.15, 0.55, z, 0.045, 0.48, 0.04, rust, [0, 0, s * 0.62])));
            d.bar(0, 0.76, z, 1.3, 0.05, 0.05, rust);
        });
        [-0.6, 0.6].forEach((x) => d.box(x, 0, 0, 0.16, 0.3, 0.5, STONE));
        return 0.95;
    },
    khueVanCac: (d) => {
        d.box(0, 0, 0, 1.4, 0.08, 1.2, STONE);
        [[-0.26, -0.22], [0.26, -0.22], [-0.26, 0.22], [0.26, 0.22]].forEach(([x, z]) => d.box(x, 0.08, z, 0.14, 0.5, 0.14, 0xc9b999));
        d.box(0, 0.56, 0, 0.8, 0.07, 0.7, RED);
        d.box(0, 0.63, 0, 0.6, 0.34, 0.5, 0xe25238);
        d.cyl(0, 0.7, 0.24, 0.24, 0.2, 0.04, GOLD);
        d.roof(0, 0.95, 0, 0.98, 0.22, 0.86);
        d.box(0, 1.1, 0, 0.42, 0.1, 0.34, 0xe25238);
        d.roof(0, 1.18, 0, 0.66, 0.24, 0.56);
        [-0.62, 0.62].forEach((x) => { d.box(x, 0.08, 0, 0.22, 0.3, 0.9, 0xc2694a); d.hip(x, 0.38, 0, 0.32, 0.1, 1.0, TILE); });
        return 1.45;
    },
    citadel: (d) => {
        d.box(0, 0, 0, 1.6, 0.06, 1.1, STONE);
        d.box(0, 0.06, -0.05, 1.45, 0.42, 0.62, 0xb98a5c);
        [-0.45, 0, 0.45].forEach((x, i) => d.box(x, 0.06, 0.265, i === 1 ? 0.24 : 0.18, 0.3, 0.02, 0x4f3220));
        [-0.62, 0.62].forEach((x) => { d.box(x, 0.06, 0.2, 0.3, 0.42, 0.7, 0xb98a5c); d.columns([x - 0.09, x + 0.09], 0.48, 0.42, 0.22, RED, 0.04); d.roof(x, 0.68, 0.3, 0.42, 0.16, 0.5, 0xd9a441); });
        d.columns([-0.45, -0.27, -0.09, 0.09, 0.27, 0.45], 0.48, 0.14, 0.28, RED, 0.045);
        d.box(0, 0.48, -0.1, 0.92, 0.28, 0.36, CREAM);
        d.roof(0, 0.75, -0.04, 1.16, 0.2, 0.66, 0xd9a441);
        d.box(0, 0.9, -0.06, 0.56, 0.14, 0.26, CREAM);
        d.roof(0, 1.03, -0.06, 0.8, 0.2, 0.46, 0xd9a441);
        return 1.3;
    },
    cathedralGrey: (d) => church(d, 0xa7a59c, 0x6d6b64, false),
    cathedralRed: (d) => church(d, 0xc4674a, 0xf2dfc4, true),
    opera: (d) => {
        const wall = 0xf5dc94;
        d.box(0, 0, 0, 1.6, 0.08, 1.2, STONE);
        d.box(0, 0.08, 0.5, 0.8, 0.06, 0.3, 0xd8cdb4);
        d.box(0, 0.08, -0.05, 1.3, 0.56, 0.8, wall);
        d.columns([-0.45, -0.27, -0.09, 0.09, 0.27, 0.45], 0.14, 0.42, 0.48, 0xffffff, 0.07);
        d.box(0, 0.62, 0.36, 1.1, 0.08, 0.24, 0xffffff);
        d.box(0, 0.64, -0.05, 1.36, 0.06, 0.86, 0xffffff);
        d.dome(0, 0.7, -0.05, 0.62, 0.42, 0.62, 0x6f8a92);
        [-0.52, 0.52].forEach((x) => { d.box(x, 0.7, 0.18, 0.24, 0.16, 0.24, wall); d.dome(x, 0.86, 0.18, 0.28, 0.24, 0.28, 0x6f8a92); });
        d.cone(0, 1.1, -0.05, 0.07, 0.2, 0.07, GOLD);
        return 1.3;
    },
    palace: (d) => {
        d.box(0, 0, 0, 1.7, 0.05, 1.3, 0x8fc257);
        d.cyl(0, 0.05, 0.42, 0.5, 0.05, 0.34, WATER);
        d.box(0, 0.05, -0.2, 1.4, 0.5, 0.5, 0xf7f3e8);
        for (let i = -4; i <= 4; i += 1) d.box(i * 0.15, 0.14, 0.055, 0.06, 0.34, 0.03, 0xd9d2bf);
        d.box(0, 0.55, -0.2, 1.46, 0.06, 0.56, 0xffffff);
        d.box(0, 0.61, -0.2, 0.6, 0.2, 0.4, 0xf7f3e8);
        d.box(0, 0.81, -0.2, 0.66, 0.05, 0.46, 0xffffff);
        d.box(0, 0.86, -0.2, 0.02, 0.4, 0.02, 0xdddddd);
        d.box(0.12, 1.12, -0.2, 0.22, 0.14, 0.015, 0xda251d);
        return 1.3;
    },
    marketHall: (d) => {
        d.box(0, 0, 0, 1.6, 0.06, 1.1, STONE);
        d.box(0, 0.06, 0, 1.45, 0.34, 0.85, 0xf6dfa4);
        d.gable(0, 0.4, 0, 0.9, 0.26, 1.5, TILE, Math.PI / 2);
        d.box(0, 0.06, 0.4, 0.42, 0.9, 0.3, 0xf9e8bd);
        d.box(0, 0.06, 0.56, 0.2, 0.3, 0.02, 0x6b4527);
        d.cyl(0, 0.62, 0.545, 0.22, 0.02, 0.22, 0xffffff);
        d.box(0, 0.62, 0.555, 0.2, 0.2, 0.02, 0xffffff);
        d.box(0.01, 0.7, 0.57, 0.02, 0.09, 0.01, 0x3a2a1a);
        d.box(0.04, 0.7, 0.57, 0.07, 0.02, 0.01, 0x3a2a1a);
        d.hip(0, 0.96, 0.4, 0.56, 0.24, 0.42, TILE);
        [-0.5, 0.5].forEach((x, i) => { d.box(x, 0.06, 0.56, 0.34, 0.16, 0.16, i ? 0xf08a3c : 0x6fb04a); d.bar(x, 0.42, 0.56, 0.46, 0.03, 0.3, i ? 0x2f9fc4 : 0xe2513b, [0.35, 0, 0]); });
        return 1.25;
    },
    dragonBridge: (d) => {
        const gold = 0xf5b92e;
        d.box(0, 0, 0, 1.8, 0.03, 0.9, WATER);
        d.box(0, 0.26, 0, 1.9, 0.06, 0.44, 0xd8d8d4);
        [-0.55, 0.05, 0.6].forEach((x) => d.box(x, 0, 0, 0.12, 0.26, 0.4, STONE));
        let prev = null;
        for (let i = 0; i <= 18; i += 1) {
            const t = i / 18;
            const x = -0.92 + t * 1.84;
            const y = 0.36 + Math.abs(Math.sin(t * Math.PI * 2.5)) * 0.42;
            if (prev) d.bar((x + prev[0]) / 2, (y + prev[1]) / 2, 0, Math.hypot(x - prev[0], y - prev[1]) * 1.15, 0.11, 0.12, gold, [0, 0, Math.atan2(y - prev[1], x - prev[0])]);
            if (i % 2) d.cone(x, y + 0.04, 0, 0.09, 0.12, 0.05, 0xe2762a);
            prev = [x, y];
        }
        d.box(0.98, 0.72, 0, 0.26, 0.18, 0.2, gold);
        d.box(1.12, 0.72, 0, 0.16, 0.09, 0.15, 0xe2762a);
        [-0.06, 0.06].forEach((z) => d.cone(0.92, 0.88, z, 0.05, 0.2, 0.05, 0xe2762a));
        return 1.1;
    },
    goldenBridge: (d) => {
        d.blob(0, -0.12, 0, 1.8, 0.7, 1.3, 0x5c9a40);
        d.tree(-0.6, 0.4, 0.8);
        d.tree(0.62, 0.42, 0.7);
        const N = 9;
        for (let i = 0; i < N; i += 1) {
            const a = -0.62 + (i / (N - 1)) * 1.24;
            d.bar(Math.sin(a) * 1.35, 0.92, 1.0 - Math.cos(a) * 1.15, 0.24, 0.05, 0.2, GOLD, [0, -a * 0.85, 0]);
            d.bar(Math.sin(a) * 1.3, 1.0, 1.1 - Math.cos(a) * 1.15, 0.24, 0.03, 0.02, 0xffdf85, [0, -a * 0.85, 0]);
        }
        const stone = 0xa9a698;
        [-0.42, 0.42].forEach((x) => {
            d.bar(x, 0.45, 0.08, 0.24, 0.8, 0.2, stone, [0.15, 0, x > 0 ? 0.2 : -0.2]);
            [-0.12, -0.04, 0.04, 0.12].forEach((o, k) => d.bar(x + o * 1.3, 0.94, 0.12, 0.06, 0.28 + (k % 3 ? 0.06 : 0), 0.07, 0xb9b6a8, [0.35, 0, -o]));
        });
        return 1.3;
    },
    chamTower: (d) => {
        const brick = 0xb9623c;
        const dark = 0x93482a;
        d.box(0, 0, 0, 1.5, 0.1, 1.2, 0xcaa878);
        const tower = (x, z, s) => {
            let y = 0.1;
            [[0.56, 0.6], [0.44, 0.26], [0.32, 0.22], [0.2, 0.18]].forEach(([w, h], i) => {
                d.box(x, y, z, w * s, h * s, w * s, i % 2 ? 0xc46f46 : brick);
                d.box(x, y + h * s - 0.03, z, w * s + 0.05, 0.05, w * s + 0.05, dark);
                y += h * s;
            });
            d.cone(x, y, z, 0.12 * s, 0.2 * s, 0.12 * s, dark);
            d.box(x, 0.1, z + 0.3 * s, 0.24 * s, 0.4 * s, 0.1 * s, dark);
            return y + 0.2 * s;
        };
        const h = tower(0.1, -0.05, 1);
        tower(-0.52, 0.2, 0.62);
        return h;
    },
    coveredBridge: (d) => {
        d.box(0, 0, 0, 1.8, 0.03, 1.0, WATER);
        [-0.5, 0, 0.5].forEach((x) => d.box(x, 0, 0, 0.14, 0.24, 0.5, STONE));
        d.box(0, 0.22, 0, 1.6, 0.07, 0.52, 0x8a4a34);
        d.columns([-0.7, -0.42, -0.14, 0.14, 0.42, 0.7], 0.29, 0.22, 0.3, 0x7d3a28, 0.05);
        d.box(0, 0.29, -0.06, 1.4, 0.28, 0.34, 0xc2705a);
        d.gable(0, 0.58, 0, 0.72, 0.24, 1.7, 0x9aa28f, Math.PI / 2);
        d.box(0, 0.6, -0.22, 0.44, 0.24, 0.24, 0xc2705a);
        d.roof(0, 0.82, -0.18, 0.66, 0.2, 0.5, 0x9aa28f);
        [-0.86, 0.86].forEach((x) => d.box(x, 0, 0, 0.24, 0.24, 0.6, 0xd8c39a));
        return 1.1;
    },
    octagonTower: (d) => {
        const h = pagodaTower(d, 7, 0xe2a07c, 0x9c5a44);
        d.tree(-0.6, 0.4, 0.8, 0x4d8f4d);
        d.tree(0.6, -0.3, 0.7, 0x4d8f4d);
        return h;
    },
    redTower: (d) => {
        const h = pagodaTower(d, 6, 0xc9553a, 0x8a3524);
        d.tree(-0.6, 0.35, 0.8);
        return h;
    },
    skyscraper: (d) => {
        const glass = 0x6fa8c9;
        d.box(0, 0, 0, 1.2, 0.18, 1.0, 0xe2e6e8);
        [[0.62, 0.9], [0.5, 0.7], [0.36, 0.6], [0.22, 0.4]].reduce((y, [w, h], i) => {
            d.box(0, y, 0, w, h, w * 0.85, i % 2 ? 0x86bbd8 : glass);
            for (let k = 0.12; k < h; k += 0.16) d.box(0, y + k, 0, w + 0.015, 0.03, w * 0.85 + 0.015, 0xd9eaf3);
            return y + h;
        }, 0.18);
        d.box(0, 2.78, 0, 0.03, 0.35, 0.03, 0xf4f6f7);
        [[-0.45, 0.3], [0.45, -0.25], [0.42, 0.32]].forEach(([x, z], i) => d.box(x, 0, z, 0.24, 0.7 + i * 0.15, 0.24, 0xa8c6d6));
        return 3.0;
    },
    station: (d) => {
        d.box(0, 0, 0, 1.7, 0.06, 1.1, STONE);
        d.box(0, 0.06, -0.08, 1.35, 0.32, 0.5, 0xf4cf6e);
        [-0.42, 0, 0.42].forEach((x, i) => { const h = i === 1 ? 0.62 : 0.5; d.gable(x, 0.38, -0.05, 0.42, h, 0.62, 0xc65a3a); d.box(x, 0.36, 0.262, 0.14, h * 0.45, 0.02, [0x6fb0c4, 0xe9b53c, 0x7db64a][i]); });
        d.box(0, 0.09, 0.42, 1.6, 0.03, 0.05, 0x7a6a58);
        d.box(0, 0.09, 0.56, 1.6, 0.03, 0.05, 0x7a6a58);
        d.box(-0.35, 0.12, 0.49, 0.5, 0.2, 0.2, 0x3f6e52);
        d.box(-0.14, 0.32, 0.49, 0.1, 0.12, 0.1, 0x2c2c2c);
        d.box(0.25, 0.12, 0.49, 0.42, 0.2, 0.2, 0xb5483a);
        return 1.05;
    },
    karst: (d) => {
        d.blob(0, 0, 0, 1.6, 0.24, 1.3, 0x5c9a40);
        [[-0.32, 0, 0.6, 1.3], [0.28, -0.12, 0.7, 1.7], [0.12, 0.34, 0.46, 0.9]].forEach(([x, z, w, h]) => {
            d.cyl(x, 0, z, w * 0.8, h * 0.62, w * 0.7, 0xa8a08f);
            d.blob(x, h * 0.56, z, w, h * 0.5, w * 0.9, 0x6aa543);
            d.blob(x + 0.05, h * 0.3, z + w * 0.3, w * 0.4, h * 0.3, w * 0.3, 0x928b7c);
        });
        return 1.35;
    },
    beach: (d) => {
        d.cyl(0, 0, 0, 1.6, 0.05, 1.3, 0xf7e3ac);
        d.box(0, 0.03, -0.45, 1.3, 0.04, 0.35, 0x55c3d3);
        d.box(0, 0.035, -0.26, 1.3, 0.04, 0.05, 0xffffff);
        [[-0.35, 0.15, 0xe2513b], [0.25, 0.3, 0x2f9fc4]].forEach(([x, z, c]) => {
            d.cyl(x, 0.05, z, 0.03, 0.5, 0.03, 0xf4efe2);
            d.cone(x, 0.48, z, 0.56, 0.18, 0.56, c);
            d.bar(x + 0.12, 0.12, z + 0.12, 0.16, 0.03, 0.36, 0xffffff, [0.2, 0, 0]);
        });
        for (let i = 0; i < 4; i += 1) d.cyl(0.6 - i * 0.03, 0.05 + i * 0.2, 0, 0.07, 0.22, 0.07, 0xa87f52);
        for (let i = 0; i < 6; i += 1) { const a = (i / 6) * Math.PI * 2; d.bar(0.5 + Math.cos(a) * 0.2, 0.86, Math.sin(a) * 0.2, 0.42, 0.025, 0.11, 0x4f9a45, [0, -a, -0.35]); }
        return 1.0;
    },
    lighthouse: (d) => {
        d.blob(0, 0, 0, 1.3, 0.5, 1.1, 0x8f8a7c);
        [0, 1, 2, 3].forEach((i) => d.cyl(0, 0.2 + i * 0.28, 0, 0.42 - i * 0.05, 0.28, 0.42 - i * 0.05, i % 2 ? 0xd6402f : 0xffffff));
        d.cyl(0, 1.32, 0, 0.4, 0.05, 0.4, 0x5b5b5b);
        d.cyl(0, 1.37, 0, 0.2, 0.2, 0.2, 0xffe58a);
        d.cone(0, 1.57, 0, 0.34, 0.2, 0.34, 0xd6402f);
        d.box(0.45, 0.1, 0.25, 0.3, 0.22, 0.26, 0xffffff);
        d.hip(0.45, 0.32, 0.25, 0.38, 0.16, 0.34, 0xd6402f);
        return 1.75;
    },
    waterfall: (d) => {
        d.cyl(0, 0, 0.25, 1.3, 0.05, 0.8, WATER);
        d.blob(-0.42, 0.2, -0.2, 0.8, 1.5, 0.7, 0x8b8577);
        d.blob(0.44, 0.15, -0.2, 0.8, 1.3, 0.7, 0x9a9384);
        d.box(0, 0, -0.26, 0.6, 0.95, 0.3, 0x7f786b);
        d.box(0, 0.04, -0.09, 0.34, 0.92, 0.05, 0xdff4f8);
        d.box(0, 0.94, -0.24, 0.34, 0.03, 0.34, WATER);
        d.blob(0, 0.05, 0.05, 0.5, 0.16, 0.3, 0xffffff);
        d.tree(-0.55, 0.38, 0.8);
        d.tree(0.6, 0.3, 0.7, 0x4d8f4d);
        d.blob(-0.45, 0.86, -0.2, 0.7, 0.3, 0.6, GREEN);
        d.blob(0.45, 0.72, -0.2, 0.7, 0.3, 0.6, GREEN);
        return 1.15;
    },
    lanternHouse: (d) => {
        d.box(0, 0, 0, 1.6, 0.05, 1.1, STONE);
        [[-0.4, 0xf5c451], [0.38, 0xf0b440]].forEach(([x, c]) => {
            d.box(x, 0.05, -0.1, 0.68, 0.62, 0.6, c);
            d.gable(x, 0.67, -0.1, 0.72, 0.26, 0.82, 0x8a5a44, Math.PI / 2);
            d.box(x, 0.05, 0.205, 0.2, 0.34, 0.02, 0x6b4527);
            d.bar(x, 0.42, 0.3, 0.66, 0.03, 0.24, 0x8a5a44, [0.3, 0, 0]);
        });
        d.box(0, 0.78, 0.45, 1.3, 0.015, 0.015, 0x5b3a1b);
        [-0.6, -0.36, -0.12, 0.12, 0.36, 0.6].forEach((x, i) => d.blob(x, 0.66, 0.45, 0.16, 0.18, 0.16, [0xe2342a, 0xffb02e, 0x3f9fd0, 0xe2519b, 0x6fb04a, 0xe2342a][i]));
        [-0.68, 0.68].forEach((x) => d.box(x, 0, 0.45, 0.03, 0.8, 0.03, 0x5b3a1b));
        return 1.0;
    },
    floatingMarket: (d) => {
        d.cyl(0, 0, 0, 1.7, 0.04, 1.3, 0x7fae8f);
        [[-0.35, -0.2, 0.3, 0xf08a3c], [0.35, 0.05, -0.25, 0x6fb04a], [-0.15, 0.4, 0.05, 0xf2c23a]].forEach(([x, z, ry, goods]) => {
            d.box(x, 0.05, z, 0.72, 0.1, 0.24, 0x8a5a34, ry);
            d.gable(x - 0.14, 0.15, z, 0.26, 0.18, 0.3, 0xb8895a, ry + Math.PI / 2);
            [0.08, 0.2].forEach((o) => d.blob(x + o, 0.2, z, 0.14, 0.14, 0.14, goods));
            d.box(x + 0.3, 0.12, z, 0.02, 0.5, 0.02, 0x5b3a1b);
            d.blob(x + 0.3, 0.6, z, 0.1, 0.1, 0.1, goods);
        });
        return 0.8;
    },
};

/** Name patterns, most specific first (accents removed, lower case). */
const RULES = [
    [/quang truong ba dinh/, 'flagSquare'],
    [/lang (chu tich|bac)|ho chi minh mausoleum/, 'mausoleum'],
    [/mot cot/, 'onePillar'],
    [/thap rua|ho hoan kiem|ho guom|ngoc son|the huc/, 'turtleTower'],
    [/cau long bien/, 'trussBridge'],
    [/van mieu|khue van/, 'khueVanCac'],
    [/hoang thanh|dai noi|ngo mon|kinh thanh|kinh do|co do|cot co|thanh co|ky dai/, 'citadel'],
    [/nha tho duc ba|nha tho.*(tan dinh|domaine|con ga)/, 'cathedralRed'],
    [/nha tho|thanh duong|vuong cung/, 'cathedralGrey'],
    [/dinh doc lap|dinh thong nhat|dinh bao dai|dinh thu/, 'palace'],
    [/nha hat|buu dien|opera/, 'opera'],
    [/cho noi/, 'floatingMarket'],
    [/^cho |cho ben thanh|cho dong xuan|cho da lat|cho han|cho dong ba/, 'marketHall'],
    [/cau rong/, 'dragonBridge'],
    [/cau vang|ba na/, 'goldenBridge'],
    [/thap ba|ponagar|po nagar|thap cham|my son|po klong|thap doi/, 'chamTower'],
    [/chua cau|cau ngoi/, 'coveredBridge'],
    [/thien mu/, 'octagonTower'],
    [/tran quoc|linh phuoc|vinh nghiem|buu long|thien vien|^chua |^den |^mieu /, 'redTower'],
    [/landmark|bitexco|skydeck|lotte|toa nha/, 'skyscraper'],
    [/^ga /, 'station'],
    [/hai dang/, 'lighthouse'],
    [/^thac|suoi/, 'waterfall'],
    [/ngu hanh son|trang an|tam coc|vinh ha long|hon |fansipan|ma pi leng|hang /, 'karst'],
    [/^bai |bien |bai bien/, 'beach'],
    [/pho co|den long|nha co/, 'lanternHouse'],
];

/** Id of the model for a stop, or null when only its category is known. */
export const landmarkOf = (stop) => {
    const name = normalizeText(stop?.location_name);
    const category = normalizeText(stop?.category_name);
    // a hotel or restaurant named after a landmark is still a hotel or restaurant
    if (!name || /(quan an|am thuc|nha hang|luu tru|khach san)/.test(category)) return null;
    const rule = RULES.find(([pattern]) => pattern.test(name));
    return rule ? rule[1] : null;
};
