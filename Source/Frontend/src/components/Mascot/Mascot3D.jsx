// WebGL renderer + procedural animator for the 3D mascot.
// The parent drives behavior through `controlRef.current`:
//   { mood, moodStart, facing, look: {x, y} }
// mood: 'idle' | 'walk' | 'talk' | 'wave' | 'happy' | 'look' | 'drag' | 'land'
// facing: -1 (left) .. 0 (front) .. 1 (right); look: -1..1 gaze offsets.
// three.js is loaded lazily so it stays out of the main bundle.
import React, { useEffect, useRef } from 'react';
import { buildMascot } from './mascotModel';

const now = () => performance.now() / 1000;

const Mascot3D = ({ controlRef, width = 110, height = 138, onUnavailable }) => {
    const hostRef = useRef(null);

    useEffect(() => {
        let disposed = false;
        let cleanup = () => {};

        import('three')
            .then((THREE) => {
                if (disposed || !hostRef.current) return;

                let renderer;
                try {
                    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true, powerPreference: 'low-power' });
                } catch (err) {
                    onUnavailable && onUnavailable(err);
                    return;
                }
                renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
                renderer.setSize(width, height, false);
                renderer.domElement.style.width = `${width}px`;
                renderer.domElement.style.height = `${height}px`;
                renderer.domElement.style.display = 'block';
                hostRef.current.appendChild(renderer.domElement);

                const scene = new THREE.Scene();
                const camera = new THREE.PerspectiveCamera(28, width / height, 0.1, 50);
                camera.position.set(0, 0.15, 10);
                camera.lookAt(0, -0.25, 0);

                scene.add(new THREE.AmbientLight(0xffffff, 1.1));
                const key = new THREE.DirectionalLight(0xffffff, 1.6);
                key.position.set(3, 5, 6);
                scene.add(key);
                const rim = new THREE.DirectionalLight(0xbfe3ff, 0.6);
                rim.position.set(-4, 2, -3);
                scene.add(rim);

                // soft contact shadow
                const shadowGeo = new THREE.CircleGeometry(0.75, 24);
                const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false });
                const shadow = new THREE.Mesh(shadowGeo, shadowMat);
                shadow.rotation.x = -Math.PI / 2;
                shadow.position.y = -1.78;
                shadow.scale.set(1, 0.55, 1);
                scene.add(shadow);

                const { root, rig, dispose } = buildMascot(THREE);
                root.scale.setScalar(0.92);
                scene.add(root);

                const lerp = (a, b, k) => a + (b - a) * k;
                const st = { yaw: 0, headX: 0, headY: 0, headZ: 0, armL: 0.55, armR: -0.55, armLX: 0, armRX: 0, legL: 0, legR: 0, lift: 0, tilt: 0 };
                let nextBlink = now() + 2 + Math.random() * 3;
                let blinkUntil = 0;
                let last = now();
                let raf = 0;

                const frame = () => {
                    raf = requestAnimationFrame(frame);
                    if (document.hidden) return;

                    const t = now();
                    const dt = Math.min(0.05, t - last);
                    last = t;
                    const k = 1 - Math.exp(-dt * 12);

                    const ctrl = (controlRef && controlRef.current) || {};
                    const mood = ctrl.mood || 'idle';
                    const mt = t - (ctrl.moodStart || 0);
                    const facing = ctrl.facing || 0;
                    const look = ctrl.look || { x: 0, y: 0 };

                    // ---- targets (start from idle pose) ----
                    let yaw = facing * 0.75;
                    let headX = -look.y * 0.3;
                    let headY = look.x * 0.45;
                    let headZ = 0;
                    let armL = 0.55 + Math.sin(t * 2) * 0.05;
                    let armR = -0.55 - Math.sin(t * 2) * 0.05;
                    let armLX = 0;
                    let armRX = 0;
                    let legL = 0;
                    let legR = 0;
                    let lift = Math.sin(t * 2) * 0.03;
                    let tilt = 0;
                    let squashY = 1 + Math.sin(t * 2) * 0.012;
                    let squashX = 1;
                    let spin = 0;
                    let mouth = 0;
                    let tailWag = Math.sin(t * 3) * 0.3;

                    switch (mood) {
                        case 'walk': {
                            const w = t * 9;
                            lift = Math.abs(Math.sin(w)) * 0.12;
                            legL = Math.sin(w) * 0.6;
                            legR = -Math.sin(w) * 0.6;
                            armLX = -Math.sin(w) * 0.5;
                            armRX = Math.sin(w) * 0.5;
                            tilt = Math.sin(w) * 0.05;
                            headX = 0.05;
                            headY = 0;
                            tailWag = Math.sin(t * 10) * 0.5;
                            break;
                        }
                        case 'talk':
                            yaw = 0;
                            mouth = 0.03 + Math.abs(Math.sin(t * 14)) * 0.06;
                            headX = Math.sin(t * 6) * 0.06;
                            headZ = Math.sin(t * 2.2) * 0.06;
                            armR = -1.1 - Math.sin(t * 4) * 0.25;
                            armRX = -0.4;
                            break;
                        case 'wave':
                            yaw = 0;
                            armR = -2.55 - Math.sin(t * 12) * 0.35;
                            headZ = 0.15;
                            headY = 0;
                            mouth = 0.05;
                            break;
                        case 'happy': {
                            const d = 0.9;
                            const p = Math.min(1, mt / d);
                            lift = Math.sin(p * Math.PI) * 0.8;
                            spin = p < 1 ? p * Math.PI * 2 : 0;
                            armL = 2.4;
                            armR = -2.4;
                            legL = -0.35;
                            legR = -0.35;
                            mouth = 0.07;
                            yaw = 0;
                            break;
                        }
                        case 'look':
                            yaw = 0;
                            headY = Math.sin(mt * 2.5) * 0.75;
                            headX = -0.1;
                            break;
                        case 'drag':
                            yaw = 0;
                            legL = Math.sin(t * 7) * 0.6;
                            legR = -Math.sin(t * 7) * 0.6;
                            armL = 1.9 + Math.sin(t * 9) * 0.4;
                            armR = -1.9 - Math.sin(t * 9 + 1) * 0.4;
                            tilt = Math.sin(t * 4) * 0.15;
                            mouth = 0.07;
                            lift = 0.25;
                            tailWag = Math.sin(t * 12) * 0.6;
                            break;
                        case 'land': {
                            const p = Math.min(1, mt / 0.35);
                            squashY = 1 - 0.2 * Math.sin(p * Math.PI);
                            squashX = 1 + 0.12 * Math.sin(p * Math.PI);
                            break;
                        }
                        default:
                            break;
                    }

                    // ---- smooth toward targets ----
                    st.yaw = lerp(st.yaw, yaw, k * 0.6);
                    st.headX = lerp(st.headX, headX, k);
                    st.headY = lerp(st.headY, headY, k);
                    st.headZ = lerp(st.headZ, headZ, k);
                    st.armL = lerp(st.armL, armL, k);
                    st.armR = lerp(st.armR, armR, k);
                    st.armLX = lerp(st.armLX, armLX, k);
                    st.armRX = lerp(st.armRX, armRX, k);
                    st.legL = lerp(st.legL, legL, k);
                    st.legR = lerp(st.legR, legR, k);
                    st.lift = mood === 'happy' ? lift : lerp(st.lift, lift, k);
                    st.tilt = lerp(st.tilt, tilt, k);

                    // ---- apply ----
                    root.rotation.y = st.yaw + spin;
                    root.position.y = st.lift;
                    rig.bodyPivot.rotation.z = st.tilt;
                    rig.bodyPivot.scale.set(squashX, squashY, squashX);
                    rig.head.rotation.set(st.headX, st.headY, st.headZ);
                    // pose values are "outward" angles; the left arm swings the other way around Z
                    rig.armL.rotation.set(st.armLX, 0, -st.armL);
                    rig.armR.rotation.set(st.armRX, 0, -st.armR);
                    rig.legL.rotation.x = st.legL;
                    rig.legR.rotation.x = st.legR;
                    rig.tail.rotation.y = tailWag;

                    // talking mouth vs smile
                    rig.mouthOpen.scale.y = Math.max(0.001, mouth);
                    rig.smile.visible = mouth < 0.02;

                    // blink
                    if (t > nextBlink) {
                        blinkUntil = t + 0.12;
                        nextBlink = t + 2.2 + Math.random() * 3.5;
                    }
                    const eyeY = t < blinkUntil ? 0.008 : 0.075;
                    rig.faceEyeL.scale.y = eyeY;
                    rig.faceEyeR.scale.y = eyeY;

                    // shadow shrinks when airborne
                    const air = Math.max(0, st.lift);
                    shadow.scale.set(1 - air * 0.4, 0.55 * (1 - air * 0.4), 1);
                    shadowMat.opacity = 0.18 * (1 - air * 0.6);

                    renderer.render(scene, camera);
                };
                frame();

                cleanup = () => {
                    cancelAnimationFrame(raf);
                    dispose();
                    shadowGeo.dispose();
                    shadowMat.dispose();
                    renderer.dispose();
                    renderer.domElement.remove();
                };
            })
            .catch((err) => onUnavailable && onUnavailable(err));

        return () => {
            disposed = true;
            cleanup();
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [width, height]);

    return <div ref={hostRef} className="mascot-3d-host" style={{ width, height }} />;
};

export default Mascot3D;
