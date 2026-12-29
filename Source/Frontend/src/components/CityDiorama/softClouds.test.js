import * as THREE from 'three';
import { createSoftClouds, createCloudShadows } from './softClouds';

const track = (x) => x;
const camera = new THREE.PerspectiveCamera();
camera.position.set(0, 40, 40);
camera.updateMatrixWorld();

describe('soft clouds', () => {
    const make = (capacity) => createSoftClouds(THREE, { track, low: true, capacity, sun: [-9, 16, 8], dial: [-1.65, 12] });

    it('draws far clouds before near ones', () => {
        const clouds = make(4);
        clouds.begin();
        clouds.add(0, 6, 8, { size: 1 });
        clouds.add(0, 6, -8, { size: 1 });
        clouds.add(0, 6, 0, { size: 1 });
        clouds.commit(0, camera);
        const at = clouds.mesh.geometry.getAttribute('iPos');
        expect([at.getZ(0), at.getZ(1), at.getZ(2)]).toEqual([-8, 0, 8]);
    });

    it('skips faded clouds and never outgrows its buffers', () => {
        const clouds = make(2);
        clouds.begin();
        clouds.add(0, 6, 0, { size: 1, opacity: 0 });
        for (let i = 0; i < 5; i += 1) clouds.add(i, 6, 0, { size: 1 });
        clouds.commit(0, camera);
        expect(clouds.mesh.geometry.instanceCount).toBe(2);
        clouds.begin();
        clouds.commit(0, camera);
        expect(clouds.mesh.visible).toBe(false);
    });
});

describe('cloud shadows', () => {
    it('fall along the sunlight, not straight below the cloud', () => {
        const maps = [];
        const shadows = createCloudShadows(THREE, { track: (x) => { maps.push(x); return x; }, reach: 12, slant: [0.5, -0.5] });
        shadows.draw([{ x: -3, y: 6, z: 3, rx: 2, rz: 1.5, k: 1, seed: 0 }], 0.15);
        const { data, width } = maps[0].image;
        const shade = (x, z) => data[Math.floor(((z + 12) / 24) * width) * width + Math.floor(((x + 12) / 24) * width)];
        expect(shade(0, 0)).toBeGreaterThan(200);
        expect(shade(-3, 3)).toBeLessThan(40);
        expect(shade(-9, -9)).toBe(0);
    });
});
