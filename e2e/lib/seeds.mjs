// Saves to start a play-through in the middle of the story.
export const profile = (age, step, more = {}) => ({ v: 1, step, age, limitMin: 0, nickname: age % 2 ? 'Zed' : 'Sky', pet: { kind: 'dog', name: 'Pip' }, voice: true, sound: true, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 }, ...more });
const NIGHT = { window: 'held', by: 'rope', tried: [], door: true, pots: { bucket: 'fast', stewpot: 'steady', saucepan: 'slow' }, bed: [-3.1, 0.4], stove: ['grass', 'sticks', 'log'], fire: true, kettle: 'safe', drunk: true, lentils: true, eaten: true, beat: 'asleep' }, MORNING = { woke: true, looked: ['recipes', 'plants', 'engine', 'photos', 'box'], called: true };
/** The story after so many parts of the days. */
export const story = (day, tale = {}) => ({ v: 2, night: NIGHT, morning: MORNING, day, tale: { pack: ['rope', 'lantern', 'bread', 'matches', 'hammer', 'aid'], boat: 'pier', first: 'both', camp: null, facts: ['chosen', 'finds'], ...tale } });
export const seed = (age, step, more) => ({ 'journey.profile.v3': profile(age, step, more) });
