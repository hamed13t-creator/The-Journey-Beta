/**
 * The hidden starting level (Ak, 2026-12-22: no quiz screens). The child never sees a task: what they do in the story
 * is quietly noticed. Opening the crate with the right label is reading, planning a load is number sense, following
 * Noor's marks over the stones is logic, sending her lamp signal is memory.
 * Each skill is a staircase over 5 levels (it worked = one level up, not yet = one level down). It starts from the age
 * and the school year the parent gave. No score is ever shown to the child. Pure TypeScript, seeded, so it can be tested.
 */
import { SeededRandom } from '../core/rng';

export type TaskId = 'labels' | 'crates' | 'path' | 'route';
export type Skill = 'reading' | 'number' | 'logic' | 'memory';
export const TASK_SKILL: Record<TaskId, Skill> = { labels: 'reading', crates: 'number', path: 'logic', route: 'memory' };
export const SKILL_NAME: Record<Skill, string> = { reading: 'Reading', number: 'Number sense', logic: 'Logic and patterns', memory: 'Memory' };
/** After this many noticed moments a skill is settled for the start. */
export const ENOUGH = 8;

export type Stage = 'helper' | 'builder' | 'engineer' | 'planner';
export const STAGE_NAME: Record<Stage, string> = { helper: 'Helper', builder: 'Builder', engineer: 'Engineer', planner: 'Planner' };
const STAGES: Stage[] = ['helper', 'builder', 'engineer', 'planner'];
export const stageForAge = (age: number): Stage => (age <= 7 ? 'helper' : age <= 10 ? 'builder' : age <= 14 ? 'engineer' : 'planner');
/** The level a child of this age is expected to reach (1 to 5). */
export const expectedLevel = (age: number): number => (age <= 6 ? 1 : age <= 8 ? 2 : age <= 10 ? 3 : age <= 13 ? 4 : 5);
/** The usual age in a school year (Grade 1 = 6), or null when the parent did not say. */
export function gradeAge(grade?: string): number | null {
  const g = grade ? /^Grade (\d+)$/.exec(grade) : null;
  return g ? Number(g[1]) + 5 : grade === 'Not in school yet' ? 4 : grade === 'Kindergarten' ? 5 : grade === 'College or work' ? 18 : null;
}
/** Where a child starts: the middle of their age and their school year, so a Grade 2 child of 10 gets a gentler start. */
export const startLevel = (age: number, grade?: string): number => { const g = gradeAge(grade); return expectedLevel(g === null ? age : Math.round((age + g) / 2)); };
/** Pictures and voice instead of digits and reading: ages 5 to 7, and any child who does not read alone yet. */
export const isEasy = (p: { age?: number; readsAlone?: string }): boolean => stageForAge(p.age ?? 8) === 'helper' || p.readsAlone === 'no';

/** One small moment in the story: things to choose from, and the one that works (or a signal to repeat). */
export interface Item { level: number; ask?: string; seen?: string[]; choices: string[]; answer: number; route?: string[] }

const shuffleIn = (rng: SeededRandom, right: string, wrong: string[]): { choices: string[]; answer: number } => {
  const all = [right, ...wrong.filter((w, i, a) => w !== right && a.indexOf(w) === i).slice(0, 3)];
  for (let i = all.length - 1; i > 0; i--) { const j = rng.range(0, i); [all[i], all[j]] = [all[j], all[i]]; }
  return { choices: all, answer: all.indexOf(right) };
};
/* ---- the crates on the beach: Tamo says what we need, the labels are only written (reading) ---- */
/** The label on a crate, and what is in it. */
const WORDS: [string, string][][] = [
  [['cat', '🐱'], ['sun', '☀️'], ['egg', '🥚'], ['hat', '🎩'], ['cup', '🥤'], ['dog', '🐶'], ['bus', '🚌']],
  [['fish', '🐟'], ['tree', '🌳'], ['milk', '🥛'], ['boat', '⛵'], ['rope', '🪢'], ['corn', '🌽'], ['star', '⭐']],
  [['hammer', '🔨'], ['carrot', '🥕'], ['bucket', '🪣'], ['candle', '🕯️'], ['lemon', '🍋'], ['pencil', '✏️'], ['rabbit', '🐰']],
  [['a fruit that grows on trees', '🍎'], ['a tool for cutting wood', '🪚'], ['something that keeps rain off', '☂️'], ['an animal that gives wool', '🐑'], ['a light for the night', '🔦'], ['a drink from cows', '🥛']],
  [['what you need to fix a loose nail', '🔨'], ['a seed that turns into bread', '🌾'], ['something that shows the way north', '🧭'], ['a thing that stops a boat from drifting', '⚓'], ['what keeps a cut clean', '🩹'], ['something that measures how hot it is', '🌡️']],
];
const NEED: Record<string, string> = { '🥚': 'something for breakfast', '🥤': 'something to drink from', '🎩': 'something for your head in the sun', '🪢': 'something to tie the poles with', '🥛': 'something to drink', '🌽': 'something to eat', '🐟': 'something to eat', '🔨': 'something to hit pegs into the ground', '🪣': 'something to carry water in', '🕯️': 'a light for tonight', '🪚': 'something to cut the poles with', '☂️': 'something to keep the rain off', '🔦': 'a light for tonight', '🍎': 'something to eat', '🧭': 'something to find our way', '⚓': 'something to hold the raft in place', '🩹': 'something for a scratch', '🌾': 'something to sow later' };
/** Three crates; the text says what we need, never the word on the label. */
export function crateItem(rng: SeededRandom, level: number): Item {
  const set = WORDS[level - 1], able = set.filter(([, p]) => NEED[p]), [word, pic] = able[rng.range(0, able.length - 1)];
  const others = set.filter(([, p]) => p !== pic && NEED[p] !== NEED[pic]).map(([w]) => w);
  const a = others.splice(rng.range(0, others.length - 1), 1)[0], b = others[rng.range(0, others.length - 1)];
  const { choices, answer } = shuffleIn(rng, word, [a, b]);
  return { level, ask: NEED[pic], choices, answer };
}
/** What is inside a crate, by its label. */
export const insideCrate = (label: string) => WORDS.flat().find(([w]) => w === label)?.[1] ?? '📦';

/* ---- Noor's marks on the stepping stones (logic: which stone comes next) ---- */
export function stoneItem(rng: SeededRandom, level: number): Item {
  let seq: string[], right: string, wrong: string[];
  if (level === 1) { const [a, b] = rng.range(0, 1) ? ['🔴', '🔵'] : ['🟡', '🟢']; seq = [a, b, a, b, a]; right = b; wrong = [a, '🟣', '🟠']; }
  else if (level === 2) { const s = rng.range(1, 5); seq = [s, s + 1, s + 2, s + 3].map(String); right = String(s + 4); wrong = [s + 5, s + 3, s + 6].map(String); }
  else if (level === 3) { const st = rng.range(2, 5), s = rng.range(1, 4) * st; seq = [0, 1, 2, 3].map((i) => String(s + i * st)); right = String(s + 4 * st); wrong = [s + 4 * st + 1, s + 3 * st + 1, s + 5 * st].map(String); }
  else if (level === 4) { const s = rng.range(1, 3); seq = [0, 1, 2, 3].map((i) => String(s * 2 ** i)); right = String(s * 16); wrong = [s * 10, s * 12, s * 14].map(String); }
  else { const s = rng.range(1, 3); seq = [0, 1, 2, 3].map((i) => String((s + i) ** 2)); right = String((s + 4) ** 2); wrong = [(s + 4) ** 2 - 1, (s + 3) ** 2 + 2 * (s + 3), (s + 3) ** 2 + 4].map(String); }
  return { level, seen: seq, ...shuffleIn(rng, right, wrong) };
}

/* ---- Noor's lamp signal, short and long flashes (memory) ---- */
export function signalItem(rng: SeededRandom, level: number): Item {
  const route = Array.from({ length: level + 2 }, () => (rng.range(0, 1) ? '●' : '▬'));
  if (new Set(route).size === 1) route[route.length - 1] = route[0] === '●' ? '▬' : '●';
  return { level, route, choices: ['●', '▬'], answer: -1 };
}

export interface TaskRun { task: TaskId; level: number; asked: number; best: number; answers: { level: number; ok: boolean; ms: number }[] }

const TASK_OF: Record<Skill, TaskId> = { reading: 'labels', number: 'crates', logic: 'path', memory: 'route' };
export type Runs = Partial<Record<TaskId, TaskRun>>;
export interface Who { age?: number; grade?: string }
export const startTask = (task: TaskId, who: Who): TaskRun => ({ task, level: startLevel(who.age ?? 8, who.grade), asked: 0, best: 0, answers: [] });
/** The level to use for the next moment of this skill. */
export const levelNow = (runs: Runs, skill: Skill, who: Who): number => runs[TASK_OF[skill]]?.level ?? startLevel(who.age ?? 8, who.grade);
/** Something the child did worked, or not yet: one step on that skill's staircase. */
export function notice(runs: Runs, skill: Skill, ok: boolean, who: Who, ms = 0): Runs {
  const task = TASK_OF[skill], r = runs[task] ?? startTask(task, who);
  if (r.asked >= ENOUGH) return runs;
  return { ...runs, [task]: { ...r, answers: [...r.answers, { level: r.level, ok, ms }], asked: r.asked + 1, best: ok ? Math.max(r.best, r.level) : r.best, level: Math.min(5, Math.max(1, r.level + (ok ? 1 : -1))) } };
}

export interface StartPoint { stage: Stage; levels: Record<Skill, number>; strengths: Skill[]; grow: Skill; at: string }

/**
 * Starting point from what was noticed: the age's stage, one stage lower if number sense and logic were both well below
 * the age. A skill nobody saw yet counts as the level expected from the age and the school year.
 */
export function startPoint(age: number, runs: Runs, grade?: string, now = new Date()): StartPoint {
  const levels = { reading: 0, number: 0, logic: 0, memory: 0 } as Record<Skill, number>;
  for (const t of Object.keys(TASK_SKILL) as TaskId[]) levels[TASK_SKILL[t]] = runs[t] ? runs[t]!.best || runs[t]!.level : startLevel(age, grade);
  const exp = expectedLevel(age);
  let stage = stageForAge(age);
  if ((levels.number + levels.logic) / 2 <= exp - 2 && stage !== 'helper') stage = STAGES[STAGES.indexOf(stage) - 1];
  const order = (Object.keys(levels) as Skill[]).sort((a, b) => levels[b] - levels[a] || a.localeCompare(b));
  return { stage, levels, strengths: order.slice(0, 2), grow: order[order.length - 1], at: now.toISOString() };
}
