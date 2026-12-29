/**
 * Who stands on the stage while people talk: the lips move with the voice, and everybody else looks at whoever speaks,
 * each a moment late, as people do. `stare` = somebody who has their own reason to look somewhere else (null = down at the hands).
 */
import * as THREE from 'three';
import type { Mentor, Who } from '../island/mentor';
import { level } from '../island/voices';
import type { Actor } from './actor';

export class Cast {
  readonly stare = new Map<Who, THREE.Vector3>();
  private said: Who | null = null; private turn = new Map<Who, { at: number; to: Who | null }>(); private before: Who | null = null;
  constructor(private mentor: Mentor, private who: Partial<Record<Who, Actor>>) {}
  head(w: Who): THREE.Vector3 | null { const b = this.who[w]?.adult?.bone.Head; return b ? b.getWorldPosition(new THREE.Vector3()) : null; }
  update(t: number) {
    const s = this.mentor.speaker, all = Object.keys(this.who) as Who[];
    if (s !== this.said) { if (this.said) this.before = this.said; this.said = s; for (const w of all) this.turn.set(w, { at: t + (s ? 0.25 + Math.random() * 0.55 : 1.2 + Math.random()), to: w === s ? this.before : s }); }
    for (const w of all) {
      const a = this.who[w]!.adult, f = this.turn.get(w); if (!a) continue; a.speaks = w === s ? (level() ?? 0.3 + 0.3 * Math.sin(t * 17) * Math.sin(t * 5.3)) : 0;
      const fixed = this.stare.get(w); a.gaze = fixed ?? (f && t >= f.at ? (f.to && f.to !== w ? this.head(f.to) : null) : a.gaze);
    }
  }
}
