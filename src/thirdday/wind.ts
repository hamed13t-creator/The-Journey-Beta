/**
 * Sailing with a wind that blows from the north: how fast a boat runs on every course, and what the tiller does. Pure.
 * x = east, z = south, in metres of the island; `head` in degrees from north, over the east.
 *
 * Real: no sail pulls straight into the wind, a small boat needs about 45 degrees to one side of it, and it is fastest with
 * the wind from the side (US Sailing, "Points of sail"). Not real: the sea of the game is small, so the boat runs about
 * three times as fast as five metres of wood can.
 */
export interface Boat { x: number; z: number; head: number; /** Metres in a second. */ speed: number }
export const TOP = 10;
/** Between -180 and 180. */
export const wrap = (d: number) => ((((d + 180) % 360) + 360) % 360) - 180;
/** So near to the wind no sail pulls (degrees). For the youngest the wind is a little kinder. */
export const deadZone = (easy: boolean) => (easy ? 34 : 42);
/** How far the bow points away from the wind (0 = straight into it). */
export const offWind = (head: number) => Math.abs(wrap(head));
const CURVE: [number, number][] = [[0, 0.68], [18, 0.84], [48, 1], [80, 0.96], [110, 0.82], [138, 0.72]];
/** 0 = the sail flaps, 1 = as fast as it goes. */
export function drive(head: number, easy = false): number {
  const a = offWind(head), dead = deadZone(easy), over = a - dead; if (over < -8) return 0; if (over < 0) return CURVE[0][1] * (1 + over / 8);
  for (let i = 1; i < CURVE.length; i++) { const [b, v] = CURVE[i], [a0, v0] = CURVE[i - 1]; if (over <= b) return v0 + ((v - v0) * (over - a0)) / (b - a0); } return CURVE[CURVE.length - 1][1];
}
/** Time passes. `push` = the tiller, -1 (left) to 1 (right). A boat that stands can still be turned, slowly. */
export function sail(b: Boat, push: number, dt: number, easy = false): Boat {
  const head = (b.head + push * 62 * (0.42 + 0.58 * (b.speed / TOP)) * dt + 360) % 360, to = TOP * drive(head, easy), speed = to + (b.speed - to) * Math.exp(-(to > b.speed ? 0.85 : 0.5) * dt), a = (head * Math.PI) / 180;
  return { x: b.x + Math.sin(a) * speed * dt, z: b.z - Math.cos(a) * speed * dt, head, speed };
}
/** On which side does the sail hang? The wind blows it to the side away from it. 1 = over the right side of the boat. */
export const leeward = (head: number) => (wrap(head) > 0 ? 1 : -1);
/** The bow went through the wind from one side to the other. */
export const tacked = (before: number, after: number) => Math.sign(wrap(before)) !== Math.sign(wrap(after)) && offWind(after) < 90;

/* ---- the way around the island ---- */
export interface Mark { x: number; z: number; /** So near is near enough. */ r: number }
/** Out of the bay between the black rocks, around them in the south, up the east side, and in the north to the one opening in the ring of rocks, and through it. */
export const MARKS: Mark[] = [{ x: -10, z: 212, r: 10 }, { x: 48, z: 218, r: 14 }, { x: 130, z: 150, r: 34 }, { x: 150, z: -190, r: 40 }, { x: 66, z: -188, r: 8 }, { x: 64, z: -164, r: 6 }];
/** The mark that lies against the wind, and the opening. */
export const UPWIND = 3, DOOR = 4;
/** The boat needs so much water under it (metres), and out here there is only more sea. */
export const DRAUGHT = 0.4, SEA = { x0: -176, x1: 232, z0: -236, z1: 232 };
/** Straight to the mark if the wind lets us, otherwise the nearest course that pulls, on the side that we are on. */
export function course(b: Boat, to: Mark, easy = false): number {
  const want = ((Math.atan2(to.x - b.x, b.z - to.z) * 180) / Math.PI + 360) % 360, near = deadZone(easy) + 6; if (offWind(want) >= near) return want; const side = wrap(b.head) >= 0 ? 1 : -1; return (side * near + 360) % 360;
}
/** The lane for the zigzag on the east side: who comes to its edge turns over to the other side. */
export const LANE = { x0: 150, x1: 190 };
export function zigzag(b: Boat, to: Mark, easy = false): number { const c = course(b, to, easy), s = wrap(c); if (offWind(c) > deadZone(easy) + 6.5) return c; return b.x > LANE.x1 && s > 0 ? 360 - s : b.x < LANE.x0 && s < 0 ? -s : c; }
