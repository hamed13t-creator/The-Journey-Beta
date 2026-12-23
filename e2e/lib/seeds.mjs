// Saves to start a play-through in the middle of the story.
export const profile = (age, step, more = {}) => ({ v: 1, step, consentAt: '2026-12-08T00:00:00Z', age, limitMin: 0, nickname: age % 2 ? 'Zed' : 'Sky', interests: ['animals'], pet: { kind: 'dog', name: 'Pip' }, voice: true, sound: true, runs: {}, sessions: 1, today: { date: '', ms: 0, extraMin: 0 }, ...more });
export const seed = (age, step, more) => ({ 'journey.profile.v3': profile(age, step, more) });
