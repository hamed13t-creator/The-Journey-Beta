/**
 * Trees, bushes, ferns, reeds and rocks, made in Blender for this island; a few small flowers and grasses are from Quaternius'
 * "Stylized Nature MegaKit" (CC0, quaternius.com; packed by scripts/art/build-nature.mjs). Every model is drawn as instances
 * (one or two draw calls for all its copies). Leaves are darker inside and below, and the light shines through them.
 * If the files cannot be loaded, the island keeps its simple code-built trees.
 */
import * as THREE from 'three';
import { look } from './kit';
import { earth } from './earth';

interface Part { r: number; v: number; i: number; p: number; nn: number; c: number; /** Places in the sheet of leaves. */ u?: number; /** Places in the picture of bark (metres). */ t?: number; /** A model of the first pack: painted by the game. */ old?: number; x: number }
interface Head { n: string; h: number; solid?: Part; leaf?: Part }
export type ModelName = 'tree1' | 'tree2' | 'tree3' | 'pine1' | 'pine2' | 'dead' | 'bush' | 'bushf' | 'fern' | 'plant' | 'flower1' | 'flower2' | 'grass1' | 'grass2' | 'clover' | 'mushroom' | 'rock1' | 'rock2' | 'rock3' | 'cobble' | 'log' | 'reed' | 'straw' | 'bloom' | 'farA' | 'farP';
export interface Spot { m: ModelName; x: number; y: number; z: number; ry: number; s: number; tint?: THREE.Color }

/** Paint of the two grasses: at the root, at the tip. */
const PAINT: Partial<Record<ModelName, [string, string]>> = { grass1: ['#5F8F36', '#B2C46F'], grass2: ['#688F38', '#C8C982'] };
const WIND: Partial<Record<ModelName, number>> = { grass1: 0.35, grass2: 0.4, flower1: 0.14, flower2: 0.14, clover: 0.1, fern: 0.1, plant: 0.12, bush: 0.05, bushf: 0.05, reed: 0.16, straw: 0.3, bloom: 0.3, rock1: 0, rock2: 0, rock3: 0, cobble: 0, log: 0, farA: 0.02, farP: 0.02, mushroom: 0 };

/** Further away than this nothing casts a shadow (the light of the sun reaches 30 m around the hero). */
const SHADE = 40, BALL = new THREE.Sphere();
export class Nature {
  private geo = new Map<ModelName, { solid?: THREE.BufferGeometry; leaf?: THREE.BufferGeometry; h: number; old: boolean }>();
  private mats = new Map<string, THREE.Material>();
  private depth: THREE.MeshDepthMaterial;
  readonly season = { value: 0 };
  private constructor(buf: ArrayBuffer, private atlas: THREE.Texture, private bark: THREE.Texture, private time: { value: number }) {
    const n = new DataView(buf).getUint32(0, true), head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))) as Head[], base = (4 + n + 3) & ~3;
    const make = (p: Part) => {
      const g = new THREE.BufferGeometry(), q = new Int16Array(buf, base + p.p, p.v * 3), P = new Float32Array(p.v * 3);
      for (let i = 0; i < q.length; i++) P[i] = (q[i] / 32767) * p.r;
      g.setAttribute('position', new THREE.BufferAttribute(P, 3));
      g.setAttribute('normal', new THREE.BufferAttribute(Float32Array.from(new Int8Array(buf, base + p.nn, p.v * 3), (v) => v / 127), 3));
      if (p.u !== undefined) {
        g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, base + p.u, p.v * 2), 2, true));
        g.setAttribute('aPaint', new THREE.BufferAttribute(Float32Array.from(new Uint8Array(buf, base + p.c, p.v), (v) => v / 255), 1));
      } else {
        const c = new Uint8Array(buf, base + p.c, p.v * 3), C = new Float32Array(p.v * 3), t = new THREE.Color();
        for (let i = 0; i < p.v; i++) { t.setRGB(c[i * 3] / 255, c[i * 3 + 1] / 255, c[i * 3 + 2] / 255, THREE.SRGBColorSpace); C[i * 3] = t.r; C[i * 3 + 1] = t.g; C[i * 3 + 2] = t.b; }
        g.setAttribute('color', new THREE.BufferAttribute(C, 3)); if (p.t !== undefined) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, base + p.t, p.v * 2), 2));
      }
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, base + p.x, p.i), 1));
      return g;
    };
    // how high a point sits (0 to 1), and how far the wind moves it
    const sway = (g: THREE.BufferGeometry | undefined, m: Head) => { if (!g) return g; const P = g.attributes.position, S = new Float32Array(P.count * 2); for (let i = 0; i < P.count; i++) { const k = Math.min(1, Math.max(0, P.getY(i) / m.h)); S[i * 2] = k; S[i * 2 + 1] = k * (WIND[m.n as ModelName] ?? 0.028); } g.setAttribute('aSway', new THREE.BufferAttribute(S, 2)); return g; };
    for (const m of head) this.geo.set(m.n as ModelName, { h: m.h, old: !!m.leaf?.old, solid: sway(m.solid && make(m.solid), m), leaf: sway(m.leaf && make(m.leaf), m) });
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: atlas, alphaTest: 0.4, side: THREE.DoubleSide });
  }
  static async load(time: { value: number }): Promise<Nature | null> {
    try {
      const base = import.meta.env.BASE_URL + 'art/';
      const T = new THREE.TextureLoader(), [r, atlas, bark] = await Promise.all([fetch(base + 'nature.bin'), T.loadAsync(base + 'leaves.webp'), T.loadAsync(base + 'bark.webp')]);
      if (!r.ok) return null;
      atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 2; bark.colorSpace = THREE.SRGBColorSpace; bark.wrapS = bark.wrapT = THREE.RepeatWrapping; bark.anisotropy = 4;
      return new Nature(await r.arrayBuffer(), atlas, bark, time);
    } catch { return null; }
  }

  /** The hard part of a model (a rock, a trunk), for whoever has to walk on it. */
  solid(name: ModelName): THREE.BufferGeometry | undefined { return this.geo.get(name)?.solid; }

  /** Everything of one kind shares its material. */
  private kind(name: ModelName, leaf: boolean): string { if (PAINT[name]) return name + leaf; const me = this.geo.get(name)!; return leaf ? (me.old ? 'leafold' : 'leaf') : /rock|cobble/.test(name) ? 'stone' : me.solid?.attributes.uv ? 'wood' : 'solid'; }
  private material(name: ModelName, leaf: boolean): THREE.Material {
    const grass = name === 'grass1' || name === 'grass2', paint = PAINT[name], me = this.geo.get(name)!, wood = !leaf && !!me.solid?.attributes.uv, stone = !leaf && /rock|cobble/.test(name), key = this.kind(name, leaf);
    let m = this.mats.get(key); if (m) return m;
    const mat = new THREE.MeshLambertMaterial(leaf ? { map: this.atlas, alphaTest: 0.38, side: THREE.DoubleSide } : { vertexColors: !grass, map: wood ? this.bark : null, side: grass ? THREE.DoubleSide : THREE.FrontSide });
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uTime: this.time, uDry: this.season, uA: { value: new THREE.Color(paint?.[0] ?? '#ffffff') }, uB: { value: new THREE.Color(paint?.[1] ?? '#ffffff') }, tTiles: earth.tiles });
      sh.vertexShader = `uniform float uTime; attribute vec2 aSway; varying float vH; varying vec3 vN2, vP2; ${leaf ? 'attribute float aPaint; varying float vPaint;' : ''}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vH = aSway.x; vN2 = normal; vP2 = position; ${leaf ? 'vPaint = aPaint;' : ''}
#ifdef USE_INSTANCING
vec2 org = vec2(instanceMatrix[3][0], instanceMatrix[3][2]); vP2 *= length(instanceMatrix[1].xyz);
float gust = sin(uTime * 1.5 + org.x * 0.7 + org.y * 0.5) + 0.5 * sin(uTime * 2.7 + org.x * 1.9 + position.x * 2.0);
float bend = position.y * aSway.y; transformed.x += gust * bend; transformed.z += gust * bend * 0.5;
#endif`);
      let f = `uniform float uDry; uniform vec3 uA, uB; varying float vH; varying vec3 vN2, vP2; ${leaf ? 'varying float vPaint;' : ''} ${stone ? 'precision highp sampler2DArray; uniform sampler2DArray tTiles;' : ''}\n` + sh.fragmentShader;
      // far away the holes between leaves would eat the whole picture: there it becomes denser
      if (leaf) f = f.replace('#include <map_fragment>', `#include <map_fragment>
vec2 px = vMapUv * vec2(textureSize(map, 0)); diffuseColor.a *= 1.0 + max(0.0, 0.5 * log2(max(dot(dFdx(px), dFdx(px)), dot(dFdy(px), dFdy(px))))) * 0.28;`).replace('#include <color_fragment>', `
float sky = clamp(length(vN2), 0.0, 1.0); diffuseColor.rgb *= ${me.old ? '1.15' : '(0.55 + 0.8 * vPaint) * mix(vec3(0.30, 0.36, 0.34), vec3(0.98, 1.02, 0.92), sky)'};
#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.08, 0.7), uDry * 0.35);`).replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
reflectedLight.directDiffuse += directionalLights[0].color * RECIPROCAL_PI * diffuseColor.rgb * vec3(1.1, 1.3, 0.45) * (0.08 + 0.8 * pow(clamp(dot(-normalize(vViewPosition), directionalLights[0].direction), 0.0, 1.0), 3.0)) * sky;
#endif`);
      else if (grass) f = f.replace('#include <color_fragment>', `diffuseColor.rgb = mix(uA, uB, vH * vH);
#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.12, 0.62), uDry * 0.75);`);
      else if (stone) f = f.replace('#include <map_fragment>', 'vec3 w3 = pow(abs(normalize(vN2)), vec3(4.0)); w3 /= w3.x + w3.y + w3.z; vec3 grain = texture(tTiles, vec3(vP2.zy * 0.4, 6.0)).rgb * w3.x + texture(tTiles, vec3(vP2.xz * 0.4, 6.0)).rgb * w3.y + texture(tTiles, vec3(vP2.xy * 0.4, 6.0)).rgb * w3.z; diffuseColor.rgb *= mix(vec3(1.0), grain * grain / 0.42, 0.6);');
      // leaves and grass keep their soft round shading on both sides
      if (leaf || grass) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (grass ? 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);' : 'normal = normalize(vNormal);'));
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => key;
    m = mat; this.mats.set(key, m);
    return m;
  }

  /** Fill the drawings with the copies that `see` wants (their distance squared) and that stand in front of the camera: what is behind the player costs nothing, and a model without a copy is not drawn at all. */
  static show(g: THREE.Group, view: THREE.Frustum, eye: THREE.Vector3, see: (m: ModelName, d2: number) => boolean): void {
    for (const o of g.children as THREE.InstancedMesh[]) {
      const { all, tint, r, casts } = o.userData as { all: Float32Array; tint: Float32Array; r: number; casts: boolean }, M = o.instanceMatrix, C = o.instanceColor!; let n = 0, shade = false;
      for (let k = 0; k * 16 < all.length; k++) {
        const j = k * 16, x = all[j + 12], z = all[j + 14], s = all[j + 5], d2 = (x - eye.x) ** 2 + (z - eye.z) ** 2; if (!see(o.name as ModelName, d2)) continue;
        const near = casts && d2 < SHADE * SHADE; BALL.center.set(x, all[j + 13], z); BALL.radius = r * s + (near ? 7 : 0.5); if (!view.intersectsSphere(BALL)) continue;      // a tree beside the picture still throws its shadow into it
        M.array.set(all.subarray(j, j + 16), n * 16); C.array.set(tint.subarray(k * 3, k * 3 + 3), n * 3); n++; shade ||= near;
      }
      o.count = n; o.visible = n > 0; o.castShadow = shade; for (const [q, w] of [[M, 16], [C, 3]] as const) { q.clearUpdateRanges(); q.addUpdateRange(0, n * w); q.needsUpdate = n > 0; }
    }
  }

  /** Room for `n` trees as they look from far away: three pictures that cross. */
  crowd(name: 'farA' | 'farP', n: number): THREE.InstancedMesh { const o = new THREE.InstancedMesh(this.geo.get(name)!.leaf!, this.material(name, true), n); o.frustumCulled = false; return o; }

  /** All the copies, as one group. Small things (grass, flowers) cast no shadow. */
  build(spots: Spot[]): THREE.Group {
    const g = new THREE.Group(), by = new Map<ModelName, Spot[]>(), mx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), white = new THREE.Color(1, 1, 1), P = new THREE.Vector3(), S = new THREE.Vector3(); g.name = 'nature';
    for (const s of spots) { const l = by.get(s.m); if (l) l.push(s); else by.set(s.m, [s]); }
    for (const [name, list] of by) {
      const me = this.geo.get(name); if (!me) continue;
      for (const leaf of [false, true]) {
        const part = leaf ? me.leaf : me.solid; if (!part) continue; const o = new THREE.InstancedMesh(part, this.material(name, leaf), list.length); part.computeBoundingSphere();
        list.forEach((s, k) => { o.setMatrixAt(k, mx.compose(P.set(s.x, s.y, s.z), q.setFromAxisAngle(up, s.ry), S.setScalar(s.s))); o.setColorAt(k, s.tint ?? white); });
        o.castShadow = !look.light && me.h >= 0.45; o.receiveShadow = !look.light; if (leaf) o.customDepthMaterial = this.depth; o.name = name; o.frustumCulled = false;
        o.userData = { all: (o.instanceMatrix.array as Float32Array).slice(), tint: (o.instanceColor!.array as Float32Array).slice(), casts: o.castShadow, r: part.boundingSphere!.center.length() + part.boundingSphere!.radius }; g.add(o);
      }
    }
    return g;
  }
}
/** Free the instance buffers (the shared geometries stay). */
export function dropNature(g: THREE.Object3D | null): void { if (!g) return; g.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); }); g.removeFromParent(); }
