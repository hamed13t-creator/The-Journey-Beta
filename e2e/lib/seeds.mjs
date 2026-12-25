// Saves to start a play-through in the middle of the story.
export const profile = (age, step, more = {}) => ({ v: 1, step, age, limitMin: 0, nickname: age % 2 ? 'Zed' : 'Sky', pet: { kind: 'dog', name: 'Pip' }, voice: true, sound: true, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 }, ...more });
export const seed = (age, step, more) => ({ 'journey.profile.v3': profile(age, step, more) });
/** The first night and the morning are over; the hero has been six years old again. */
export const STORY = { v: 1, riddle: 'remembered', done: [], night: { beat: 'asleep', pots: { saucepan: 'fast', stewpot: 'steady', bucket: 'slow' }, bed: [-3.1, 0.4], fire: true, kettle: 'safe', drunk: true, eaten: true }, morning: { woke: true, looked: ['recipes', 'plants', 'engine', 'photos', 'ball'], read: true, called: true } };
/** The first day is over too: the tower has stairs, the workshop is in order and the roof is dry. */
export const NEXT = { ...STORY, riddle: 'understood', day: 7, done: ['roof', 'workshop'], tower: 1 };
/** The light is on and the island is open: what the repairs left on it, as the game puts it there. */
export const AFTER = { ...NEXT, done: ['well', 'roof', 'field', 'workshop', 'port', 'tower'], tower: 0 };
