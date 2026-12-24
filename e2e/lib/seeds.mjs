// Saves to start a play-through in the middle of the story.
export const profile = (age, step, more = {}) => ({ v: 1, step, consentAt: '2026-12-08T00:00:00Z', age, limitMin: 0, nickname: age % 2 ? 'Zed' : 'Sky', interests: ['animals'], pet: { kind: 'dog', name: 'Pip' }, voice: true, sound: true, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 }, ...more });
export const seed = (age, step, more) => ({ 'journey.profile.v3': profile(age, step, more) });
/** The first night and the morning are over; the hero has been six years old again. */
export const STORY = { v: 1, riddle: 'remembered', done: [], night: { beat: 'asleep', pots: { saucepan: 'fast', stewpot: 'steady', bucket: 'slow' }, bed: [-3.1, 0.4], fire: true, kettle: 'safe', drunk: true, eaten: true }, morning: { woke: true, taken: ['recipes', 'plants', 'engine', 'photos'], dropped: 'photos', read: true, looked: true, called: true } };
/** The light is on and the island is open: what the repairs left on it, as the game puts it there. */
export const AFTER = { ...STORY, riddle: 'understood', done: ['well', 'roof', 'field', 'workshop', 'port', 'tower'] };
