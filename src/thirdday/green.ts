/**
 * Behind the small hole: a round room of stone whose roof fell in long ago. A basin with an islet, water that falls out of
 * the rock, a fig tree, and one wall that is too straight. The rock, the plants and their light were made in Blender (one
 * file, art/hollow.bin); here comes what moves.
 */
import * as THREE from 'three';
import { SPH, add, M } from '../island/kit';
import type { Look } from '../island/people';
import { blobShadow } from '../stage/light';
import { chance, plantsOf } from '../stage/outdoors';
import { Place } from '../stage/place';
import { freeScene } from '../stage/stage';
import type { Rect } from '../stage/walk';

interface Part { name: string; tex: string; n: number; c: number; wide: number; p: number; uv: number; i: number; l?: number; plant?: number; lo: number[]; size: number[]; ul: number[]; us: number[]; s: number }
interface Head { parts: Part[]; deep: { at: number; w: number; h: number; x: [number, number]; y: [number, number] }; floor: { at: number; w: number; d: number; x0: number; z0: number; cell: number }; pics: Record<string, [number, number]> }
export interface Hollow { head: Head; buf: ArrayBuffer; at: number; pics: Map<string, ImageBitmap> }
let loaded: Promise<Hollow> | null = null;
export const loadHollow = () => (loaded ??= (async () => {
  const r = await fetch(import.meta.env.BASE_URL + 'art/hollow.bin'); if (!r.ok) throw new Error(`hollow.bin: ${r.status}`);
  const buf = await new Response((await r.blob()).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(), n = new Uint32Array(buf, 0, 1)[0], at = 4 + n, head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head;
  const pics = new Map(await Promise.all(Object.entries(head.pics).map(async ([k, [o, l]]) => [k, await createImageBitmap(new Blob([new Uint8Array(buf, at + o, l)], { type: 'image/webp' }), { imageOrientation: 'flipY', premultiplyAlpha: 'none' })] as [string, ImageBitmap]))); return { head, buf, at, pics };
})().catch((e) => { loaded = null; throw e; }));

/** The water, the fig tree, the wall (in front of it the ground is dry only on the left), and the hole that leads out. */
export const POOL = { x: -3.45, z: 0.75 }, TREE = { x: 3.5, z: 2.9 }, WALL = { x: -1.0, y: 1.2, z: -7.0 }, GAP = { x: -2.0, z: 5.3 };
const HALF = { w: 5.7, d: 5.75 };
export const greenSolids = (): Rect[] => [{ x: 1, z: -1.95, w: 7.2, d: 5.7 }, { x: 0.95, z: -2.2, w: 7.9, d: 3.9 }, { x: 0.6, z: -5.2, w: 6.2, d: 1.4 }, { ...TREE, w: 0.4, d: 0.4 },
  { x: -5.5, z: 5.0, w: 1.6, d: 2 }, { x: -4.2, z: 5.7, w: 1.6, d: 0.6 }, { x: 5.2, z: 4.7, w: 1.8, d: 2.4 }, { x: 3.2, z: 5.6, w: 3.6, d: 0.7 }, { x: -5.3, z: -5.2, w: 1.8, d: 1.7 }, { x: 5.1, z: -4.8, w: 2, d: 2.4 }];
const NOISE = `float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);} float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float caustic(vec2 u,float t){vec2 p=mod(u,6.2832)-250.,q=p;float c=1.;for(int n=0;n<4;n++){float k=t*(1.-3.5/float(n+1));q=p+vec2(cos(k-q.x)+sin(k+q.y),sin(k-q.y)+cos(k+q.x));c+=1./length(vec2(p.x/(sin(q.x+k)/.005),p.y/(cos(q.y+k)/.005)));}return min(pow(abs(1.17-pow(c/4.,1.4)),8.),1.5);}
float tri(vec3 w){return n2(w.xy)+n2(w.zy+7.3)+n2(w.xz+3.1);} float grain(vec3 w){return .62+.13*tri(w*8.)+.09*tri(w*21.)+.05*tri(w*53.);}`, OUT = `
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`, LIGHT = 1.75;
const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z), SPOT = V(1.35, 0, -1.75), HOLE = V(-0.35, 8.6, 0.45), FALL = V(2.45, 0, -5.05), OAK = V(2.02, 0.36, -1.33);

export class Green extends Place {
  private t = { value: 0 }; /** Where the camera looks, and which way: rock in front of that is not drawn, so one sees into the room. */ private aimed = { value: new THREE.Vector3() }; private ahead = { value: new THREE.Vector3() }; private pics: THREE.Texture[] = []; private grid: Uint8Array; private f: Head['floor'];
  constructor(look: Look, d: Hollow) {
    super(look, { half: HALF, yaw: 0.12, pitch: 0.36, dist: 7.6, y: 1.35, x: [-3.4, 3], z: [-3, 2.6], eyes: true });
    const s = this.scene, { head, buf, at } = d; this.f = head.floor; this.grid = new Uint8Array(buf, at + this.f.at, this.f.w * this.f.d); s.background = new THREE.Color('#10160F'); s.add(new THREE.HemisphereLight('#DCEBCB', '#4C5A3C', 2.3)); const sun = new THREE.DirectionalLight('#FFF0C4', 1.5); sun.position.set(2, 8, 1); s.add(sun);
    const tex = new Map([...d.pics].map(([k, b]) => { const t = new THREE.Texture(b); t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = /rock|wall/.test(k) ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; this.pics.push(t); return [k, t] as const; }));
    for (const p of head.parts) s.add(this.part(p, buf, at, tex.get(p.tex)!));
    this.water(head.deep, new Uint8Array(buf, at + head.deep.at, head.deep.w * head.deep.h));
    // water out of a crack high in the rock
    this.flow([V(2.45, 3.75, -6.5), V(2.45, 3.72, -5.95), V(2.45, 3.4, -5.5), V(2.45, 2.2, -5.15), V(2.45, -0.1, -5.05)], 0.17, 1); this.flow([V(2.25, 3.7, -6.4), V(2.2, 3.5, -5.8), V(2.14, 2.2, -5.4), V(2.12, -0.1, -5.3)], 0.05, 1.4);
    // the block in the wall behind which one hears nothing but air
    const plug = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 0.3), new THREE.MeshBasicMaterial({ color: '#4A4E42' })); plug.geometry.userData.own = true; plug.position.set(-0.56, 1.7, -7.42); s.add(plug);
    // the fig tree on the dry side
    for (const p of head.parts) if (/NormalTree/.test(p.tex)) s.add(this.part(p, buf, at, tex.get(p.tex)!, true)); s.add(plantsOf([{ m: 'clover', x: 2.7, y: this.ground(2.7, 3.2), z: 3.2, ry: 1, s: 0.6 }])); const y = this.ground(TREE.x, TREE.z);
    for (let i = 0; i < 9; i++) { const a = i * 2.4; add(SPH(0.045, 8, 6), M('#5B3A66'), TREE.x + Math.cos(a) * 0.42, y + 1.35 + chance(i) * 0.8, TREE.z - 0.15 + Math.sin(a) * 0.6, s); } const shade = blobShadow(1.8, 1.5); shade.position.set(TREE.x, y + 0.03, TREE.z); s.add(shade);
    const sky = new THREE.Mesh(new THREE.CircleGeometry(7, 24).rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#A9CBDD', toneMapped: false })); sky.geometry.userData.own = true; sky.position.set(HOLE.x, 11.5, HOLE.z); s.add(sky);      // what one sees through the roof
    this.ray(); this.hero.put(GAP.x, GAP.z, 2.6); this.dog.put(-3.6, 2.2, 0.4); this.stand(); this.cut();
  }
  private mat(uniforms: Record<string, { value: unknown }>, vertexShader: string, fragment: string, more: THREE.ShaderMaterialParameters = {}) { return new THREE.ShaderMaterial({ uniforms: { t: this.t, ...uniforms }, vertexShader, fragmentShader: `${fragment}${OUT}`, ...more }); }
  /** A piece of the room: its light is already in its picture, or (plants) in every corner. */
  private part(p: Part, buf: ArrayBuffer, at: number, map: THREE.Texture, fig = false): THREE.Mesh {
    const g = new THREE.BufferGeometry(), size = V(p.size[0], p.size[1], p.size[2]), lo = V(p.lo[0], p.lo[1], p.lo[2]), bark = /Bark/.test(p.tex); g.userData.own = true; g.setAttribute('position', new THREE.BufferAttribute(new Uint16Array(buf, at + p.p, p.n * 4), 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, at + p.uv, p.n * 2), 2, true)); if (p.plant) g.setAttribute('lit', new THREE.BufferAttribute(new Uint8Array(buf, at + p.l!, p.n * 4), 4, true));
    let I: Uint32Array | Uint16Array = p.wide ? new Uint32Array(buf, at + p.i, p.c) : new Uint16Array(buf, at + p.i, p.c);
    if (fig) {      // the smaller tree of the islet once more, on the dry side and a little bigger
      const P = new Uint16Array(buf, at + p.p, p.n * 4), near = (v: number) => { const [x, y, z] = [0, 1, 2].map((k) => lo.getComponent(k) + (P[v * 4 + k] / 65535) * size.getComponent(k)); return x > 1.68 && x < 2.9 && z > -2.4 && z < -0.7 && y > 0.8 - Math.max(0, 0.5 - Math.hypot(x - 2.02, z + 1.33)) && y < 3; }; I = I.filter((_, i) => near(I[i - (i % 3)])); lo.sub(OAK).multiplyScalar(1.3).add(V(TREE.x, this.ground(TREE.x, TREE.z) - 0.16, TREE.z)); size.multiplyScalar(1.3);
    }
    g.setIndex(new THREE.BufferAttribute(I, 1)); g.boundingSphere = new THREE.Sphere(lo.clone().addScaledVector(size, 0.5), size.length() / 2);
    const sway = 'float s=.018*smoothstep(0.,1.5,w.y); w.x+=s*sin(t*1.3+w.z*2.+w.y*1.5); w.z+=s*cos(t*1.1+w.x*2.3);', o = new THREE.Mesh(g, this.mat({ map: { value: map }, lo: { value: lo }, sz: { value: size }, ul: { value: new THREE.Vector2(p.ul[0], p.ul[1]) }, us: { value: new THREE.Vector2(p.us[0], p.us[1]) }, k: { value: p.s * LIGHT * (fig ? 0.5 : 1) }, spot: { value: SPOT }, aimed: this.aimed, ahead: fig ? { value: V(0, 0, 0) } : this.ahead },
      `uniform float t; uniform vec3 lo,sz; uniform vec2 ul,us; varying vec2 u; varying vec3 w; ${p.plant ? 'attribute vec4 lit; varying vec3 l;' : ''} void main(){ w=lo+position.xyz*sz; u=ul+uv*us; ${p.plant ? `l=pow(lit.rgb,vec3(2.2))+.035/float(${p.s.toFixed(3)}); ${bark ? '' : sway}` : ''} gl_Position=projectionMatrix*viewMatrix*vec4(w,1.); }`,
      `uniform sampler2D map; uniform float k,t; uniform vec3 spot,aimed,ahead; varying vec2 u; varying vec3 w; ${p.plant ? 'varying vec3 l;' : ''} ${NOISE} void main(){ if(w.y>1.3&&dot(w-aimed,ahead)<-1.4) discard; vec4 c=texture2D(map,u); ${p.plant ? `${bark ? '' : 'if(c.a<.45) discard;'} vec3 a=c.rgb*l*k*${/Leaves_T/.test(p.tex) ? '1.5' : '1.1'};` : `vec3 a=c.rgb*k*grain(w); float lu=dot(a,vec3(.3,.6,.1)); a=max(mix(vec3(lu),a,1.3),0.)*mix(.6,1.2,smoothstep(.02,.45,lu))*vec3(1.07,1.,.92); float near=exp(-pow(length(w.xz-spot.xz)/3.1,2.)), cs=caustic(w.xz*2.1+vec2(0.,w.y),t); a*=1.+step(w.y,.02)*cs*(.5+1.8*near); a+=a*vec3(.4,1.,1.05)*smoothstep(3.6,.1,w.y)*step(.02,w.y)*cs*.55;`} a/=1.+.3*max(a.r,max(a.g,a.b)); gl_FragColor=vec4(a,1.);`, { side: p.plant ? THREE.DoubleSide : THREE.FrontSide })); return o;
  }
  private water(d: Head['deep'], data: Uint8Array) {
    const deep = new THREE.DataTexture(new Uint8Array(data), d.w, d.h, THREE.RedFormat); deep.magFilter = deep.minFilter = THREE.LinearFilter; deep.unpackAlignment = 1; deep.needsUpdate = true; this.pics.push(deep); const g = new THREE.PlaneGeometry(d.x[1] - d.x[0], d.y[1] - d.y[0]).rotateX(-Math.PI / 2).translate((d.x[0] + d.x[1]) / 2, 0, -(d.y[0] + d.y[1]) / 2); g.userData.own = true;
    const m = new THREE.Mesh(g, this.mat({ deep: { value: deep }, a: { value: new THREE.Vector4(d.x[0], d.y[0], d.x[1] - d.x[0], d.y[1] - d.y[0]) }, fall: { value: FALL }, spot: { value: SPOT } }, 'varying vec3 w; void main(){ w=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `varying vec3 w; uniform float t; uniform sampler2D deep; uniform vec4 a; uniform vec3 fall,spot; ${NOISE}
float hgt(vec2 p){ float r=length(p-fall.xz); return .5*n2(p*2.2+vec2(t*.22,t*.13))+.3*n2(p*5.-vec2(t*.4,-t*.3))+.12*n2(p*11.+t*.7)+.42*sin(r*13.-t*8.)*exp(-r*1.15); }
void main(){ vec2 p=w.xz; float e=.03, h0=hgt(p); vec3 N=normalize(vec3((h0-hgt(p+vec2(e,0)))*.13/e,1.,(h0-hgt(p+vec2(0,e)))*.13/e)), v=normalize(cameraPosition-w), r=reflect(-v,N); r.y=abs(r.y);
  float z=texture2D(deep,vec2((p.x-a.x)/a.z,(-p.y-a.y)/a.w)+N.xz*.01).r*2.5-.5, f=.03+.97*pow(1.-max(dot(N,v),0.),4.5), sun=exp(-pow(length(p-spot.xz)/2.7,2.)), fallen=exp(-length(p-fall.xz)*2.4);
  vec3 body=mix(vec3(.05,.50,.50),vec3(.004,.105,.27),smoothstep(.05,1.25,z))*(.30+1.15*sun), sky=mix(vec3(.05,.07,.05),vec3(.9,1.1,.9),smoothstep(.72,.98,r.y)); float al=mix(clamp(1.-exp(-max(z,0.)*2.),0.,.9),1.,f), foam=smoothstep(.09,.0,z+.05*sin(t*1.2+n2(p*4.)*6.))*.35+fallen*smoothstep(.35,.8,n2(p*14.+t*3.))*1.1;
  vec3 c=mix(body,sky,f*.8)+foam*vec3(.75,.9,.85)*(.35+1.4*sun); al=max(al,foam*.8); c+=vec3(1.,.95,.8)*pow(max(dot(r,normalize(vec3(-.45,.88,.17))),0.),500.)*9.*sun; gl_FragColor=vec4(c*${LIGHT.toFixed(2)},al);`, { transparent: true, depthWrite: false })); m.renderOrder = 2; this.scene.add(m);
  }
  private flow(P: THREE.Vector3[], w: number, k: number) {
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 26, w, 7); g.userData.own = true; const o = new THREE.Mesh(g, this.mat({ k: { value: k } }, 'varying vec2 u; varying float f; void main(){ u=uv; vec4 q=modelViewMatrix*vec4(position,1.); f=abs(dot(normalize(normalMatrix*normal),normalize(-q.xyz))); gl_Position=projectionMatrix*q; }',
      `varying vec2 u; varying float f; uniform float t,k; ${NOISE} void main(){ float s=n2(vec2(u.y*9.,u.x*5.*k-t*4.6))*.6+n2(vec2(u.y*21.,u.x*11.*k-t*7.))*.4; gl_FragColor=vec4(mix(vec3(.4,.7,.7),vec3(2.1,2.4,2.3),smoothstep(.42,.75,s)),(.25+.75*smoothstep(.35,.7,s))*mix(.5,.9,f)*smoothstep(0.,.05,u.x));`, { transparent: true, depthWrite: false })); o.renderOrder = 3; this.scene.add(o);
  }
  /** The sun falls through where the roof was. */
  private ray() {
    const g = new THREE.CylinderGeometry(2.1, 2.35, 1, 40, 1, true, Math.PI), P = g.attributes.position; g.userData.own = true; for (let i = 0; i < P.count; i++) { const c = SPOT.clone().lerp(HOLE, P.getY(i) + 0.5); P.setXYZ(i, c.x + P.getX(i), c.y, c.z + P.getZ(i)); } g.computeVertexNormals(); g.computeBoundingSphere();
    const o = new THREE.Mesh(g, this.mat({}, 'varying vec2 u; varying vec3 w; varying vec3 n; void main(){ u=uv; w=position; n=normal; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }', `varying vec2 u; varying vec3 w,n; uniform float t; ${NOISE} void main(){ float f=abs(dot(normalize(n),normalize(cameraPosition-w))), s=.45+1.5*n2(vec2(u.x*26.,t*.07))*n2(vec2(u.x*9.+3.,t*.05)); gl_FragColor=vec4(vec3(1.,.93,.74)*s*pow(f,1.6)*smoothstep(0.,.35,u.y)*mix(.35,1.,u.y)*.38,1.);`, { transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); o.renderOrder = 4; this.scene.add(o);
  }
  /** How high the floor is here. */
  ground(x: number, z: number): number { const f = this.f, u = Math.min(f.w - 1.01, Math.max(0, (x - f.x0) / f.cell)), v = Math.min(f.d - 1.01, Math.max(0, (z - f.z0) / f.cell)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, q = (m: number, n: number) => this.grid[n * f.w + m] / 70 - 2; return (q(i, j) * (1 - a) + q(i + 1, j) * a) * (1 - b) + (q(i, j + 1) * (1 - a) + q(i + 1, j + 1) * a) * b; }
  private stand() { for (const a of [this.hero, this.dog]) a.at.y = Math.max(-0.35, this.ground(a.at.x, a.at.z)); }
  sitDown(x: number, z: number) { this.hero.put(x, z, -0.9); this.hero.hold('sit'); }
  /** The room is round: the camera stays on this side of the rock, and over the floor. */
  protected override inside(p: THREE.Vector3) { const r = Math.hypot(p.x / 4.7, p.z / 4.9); if (r > 1) { p.x /= r; p.z /= r; } p.y = Math.max(p.y, Math.max(0, this.ground(p.x, p.z)) + 0.45); }
  protected solidRects() { return greenSolids(); }
  protected live(dt: number) { this.t.value += dt; this.stand(); if (this.free) this.ahead.value.set(0, 0, 0); else this.camera.getWorldDirection(this.ahead.value).setY(0).normalize(); this.aimed.value.set(this.cam.x, 0, this.cam.z); }
  dispose() { freeScene(this.scene); for (const t of this.pics) t.dispose(); }
}
