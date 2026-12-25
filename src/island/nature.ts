/**
 * Trees, bushes, grass, flowers and rocks from Quaternius' "Stylized Nature MegaKit" (CC0, quaternius.com),
 * packed for phones by scripts/art/build-nature.mjs. Every model is drawn as instances (one or two draw calls for
 * all its copies). Leaves are painted by the game: dark inside and below, sunlit on top, with a gentle wind.
 * If the files cannot be loaded, the island keeps its simple code-built trees.
 */
import * as THREE from 'three';
import { look } from './kit';

interface Part { r: number; v: number; i: number; p: number; nn: number; c: number; u?: number; x: number }
interface Head { n: string; h: number; solid?: Part; leaf?: Part }
export type ModelName = 'tree1' | 'tree2' | 'tree3' | 'pine1' | 'pine2' | 'dead' | 'bush' | 'bushf' | 'fern' | 'plant' | 'flower1' | 'flower2' | 'grass1' | 'grass2' | 'clover' | 'mushroom' | 'rock1' | 'rock2' | 'rock3' | 'pebble1' | 'pebble2';
export interface Spot { m: ModelName; x: number; y: number; z: number; ry: number; s: number; tint?: THREE.Color }

/** Leaf paint per model: shade colour, sunlit colour. */
const PAINT: Partial<Record<ModelName, [string, string]>> = {
  tree1: ['#2F6B2C', '#96B457'], tree2: ['#35702B', '#A0BA60'], tree3: ['#2C6433', '#82AC59'], pine1: ['#1F5138', '#5F9E54'], pine2: ['#235A3A', '#6FA957'],
  bush: ['#2E6A34', '#8BAE58'], bushf: ['#2D6A3A', '#7CA65D'], grass1: ['#5F8F36', '#B2C46F'], grass2: ['#688F38', '#C8C982'],
};
const WIND: Partial<Record<ModelName, number>> = { grass1: 0.35, grass2: 0.4, flower1: 0.14, flower2: 0.14, clover: 0.1, fern: 0.1, plant: 0.12, bush: 0.05, bushf: 0.05, rock1: 0, rock2: 0, rock3: 0, pebble1: 0, pebble2: 0, mushroom: 0 };

export class Nature {
  private geo = new Map<ModelName, { solid?: THREE.BufferGeometry; leaf?: THREE.BufferGeometry; h: number }>();
  private mats = new Map<string, THREE.Material>();
  private depth: THREE.MeshDepthMaterial;
  readonly season = { value: 0 };
  private constructor(buf: ArrayBuffer, private atlas: THREE.Texture, private time: { value: number }) {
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
        g.setAttribute('color', new THREE.BufferAttribute(C, 3));
      }
      g.setIndex(new THREE.BufferAttribute(new Uint16Array(buf, base + p.x, p.i), 1));
      return g;
    };
    for (const m of head) this.geo.set(m.n as ModelName, { h: m.h, solid: m.solid && make(m.solid), leaf: m.leaf && make(m.leaf) });
    this.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: atlas, alphaTest: 0.4, side: THREE.DoubleSide });
  }
  static async load(time: { value: number }): Promise<Nature | null> {
    try {
      const base = import.meta.env.BASE_URL + 'art/';
      const [r, atlas] = await Promise.all([fetch(base + 'nature.bin'), new THREE.TextureLoader().loadAsync(base + 'leaves.webp')]);
      if (!r.ok) return null;
      atlas.flipY = false; atlas.colorSpace = THREE.SRGBColorSpace; atlas.anisotropy = 2;
      return new Nature(await r.arrayBuffer(), atlas, time);
    } catch { return null; }
  }

  /** The hard part of a model (a rock, a trunk), for whoever has to walk on it. */
  solid(name: ModelName): THREE.BufferGeometry | undefined { return this.geo.get(name)?.solid; }

  private material(name: ModelName, leaf: boolean): THREE.Material {
    const grass = name === 'grass1' || name === 'grass2', paint = PAINT[name], key = leaf || grass ? name + leaf : 'solid' + (WIND[name] ?? 1);
    let m = this.mats.get(key); if (m) return m;
    const mat = new THREE.MeshLambertMaterial(leaf ? { map: this.atlas, alphaTest: 0.38, side: THREE.DoubleSide } : { vertexColors: !grass, side: grass ? THREE.DoubleSide : THREE.FrontSide });
    const amp = WIND[name] ?? 0.028, h = this.geo.get(name)!.h;
    mat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, { uTime: this.time, uDry: this.season, uA: { value: new THREE.Color(paint?.[0] ?? '#ffffff') }, uB: { value: new THREE.Color(paint?.[1] ?? '#ffffff') } });
      sh.vertexShader = `uniform float uTime; varying float vH; varying vec3 vN2; ${leaf ? 'attribute float aPaint; varying float vPaint;' : ''}\n` + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
vH = clamp(position.y / ${h.toFixed(3)}, 0.0, 1.0); vN2 = normal; ${leaf ? 'vPaint = aPaint;' : ''}
#ifdef USE_INSTANCING
vec2 org = vec2(instanceMatrix[3][0], instanceMatrix[3][2]);
float gust = sin(uTime * 1.5 + org.x * 0.7 + org.y * 0.5) + 0.5 * sin(uTime * 2.7 + org.x * 1.9 + position.x * 2.0);
float bend = position.y * vH * ${amp.toFixed(3)}; transformed.x += gust * bend; transformed.z += gust * bend * 0.5;
#endif`);
      let f = `uniform float uDry; uniform vec3 uA, uB; varying float vH; varying vec3 vN2; ${leaf ? 'varying float vPaint;' : ''}\n` + sh.fragmentShader;
      if (leaf) f = f.replace('#include <color_fragment>', `
vec3 leafC = mix(uA, uB, clamp(smoothstep(0.25, 1.0, vH) * 0.55 + normalize(vN2).y * 0.38 + 0.12, 0.0, 1.0));
diffuseColor.rgb = mix(diffuseColor.rgb * 1.15, leafC, vPaint);
#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.35, 1.08, 0.7), uDry * vPaint * 0.5);`);
      else if (grass) f = f.replace('#include <color_fragment>', `diffuseColor.rgb = mix(uA, uB, vH * vH);
#include <color_fragment>
diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.12, 0.62), uDry * 0.75);`);
      // leaves and grass keep their soft round shading on both sides
      if (leaf || grass) f = f.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n' + (grass ? 'normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);' : 'normal = normalize(vNormal);'));
      sh.fragmentShader = f;
    };
    mat.customProgramCacheKey = () => key;
    m = mat; this.mats.set(key, m);
    return m;
  }

  /**
   * Draw only the copies near what the camera looks at: big things within `r`, small plants within `rs`
   * (from far away nobody sees a blade of grass). Same number of draw calls, a fraction of the triangles.
   */
  cull(g: THREE.Group, x: number, z: number, r: number, rs: number, grass = 1, open?: { x: number; z: number; r: number } | null): void {
    for (const o of g.children) {
      const im = o as THREE.InstancedMesh, all = im.userData.all as Float32Array, tint = im.userData.tint as Float32Array, R = im.userData.small ? rs : r, step = im.name.startsWith('grass') ? grass : 1;
      const M = im.instanceMatrix.array as Float32Array, C = im.instanceColor!.array as Float32Array;
      let n = 0;
      for (let k = 0; k * 16 < all.length; k++) {
        if (step < 1 && ((k * 0.618034) % 1) > step) continue;                    // further away: thinner grass
        const dx = all[k * 16 + 12] - x, dz = all[k * 16 + 14] - z;
        if (dx * dx + dz * dz > R * R) continue;
        if (open && !im.name.startsWith('grass') && Math.hypot(all[k * 16 + 12] - open.x, all[k * 16 + 14] - open.z) < open.r) continue;   // a clear building site
        M.set(all.subarray(k * 16, k * 16 + 16), n * 16); C.set(tint.subarray(k * 3, k * 3 + 3), n * 3); n++;
      }
      im.count = n; im.visible = n > 0; im.instanceMatrix.needsUpdate = true; im.instanceColor!.needsUpdate = true;
    }
  }

  /** All the copies, as one group. `far` things (grass, flowers) cast no shadow. */
  build(spots: Spot[]): THREE.Group {
    const g = new THREE.Group(); g.name = 'nature';
    const by = new Map<ModelName, Spot[]>();
    for (const s of spots) { const l = by.get(s.m); if (l) l.push(s); else by.set(s.m, [s]); }
    const mx = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), white = new THREE.Color(1, 1, 1);
    for (const [name, list] of by) {
      const geo = this.geo.get(name); if (!geo) continue;
      const small = geo.h < 0.45;
      for (const leaf of [false, true]) {
        const gg = leaf ? geo.leaf : geo.solid; if (!gg) continue;
        const im = new THREE.InstancedMesh(gg, this.material(name, leaf), list.length);
        list.forEach((s, k) => {
          im.setMatrixAt(k, mx.compose(new THREE.Vector3(s.x, s.y, s.z), q.setFromAxisAngle(up, s.ry), new THREE.Vector3(s.s, s.s, s.s)));
          im.setColorAt(k, s.tint ?? white);
        });
        im.castShadow = !look.light && !small; im.receiveShadow = !look.light;
        if (leaf) im.customDepthMaterial = this.depth;
        im.name = name; im.frustumCulled = false;
        im.userData = { all: (im.instanceMatrix.array as Float32Array).slice(), tint: (im.instanceColor!.array as Float32Array).slice(), small: small || name.startsWith('grass') || name.startsWith('flower') || name === 'fern' };
        g.add(im);
      }
    }
    return g;
  }
}
/** Free the instance buffers (the shared geometries stay). */
export function dropNature(g: THREE.Object3D | null): void { if (!g) return; g.traverse((o) => { if ((o as THREE.InstancedMesh).isInstancedMesh) (o as THREE.InstancedMesh).dispose(); }); g.removeFromParent(); }
