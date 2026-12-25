/** Animals that live on the island by themselves: gulls in the wind, and goats that graze below the mountain. */
import * as THREE from 'three';
import { wind } from '../island/gear';
import { Actor } from '../stage/actor';
import { hear } from '../stage/sound';
import type { Ground } from './ground';

/** Where gulls fly in circles: x, z, how wide, how high. */
const RINGS = [[-70, 150, 26, 36], [-10, 118, 34, 15], [-118, 60, 28, 18], [40, -70, 40, 76]], GOATS: Home[] = [[-26, -38], [-38, -24], [-14, -52]], SEEN = 160;

/** Animals that graze: each one stays around its own place, walks a little, eats a little, and calls when somebody is near. */
export class Herd {
  readonly group = new THREE.Group(); private all: { a: Actor; home: Home; until: number }[];
  constructor(private g: Ground, kind: 'goat' | 'hen', tall: number, homes: readonly Home[], private how: { wide: number; seen: number; rest: number; call(loud: number): void }) { this.all = homes.map((home) => { const [x, z] = home, a = Actor.animal(kind, tall); a.put(x, z, x, g.land(x, z)); this.group.add(a.obj); return { a, home, until: 0 }; }); }
  update(dt: number, time: number, x: number, z: number) {
    const { g, how } = this;
    for (const b of this.all) {
      const o = b.a.at, near = Math.hypot(o.x - x, o.z - z); b.a.obj.visible = near < how.seen; if (near > how.seen) continue; o.y = g.top(o.x, o.z, o.y + 1);
      if (!b.a.walking && time > b.until) {
        const k = Math.random() * 6.28, gx = b.home[0] + Math.cos(k) * how.wide, gz = b.home[1] + Math.sin(k) * how.wide; b.until = time + how.rest * (1 + Math.random() * 1.8);
        if (Math.hypot(...g.rise(gx, gz)) < 0.7 && !g.shut(gx, gz, o.y, 0.6) && g.rock(gx, gz) < g.land(gx, gz)) void b.a.go([[gx, gz]]).then(() => b.a.dogRest(Math.random() < 0.7 ? 'eat' : 'idle')); if (near < 25 && Math.random() < 0.3) how.call(1 - near / 25);
      }
      b.a.update(dt, time);
    }
  }
}
type Home = readonly [number, number];
export class Wild {
  readonly group = new THREE.Group(); private birds = gulls(); private goats: Herd;
  constructor(g: Ground) { this.goats = new Herd(g, 'goat', 0.95, GOATS, { wide: 5, seen: SEEN, rest: 5, call: (loud) => hear.bleat(false, 0.5 * loud) }); this.group.add(this.birds, this.goats.group); }
  /** In a storm nobody flies. */
  set calm(on: boolean) { this.birds.visible = on; }
  update(dt: number, time: number, x: number, z: number) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1);
    if (this.birds.visible) { for (let i = 0; i < this.birds.count; i++) { const [cx, cz, r, h] = RINGS[i % 4], a = time * (0.14 + (i % 5) * 0.014) + i * 1.7; m.compose(new THREE.Vector3(cx + Math.cos(a) * (r + i), h + i * 0.7 + Math.sin(time * 0.3 + i) * 1.6, cz + Math.sin(a) * (r + i)), q.setFromAxisAngle(Y, -a), one); this.birds.setMatrixAt(i, m); } this.birds.instanceMatrix.needsUpdate = true; }
    this.goats.update(dt, time, x, z);
  }
}
/** All gulls in one draw call; the graphics chip beats their wings. */
function gulls(): THREE.InstancedMesh {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.34, 0, 0, -0.3, 0.42, 0.1, -0.06, 0.42, 0.1, 0.12, 1, 0.02, -0.18, 0, 0, 0.34, 0, 0, -0.3, -0.42, 0.1, -0.06, -0.42, 0.1, 0.12, -1, 0.02, -0.18], 3)); g.setIndex([0, 2, 1, 0, 3, 2, 3, 4, 2, 5, 6, 7, 5, 7, 8, 8, 7, 9]); g.computeVertexNormals();
  const m = new THREE.MeshBasicMaterial({ color: '#F1EEE4', side: THREE.DoubleSide });
  m.onBeforeCompile = (s) => { s.uniforms.uT = wind.time; s.vertexShader = 'uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat id = instanceMatrix[3][1] * 3.1; float fl = sin(uT * 8.0 + id * 4.0) * smoothstep(-0.2, 0.7, sin(uT * 0.6 + id)); transformed.y += abs(position.x) * abs(position.x) * (0.12 + 0.42 * fl);'); };
  const o = new THREE.InstancedMesh(g, m, 14); o.frustumCulled = false; return o;
}
