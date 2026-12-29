/** The door from the landing to the roof of the long house. For years it has hung on one hinge, and when the wind blows over the gap the whole tower howls. */
import * as THREE from 'three';
import { Mason } from '../../stage/mason';
import { ease } from '../../stage/stage';
import { hear } from '../../stage/sound';
import { FLOORS, GATE } from './plan';

export class RoofDoor {
  readonly obj = new THREE.Group(); /** It hangs straight, and closes. */ whole = false; /** How hard the wind pulls at it while it is broken (0..1). */ gust = 0.4;
  private leaf: THREE.Group; private fresh: THREE.Group; private open = 0.3; private hangs = 1; private wide = false;
  constructor() {
    // zero is its hinge, the leaf runs to the south (+z), its outside looks west (-x)
    this.obj.position.set(-GATE.out, FLOORS[1] + 0.012, -GATE.half); const m = new Mason(), W = GATE.half * 2, H = GATE.high - 0.02;
    for (let k = 0; k < 5; k++) if (k !== 3) m.box('wood', -0.04, 0, (W / 5) * k + 0.004, 0, H, (W / 5) * (k + 1) - 0.004, { tint: ['#8FBDB1', '#85B2A6', '#95C4B8', '#8FBDB1', '#82AEA2'][k], grain: 'light' }); for (const y of [0.3, 1.5]) m.box('wood', 0, y, 0.04, 0.03, y + 0.13, W - 0.04, { tint: '#7AA699', grain: 'light' });
    m.box('wood', -0.04, 0, 0.604, 0, 0.62, 0.796, { tint: '#8FBDB1', grain: 'light' }); m.box('wood', -0.04, 1.35, 0.604, 0, H, 0.796, { tint: '#8FBDB1', grain: 'light' }); m.box('wood', 0.03, 0.98, 0.86, 0.075, 1.12, 0.92, { tint: '#3b3026' });          // one board is broken in the middle
    this.leaf = m.build(); const f = new Mason(); f.box('wood', -0.042, 0.45, 0.6, 0.012, 1.5, 0.8, { tint: '#E6C796' }); for (const y of [0.31, 1.51]) f.box('wood', 0.03, y, 0.0, 0.042, y + 0.1, 0.5, { tint: '#4B4742' }); f.box('wood', 0.034, 1.2, 0.72, 0.06, 1.25, 1.06, { tint: '#4B4742' }); this.fresh = f.build(); this.fresh.visible = false; this.leaf.add(this.fresh); this.obj.add(this.leaf); this.pose(0);
  }
  private pose(t: number) { const f = this.hangs; this.leaf.rotation.set(f * 0.07, -this.open * 1.75 + f * this.gust * 0.16 * Math.sin(t * 2.7) * (1 + Math.sin(t * 7.3) * 0.4), 0); }
  /** So far it hangs straight again (0..1). */
  straighten(k: number) { this.hangs = 1 - k; this.open = 0.3 * (1 - k); if (k > 0.5) this.fresh.visible = true; }
  mend() { this.straighten(1); this.whole = true; }
  /** It opens for whoever comes near, and falls shut behind them. */
  update(dt: number, t: number, who: THREE.Vector3 | null) {
    if (this.whole) { const near = !!who && Math.abs(who.z) < 1.1 && who.x < -0.85 && who.x > -4.2; if (near !== this.wide) { this.wide = near; hear.creak(near ? 0.6 : 0.4); } this.open = ease(this.open, near ? 1 : 0, near ? 5 : 2.5, dt); if (!near && this.open < 0.004) this.open = 0; } this.pose(t);
  }
}
