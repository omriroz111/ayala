// The inside of the body: one long living tunnel with five chambers, and everything that floats in it.
import * as THREE from 'three';
import { clamp, lerp } from './engine.js';
const V = (x, y, z) => new THREE.Vector3(x, y, z), C = (h) => new THREE.Color(h);

export const STATION = [70, 165, 260, 355, 450], GATE = 34, LEN = 540;
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// ------------------------------------------------------------------ path and frames
const PTS = [V(0, 0, 0), V(6, 0, 60), V(-6, -4, 125), V(-32, -8, 185), V(-46, -20, 250), V(-28, -32, 315), V(8, -34, 370), V(34, -26, 430), V(30, -16, 495), V(8, -12, 555)];
export const curve = new THREE.CatmullRomCurve3(PTS, false, 'centripetal'); curve.arcLengthDivisions = 1500;
const L = curve.getLength(), UP = V(0, 1, 0);
export function frame(s, out) {
  const u = clamp(s / L, 0, 1);
  curve.getPointAt(u, out.p); curve.getTangentAt(u, out.t); if (s < 0) out.p.addScaledVector(out.t, s); else if (s > L) out.p.addScaledVector(out.t, s - L);
  out.x.crossVectors(UP, out.t).normalize(); out.y.crossVectors(out.t, out.x); return out;
}
export const mkFrame = () => ({ p: V(0, 0, 0), t: V(0, 0, 1), x: V(1, 0, 0), y: V(0, 1, 0) });
/** local coordinates (x: left when looking forward, y: up, z: forward) around arc position s */
const _f = mkFrame();
export function local(s, x, y, z, out) { frame(s, _f); return out.copy(_f.p).addScaledVector(_f.x, x).addScaledVector(_f.y, y).addScaledVector(_f.t, z); }

// ------------------------------------------------------------------ colours: [dark flesh, bright flesh, veins and rims, fog]
export const THEME = [
  ['#2a0730', '#c02a86', '#48f0ff', '#12041f'],   // throat
  ['#06183f', '#2f63e6', '#6dfbff', '#040c26'],   // lungs
  ['#1f2405', '#c98a16', '#c8ff4a', '#0d1406'],   // stomach
  ['#3a0418', '#d81f4c', '#ffb545', '#1c0312'],   // blood vessel
  ['#210845', '#8a35e8', '#ff6fc4', '#0e0428'],   // heart
].map((a) => a.map(C));
const HOT = [C('#4a0503'), C('#ff2a12'), C('#ffb060'), C('#210303')];

// ------------------------------------------------------------------ tileable noise: r clouds, g ridges, b cells
function noiseTexture(n = 512) {
  const rnd = (() => { let s = 7; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();
  const grid = (f) => { const g = new Float32Array(f * f).map(rnd); return (x, y) => { x *= f; y *= f; const i = Math.floor(x), j = Math.floor(y); let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const G = (p, q) => g[((q % f) + f) % f * f + ((p % f) + f) % f]; return lerp(lerp(G(i, j), G(i + 1, j), a), lerp(G(i, j + 1), G(i + 1, j + 1), a), b); }; };
  const A = [4, 8, 16, 32, 64].map(grid), B = [3, 6, 12, 24].map(grid), W = [4, 8].map(grid), pts = [], k = 24;
  for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) pts.push([(i + .15 + .7 * rnd()) / k, (j + .15 + .7 * rnd()) / k]);
  // veins: even-width lines along the middle contour of two smooth fields
  const fld = [new Float32Array(n * n), new Float32Array(n * n)];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = x / n, v = y / n, wx = u + (W[0](u, v) - .5) * .12, wy = v + (W[1](u, v) - .5) * .08; fld[0][y * n + x] = B[0](wx, wy) * .72 + B[1](wx, wy) * .28; fld[1][y * n + x] = B[1](wy, wx) * .75 + B[2](wy, wx) * .25; }
  const line = (f, x, y, w) => { const q = (a, b) => f[((y + b + n) % n) * n + (x + a + n) % n], c = q(0, 0), gr = Math.hypot(q(1, 0) - q(-1, 0), q(0, 1) - q(0, -1)) / 2 + .0016; return 1 - clamp(Math.abs(c - .5) / gr / w, 0, 1); };
  const d = new Uint8Array(n * n * 4);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const u = x / n, v = y / n; let a = 0, w = .5; for (const g of A) { a += g(u, v) * w; w *= .5; }
    const r = Math.max(line(fld[0], x, y, 10), line(fld[1], x, y, 6) * .97);
    let d1 = 9, d2 = 9; const ci = Math.floor(u * k), cj = Math.floor(v * k);
    for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const P = pts[((cj + q + k) % k) * k + (ci + p + k) % k]; let dx = Math.abs(P[0] - u), dy = Math.abs(P[1] - v); dx = Math.min(dx, 1 - dx); dy = Math.min(dy, 1 - dy); const e = Math.hypot(dx, dy) * k; if (e < d1) { d2 = d1; d1 = e; } else if (e < d2) d2 = e; }
    const i = (y * n + x) * 4; d[i] = a * 255; d[i + 1] = clamp(r, 0, 1) * 255; d[i + 2] = clamp((d2 - d1) * 1.4, 0, 1) * 255; d[i + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// ------------------------------------------------------------------ uniforms shared by every body shader
export const U = {
  uT: { value: 0 }, uNoise: { value: null }, uFog: { value: C('#12041f') }, uDen: { value: .017 },
  uSub: { value: V(0, 0, 0) }, uDir: { value: V(0, 0, 1) }, uLamp: { value: 1 },
  uGlowP: { value: V(0, 0, 0) }, uGlowC: { value: C('#000000') }, uFlash: { value: 0 },
  uCalm: { value: [0, 0, 0, 0, 0] }, uOpen: { value: [0, 0, 0, 0, 0] }, uBeat: { value: 0 },
};
const LIGHT = `
uniform vec3 uSub,uDir,uGlowP,uGlowC,uFog;uniform float uLamp,uDen,uFlash,uT;
vec3 lamp(vec3 p,vec3 n){vec3 d=p-uSub;float r=max(.01,length(d));d/=r;float c=smoothstep(.55,.97,dot(d,uDir));float w=max(0.,dot(n,-d));
  vec3 o=vec3(.75,.93,1.)*uLamp*(c*3.4/(1.+r*r*.004)+1.5/(1.+r*r*.03))*(w*.85+.15);
  vec3 g=uGlowP-p;float q=max(.01,length(g));o+=uGlowC*(max(0.,dot(n,g/q))*.8+.2)*9./(1.+q*q*.03);return o;}
vec3 fogged(vec3 c,float z){float f=exp(-uDen*uDen*z*z);return mix(uFog*(1.+uFlash*1.5)+vec3(.25,.01,0.)*uFlash,c,f);}`;

export const radius = (s) => {
  let r = 10; const w = [15, 17, 19, 14, 20];
  STATION.forEach((c, i) => { const k = smooth(c - 34, c - 12, s) * (1 - smooth(c + 14, c + GATE, s)); r = lerp(r, w[i], k); }); return r;
};
export const zone = (s) => clamp((s - STATION[0] - 48) / 95 + .5, 0, 4);  // 0..4, half way at each gate

function tunnelMesh() {
  const S0 = -80, N = Math.floor((LEN - S0) / 1.1), K = 64, pos = [], st = [], tan = [], idx = [], f = mkFrame(), v = V(0, 0, 0);
  for (let i = 0; i <= N; i++) {
    const s = S0 + i / N * (LEN - S0), R = radius(s), z = zone(s), zi = Math.round(z), soft = 1 - Math.abs(z - zi) * 1.4; frame(s, f);
    for (let k = 0; k <= K; k++) {
      const a = k / K * Math.PI * 2, wob = Math.sin(a * 2 + s * .11) * .05 + Math.sin(a * 3 - s * .17 + 1) * .045 + Math.sin(a * 5 + s * .31) * .02;
      let e = 0;
      if (zi === 0) e = -.07 * Math.pow(.5 + .5 * Math.sin(s * .95), 3); else if (zi === 1) e = -.06 * Math.pow(.5 + .5 * Math.sin(s * 1.25), 2);
      else if (zi === 2) e = -.13 * Math.pow(.5 + .5 * Math.sin(a * 11 + Math.sin(s * .16) * 2.2), 2); else if (zi === 3) e = .02 * Math.sin(a * 4 + s * .2); else e = -.1 * Math.pow(Math.abs(Math.sin(a * 5 + s * .14) * Math.sin(a * 4 - s * .19)), .7);
      const r = R * (1 + wob + e * soft); v.copy(f.p).addScaledVector(f.x, Math.cos(a) * r).addScaledVector(f.y, Math.sin(a) * r * .92); pos.push(v.x, v.y, v.z); st.push(s, k / K); tan.push(f.t.x, f.t.y, f.t.z);
      if (i < N && k < K) { const o = i * (K + 1) + k; idx.push(o, o + 1, o + K + 1, o + 1, o + K + 2, o + K + 1); }
    }
  }
  const full = new THREE.BufferGeometry(); full.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); full.setAttribute('st', new THREE.Float32BufferAttribute(st, 2)); full.setAttribute('tan', new THREE.Float32BufferAttribute(tan, 3)); full.setIndex(idx); full.computeVertexNormals();
  const n = full.attributes.normal; for (let i = 0; i <= N; i++) { const a = i * (K + 1), b = a + K; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); }
  const cx = new Float32Array(pos.length); for (let i = 0; i <= N; i++) { frame(S0 + i / N * (LEN - S0), f); for (let k = 0; k <= K; k++) { const o = (i * (K + 1) + k) * 3; cx[o] = f.p.x; cx[o + 1] = f.p.y; cx[o + 2] = f.p.z; } }
  full.setAttribute('mid', new THREE.BufferAttribute(cx, 3));
  const mat = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uPal: { value: [].concat(...THEME.map((t) => t.slice(0, 3))) }, uHot: { value: HOT.slice(0, 3) } },
    vertexShader: `attribute vec2 st;attribute vec3 mid,tan;varying vec3 vP,vN,vT;varying vec2 vS;varying float vZ,vH,vG;uniform float uOpen[5],uCalm[5],uT,uBeat;
void main(){vS=st;vec3 p=position;float g=0.,h=0.;
 for(int i=0;i<5;i++){float c=${STATION[0]}.+95.*float(i);float w=exp(-pow((st.x-c-${GATE}.)/7.,2.));g+=w*(1.-uOpen[i]);h+=(1.-uCalm[i])*smoothstep(c-46.,c-24.,st.x)*(1.-smoothstep(c+44.,c+52.,st.x));}
 float puff=g*(.80+.05*sin(uT*3.)+.05*sin(st.y*50.27+st.x*.4))+.03*h*sin(uT*2.2+st.x*.35)+.025*uBeat;
 p=mix(p,mid,puff);vP=p;vN=normal;vT=tan;vH=h;vG=g;vec4 m=viewMatrix*vec4(p,1.);vZ=-m.z;gl_Position=projectionMatrix*m;}`,
    fragmentShader: `precision highp float;varying vec3 vP,vN,vT;varying vec2 vS;varying float vZ,vH,vG;uniform sampler2D uNoise;uniform vec3 uPal[15],uHot[3];${LIGHT}
vec3 pal(int j,float z){float a=floor(z);float f=smoothstep(.25,.75,z-a);int i=int(a);vec3 A=uPal[0],B=uPal[0];for(int k=0;k<5;k++){if(k==i)A=uPal[k*3+j];if(k==i+1||(k==4&&i>=4))B=uPal[k*3+j];}return mix(A,B,f);}
void main(){float z=clamp((vS.x-${STATION[0]}.-48.)/95.+.5,0.,4.);vec2 u=vec2(vS.y*4.,vS.x*.042);
 vec4 a=texture2D(uNoise,u),b=texture2D(uNoise,u*vec2(3.,3.1)+.37);float ridge=a.g,cell=b.b;
 float cs=smoothstep(0.,.55,cell);vec3 V=normalize(cameraPosition-vP),N=normalize(vN);if(dot(N,V)<0.)N=-N;
 vec3 Ts=normalize(vT-N*dot(vT,N)),Ta=cross(N,Ts);vec2 u2=u*vec2(3.,3.1)+.37;const float e=.004;
 vec2 g1=vec2(texture2D(uNoise,u+vec2(e,0.)).r,texture2D(uNoise,u+vec2(0.,e)).r)-a.r,g2=vec2(texture2D(uNoise,u2+vec2(e*2.,0.)).b,texture2D(uNoise,u2+vec2(0.,e*2.)).b)-b.b;
 float sd=dot(cross(vT,N),Ta)>0.?1.:-1.;vec2 gr=g1*6.+g2*.26;N=normalize(N-Ta*gr.x*sd-Ts*gr.y);
 vec3 dark=mix(pal(0,z),uHot[0],vH*.75),lit=mix(pal(1,z),uHot[1],vH*.7),glow=mix(pal(2,z),uHot[2],vH*.65);
 vec3 al=mix(dark,lit,smoothstep(.25,.8,a.r)*.85+cs*.08);float ao=(cs*.12+.88)*(.45+.55*smoothstep(.2,.6,a.r));
 vec3 L=lamp(vP,N);float fr=pow(clamp(1.-dot(N,V),0.,1.),3.);
 vec3 c=al*(L*.62+.07)*ao;c+=glow*pow(max(0.,dot(reflect(-V,N),normalize(uSub-vP))),18.)*.12*uLamp/(1.+length(uSub-vP)*.06);
 float vein=smoothstep(.60,.84,ridge),flow=.35+.65*pow(.5+.5*sin(vS.x*.22-uT*2.4+a.r*5.),3.);
 c=mix(c,c*.6,smoothstep(.0,.6,ridge)*.5);c+=glow*vein*flow*(1.5+vH*.3);c+=lit*fr*.16;c+=glow*fr*cell*.10;c+=uHot[1]*vG*(.35+.25*sin(uT*4.))*.6;
 gl_FragColor=vec4(clamp(fogged(c,vZ),0.,12.),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
  const g = new THREE.Group(), per = 41 * (K) * 6; // pieces, so what is out of sight is not drawn
  for (let o = 0; o < idx.length; o += per) { const q = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'st', 'mid', 'tan']) q.setAttribute(k, full.attributes[k]); q.setIndex(idx.slice(o, o + per)); const m = V(0, 0, 0); let c = 0; for (let i = o; i < Math.min(o + per, idx.length); i += 97) { m.x += pos[idx[i] * 3]; m.y += pos[idx[i] * 3 + 1]; m.z += pos[idx[i] * 3 + 2]; c++; } m.divideScalar(c); q.boundingSphere = new THREE.Sphere(m, 36); g.add(new THREE.Mesh(q, mat)); }
  return g;
}

/** glowing flesh for hearts, lungs, cells and allergens */
export function organic(col, rim, { emis = 0, inst = false, alpha = 1, rimK = 1.2, spec = .6, tex = 1 } = {}) {
  const u = { ...U, uCol: { value: C(col) }, uRim: { value: C(rim) }, uE: { value: emis }, uA: { value: alpha }, uPuff: { value: 0 }, uShiver: { value: 0 }, uK: { value: rimK }, uSp: { value: spec }, uX: { value: tex } };
  return new THREE.ShaderMaterial({ uniforms: u, transparent: alpha < 1, depthWrite: alpha >= 1,
    vertexShader: `attribute vec4 ao;varying vec3 vP,vN,vO;varying float vZ,vA;uniform float uPuff,uShiver,uT;
void main(){vec3 p=position+normal*(uPuff+uShiver*sin(uT*31.+position.y*9.+position.x*7.));vO=position;mat4 m=modelMatrix;
#ifdef USE_INSTANCING
 m=m*instanceMatrix;
#endif
 vec4 w=m*vec4(p,1.);vP=w.xyz;vN=normalize(mat3(m)*normal);vA=ao.r;vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}`,
    fragmentShader: `precision highp float;varying vec3 vP,vN,vO;varying float vZ,vA;uniform vec3 uCol,uRim;uniform float uE,uA,uK,uSp,uX;uniform sampler2D uNoise;${LIGHT}
void main(){vec3 N=normalize(vN),V=normalize(cameraPosition-vP);if(!gl_FrontFacing)N=-N;float n=texture2D(uNoise,vO.xy*.31+vO.z*.17).r;
 vec3 al=uCol*(1.-uX*.45+uX*.9*n);vec3 L=lamp(vP,N);float f=pow(clamp(1.-dot(N,V),0.,1.),2.6);
 vec3 key=vec3(.45,.55,.7)*max(0.,N.y*.6+.4);vec3 c=al*(L*.8+key)*vA+al*uE;c+=uRim*f*uK*(.35+.65*vA);
 c+=vec3(.8,.95,1.)*pow(max(0.,dot(reflect(-V,N),normalize(uSub-vP+vec3(0.,3.,0.)))),40.)*uSp*uLamp;
 gl_FragColor=vec4(clamp(fogged(c,vZ),0.,12.),uA);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
}
export const asAO = (g) => { const c = g.attributes.color, n = g.attributes.position.count, a = new Float32Array(n * 4).fill(1); if (c) for (let i = 0; i < n; i++) a[i * 4] = c.getX(i); g.deleteAttribute('color'); g.setAttribute('ao', new THREE.BufferAttribute(a, 4)); return g; };

/** soft round glow, always facing the camera */
let dot;
export function halo(color, size, k = 1) {
  if (!dot) { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.18, 'rgba(255,255,255,.55)'); g.addColorStop(.45, 'rgba(255,255,255,.14)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); dot = new THREE.CanvasTexture(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dot, color, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: k, fog: false })); s.scale.setScalar(size); return s;
}

// ------------------------------------------------------------------ dust in the water, wrapped around the camera by the shader
function plankton(n = 420) {
  const g = new THREE.BufferGeometry(), p = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { p[i * 3] = Math.random(); p[i * 3 + 1] = Math.random(); p[i * 3 + 2] = Math.random(); k[i] = Math.random(); }
  g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('k', new THREE.BufferAttribute(k, 1));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { ...U, uH: { value: 768 }, uC: { value: C('#8ff') } },
    vertexShader: `attribute float k;uniform float uT,uH;varying float vA;void main(){vec3 b=vec3(36.);vec3 p=position*b+vec3(sin(uT*.3+k*40.),uT*(.2+k*.4),cos(uT*.25+k*60.));p=mod(p-cameraPosition,b)-b*.5+cameraPosition;vec4 v=viewMatrix*vec4(p,1.);float z=-v.z;vA=smoothstep(1.,4.,z)*(1.-smoothstep(12.,18.,z))*(.25+.75*k*k);gl_PointSize=min(uH*(.03+.09*k*k)/max(z,.5),uH*.03);gl_Position=projectionMatrix*v;}`,
    fragmentShader: `varying float vA;uniform vec3 uC;void main(){float d=length(gl_PointCoord-.5)*2.;gl_FragColor=vec4(uC*vA*smoothstep(1.,.1,d)*.55,1.);}` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}

// ------------------------------------------------------------------ sparks and bubbles
export class Sparks {
  constructor(n = 700) {
    this.n = n; this.i = 0; this.p = new Float32Array(n * 3); this.c = new Float32Array(n * 3); this.a = new Float32Array(n * 2); this.v = new Float32Array(n * 3); this.d = new Float32Array(n * 4); // life, max, size, drag
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.p, 3)); g.setAttribute('col', new THREE.BufferAttribute(this.c, 3)); g.setAttribute('a', new THREE.BufferAttribute(this.a, 2));
    this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 768 } },
      vertexShader: `attribute vec3 col;attribute vec2 a;uniform float uH;varying vec3 vC;varying float vR;void main(){vC=col;vR=step(0.,a.y);vec4 v=viewMatrix*vec4(position,1.);gl_PointSize=a.x<=0.?0.:min(uH*a.x/max(-v.z,.5),uH*.2);gl_Position=projectionMatrix*v;}`,
      fragmentShader: `varying vec3 vC;varying float vR;void main(){vec2 q=gl_PointCoord-.5;float d=length(q)*2.;float s=smoothstep(1.,0.,d);float dotk=s*s+smoothstep(.35,0.,d);float ring=smoothstep(1.,.86,d)*smoothstep(.55,.95,d)*.8+smoothstep(.3,0.,length(q-vec2(-.18,-.18))*2.)*.8;gl_FragColor=vec4(vC*mix(ring,dotk,vR),1.);}` });
    this.o = new THREE.Points(g, this.mat); this.o.frustumCulled = false;
  }
  add(x, y, z, vx, vy, vz, col, size, life, { drag = 1.6, ring = false } = {}) {
    const i = this.i = (this.i + 1) % this.n; this.p.set([x, y, z], i * 3); this.v.set([vx, vy, vz], i * 3); this.c.set([col.r, col.g, col.b], i * 3); this.d.set([life, life, size, drag], i * 4); this.a[i * 2 + 1] = ring ? -1 : 1;
  }
  burst(p, n, col, speed = 5, size = .5, life = 1, o) { const c = C(col); for (let i = 0; i < n; i++) { const z = Math.random() * 2 - 1, a = Math.random() * 6.283, r = Math.sqrt(1 - z * z), s = speed * (.3 + .7 * Math.random()); this.add(p.x, p.y, p.z, r * Math.cos(a) * s, r * Math.sin(a) * s, z * s, c, size * (.4 + .8 * Math.random()), life * (.5 + .7 * Math.random()), o); } }
  update(dt) {
    const { p, v, d, a } = this;
    for (let i = 0; i < this.n; i++) { const l = d[i * 4]; if (l <= 0) { a[i * 2] = 0; continue; } d[i * 4] = l - dt; const k = Math.exp(-d[i * 4 + 3] * dt), t = Math.max(0, l / d[i * 4 + 1]), ring = a[i * 2 + 1] < 0; for (let j = 0; j < 3; j++) { v[i * 3 + j] *= k; p[i * 3 + j] += v[i * 3 + j] * dt; } if (ring) p[i * 3 + 1] += dt * 1.1; a[i * 2] = d[i * 4 + 2] * Math.min(1, t * 2.4) * Math.min(1, (1 - t) * 8 + .2); }
    this.g.attributes.position.needsUpdate = this.g.attributes.col.needsUpdate = this.g.attributes.a.needsUpdate = true;
  }
}

export function buildWorld(scene) {
  U.uNoise.value = noiseTexture(); const t = tunnelMesh(), dust = plankton(); scene.add(t, dust); return { tunnel: t, dust };
}
const _a = C('#000'), _b = C('#000');
export function themeAt(s, j, out) { const z = zone(s), i = Math.min(3, Math.floor(z)), f = smooth(.25, .75, z - i); return out.copy(_a.copy(THEME[i][j]).lerp(_b.copy(THEME[i + 1][j]), f)); }
export { smooth, HOT, C, V };
