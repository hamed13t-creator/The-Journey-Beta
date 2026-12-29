/** The evening of the lamp: somebody has to turn the switch. Then the big light goes out over the sea, and in the north something answers. */
import * as THREE from 'three';
import type { Outside } from '../firstday/outside';
import { CORE, out } from '../firstday/places';
import { FarGlow, Sweep, TURNS } from '../repairs/tower/beams';
import { hear } from '../stage/sound';
import { ROOM, TOWER } from '../terrain/lighthouse';
import { DUSK, NIGHT } from '../terrain/mood';
import { ANSWER, LIGHTHOUSE_AT, type Spot2 } from '../terrain/places';
import { Heaven } from './heaven';

const Y = TOWER.top;
/** Where somebody makes a fire. */
const FIRE: Spot2 = { x: 19, z: -108.4 };
/** Smoke in still air: a thread, up to well over the mountains. `k` = how much light falls on it. */
function smoke(at: Spot2, over: number) {
  const g = new THREE.PlaneGeometry(1, 1, 1, 40); g.userData.own = true; const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, k: { value: 0 }, at: { value: new THREE.Vector3(at.x, over - 6, at.z) }, high: { value: 34 } },
    vertexShader: 'uniform float t,high; uniform vec3 at; varying vec2 u; void main(){ u=uv; float h=uv.y; vec4 q=viewMatrix*vec4(at.x+h*h*7.+sin(h*9.-t*.5)*.7*h,at.y+h*high,at.z,1.); q.x+=position.x*(.5+2.2*h*h); gl_Position=projectionMatrix*q; }',
    fragmentShader: 'uniform float t,k; varying vec2 u; void main(){ float e=1.-abs(u.x*2.-1.), a=smoothstep(0.,.8,e)*(1.-smoothstep(.45,1.,u.y))*(.75+.25*sin(u.y*40.-t*2.)); gl_FragColor=vec4(.86,.88,.9,a*k*.8); }' })); m.frustumCulled = false; m.renderOrder = 6; return m;
}
export async function starNight(o: Outside): Promise<void> {
  const { isle, hud, narrow } = o, { film } = isle, lampAt = out(0, CORE), floor = o.at(0, Y, CORE).y, door = CORE + ROOM.r;
  const head = o.at(0, Y + 1.55, CORE), sweep = new Sweep(head), sky = new Heaven(), answer = new FarGlow(isle.columns.nail, 3.4), WAY = Math.atan2(ANSWER.x - head.x, ANSWER.z - head.z); isle.scene.add(sweep.group, sky.group, answer.group);
  let watch = false, met = 0; const was = o.onTick;
  o.onTick = (dt) => { was(dt); const t = hud.stage.time; sweep.update(dt); sky.update(t, isle.camera.position); if (watch && sweep.power && sweep.off(WAY) < 0.06) { if (answer.bright < 0.6) met++; answer.meet(1, true); } answer.update(dt, t, isle.camera); };
  const stand = (x: number, z: number, to: Spot2) => { const p = out(x, z); isle.put(p.x, p.z, Math.atan2(p.x - to.x, p.z - to.z), floor + 0.3); const d = out(x - 0.9, z + 0.2); isle.pal.free = false; isle.pal.dog.put(d.x, d.z, 0, floor); isle.pal.dog.face(to.x, to.z); };
  const north: Spot2 = { x: lampAt.x, z: -400 };

  /* ---- a hand on the switch that does not move ---- */
  isle.hour(DUSK, NIGHT, 0.35); isle.buildings.light.renew(); isle.buildings.light.shine(false); stand(-0.75, CORE + 0.85, lampAt); hud.air.set({ wind: 0.1, sea: 0.7 }); void film.shot({ eye: o.point(narrow ? -0.05 : 0.5, Y + 1.75, door + (narrow ? 1.2 : -0.15)), look: o.point(narrow ? -0.17 : 0, Y + 1.2, CORE), s: 0 }); void hud.dim(false, 1600); await o.wait(2.4);
  hear.hiss(); await o.talk('dusk'); isle.pose = 'use'; await o.wait(2.2); await o.talk('dusk-hand'); await o.wait(0.6);
  await o.press('light', '💡', 'Light!', async () => { await o.wait(0.35); hear.click(); isle.pose = null; return true; }); await o.wait(2.2);
  hear.hum(); await o.wait(1.2); isle.buildings.light.shine(true); sweep.inside = true; sweep.power = 1; sweep.angle = 0.4; void turnOn(); await o.wait(2.6);
  async function turnOn() { for (let k = 0; k < 1; k += 0.03) { sweep.speed = TURNS * k; await o.wait(0.08); } sweep.speed = TURNS; }

  /* ---- white and wide over the sea ---- */
  await hud.dim(true, 400); sweep.inside = false; isle.hour(NIGHT); sky.bright = 1; hud.air.set({ wind: 0.1, sea: 0.8, birds: 0.9 }); void film.shot({ eye: [LIGHTHOUSE_AT.x + 74, 5, LIGHTHOUSE_AT.z + 34], look: [head.x + (narrow ? 0 : 12), head.y - (narrow ? 4 : 8), head.z - 4], s: 0 }); void film.shot({ eye: [LIGHTHOUSE_AT.x + 62, 7, LIGHTHOUSE_AT.z + 26], look: [head.x + (narrow ? 0 : 10), head.y - (narrow ? 3 : 7), head.z - 4], s: 24 }); await hud.dim(false, 500);
  await o.wait(1.4); hear.bark(3); await o.wait(2.4); hear.hum(); hud.air.set({ wind: 0.1, sea: 0.7 });
  hear.hiss(); await o.talk('window'); hear.creak(0.5); await o.wait(1.1); for (const s of [0.75, 1.05, 0.7, 1.1, 0.7, 1.2]) { hear.step('wood'); if (s > 1) hear.creak(0.12); await o.wait(s); }
  await o.talk('eleven'); hear.hum(); await o.wait(6); await o.talk('see-it'); await o.wait(1);

  /* ---- between the two mountains hundreds of small lights answer ---- */
  await hud.dim(true, 500); stand(2.75, CORE + 2.85, north); const eye: [number, number, number] = [isle.body.x, floor + 2.3, isle.body.z], gap = (s: number) => void film.shot({ eye, look: [ANSWER.x, crest() + 1, ANSWER.z], s, zoom: narrow ? 0.95 : 1.25 }), come = (s: number) => { sweep.angle = WAY - s * TURNS * Math.PI * 2; met = 0; };
  gap(0); await hud.dim(false, 900); await o.wait(1); watch = true; come(2.4); hear.hum(); while (!met) await o.wait(0.05); hear.melody(); isle.pal.dog.joy(1); await o.wait(4.6);
  hear.hiss(); await o.talk('ball'); await o.wait(1.6);

  /* ---- a thin line of smoke ---- */
  const line = smoke(FIRE, crest()), to = Math.atan2(FIRE.x - head.x, FIRE.z - head.z), pass = async () => { while (sweep.off(to) > 0.08) await o.wait(0.03); }, away = async () => { while (sweep.off(to) < 0.4) await o.wait(0.03); }; let fire = 1; isle.scene.add(line);
  const lit = o.onTick; o.onTick = (dt) => { lit(dt); const m = line.material.uniforms, k = fire * Math.exp(-((sweep.off(to) / 0.13) ** 2)); m.t.value = hud.stage.time; m.k.value = Math.max(k, m.k.value - dt * 0.6); };
  void film.shot({ eye, look: [FIRE.x, crest() + 9, FIRE.z], s: 2, zoom: narrow ? 1.5 : 2.1 }); sweep.angle = to - 1.1 * TURNS * Math.PI * 2 * 2.4; await o.wait(1.4); hear.hum(); await pass(); await o.wait(0.5); hear.growl(); hud.word('grrrr', isle.pal.dog.at.clone().setY(isle.pal.dog.at.y + 0.9), { cold: true, ms: 1600 }); await away(); await pass(); await o.wait(0.6); await away(); fire = 0; hear.hum(); await pass(); await o.wait(2.4);
  o.onTick = lit; isle.scene.remove(line); await hud.dim(true, 1800); answer.dispose();

  /** How high the mountains stand in front of the smoke, seen from here. */
  function crest() { const D = Math.hypot(FIRE.x - eye[0], FIRE.z - eye[2]); let m = -1; for (let d = 4; d < D; d += 2) m = Math.max(m, (isle.ground.land(eye[0] + ((FIRE.x - eye[0]) * d) / D, eye[2] + ((FIRE.z - eye[2]) * d) / D) - eye[1]) / d); return eye[1] + m * D; }
}
