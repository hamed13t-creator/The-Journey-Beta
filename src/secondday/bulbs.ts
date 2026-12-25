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

/* ---- the sun fills the battery ---- */
/** A panel of this size gives about 100 watts in full sun; a good day has about five hours of it. */
export const PANEL_W = 100, SUN_H = 5, DAY_WH = PANEL_W * SUN_H;
