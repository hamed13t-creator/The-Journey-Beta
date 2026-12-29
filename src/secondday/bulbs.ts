/**
 * Bulbs from an old box. Pure.
 *
 * A bulb shines when its thin wire is whole and it was made for the battery it hangs on. The battery of the lamp gives 12
 * volts. A bulb for 230 volts lets so little through at 12 volts that nobody sees it glow.
 */
export const BATTERY = 12;
export interface Bulb { id: string; /** The thin wire inside: whole, torn, or burnt away with a black stain on the glass. */ wire: 'whole' | 'torn' | 'burnt'; volt: number }
const BOX: Bulb[] = [{ id: 'torn', wire: 'torn', volt: 12 }, { id: 'house', wire: 'whole', volt: 230 }, { id: 'burnt', wire: 'burnt', volt: 12 }, { id: 'good', wire: 'whole', volt: 12 }];
/** What lies in the box: the youngest only have to look at the wires. */
export const box = (easy: boolean): Bulb[] => (easy ? BOX.filter((b) => b.volt === BATTERY) : BOX);
export type Why = 'good' | 'broken' | 'weak';
export const tryBulb = (b: Bulb): Why => (b.wire !== 'whole' ? 'broken' : b.volt === BATTERY ? 'good' : 'weak');

/* ---- the wind fills the battery ---- */
/** A wheel of 1.15 m catches about a quarter of the wind that comes through it: 25 to 30 watts at 6 metres in a second (air 1.2 kg in a cubic metre). */
export const WHEEL_W = 25, WIND_H = 20, DAY_WH = WHEEL_W * WIND_H;
