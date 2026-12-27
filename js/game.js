// The show: a shrunken crew dives through a teacher's body, one question in every chamber.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { makeRenderer, runLoop, clamp, lerp, damp, after, Q, CAPTURE } from './engine.js';
import { Sfx } from './audio.js';
import { STATION, GATE, U, buildWorld, frame, mkFrame, local, organic, asAO, halo, Sparks, themeAt, smooth, C, V } from './world.js';
import { QUESTIONS, MISSION } from './questions.js';
import { makeUI } from './ui.js';

const g = window.gsap, N = QUESTIONS.length, $ = (q) => document.querySelector(q);
const S = { phase: 'loading', i: -1, s: 24, results: QUESTIONS.map(() => null), tl: null, log: false, thrust: .3, shake: 0, beatRate: 1.1, waitAt: 0, x: 0, y: 0, roll: 0, spin: 0 };
const calm = U.uCalm.value, open = U.uOpen.value;

// ------------------------------------------------------------------ renderer
const renderer = makeRenderer($('#stage'), { exposure: 1.12 });
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 16 / 9, .3, 170);
scene.background = U.uFog.value; scene.fog = new THREE.FogExp2(0, U.uDen.value); scene.fog.color = U.uFog.value;
const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }));
const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .3, .5, .9);
composer.addPass(new RenderPass(scene, cam)); composer.addPass(bloom); composer.addPass(new OutputPass());
let quality = Q.has('low') ? 0 : 1, vw = 1, vh = 1;
const render = () => { if (quality) composer.render(); else renderer.render(scene, cam); };

function envMap() { // a dark room with a few coloured lamps, only for the reflections on the submarine
  const s = new THREE.Scene(), box = (c, k, x, y, z, w, h) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: C(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  s.background = C('#0d1236'); box('#dff6ff', 9, 0, 9, 2, 9, 5); box('#35d5ff', 6, -9, 2, 0, 4, 9); box('#ff48b8', 6, 9, 0, -1, 4, 9); box('#4a62ff', 3, 0, -9, 0, 10, 10); box('#ffffff', 4, 0, 3, 10, 6, 2);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

// ------------------------------------------------------------------ scene
const world = buildWorld(scene), sparks = new Sparks(); scene.add(sparks.o);
const key = new THREE.DirectionalLight('#fff1dc', 1.5), rim = new THREE.DirectionalLight('#ff5ac0', 2.2); scene.add(key, key.target, rim, rim.target);
const sfx = new Sfx(), snd = (n, o) => sfx.play(n, o); let music, hum;

const sub = new THREE.Group(), subIn = new THREE.Group(), T = {}; sub.add(subIn); scene.add(sub);
const F = mkFrame(), _v = V(0, 0, 0), _w = V(0, 0, 0), _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();

function buildSub(root) {
  const m = root.getObjectByName('sub'); subIn.add(m); T.sub = m;
  m.traverse((o) => { if (!o.isMesh) return; const a = o.material; a.envMapIntensity = 1;
    if (a.name === 'glass') { o.material = new THREE.MeshPhysicalMaterial({ color: '#bff4ff', roughness: .04, metalness: 0, transparent: true, opacity: .12, envMap: T.env, envMapIntensity: .9, depthWrite: false }); o.renderOrder = 3; }
    else { a.envMap = T.env; if (a.name === 'cyan') a.emissiveIntensity = 1.5; if (a.name === 'amber') a.emissiveIntensity = 1.7; if (a.name === 'lamp') a.emissiveIntensity = 2; if (a.name === 'hull') { a.roughness = .34; a.envMapIntensity = .42; a.color.multiplyScalar(.8); } } });
  T.props = ['prop_main', 'prop_a', 'prop_b'].map((n) => m.getObjectByName(n)); T.cannon = m.getObjectByName('cannon');
  T.lamps = [[-.62, 1.08], [.62, 1.08], [-.8, -.92], [.8, -.92]].map(([x, y]) => { const h = halo('#9fe4ff', 1.15, .5); h.position.set(x, y, 1.25); m.add(h); return h; });
  const eng = halo('#39d8ff', 3.4, .5); eng.position.set(0, 0, -2.6); m.add(eng); T.engine = eng;
  // the light beam: a hollow cone that fades with distance
  const cg = new THREE.CylinderGeometry(1.0, 6.4, 24, 40, 1, true); cg.rotateX(-Math.PI / 2); cg.translate(0, 0, 13.2);
  T.cone = new THREE.Mesh(cg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, uniforms: { k: { value: 1 } },
    vertexShader: 'varying float z;varying vec3 n,p;void main(){z=(position.z-1.2)/24.;n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);p=normalize(-v.xyz);gl_Position=projectionMatrix*v;}',
    fragmentShader: 'varying float z;varying vec3 n,p;uniform float k;void main(){float f=pow(abs(dot(normalize(n),normalize(p))),1.6);gl_FragColor=vec4(vec3(.45,.85,1.)*f*pow(clamp(1.-z,0.,1.),2.2)*.17*k,1.);}' })); T.cone.renderOrder = 4; m.add(T.cone);
  T.beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, .5), new THREE.MeshBasicMaterial({ color: C('#8dfff0').multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); T.beam.visible = false; scene.add(T.beam);
  T.muzzle = halo('#8dfff0', 3, 1); T.muzzle.visible = false; scene.add(T.muzzle); T.hit = halo('#c8fff4', 9, 1); T.hit.visible = false; scene.add(T.hit);
}

// ------------------------------------------------------------------ the five chambers
const sets = [];
function group(i) { const o = new THREE.Group(); frame(STATION[i], F); _m.makeBasis(F.x, F.y, F.t); o.quaternion.setFromRotationMatrix(_m); o.position.copy(F.p); scene.add(o); return o; }
function buildSets(r, props) {
  const geo = (n) => asAO(r.getObjectByName(n).geometry), rnd = (a, b) => a + Math.random() * (b - a);
  { // throat: spiky allergens
    const o = group(0), m = organic('#ff5a1f', '#ffd24a', { emis: .28, rimK: 1.5 }), ge = geo('allergen'), L = [];
    [[0, .3, 17, 2.3], [4.6, 3.2, 20, 1.6], [-4.4, 2.6, 19, 1.7], [3.4, -3.4, 16, 1.5], [-3.8, -3, 18, 1.45], [.6, 5.4, 22, 1.4], [-7.4, -.4, 22, 1.5], [7.6, -.6, 23, 1.7], [-.8, -5.6, 21, 1.4], [6.6, 5.4, 26, 1.5], [-6.4, 5.6, 26, 1.4]].forEach(([x, y, z, k], j) => { const a = new THREE.Mesh(ge, m); a.position.set(x, y, z); a.userData = { b: a.position.clone(), k, j, a: 1, w: rnd(.3, .8) * (j % 2 ? 1 : -1) }; const h = halo('#ff6a20', 3.4, .42); a.add(h); o.add(a); L.push(a); });
    sets[0] = { o, L, lunge: 0, glow: V(0, 0, 17), gc: ['#ff5020', '#48f0ff'], reset() { this.lunge = 0; L.forEach((a) => { a.userData.a = 1; }); }, update(dt, t) { for (const a of L) { const d = a.userData; a.visible = d.a > .01; if (!a.visible) continue; a.scale.setScalar(d.k * d.a * (1 + .05 * Math.sin(t * 3 + d.j))); a.rotation.set(t * d.w, t * d.w * .7, d.j); a.position.copy(d.b); a.position.x += Math.sin(t * .8 + d.j * 2) * .5; a.position.y += Math.sin(t * 1.1 + d.j) * .5; a.position.z -= this.lunge * (9 - d.j * .4); a.position.x *= 1 - this.lunge * .35; } } };
  }
  { // lungs: bunches of air sacs
    const o = group(1), m = organic('#4d7dff', '#8ff6ff', { emis: .10, rimK: 1.5 }), vm = organic('#5fe8ff', '#ffffff', { emis: .85, rimK: .5, tex: 0 }), ga = geo('alveoli'), gv = geo('alveoli_veins'), L = [];
    [[6.2, 1.6, 15, 1.75, 2.0], [-5.6, 3.4, 17, 1.9, -2.2], [5.2, -5.4, 20, 1.6, .9], [-6.4, -4.6, 18, 1.6, -1.0], [.6, 7.2, 22, 1.7, 3.0], [8.6, 5.8, 25, 1.7, 2.4], [-9.4, .4, 27, 2.0, -1.6]].forEach(([x, y, z, k, rz], j) => { const a = new THREE.Group(); a.add(new THREE.Mesh(ga, m), new THREE.Mesh(gv, vm)); a.position.set(x, y, z); a.rotation.set(-Math.PI / 2 + 1.35, j * 1.3, Math.atan2(-x, y) , 'ZXY'); a.userData = { k, j }; o.add(a); L.push(a); });
    sets[1] = { o, L, glow: V(0, 0, 18), gc: ['#ff3a20', '#4fd8ff'], reset() {}, update(dt, t) { const c = calm[1]; m.uniforms.uCol.value.set('#c8261c').lerp(C('#4d7dff'), c); m.uniforms.uRim.value.set('#ff8a4a').lerp(C('#8ff6ff'), c); m.uniforms.uShiver.value = (1 - c) * .018; vm.uniforms.uCol.value.set('#ff5a30').lerp(C('#5fe8ff'), c); for (const a of L) { const b = Math.sin(t * lerp(5.5, 1.5, c) + a.userData.j * .3); a.scale.setScalar(a.userData.k * lerp(.62 + b * .02, 1.06 + b * .11, c)); } } };
  }
  { // stomach: an acid sea
    const o = group(2), m = new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, uniforms: { ...U, uC: { value: 0 }, uA: { value: C('#ff6a10') }, uB: { value: C('#b8ff3a') } },
      vertexShader: 'uniform float uT,uC;varying vec3 vP;varying float vZ,vHt;void main(){vec3 p=position;float a=mix(1.5,.28,uC),s=mix(2.6,1.,uC);float h=sin(p.x*.42+uT*s)*.5+sin(p.z*.36-uT*s*.8+p.x*.2)*.5+sin((p.x+p.z)*.9+uT*s*1.6)*.22;p.y+=h*a;vHt=h;vec4 w=modelMatrix*vec4(p,1.);vP=w.xyz;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}',
      fragmentShader: 'precision highp float;uniform sampler2D uNoise;uniform vec3 uA,uB,uFog;uniform float uC,uT,uDen;varying vec3 vP;varying float vZ,vHt;void main(){vec3 c0=mix(uA,uB,uC);vec2 u=vP.xz*.05;float n=texture2D(uNoise,u+uT*.012).b,k=texture2D(uNoise,u*1.7-uT*.02+n*.05).g;vec3 N=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V=normalize(cameraPosition-vP);float f=pow(1.-abs(dot(N,V)),2.);vec3 c=c0*(mix(.10,.05,uC)+mix(.22,.13,uC)*smoothstep(.0,.9,vHt+.4))+c0*smoothstep(.72,.95,k)*.9+c0*(1.-smoothstep(.0,.10,n))*.45+vec3(1.,1.,.8)*f*.18+c0*f*.4;float g=exp(-uDen*uDen*vZ*vZ);gl_FragColor=vec4(mix(uFog,c,g),.93);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(46, 74, 60, 80).rotateX(-Math.PI / 2), m); o.add(p); let next = 0;
    const bm = organic('#c8ff4a', '#f4ffc0', { emis: .12, alpha: .5, rimK: 2, tex: 0 }), B = [...Array(9)].map((_, j) => { const b = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 14), bm); b.userData = { t: j / 9, x: rnd(-9, 9), z: rnd(9, 28), k: rnd(.5, 1.4) }; const n = b.geometry.attributes.position.count; b.geometry.setAttribute('ao', new THREE.BufferAttribute(new Float32Array(n * 4).fill(1), 4)); o.add(b); return b; });
    sets[2] = { o, glow: V(0, -4, 17), gc: ['#ff7a10', '#a8ff40'], reset() {}, update(dt, t) { const c = calm[2]; m.uniforms.uC.value = c; const y = lerp(-2.4, -7.2, c); p.position.set(0, y, 6); bm.uniforms.uCol.value.set('#ff8a20').lerp(C('#c8ff4a'), c);
      for (const b of B) { const d = b.userData; d.t += dt * lerp(.55, .16, c); if (d.t > 1) { if (S.i === 2 || S.s > 200) sparks.burst(o.localToWorld(b.getWorldPosition(_v).sub(o.position).applyQuaternion(_q.copy(o.quaternion).invert())), 7, c > .5 ? '#c8ff4a' : '#ff8a20', 3, .28, .6); d.t = 0; d.x = rnd(-9, 9); d.z = rnd(9, 28); d.k = rnd(.5, 1.4) * lerp(1.15, .6, c); } const h = d.t; b.position.set(d.x, y - 1 + h * h * lerp(7, 2.4, c), d.z); b.scale.setScalar(d.k * smooth(0, .35, h) * (1 + .06 * Math.sin(t * 9 + d.x))); } } };
  }
  { // vessel: red cells, and the giant yellow pen
    const o = group(3), n = 90, m = organic('#ff2f3f', '#ffb09a', { emis: .10, rimK: .9 }), I = new THREE.InstancedMesh(geo('red_cell'), m, n), D = [...Array(n)].map(() => { const a = rnd(0, 6.283), q = Math.sqrt(rnd(.10, 1)) * 10.5; return { x: Math.cos(a) * q, y: Math.sin(a) * q * .85, z: rnd(-46, 50), r: rnd(0, 6), w: rnd(.2, .9), k: rnd(.75, 1.25), v: rnd(.75, 1.25) }; }); I.frustumCulled = false; o.add(I);
    const pen = new THREE.Group(), body = props.getObjectByName('epipen_yellow'); body.position.set(0, 0, 0); body.rotation.set(0, Math.PI, 0); body.traverse((x) => { if (x.isMesh) { x.material = x.material.clone(); x.material.envMap = T.env; x.material.fog = false; x.material.emissive = C('#ffb400'); x.material.emissiveIntensity = .10; } }); pen.add(standUp(body, 9.6));
    const nd = new THREE.Mesh(new THREE.CylinderGeometry(.13, .03, 5.4, 14), new THREE.MeshStandardMaterial({ color: '#eaf6ff', metalness: 1, roughness: .18, envMap: T.env, envMapIntensity: 1.6 })); nd.position.y = -2.3; pen.add(nd); const tip = halo('#ffd24a', 7, 0); tip.position.y = -5; pen.add(tip); pen.rotation.z = -.16; pen.visible = false; o.add(pen);
    sets[3] = { o, pen, tip, drop: 0, flow: 0, glow: V(0, 1, 17), gc: ['#ff2010', '#ffb030'], reset() { this.drop = 0; this.flow = 0; tip.material.opacity = 0; }, update(dt, t) { const c = calm[3], v = lerp(1.6, 11, c); D.forEach((d, j) => { d.z += dt * d.v * v; if (d.z > 50) d.z -= 96; d.r += dt * d.w * lerp(.5, 1.5, c); _e.set(d.r, d.r * .7 + j, j); _m.compose(_v.set(d.x, d.y + Math.sin(t + j) * .3, d.z), _q.setFromEuler(_e), _w.setScalar(d.k)); I.setMatrixAt(j, _m); }); I.instanceMatrix.needsUpdate = true; m.uniforms.uE.value = lerp(.02, .14, c); m.uniforms.uCol.value.set('#8a1030').lerp(C('#ff2f3f'), c);
      pen.visible = this.drop > .001; pen.position.set(1.2, lerp(24, 3.6, this.drop), 14); if (this.flow > 0) for (let k = 0; k < 3; k++) if (Math.random() < this.flow) { tip.getWorldPosition(_v); const f = rnd(4, 15); sparks.add(_v.x, _v.y, _v.z, F3.t.x * f + rnd(-4, 4), F3.t.y * f + rnd(-4, 3), F3.t.z * f + rnd(-4, 4), GOLD, rnd(.25, .8), rnd(1.4, 3), { drag: .5 }); } } };
  }
  { // heart
    const o = group(4), h = new THREE.Group(), m = organic('#e0263f', '#ff9fd8', { emis: .16, rimK: 1.3 }), vm = organic('#ff8fd0', '#ffffff', { emis: 1.0, rimK: .4, tex: 0 }); h.add(new THREE.Mesh(geo('heart'), m), new THREE.Mesh(geo('heart_veins'), vm)); h.position.set(0, .2, 22); h.rotation.y = Math.PI; o.add(h);
    const hl = halo('#ff3f8f', 30, .35); hl.position.set(0, 0, 27); o.add(hl);
    const R = [0, 1, 2].map(() => { const r = new THREE.Mesh(new THREE.RingGeometry(.93, 1, 72), new THREE.MeshBasicMaterial({ color: '#ff7fd0', transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); r.position.set(0, 0, 21); o.add(r); return r; });
    sets[4] = { o, h, glow: V(0, 0, 17), gc: ['#ff2030', '#ff5fc4'], reset() {}, update(dt, t) { const b = U.uBeat.value, c = calm[4], j = (1 - c) * .06; h.scale.setScalar(4.1 * (1 + b * .085)); h.position.x = Math.sin(t * 37) * j; h.rotation.y = Math.PI + Math.sin(t * .5) * .22; vm.uniforms.uE.value = .35 + b * .9; m.uniforms.uE.value = .03 + b * .10; hl.material.opacity = .16 + b * .22; hl.material.color.set('#ff3020').lerp(C('#ff4fb0'), c); R.forEach((r, k) => { const q = (t * lerp(.9, .45, c) + k / 3) % 1; r.scale.setScalar(6 + q * 13); r.material.opacity = (1 - q) * .28 * c; }); } };
  }
}
/** the pen was modelled leaning: find its long axis, stand it on its nose and centre it */
function standUp(o, h) {
  o.updateMatrixWorld(true); const pts = [], c = V(0, 0, 0), ax = V(0, 1, 0), t = V(0, 0, 0); const inv = o.parent ? o.parent.matrixWorld.clone().invert() : new THREE.Matrix4();
  o.traverse((m) => { if (!m.isMesh) return; const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i += 2) pts.push(V(p.getX(i), p.getY(i), p.getZ(i)).applyMatrix4(m.matrixWorld).applyMatrix4(inv)); });
  pts.forEach((p) => c.add(p)); c.divideScalar(pts.length); for (let k = 0; k < 30; k++) { t.set(0, 0, 0); for (const p of pts) { _v.copy(p).sub(c); t.addScaledVector(_v, _v.dot(ax)); } ax.copy(t).normalize(); } if (ax.y < 0) ax.negate();
  let a = 9, b = -9; for (const p of pts) { const d = _v.copy(p).sub(c).dot(ax); a = Math.min(a, d); b = Math.max(b, d); }
  const w = new THREE.Group(), q = new THREE.Group(); w.add(o); w.position.copy(c).addScaledVector(ax, a).negate(); q.add(w); q.quaternion.setFromUnitVectors(ax, V(0, 1, 0)); q.scale.setScalar(h / (b - a)); w.position.multiplyScalar(1); return q;
}
const GOLD = C('#ffc030'), F3 = mkFrame();

// ------------------------------------------------------------------ camera shots: position, target, lens, picture shift
const P = (s, x, y, z, o) => local(s, x, y, z, o);
const SHOT = {
  title: (t, o) => { const a = Math.sin(t * .16) * .5 - .62; P(S.s + 1.5, Math.sin(a) * 9.6, 1.1 + Math.sin(t * .3) * .4, Math.cos(a) * 9.6, o.p); P(S.s, 0, .62, 0, o.l); o.f = 47; o.k = 0; },
  chase: (t, o) => { P(S.s - 10.5, 2.4 + S.x * .5, 2.7 + Math.sin(t * .5) * .3, 0, o.p); P(S.s + 9, S.x * .5, -.2, 0, o.l); o.f = 62; o.k = 0; },
  story: (t, o) => { const a = -.55 + Math.sin(t * .25) * .08; P(S.s, Math.sin(a) * 9.4 + .6, 1.5, Math.cos(a) * 9.4, o.p); P(S.s, .4, -1.35, 0, o.l); o.f = 44; o.k = 0; },
  look: (t, o) => { P(S.s, -5.6 + Math.sin(t * .2) * .5, 3 + Math.sin(t * .27) * .3, -12, o.p); P(S.s, 1.5, -1.1, 12, o.l); o.f = 54; o.k = .225; },
  act: (t, o) => { P(S.s, -5, 2.5, -9.4, o.p); P(S.s, .6, -.4, 14, o.l); o.f = 56; o.k = .05; },
  end: (t, o) => { const a = -.42 + Math.sin(t * .2) * .10; P(S.s, Math.sin(a) * 10, .4, -Math.cos(a) * 10, o.p); P(S.s, .2, .6, 14, o.l); o.f = 52; o.k = .21; },
};
const mk = () => ({ p: V(0, 0, 0), l: V(0, 0, 0), f: 50, k: 0 }), A = mk(), B = mk(), Z = mk(), camS = { from: null, to: 'title', k: 1 };
// positions relative to the submarine: angle around it, distance, height. Moving in these keeps the camera on a smooth orbit.
const orb = () => ({ a: 0, r: 0, y: 0 }), OZ = orb(), OB = orb(), LZ = V(0, 0, 0), _r = V(0, 0, 0), _r2 = V(0, 0, 0), TAU = Math.PI * 2;
const toOrb = (p, o) => { _r.copy(p).sub(sub.position); const x = _r.dot(F.x), z = _r.dot(F.t); o.a = Math.atan2(x, z); o.r = Math.hypot(x, z); o.y = _r.dot(F.y); };
const toSub = (p, o) => { _r.copy(p).sub(sub.position); return o.set(_r.dot(F.x), _r.dot(F.y), _r.dot(F.t)); };
const fromSub = (x, y, z, o) => o.copy(sub.position).addScaledVector(F.x, x).addScaledVector(F.y, y).addScaledVector(F.t, z);
function shot(name, dur = 1.6, ease = 'sine.inOut') { g.killTweensOf(camS); if (dur <= 0) { camS.from = null; camS.to = name; camS.k = 1; return; } toOrb(A.p, OZ); toSub(A.l, LZ); Z.f = A.f; Z.k = A.k; camS.from = Z; camS.to = name; camS.k = 0; g.to(camS, { k: 1, duration: dur, ease }); }
function camera(t, dt) {
  SHOT[camS.to](t, B); const k = camS.k;
  if (camS.from && k < 1) {
    toOrb(B.p, OB); let da = (OB.a - OZ.a) % TAU; if (da > Math.PI) da -= TAU; if (da < -Math.PI) da += TAU;
    const a = OZ.a + da * k, turn = Math.sin(k * Math.PI) * Math.min(1, Math.abs(da) / 2), d = lerp(OZ.r, OB.r, k) * (1 - .12 * turn);
    fromSub(Math.sin(a) * d, lerp(OZ.y, OB.y, k), Math.cos(a) * d, A.p);
    toSub(B.l, _r2).lerpVectors(LZ, _r2, k).multiplyScalar(1 - .75 * turn); fromSub(_r2.x, _r2.y, _r2.z, A.l); // eyes stay on the submarine while circling it
    A.f = lerp(Z.f, B.f, k); A.k = lerp(Z.k, B.k, k);
  } else { A.p.copy(B.p); A.l.copy(B.l); A.f = B.f; A.k = B.k; }
  cam.position.copy(A.p); if (S.shake > .001) { cam.position.x += Math.sin(t * 47) * S.shake; cam.position.y += Math.sin(t * 59 + 1) * S.shake; }
  cam.lookAt(A.l); cam.fov = A.f; cam.aspect = vw / vh; cam.setViewOffset(vw, vh, A.k * vw, 0, vw, vh); cam.updateMatrixWorld();
}

// ------------------------------------------------------------------ per frame
renderer.info.autoReset = false; let info = [0, 0]; let T0 = 0, beatT = 0;
const _c = C('#000');
function update(dt) {
  if (!T.sub) return; const t = T0 += dt; U.uT.value = t;
  // heartbeat drives the walls and the heart
  beatT += dt * S.beatRate; if (beatT >= 1) { beatT -= 1; if (S.s > 385 && S.phase !== 'end') snd('beat', { vol: S.phase === 'question' ? .35 : .6 }); }
  U.uBeat.value = Math.exp(-beatT * 7) + .55 * Math.exp(-Math.max(0, beatT - .24) * 9) * (beatT > .24 ? 1 : 0);
  // submarine
  frame(S.s, F); S.x = damp(S.x, Math.sin(t * .6) * (S.phase === 'travel' || S.phase === 'dive' ? 1.2 : .25), 2, dt); S.y = Math.sin(t * 1.3) * .16;
  sub.position.copy(F.p).addScaledVector(F.x, S.x).addScaledVector(F.y, S.y); _m.makeBasis(F.x, F.y, F.t); sub.quaternion.setFromRotationMatrix(_m); S.roll = damp(S.roll, -Math.cos(t * .6) * (S.thrust > .6 ? .16 : .03), 3, dt);
  subIn.rotation.set(Math.sin(t * 1.3 + 1) * .035 + S.shake * Math.sin(t * 43) * .25, Math.cos(t * .6) * .06, S.roll + S.shake * Math.sin(t * 51) * .4);
  const sp = (4 + S.thrust * 34) * dt; T.props[0].rotation.z += sp; T.props[1].rotation.z -= sp * 1.2; T.props[2].rotation.z += sp * 1.2; T.engine.material.opacity = .25 + S.thrust * .55; T.engine.scale.setScalar(2.4 + S.thrust * 2.2 + Math.sin(t * 40) * .15);
  if (Math.random() < dt * (5 + S.thrust * 46)) { sub.updateMatrixWorld(); _v.set((Math.random() - .5) * 1.7, (Math.random() - .5) * 1.7, -2.8).applyMatrix4(sub.matrixWorld); sparks.add(_v.x, _v.y, _v.z, -F.t.x * 5 * S.thrust + Math.random() - .5, .4, -F.t.z * 5 * S.thrust + Math.random() - .5, BUB, .12 + Math.random() * .3, 1.4 + Math.random(), { ring: true }); }
  for (const h of T.lamps) h.material.opacity = .42; _v.copy(cam.position).sub(sub.position).normalize(); T.cone.material.uniforms.k.value = 1 - smooth(-.1, .5, _v.dot(F.t)); U.uSub.value.copy(sub.position).addScaledVector(F.t, 1.5); U.uDir.value.set(0, 0, 1).applyEuler(subIn.rotation).applyQuaternion(sub.quaternion);
  key.position.copy(sub.position).addScaledVector(F.y, 8).addScaledVector(F.t, 4).addScaledVector(F.x, -4); key.target.position.copy(sub.position); rim.position.copy(sub.position).addScaledVector(F.x, 7).addScaledVector(F.t, -6); rim.target.position.copy(sub.position);
  // colours follow the place
  themeAt(S.s, 3, U.uFog.value); themeAt(S.s, 2, rim.color); let best = -1; frame(STATION[3], F3);
  sets.forEach((q, i) => { const d = STATION[i] - S.s; q.o.visible = d < 78 && d > -62; if (q.o.visible) { q.update(dt, t); if (Math.abs(d) < 60 && (best < 0 || Math.abs(d) < Math.abs(STATION[best] - S.s))) best = i; } });
  if (best >= 0) { const q = sets[best]; local(STATION[best], q.glow.x, q.glow.y, q.glow.z, U.uGlowP.value); const near = 1 - smooth(30, 60, Math.abs(STATION[best] - S.s)); U.uGlowC.value.set(q.gc[0]).lerp(_c.set(q.gc[1]), calm[best]).multiplyScalar(near * (.5 + .08 * Math.sin(t * 3))); } else U.uGlowC.value.set(0);
  S.shake = damp(S.shake, 0, 2.6, dt); U.uFlash.value = damp(U.uFlash.value, 0, 1.6, dt);
  camera(t, dt); if (T.beam.visible) aimBeam(t); sparks.update(dt); render(); info = [renderer.info.render.calls, renderer.info.render.triangles]; renderer.info.reset();
  if (statsEl) stats(dt);
}
const BUB = C('#7fdcff').multiplyScalar(.6);

const beam = { to: V(0, 0, 0), k: 0 };
function aimBeam(t) { subIn.updateWorldMatrix(true, true); T.cannon.getWorldPosition(_v).addScaledVector(F.t, .85); T.beam.position.copy(_v); T.beam.lookAt(beam.to); const w = .09 * beam.k * (1 + .35 * Math.sin(t * 70)); T.beam.scale.set(w, w, _v.distanceTo(beam.to)); T.muzzle.position.copy(_v); T.muzzle.material.opacity = beam.k; T.hit.position.copy(beam.to); T.hit.material.opacity = beam.k * .8; T.hit.scale.setScalar(5 + Math.sin(t * 60) * 1.2); }
function fire(i, x, y, z, on = true) { local(STATION[i], x, y, z, beam.to); T.beam.visible = T.muzzle.visible = T.hit.visible = on; }

// ------------------------------------------------------------------ flow
let ui;
function timeline(phase, done) { if (S.tl) S.tl.kill(); S.phase = phase; const tl = S.tl = g.timeline({ onComplete: () => { if (S.tl === tl) S.tl = null; done && done(); } }); return tl; }
const setMusic = (v) => music && music.setVol(v, .5);
let quiet = false; const say = (n, o) => { if (!quiet) return snd(n, o); };

function title() { S.phase = 'title'; S.s = 24; S.i = -1; S.thrust = .3; S.beatRate = 1.1; shot('title', 0); ui.title(true); ui.hideEnd(); ui.map(null); }
function startMusic() { if (music) return; music = snd('music', { vol: .32, loop: true }); hum = snd('deep', { vol: .10, loop: true }); }
function start() { if (S.phase !== 'title') return; sfx.unlock(); startMusic(); S.phase = 'log'; S.log = true; ui.title(false); ui.log(true); snd('swoosh', { vol: .4 }); }
function openLog() { if (S.log || !['question', 'explain'].includes(S.phase)) return; S.log = true; ui.log(true); }
function logDone() { S.log = false; ui.log(false); if (S.phase === 'log') mission(); }
function mission() { S.phase = 'story'; S.i = -1; S.waitAt = performance.now(); shot('story', 1.8); ui.story(MISSION); ui.map(-1, S.results); }
function onward() { // a click on the story
  if (S.phase !== 'story' || performance.now() - S.waitAt < 500) return; ui.hideStory(); snd('click', { vol: .5 });
  if (S.i < 0) travel(0); else question();
}
function travel(i) {
  const tl = timeline('travel', () => arrive(i)); S.i = i; ui.map(i, S.results); ui.logBtn(false); setMusic(.36); S.beatRate = i === 4 ? 1.9 : 1.1;
  if (i > 0) open[i - 1] = Math.max(open[i - 1], .72);
  tl.call(() => { say('dive', { vol: .55 }); say('swoosh', { vol: .45 }); }, null, .05); tl.call(() => shot('chase', 2.2), null, 0);
  tl.to(S, { thrust: 1, duration: .8 }, 0); tl.to(S, { s: STATION[i], duration: i ? 6.4 : 4.2, ease: 'power2.inOut' }, .25); tl.to(S, { thrust: .25, duration: 1.4 }, '-=1.2');
  if (i > 0) tl.to(open, { [i - 1]: 1, duration: 1 }, .2);
}
function arrive(i) { const q = QUESTIONS[i]; S.phase = 'story'; S.s = STATION[i]; S.waitAt = performance.now(); shot('story', 2.2); ui.story({ name: q.place, story: q.story, n: i + 1 }); snd('alarm', { vol: .28 }); U.uFlash.value = .8; ui.alarm(1); }
function question() { S.phase = 'question'; shot('look', 2); setMusic(.16); ui.question(S.i); ui.logBtn(true); snd('swoosh', { vol: .35 }); }

function answer(k) {
  if (S.phase !== 'question' || S.log) return; const i = S.i, c = QUESTIONS[i].correct, ok = k === c; S.results[i] = ok; ui.reveal(k, c); ui.logBtn(false); snd(ok ? 'tone' : 'wrong', { vol: ok ? .6 : .5 }); ui.map(i, S.results); setMusic(.3);
  const tl = timeline('act', () => { S.phase = 'explain'; ui.explain(i, ok); ui.logBtn(true); shot('look', 1.3); });
  tl.call(() => { ui.hideCard(); shot('act', 1.1); }, null, 1.5);
  let t = 2.2;
  if (!ok) { // the reaction gets worse first
    tl.call(() => { if (quiet) return; ui.alarm(3); say('alarm', { vol: .5 }); S.shake = .34; U.uFlash.value = 1.4; say('hit', { vol: .5 }); }, null, t);
    if (i === 0) tl.to(sets[0], { lunge: 1, duration: .55, ease: 'power3.in' }, t).to(sets[0], { lunge: 0, duration: 1.1, ease: 'power2.out' }, t + .7);
    tl.call(() => { if (quiet) return; S.shake = .4; sparks.burst(sub.position, 40, '#ff8a30', 9, .5, .9); }, null, t + .6); t += 2.1;
  }
  heal[i](tl, t, ok);
}
const calmTo = (tl, i, t, ok, d = 1.6) => { tl.to(calm, { [i]: ok ? 1 : .8, duration: d, ease: 'power2.inOut' }, t); tl.to(open, { [i]: ok ? 1 : .8, duration: d + .4, ease: 'power2.inOut' }, t + .3); };
const zap = (tl, t, i, x, y, z, d = .5) => { tl.call(() => { fire(i, x, y, z); say('laser', { vol: .4, rate: .9 + Math.random() * .3 }); }, null, t); tl.fromTo(beam, { k: 0 }, { k: 1, duration: .08, immediateRender: false }, t); tl.to(beam, { k: 0, duration: .15 }, t + d - .15); tl.call(() => fire(i, x, y, z, false), null, t + d); };
const heal = [
  (tl, t, ok) => { const q = sets[0]; q.L.forEach((a, j) => { const h = t + Math.min(j, 3) * .42 + Math.max(0, j - 3) * .11, b = a.userData.b; if (j < 4) zap(tl, h, 0, b.x, b.y, b.z, .36); tl.to(a.userData, { a: 1.35, duration: .1 }, h + .16); tl.to(a.userData, { a: 0, duration: .12 }, h + .26); tl.call(() => { if (quiet) return; a.getWorldPosition(_w); sparks.burst(_w, 34, '#ffb040', 9, .6, 1.1); sparks.burst(_w, 14, '#ff4a20', 5, 1, .7); say('pop', { vol: .5, rate: .7 + Math.random() * .6 }); }, null, h + .26); }); calmTo(tl, 0, t + 1.6, ok); tl.to({}, { duration: .6 }); },
  (tl, t, ok) => { zap(tl, t, 1, 6.2, 1.6, 15, .5); zap(tl, t + .55, 1, -5.6, 3.4, 17, .5); calmTo(tl, 1, t + .5, ok, 2); tl.call(() => { if (quiet) return; say('relief', { vol: .5 }); for (let k = 0; k < 6; k++) { local(STATION[1], (Math.random() - .5) * 12, (Math.random() - .5) * 9, 14 + Math.random() * 8, _w); sparks.burst(_w, 9, '#7fe8ff', 4, .7, 2, { ring: true }); } }, null, t + 1.1); tl.to({}, { duration: 1 }); },
  (tl, t, ok) => { zap(tl, t, 2, 0, -2, 16, .7); tl.call(() => say('acid', { vol: .5 }), null, t); calmTo(tl, 2, t + .5, ok, 2.2); tl.call(() => { if (!quiet) say('relief', { vol: .45 }); }, null, t + 1.4); tl.to({}, { duration: .7 }); },
  (tl, t, ok) => { const q = sets[3]; tl.to(q, { drop: 1, duration: .75, ease: 'back.out(1.1)' }, t); tl.call(() => { if (quiet) return; S.shake = .22; say('injection', { vol: .9 }); say('power', { vol: .35 }); }, null, t + .4); tl.to(q.tip.material, { opacity: 1, duration: .3 }, t + .8); tl.to(q, { flow: 1, duration: .3 }, t + .8); calmTo(tl, 3, t + 1.2, ok, 1.8); tl.to(q, { flow: .12, duration: .8 }, t + 3.0); tl.to(q.tip.material, { opacity: .3, duration: .8 }, t + 3); },
  (tl, t, ok) => { tl.call(() => { if (quiet) return; say('relief', { vol: .6 }); local(STATION[4], 0, 0, 17, _w); sparks.burst(_w, 90, '#ff8fd8', 15, .7, 1.8); }, null, t + .3); tl.to(S, { beatRate: 1.05, duration: 2 }, t); calmTo(tl, 4, t, ok, 2); tl.to({}, { duration: .5 }); },
];
function next() { if (S.phase !== 'explain' || S.log) return; ui.hideCard(); const q = sets[3]; if (S.i === 3) g.to(q, { drop: 0, flow: 0, duration: .8, ease: 'power2.in' }); if (S.i < N - 1) travel(S.i + 1); else end(); }
function end() { S.phase = 'end'; ui.logBtn(false); ui.map(null); shot('end', 2); setMusic(.4); snd('cheer', { vol: .6 }); after(.9, () => { if (S.phase !== 'end') return; ui.end(S.results); snd('tone', { vol: .5 }); }); g.to(calm, { 4: 1, duration: 1 });
  for (let k = 0; k < 9; k++) after(.5 + k * .45, () => { if (S.phase !== 'end') return; local(S.s, 2 + Math.random() * 8, -3 + Math.random() * 7, 6 + Math.random() * 8, _w); sparks.burst(_w, 34, ['#ffc446', '#54f0ff', '#ff5fc0', '#5dff9e'][k % 4], 8, .6, 1.5); }); }
function reset() { S.results = QUESTIONS.map(() => null); for (let i = 0; i < N; i++) calm[i] = open[i] = 0; sets.forEach((q) => q.reset()); beam.k = 0; if (T.beam) T.beam.visible = T.muzzle.visible = T.hit.visible = false; }
function again() { if (S.phase !== 'end') return; reset(); title(); }
function skip() { const tl = S.tl; if (!tl) return; quiet = true; tl.progress(1, false); quiet = false; }
function click() { if (S.log) return; if (S.phase === 'story') onward(); else if (S.phase === 'travel') skip(); else if (S.phase === 'act' && S.tl && S.tl.time() > 1.6) skip(); }
addEventListener('pointerdown', (e) => { sfx.unlock(); if (!e.target.closest('button')) click(); });
addEventListener('keydown', (e) => { sfx.unlock(); if (e.repeat || (e.code !== 'Space' && e.code !== 'Enter')) return; if (['story', 'travel', 'act'].includes(S.phase) && !S.log) { e.preventDefault(); click(); } });

// ------------------------------------------------------------------ boot
let statsEl = null, sa = 0, sn = 0;
if (Q.has('stats')) { statsEl = document.createElement('pre'); statsEl.id = 'stats'; document.body.append(statsEl); }
function stats(dt) { sa += dt; sn++; if (sa > .5) { statsEl.textContent = `${(sn / sa).toFixed(0)} fps  calls ${info[0]}  tris ${(info[1] / 1000).toFixed(0)}k  q${quality} pr${loop.pr}`; sa = sn = 0; } }
ui = makeUI($('#ui'), { start, next, again, answer, openLog, logDone, logMode: () => S.phase !== 'log', click: () => { sfx.unlock(); snd('click', { vol: .4 }); }, mute: () => { sfx.muted = !sfx.muted; sfx.master.gain.setTargetAtTime(sfx.muted ? 0 : 1, sfx.ctx.currentTime, .03); return sfx.muted; } });
let loop;
async function boot() {
  const names = ['music', 'deep', 'beat', 'laser', 'dive', 'acid', 'alarm', 'power', 'tone', 'swoosh', 'hit', 'wrong', 'relief', 'click', 'pop', 'injection', 'cheer']; let done = 0; const total = names.length + 4, tick = () => ui.loading(Math.min(.98, ++done / total));
  const L = new GLTFLoader(), [a, b] = await Promise.all([L.loadAsync('./assets/models/sub.glb').then((x) => (tick(), tick(), x)), L.loadAsync('./assets/models/props.glb').then((x) => (tick(), x)), sfx.load(names, tick), document.fonts.load('900 20px Rubik', 'א'), document.fonts.load('700 20px Rubik', 'א')]);
  T.env = envMap(); buildSub(a.scene); buildSets(a.scene, b.scene);
  loop = runLoop({ renderer, update, onSlow: () => { if (!quality) return false; quality = 0; return true; }, resize: (w, h, pr) => { vw = w; vh = h; composer.setPixelRatio(pr); composer.setSize(w, h); bloom.setSize(w * pr / 2, h * pr / 2); const H = renderer.domElement.height; sparks.mat.uniforms.uH.value = H; world.dust.material.uniforms.uH.value = H; } });
  // draw every chamber once so no shader compiles during the show
  sets.forEach((q) => { q.o.visible = true; }); T.beam.visible = T.muzzle.visible = T.hit.visible = true; sets[3].pen.visible = true; const cull = []; scene.traverse((o) => { if (o.frustumCulled) { cull.push(o); o.frustumCulled = false; } }); frame(S.s, F); render(); renderer.compile(scene, cam); cull.forEach((o) => { o.frustumCulled = true; }); T.beam.visible = T.muzzle.visible = T.hit.visible = false;
  ui.loading(1); title(); window.__ready = true;
}
window.__game = { S, sets, calm, open, skip, answer, next, click, start, logDone, sub, cam, shot, get quality() { return quality; },
  goto(i, phase = 'story', ok = true) { ui.title(false); ui.log(false); S.log = false; ui.hideEnd(); ui.hideStory(); ui.hideCard(true); reset(); for (let k = 0; k < i; k++) { calm[k] = open[k] = 1; S.results[k] = k !== 1; } S.i = i; if (phase === 'travel') { S.s = i ? STATION[i - 1] : 24; travel(i); return; } S.s = STATION[i]; S.beatRate = i === 4 ? 1.9 : 1.1; ui.map(i, S.results);
    if (phase === 'end') { S.results[4] = true; calm[4] = 1; end(); return; } arrive(i); if (phase === 'story') return; S.waitAt = 0; onward(); if (phase === 'question') return; answer(ok ? QUESTIONS[i].correct : (QUESTIONS[i].correct + 1) % 4); if (phase === 'act') return; skip(); } };
boot().catch((e) => { console.error('boot failed', e); });
