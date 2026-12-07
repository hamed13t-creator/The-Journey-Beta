/**
 * SplitMix64 random numbers, bit-for-bit identical to the Unity greybox (SeededRandom.cs):
 * same seed = same order on every phone and browser. Uses BigInt for exact 64-bit maths.
 */
const MASK = (1n << 64n) - 1n;
const GOLDEN = 0x9e3779b97f4a7c15n;

export class SeededRandom {
  private state: bigint;

  constructor(seed: number) {
    const u = BigInt(seed >>> 0); // (uint)seed
    this.state = (u * GOLDEN + 0x632be59bd9b4e019n) & MASK;
  }

  nextULong(): bigint {
    this.state = (this.state + GOLDEN) & MASK;
    let z = this.state;
    z = ((z ^ (z >> 30n)) * 0xbf58476d1ce4e5b9n) & MASK;
    z = ((z ^ (z >> 27n)) * 0x94d049bb133111ebn) & MASK;
    return z ^ (z >> 31n);
  }

  /** Whole number between min and max, both included. */
  range(min: number, max: number): number {
    const span = BigInt(max - min + 1);
    return min + Number(this.nextULong() % span);
  }

  /** Non-negative 31-bit int, for seeding child objects. */
  nextSeed(): number {
    return Number(this.nextULong() & 0x7fffffffn);
  }
}

/** A fresh random seed for a new session (not deterministic, on purpose). */
export function randomSeed(): number {
  const a = new Uint32Array(1);
  crypto.getRandomValues(a);
  return a[0] & 0x7fffffff;
}
