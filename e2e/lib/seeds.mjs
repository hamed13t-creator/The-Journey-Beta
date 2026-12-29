// Saves to start a play-through in the middle of the story.
import { PARTS } from '../../src/firstday/day.ts';

export const profile = (age, step, more = {}) => ({ v: 1, step, age, nickname: age % 2 ? 'Zed' : 'Sky', pet: { kind: 'dog', name: 'Pip' }, voice: true, sound: true, runs: {}, sessions: 1, ...more });
const NIGHT = { window: 'held', by: 'rope', tried: [], door: true, pots: { bucket: 'fast', stewpot: 'steady', saucepan: 'slow' }, bed: [-3.1, 0.4], stove: ['grass', 'sticks', 'log'], fire: true, kettle: 'safe', drunk: true, lentils: true, eaten: true, beat: 'asleep' }, MORNING = { woke: true, looked: true, called: true };
/** The story after so many parts of the days, or up to the part with this name. */
export const story = (day, facts = []) => ({ v: 3, night: NIGHT, morning: MORNING, day: typeof day === 'string' ? PARTS.indexOf(day) : day, tale: { facts } });
export const seed = (age, step, more) => ({ 'journey.profile.v3': profile(age, step, more) });
export const ALL = PARTS.length;
