/**
 * Walking with the pad and turning the camera: the plain maths, without 3D, so it can be tested in Node.
 * World axes: x = east, z = south (the map has north at the top). `yaw` is where the camera stands around the
 * explorer: 0 = south of them, looking north.
 */
import { N, inside, idx } from './world';

/** How much room the explorer needs on each side (metres). */
const ROOM = 0.2;
/** Metres per second: a stroll when the pad is touched, a run when it is held. */
export const STROLL = 2.2, RUN = 4.2;

/** A push on the pad (right, up; each -1..1) as a direction on the island, for a camera at `yaw`. */
export function toWorld(right: number, up: number, yaw: number): { x: number; z: number } {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  return { x: right * c - up * s, z: -right * s - up * c };
}

/** Where the thumb is on a round pad, as a push: nothing in the middle, never more than 1 at the rim. */
export function push(dx: number, dy: number, radius: number): { x: number; y: number } {
  const d = Math.hypot(dx, dy) / radius;
  if (d < 0.18) return { x: 0, y: 0 };
  const k = Math.min(1, d) / d / radius;
  return { x: dx * k, y: -dy * k };
}

/** The tile under a point of the world, or -1 off the map. */
export const tileAt = (x: number, z: number): number => { const a = Math.floor(x + N / 2), b = Math.floor(z + N / 2); return inside(a, b) ? idx(a, b) : -1; };

/**
 * One step from (x, z) by (dx, dz). Something in the way stops only that direction, so the explorer slides along
 * a wall or the shore. When just a corner is in the way, the step bends around it.
 * `open(to, from)` says whether a tile can be entered from the one where the explorer stands.
 */
export function step(x: number, z: number, dx: number, dz: number, open: (to: number, from: number) => boolean): { x: number; z: number } {
  const here = tileAt(x, z), free = (px: number, pz: number) => { const t = tileAt(px, pz); return t === here || (t >= 0 && open(t, here)); };
  const far = Math.hypot(dx, dz), try1 = (alongX: boolean) => {
    const d = alongX ? dx : dz; if (!d) return;
    const lead = d + Math.sign(d) * ROOM, a = alongX ? free(x + lead, z - ROOM) : free(x - ROOM, z + lead), b = alongX ? free(x + lead, z + ROOM) : free(x + ROOM, z + lead);
    if (a && b) { if (alongX) x += d; else z += d; return; }
    if (!a && !b) return;
    const bend = (b ? 1 : -1) * Math.min(far, Math.abs(d));                 // one side is free: move toward it
    if (alongX) { if (free(x, z + bend + Math.sign(bend) * ROOM)) z += bend; } else if (free(x + bend + Math.sign(bend) * ROOM, z)) x += bend;
  };
  if (Math.abs(dx) >= Math.abs(dz)) { try1(true); try1(false); } else { try1(false); try1(true); }
  return { x, z };
}

/** How far the compass rose turns on the screen (degrees clockwise): its N always points north. */
export const roseTurn = (yaw: number): number => (yaw * 180) / Math.PI;
/** The compass word for the direction at the top of the screen. */
export function topOfScreen(yaw: number): string {
  const names = ['north', 'north-west', 'west', 'south-west', 'south', 'south-east', 'east', 'north-east'];
  return names[((Math.round(roseTurn(yaw) / 45) % 8) + 8) % 8];
}
/** The same angle, moved by whole turns to the one closest to `near`. */
export const nearTurn = (a: number, near: number): number => a + Math.round((near - a) / (2 * Math.PI)) * 2 * Math.PI;

/** The height of a jump (metres) `t` seconds after it began: a short crouch, then up and down as real gravity does it. */
export const JUMP = { crouch: 0.12, air: 0.5, all: 1.05 };
export function jumpHeight(t: number): number {
  const u = t - JUMP.crouch;
  return u <= 0 || u >= JUMP.air ? 0 : (9.81 / 2) * u * (JUMP.air - u);      // 0.31 m at the top, a good jump for a child
}
