// Soft clouds for the island: every cloud is ONE camera-facing quad, all of them in one
// draw call. The fragment shader treats a cloud as a handful of fuzzy blobs in 3D (so it
// keeps its volume while the map turns), frays them with noise and lights them from the
// sun: warm on top, sky blue underneath, slate when it rains.
//
// No image files: the noise is drawn once into a small tiling texture.

const LOBES = 8;
const HALF_W = 1.95; // half the quad, in cloud sizes; the blobs fade out before its edge
const HALF_H = 1.45;

/** Blobs [x, y, z, radius] of each shape, for a cloud of size 1 (about 3.2 wide, 1.4 tall). */
const SHAPES = {
    heap: [[0, 0.22, 0, 0.8], [-0.72, 0.02, 0.12, 0.6], [0.74, 0.06, -0.08, 0.64], [0.3, 0.56, -0.08, 0.5], [-0.3, 0.46, 0.1, 0.5], [-1.2, -0.12, 0, 0.4], [1.22, -0.08, 0.06, 0.42], [0.1, -0.06, 0.48, 0.52]],
    long: [[-0.45, 0.12, 0, 0.66], [0.45, 0.16, 0.05, 0.7], [-1.05, 0, 0.08, 0.5], [1.08, 0.02, -0.06, 0.52], [0.05, 0.4, -0.05, 0.46], [-1.45, -0.1, 0, 0.32], [1.48, -0.08, 0, 0.32], [0, -0.05, 0.4, 0.5]],
    tower: [[0.1, 0.1, 0, 0.8], [0.28, 0.62, 0, 0.58], [-0.55, 0.2, 0.05, 0.62], [0.86, 0, 0.1, 0.52], [-1.05, -0.08, -0.05, 0.44], [0.05, 0.9, 0.04, 0.4], [-0.15, -0.05, 0.5, 0.5], [1.25, -0.14, 0, 0.32]],
    veil: [[-0.3, 0, 0.1, 0.7], [0.5, 0.03, -0.1, 0.72], [-1, 0.02, -0.05, 0.6], [1.1, -0.02, 0.1, 0.56], [0.1, 0.12, 0.35, 0.5], [-0.5, 0.1, -0.35, 0.5], [-1.4, -0.02, 0.1, 0.38], [1.45, 0.02, 0, 0.36]],
};
export const CLOUD_SHAPES = Object.keys(SHAPES);

/**
 * Tiling 3D noise: R = soft smoke, G = round billows (cauliflower tops), B = another smoke.
 * In 3D the pattern belongs to the cloud from every side, without smears as the map turns.
 */
const noiseTexture = (THREE, low) => {
    const size = low ? 24 : 32;
    let seed = 1337;
    const rnd = () => {
        seed = (seed * 16807) % 2147483647;
        return seed / 2147483647;
    };
    const smooth = (f) => f * f * (3 - 2 * f);
    const mix = (a, b, f) => a + (b - a) * f;
    const lattice = (n) => ({ n, g: Float32Array.from({ length: n ** 3 }, rnd) });
    const smoke = ({ n, g }, u, v, w) => {
        const x = Math.floor(u * n); const y = Math.floor(v * n); const z = Math.floor(w * n);
        const fx = smooth(u * n - x); const fy = smooth(v * n - y); const fz = smooth(w * n - z);
        const at = (i, j, k) => g[(((z + k) % n) * n + ((y + j) % n)) * n + ((x + i) % n)];
        const sheet = (k) => mix(mix(at(0, 0, k), at(1, 0, k), fx), mix(at(0, 1, k), at(1, 1, k), fx), fy);
        return mix(sheet(0), sheet(1), fz);
    };
    const dots = (n) => ({ n, g: Float32Array.from({ length: n ** 3 * 3 }, rnd) });
    const billow = ({ n, g }, u, v, w) => {
        const x = u * n; const y = v * n; const z = w * n;
        const cx = Math.floor(x); const cy = Math.floor(y); const cz = Math.floor(z);
        let best = 1;
        for (let k = cz - 1; k <= cz + 1; k += 1) {
            for (let j = cy - 1; j <= cy + 1; j += 1) {
                for (let i = cx - 1; i <= cx + 1; i += 1) {
                    const o = ((((k + n) % n) * n + ((j + n) % n)) * n + ((i + n) % n)) * 3;
                    const dx = i + g[o] - x; const dy = j + g[o + 1] - y; const dz = k + g[o + 2] - z;
                    best = Math.min(best, dx * dx + dy * dy + dz * dz);
                }
            }
        }
        return 1 - best;
    };
    const layers = (list, fn, u, v, w) => {
        let sum = 0; let amp = 1; let total = 0;
        list.forEach((l) => { sum += fn(l, u, v, w) * amp; total += amp; amp *= 0.5; });
        return sum / total;
    };
    const smokeA = [4, 8].map(lattice);
    const smokeB = [4, 8].map(lattice);
    const puffs = (low ? [4] : [4, 8]).map(dots);
    const data = new Uint8Array(size ** 3 * 4);
    let o = 0;
    for (let z = 0; z < size; z += 1) {
        for (let y = 0; y < size; y += 1) {
            for (let x = 0; x < size; x += 1) {
                const at = [x / size, y / size, z / size];
                data[o] = layers(smokeA, smoke, ...at) * 255;
                data[o + 1] = layers(puffs, billow, ...at) * 255;
                data[o + 2] = layers(smokeB, smoke, ...at) * 255;
                data[o + 3] = 255;
                o += 4;
            }
        }
    }
    const tex = new THREE.Data3DTexture(data, size, size, size);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.wrapR = THREE.RepeatWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
};

const VERTEX = /* glsl */`
attribute vec3 iPos;
attribute vec4 iForm;  // size, flatness, yaw, shape
attribute vec4 iLook;  // opacity, seed, rain 0..1, cover 0..1
attribute float iPull; // drawn as if this much nearer to the camera
uniform vec3 uSun;
varying vec3 vRo;
varying vec3 vRd;
varying vec3 vSun;
varying vec3 vUp;
varying vec4 vLook;
varying float vShape;
varying vec3 vWorld;
varying float vNearY;

void main() {
    vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
    vec3 up = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
    vec3 off = (right * position.x * ${HALF_W.toFixed(2)} + up * position.y * ${HALF_H.toFixed(2)}) * iForm.x;
    vec3 world = iPos + off;
    float c = cos(iForm.z);
    float s = sin(iForm.z);
    mat3 turn = mat3(c, 0.0, s, 0.0, 1.0, 0.0, -s, 0.0, c);
    vec3 squash = vec3(1.0, 1.0 / iForm.y, 1.0);
    vRo = (turn * off) * squash / iForm.x;
    vRd = (turn * (world - cameraPosition)) * squash;
    vSun = turn * uSun;
    vUp = turn * up;
    vLook = iLook;
    vShape = iForm.w;
    gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
    vec3 pulled = world + normalize(cameraPosition - world) * iPull;
    vWorld = world;
    vNearY = pulled.y;
    vec4 near = projectionMatrix * viewMatrix * vec4(pulled, 1.0);
    gl_Position.z = near.z / near.w * gl_Position.w;
}`;

const FRAGMENT = /* glsl */`
precision highp sampler3D;
uniform sampler3D uNoise;
uniform float uTime;
uniform float uFlash;
uniform vec3 uTop;
uniform vec3 uBottom;
uniform vec3 uRainTop;
uniform vec3 uRainBottom;
uniform vec4 uLobes[${CLOUD_SHAPES.length * LOBES}];
varying vec3 vRo;
varying vec3 vRd;
varying vec3 vSun;
varying vec3 vUp;
varying vec4 vLook;
varying float vShape;
varying vec3 vWorld;
varying float vNearY;
uniform vec2 uDial; // height and radius of the compass top

void main() {
    vec3 rd = normalize(vRd);
    vec3 q = vRo - rd * dot(vRo, rd); // the point of this ray closest to the middle of the cloud

    // two layers of noise sliding past each other: the cloud slowly changes shape
    vec3 at1 = q * 0.36 + vec3(vLook.y, vLook.y * 0.7, uTime * 0.007);
    vec3 big = texture(uNoise, at1).rgb;
    vec3 at2 = q * 1.05 + big.rbr * 0.1 + vec3(-uTime * 0.012, vLook.y, uTime * 0.01);
    vec3 fine = texture(uNoise, at2).rgb;
    float puff = big.g * 0.6 + fine.g * 0.4;
    float wisp = big.r * 0.5 + fine.b * 0.5;
    // billows are embossed by comparing them with the ones a step towards the sun
    float relief = (big.g - texture(uNoise, at1 + vSun * 0.05).g) * 0.6 + (fine.g - texture(uNoise, at2 + vSun * 0.06).g) * 0.4;
    float lift = dot(q, vUp); // how high on the picture: the lower side reads as the belly
    q += (vec3(big.r, fine.r, big.b) - 0.5) * vec3(0.3, 0.22, 0.3);

    float dens = 0.0;
    float height = 0.0;
    float weight = 0.0001;
    vec3 normal = vec3(0.0);
    int first = int(vShape + 0.5) * ${LOBES};
    for (int i = 0; i < LOBE_COUNT; i++) {
        vec4 lobe = uLobes[first + i];
        vec3 oc = lobe.xyz - q;
        float along = dot(oc, rd);
        float d2 = (dot(oc, oc) - along * along) / (lobe.w * lobe.w);
        float g = exp(-2.3 * d2) * lobe.w;
        dens += g;
        // the near side of the blob, softly blended with the others by depth
        float front = along - lobe.w * sqrt(max(0.0, 1.0 - d2));
        float w = g * exp(-2.2 * front);
        vec3 hit = q + rd * front;
        normal += w * (hit - lobe.xyz) / lobe.w;
        height += w * hit.y;
        weight += w;
    }
    height /= weight;
    normal = normalize(normal + vec3(0.0001));

    // feathered edge: billows push it out, wisps eat into it; a covered sky fills it in
    float body = dens * (0.3 + puff * 1.25) - (1.0 - wisp) * mix(0.26, 0.12, vLook.w);
    float alpha = smoothstep(0.16, 0.8, body);
    alpha *= vLook.x;

    // mist sinks softly into the compass instead of being sliced off by it
    float misty = step(${(CLOUD_SHAPES.indexOf('veil') - 0.5).toFixed(1)}, vShape);
    vec3 sight = normalize(vWorld - cameraPosition);
    vec2 meets = cameraPosition.xz + sight.xz * (uDial.x - cameraPosition.y) / min(sight.y, -0.01);
    float onDial = 1.0 - smoothstep(uDial.y * 0.985, uDial.y, length(meets));
    alpha *= mix(1.0, smoothstep(0.05, 1.3, vNearY - uDial.x), misty * onDial);
    if (alpha < 0.004) discard;

    float sun = dot(normal, vSun) * 0.5 + 0.5;
    float shade = smoothstep(-0.5, 0.6, lift) * 0.55 + smoothstep(-0.2, 0.8, height) * 0.2 + smoothstep(0.2, 0.95, sun) * 0.35 + relief * mix(2.4, 1.0, misty) + misty * 0.14 - 0.1;
    // thin parts let the light through
    shade = clamp(mix(shade + 0.2, shade, smoothstep(0.15, 0.75, body)), 0.0, 1.0);
    vec3 fair = mix(uBottom * (0.86 + 0.14 * smoothstep(0.0, 0.3, shade)), uTop, smoothstep(0.1, 0.85, shade));
    vec3 wet = mix(uRainBottom * (0.8 + 0.2 * smoothstep(0.0, 0.4, shade)), uRainTop, smoothstep(0.3, 1.2, shade));
    vec3 color = mix(fair, wet, vLook.z) + uFlash * vec3(0.3, 0.33, 0.4);
    gl_FragColor = vec4(color, alpha);
    #include <colorspace_fragment>
}`;

/**
 * Clouds are listed anew every frame: begin(), add() for each, then commit().
 * `capacity` is the most there can be at once; `dial` = [height, radius] of the compass top.
 */
export const createSoftClouds = (THREE, { track, low, capacity, sun, dial }) => {
    const geo = track(new THREE.InstancedBufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    const attr = (name, n) => {
        const a = new THREE.InstancedBufferAttribute(new Float32Array(capacity * n), n).setUsage(THREE.DynamicDrawUsage);
        geo.setAttribute(name, a);
        return a;
    };
    const iPos = attr('iPos', 3);
    const iForm = attr('iForm', 4);
    const iLook = attr('iLook', 4);
    const iPull = attr('iPull', 1);
    geo.instanceCount = 0;

    const uniforms = {
        uNoise: { value: track(noiseTexture(THREE, low)) },
        uTime: { value: 0 },
        uFlash: { value: 0 },
        uSun: { value: new THREE.Vector3(...sun).normalize() },
        uDial: { value: new THREE.Vector2(...dial) },
        uTop: { value: new THREE.Color(0xfffdf5) },
        uBottom: { value: new THREE.Color(0xd4e4f2) },
        uRainTop: { value: new THREE.Color(0xccd4dc) },
        uRainBottom: { value: new THREE.Color(0x7a8b9c) },
        uLobes: { value: Object.values(SHAPES).flat().map((l) => new THREE.Vector4(...l)) },
    };
    const mat = track(new THREE.ShaderMaterial({
        uniforms,
        vertexShader: VERTEX,
        fragmentShader: FRAGMENT,
        defines: { LOBE_COUNT: low ? 6 : LOBES },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
    }));
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 8;

    const list = Array.from({ length: capacity }, () => ({}));
    let used = 0;
    const eye = new THREE.Vector3();
    // how much rain darkens the two sides of a daytime cloud, applied to any light
    const rainTop = new THREE.Color(0xccd4dc);
    const rainBottom = new THREE.Color(0x7a8b9c);
    const dayTop = new THREE.Color(0xfffdf5);
    const dayBottom = new THREE.Color(0xd4e4f2);
    const under = (out, now, wet, day) => out.setRGB((now.r * wet.r) / day.r, (now.g * wet.g) / day.g, (now.b * wet.b) / day.b);

    return {
        mesh,
        /** Colours of the lit tops and the shaded bellies (THREE.Color) for the time of day. */
        setLight(top, bottom, flash = 0) {
            uniforms.uTop.value.copy(top);
            uniforms.uBottom.value.copy(bottom);
            under(uniforms.uRainTop.value, top, rainTop, dayTop);
            under(uniforms.uRainBottom.value, bottom, rainBottom, dayBottom);
            uniforms.uFlash.value = flash;
        },
        begin() { used = 0; },
        add(x, y, z, { size, flat = 0.8, yaw = 0, shape = 0, opacity = 0.8, seed = 0, rain = 0, cover = 0.4, pull = 0 }) {
            if (used >= capacity || opacity < 0.01 || size < 0.01) return;
            Object.assign(list[used], { x, y, z, size, flat, yaw, shape, opacity, seed, rain, cover, pull });
            used += 1;
        },
        commit(time, camera) {
            uniforms.uTime.value = time;
            // far ones first, so that they blend in the right order
            camera.getWorldPosition(eye);
            const shown = list.slice(0, used);
            shown.forEach((c) => { c.far = Math.hypot(c.x - eye.x, c.y - eye.y, c.z - eye.z) - c.pull; });
            shown.sort((a, b) => b.far - a.far);
            shown.forEach((c, i) => {
                iPos.setXYZ(i, c.x, c.y, c.z);
                iForm.setXYZW(i, c.size, c.flat, c.yaw, c.shape);
                iLook.setXYZW(i, c.opacity, c.seed, c.rain, c.cover);
                iPull.setX(i, c.pull);
            });
            [iPos, iForm, iLook, iPull].forEach((a) => { a.needsUpdate = true; });
            geo.instanceCount = used;
            mesh.visible = used > 0;
        },
    };
};

const GRID = 48;

/**
 * The shadows clouds cast on streets, roofs and water alike: a small top-down map of the
 * island, redrawn as the clouds drift and read by every lit material under `root`.
 * It is drawn for the ground; higher points look along the sun's ray (`slant` = ground
 * shift per unit of height), so a roof gets the shadow a little earlier than its street.
 */
export const createCloudShadows = (THREE, { track, reach, slant }) => {
    const data = new Uint8Array(GRID * GRID);
    const map = track(new THREE.DataTexture(data, GRID, GRID, THREE.RedFormat));
    map.magFilter = THREE.LinearFilter;
    map.minFilter = THREE.LinearFilter;
    map.needsUpdate = true;
    const uniforms = {
        uCloudShade: { value: map },
        uCloudShadeK: { value: 0.15 },
        uCloudShadeAt: { value: new THREE.Vector4(slant[0], slant[1], 0.5 / reach, 0.5) },
    };
    const light = new Float32Array(GRID * GRID); // what still gets through
    const cell = (reach * 2) / GRID;

    const patch = (mat) => {
        if (!mat.isMeshLambertMaterial && !mat.isMeshStandardMaterial) return;
        const before = mat.onBeforeCompile;
        mat.onBeforeCompile = (shader, renderer) => {
            before.call(mat, shader, renderer);
            Object.assign(shader.uniforms, uniforms);
            shader.vertexShader = shader.vertexShader
                .replace('#include <common>', '#include <common>\nuniform vec4 uCloudShadeAt;\nvarying vec2 vCloudShade;')
                .replace('#include <project_vertex>', `#include <project_vertex>
                    vec4 shadeAt = vec4(transformed, 1.0);
                    #ifdef USE_INSTANCING
                        shadeAt = instanceMatrix * shadeAt;
                    #endif
                    shadeAt = modelMatrix * shadeAt;
                    vCloudShade = (shadeAt.xz + shadeAt.y * uCloudShadeAt.xy) * uCloudShadeAt.z + uCloudShadeAt.w;`);
            shader.fragmentShader = shader.fragmentShader
                .replace('#include <common>', '#include <common>\nuniform sampler2D uCloudShade;\nuniform float uCloudShadeK;\nvarying vec2 vCloudShade;')
                .replace('#include <opaque_fragment>', 'outgoingLight *= 1.0 - texture2D(uCloudShade, vCloudShade).r * uCloudShadeK;\n#include <opaque_fragment>');
        };
        mat.customProgramCacheKey = () => 'cloud-shade';
    };

    return {
        /** Let everything lit under `root` receive cloud shadows; call before it is first drawn. */
        attach(root) {
            const seen = new Set();
            root.traverse((o) => {
                [].concat(o.material || []).forEach((m) => {
                    if (seen.has(m)) return;
                    seen.add(m);
                    patch(m);
                });
            });
        },
        /** `clouds`: [{ x, y, z, rx, rz, k, seed }], k = 0..1; `depth` = opacity of a full shadow on screen. */
        draw(clouds, depth) {
            uniforms.uCloudShadeK.value = 1 - (1 - depth) ** 2.2; // the light is dimmed before gamma
            light.fill(1);
            clouds.forEach((c) => {
                const cx = c.x + c.y * slant[0];
                const cz = c.z + c.y * slant[1];
                const i0 = Math.max(1, Math.floor((cx - c.rx * 1.6 + reach) / cell));
                const i1 = Math.min(GRID - 2, Math.ceil((cx + c.rx * 1.6 + reach) / cell));
                const j0 = Math.max(1, Math.floor((cz - c.rz * 1.6 + reach) / cell));
                const j1 = Math.min(GRID - 2, Math.ceil((cz + c.rz * 1.6 + reach) / cell));
                for (let j = j0; j <= j1; j += 1) {
                    const dz = ((j + 0.5) * cell - reach - cz) / c.rz;
                    for (let i = i0; i <= i1; i += 1) {
                        const dx = ((i + 0.5) * cell - reach - cx) / c.rx;
                        // a slightly lobed outline rather than a plain oval
                        const d = (dx * dx + dz * dz) * (1 + 0.22 * Math.sin(dx * 4.2 + c.seed) * Math.cos(dz * 3.1 - c.seed));
                        light[j * GRID + i] *= 1 - c.k * Math.exp(-1.7 * d * d);
                    }
                }
            });
            for (let i = 0; i < data.length; i += 1) data[i] = (1 - light[i]) * 255;
            map.needsUpdate = true;
        },
    };
};
