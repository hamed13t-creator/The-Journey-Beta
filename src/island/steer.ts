/**
 * Walking with the pad and turning the camera: the plain maths, without 3D, so it can be tested in Node.
 * World axes: x = east, z = south (the map has north at the top). `yaw` is where the camera stands around the
 * explorer: 0 = south of them, looking north.
 */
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

/** How far the compass rose turns on the screen (degrees clockwise): its N always points north. */
export const roseTurn = (yaw: number): number => (yaw * 180) / Math.PI;
/** The compass word for the direction at the top of the screen. */
export function topOfScreen(yaw: number): string {
  const names = ['north', 'north-west', 'west', 'south-west', 'south', 'south-east', 'east', 'north-east'];
  return names[((Math.round(roseTurn(yaw) / 45) % 8) + 8) % 8];
}
