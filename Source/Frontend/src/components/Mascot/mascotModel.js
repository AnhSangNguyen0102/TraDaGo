// Procedural 3D model of the TraDaGo mascot: a kid in a blue fish costume.
// Built from primitives so it needs no model files, and rigged with pivot
// groups (neck, shoulders, hips, tail) that the animator rotates.
//
// Units: head radius ≈ 1, feet at y ≈ -1.6.

const COLORS = {
    blue: 0x2f8be6,
    blueDark: 0x1c6cc0,
    outline: 0x0f3560,
    face: 0xfffaf5,
    pink: 0xff8fa3,
    blush: 0xffb3c1,
    black: 0x1e2a36,
    white: 0xffffff,
    mouth: 0x9c2f45,
};

const makeToonGradient = (THREE) => {
    const data = new Uint8Array([90, 170, 255]);
    const tex = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    return tex;
};

export function buildMascot(THREE) {
    const gradientMap = makeToonGradient(THREE);
    const disposables = [gradientMap];

    const toon = (color) => {
        const m = new THREE.MeshToonMaterial({ color, gradientMap });
        disposables.push(m);
        return m;
    };
    const flat = (color) => {
        const m = new THREE.MeshBasicMaterial({ color });
        disposables.push(m);
        return m;
    };
    const outlineMat = new THREE.MeshBasicMaterial({ color: COLORS.outline, side: THREE.BackSide });
    disposables.push(outlineMat);

    const geo = (g) => {
        disposables.push(g);
        return g;
    };
    const sphere = geo(new THREE.SphereGeometry(1, 32, 24));
    const sphereLo = geo(new THREE.SphereGeometry(1, 16, 12));

    const mat = {
        blue: toon(COLORS.blue),
        blueDark: toon(COLORS.blueDark),
        face: toon(COLORS.face),
        pink: toon(COLORS.pink),
        white: flat(COLORS.white),
        black: flat(COLORS.black),
        blush: flat(COLORS.blush),
        mouth: flat(COLORS.mouth),
    };

    /** Mesh with an optional inverted-hull outline for the cartoon look. */
    const part = (geometry, material, { pos = [0, 0, 0], scale = [1, 1, 1], rot = [0, 0, 0], outline = 0 } = {}) => {
        const mesh = new THREE.Mesh(geometry, material);
        mesh.position.set(...pos);
        mesh.scale.set(...scale);
        mesh.rotation.set(...rot);
        if (outline > 0) {
            const hull = new THREE.Mesh(geometry, outlineMat);
            hull.scale.setScalar(1 + outline);
            mesh.add(hull);
        }
        return mesh;
    };

    const root = new THREE.Group();     // moved/turned by the animator
    const bodyPivot = new THREE.Group(); // bounces/squashes
    root.add(bodyPivot);

    // ---------------- Body ----------------
    const torsoGeo = geo(new THREE.CapsuleGeometry(0.5, 0.35, 8, 20));
    const torso = part(torsoGeo, mat.blue, { pos: [0, -0.95, 0], scale: [1, 1, 0.9], outline: 0.06 });
    bodyPivot.add(torso);
    // lighter belly
    bodyPivot.add(part(sphere, mat.face, { pos: [0, -1.0, 0.3], scale: [0.3, 0.32, 0.18] }));

    // Tail fin
    const tail = new THREE.Group();
    tail.position.set(0, -1.15, -0.42);
    tail.add(part(sphereLo, mat.blueDark, { pos: [0, 0.05, -0.18], scale: [0.26, 0.16, 0.26], rot: [0.5, 0, 0], outline: 0.08 }));
    bodyPivot.add(tail);

    // Legs (pivot at hips)
    const legGeo = geo(new THREE.CapsuleGeometry(0.17, 0.18, 6, 12));
    const makeLeg = (x) => {
        const hip = new THREE.Group();
        hip.position.set(x, -1.3, 0);
        hip.add(part(legGeo, mat.blue, { pos: [0, -0.15, 0], outline: 0.08 }));
        hip.add(part(sphereLo, mat.blueDark, { pos: [0, -0.33, 0.06], scale: [0.2, 0.1, 0.26], outline: 0.08 }));
        bodyPivot.add(hip);
        return hip;
    };
    const legL = makeLeg(-0.22);
    const legR = makeLeg(0.22);

    // Arms (pivot at shoulders)
    const armGeo = geo(new THREE.CapsuleGeometry(0.13, 0.32, 6, 12));
    const makeArm = (side) => {
        const shoulder = new THREE.Group();
        shoulder.position.set(0.48 * side, -0.72, 0);
        shoulder.rotation.z = 0.55 * side;
        shoulder.add(part(armGeo, mat.blue, { pos: [0, -0.26, 0], outline: 0.08 }));
        shoulder.add(part(sphereLo, mat.face, { pos: [0, -0.5, 0], scale: [0.13, 0.13, 0.13] }));
        bodyPivot.add(shoulder);
        return shoulder;
    };
    const armL = makeArm(-1);
    const armR = makeArm(1);

    // ---------------- Head (pivot at neck) ----------------
    const neck = new THREE.Group();
    neck.position.set(0, -0.45, 0);
    bodyPivot.add(neck);
    const head = new THREE.Group();
    head.position.set(0, 0.85, 0);
    neck.add(head);

    // Fish hood
    head.add(part(sphere, mat.blue, { scale: [1.14, 1.0, 1.02], outline: 0.035 }));
    // Top crest fin
    head.add(part(sphereLo, mat.blueDark, { pos: [0, 0.98, -0.12], scale: [0.11, 0.3, 0.26], rot: [-0.35, 0, 0], outline: 0.1 }));
    // Side fins
    head.add(part(sphereLo, mat.blueDark, { pos: [-1.12, -0.18, -0.05], scale: [0.34, 0.16, 0.1], rot: [0, 0.3, 0.75], outline: 0.1 }));
    head.add(part(sphereLo, mat.blueDark, { pos: [1.12, -0.18, -0.05], scale: [0.34, 0.16, 0.1], rot: [0, -0.3, -0.75], outline: 0.1 }));

    // Hood eyes (big cartoon fish eyes)
    const makeHoodEye = (x) => {
        const g = new THREE.Group();
        g.position.set(x, 0.5, 0.74);
        g.add(part(sphere, mat.white, { scale: [0.27, 0.27, 0.2], outline: 0.12 }));
        g.add(part(sphere, mat.black, { pos: [0, 0, 0.13], scale: [0.14, 0.14, 0.1] }));
        g.add(part(sphereLo, mat.white, { pos: [0.05, 0.06, 0.22], scale: [0.045, 0.045, 0.03] }));
        head.add(g);
        return g;
    };
    const hoodEyeL = makeHoodEye(-0.43);
    const hoodEyeR = makeHoodEye(0.43);

    // Fish mouth
    const fishMouthGeo = geo(new THREE.CapsuleGeometry(0.09, 0.3, 6, 12));
    head.add(part(fishMouthGeo, mat.pink, { pos: [0, 0.42, 0.97], rot: [0, 0, Math.PI / 2], scale: [1, 1, 0.7], outline: 0.12 }));

    // Kid's face (flattened white disc set into the hood)
    head.add(part(sphere, mat.face, { pos: [0, -0.24, 0.58], scale: [0.72, 0.6, 0.45] }));

    // Face eyes (blink by scaling Y)
    const faceEyeL = part(sphereLo, mat.black, { pos: [-0.24, -0.12, 1.0], scale: [0.065, 0.075, 0.04] });
    const faceEyeR = part(sphereLo, mat.black, { pos: [0.24, -0.12, 1.0], scale: [0.065, 0.075, 0.04] });
    head.add(faceEyeL, faceEyeR);

    // Blush
    head.add(part(sphereLo, mat.blush, { pos: [-0.42, -0.3, 0.92], scale: [0.11, 0.07, 0.03], rot: [0, -0.4, 0] }));
    head.add(part(sphereLo, mat.blush, { pos: [0.42, -0.3, 0.92], scale: [0.11, 0.07, 0.03], rot: [0, 0.4, 0] }));

    // Smile + open mouth for talking
    const smileGeo = geo(new THREE.TorusGeometry(0.1, 0.022, 8, 20, Math.PI));
    const smile = part(smileGeo, mat.black, { pos: [0, -0.3, 1.0], rot: [0, 0, Math.PI] });
    head.add(smile);
    const mouthOpen = part(sphereLo, mat.mouth, { pos: [0, -0.34, 0.99], scale: [0.09, 0.001, 0.03] });
    head.add(mouthOpen);

    return {
        root,
        rig: {
            bodyPivot, neck, head, armL, armR, legL, legR, tail,
            faceEyeL, faceEyeR, hoodEyeL, hoodEyeR, smile, mouthOpen,
        },
        dispose: () => disposables.forEach((d) => d.dispose && d.dispose()),
    };
}
