/**
 * The hidden placement adventure: 4 small story tasks that quietly find a starting level.
 * Each task is a staircase over 5 levels (right answer = one level up, a miss = one level down), 4 items long.
 * No score is ever shown to the child. Pure TypeScript, seeded, so it can be tested.
 */
import { SeededRandom } from '../core/rng';

export type TaskId = 'labels' | 'crates' | 'path' | 'route';
export type Skill = 'reading' | 'number' | 'logic' | 'memory';
export const TASK_SKILL: Record<TaskId, Skill> = { labels: 'reading', crates: 'number', path: 'logic', route: 'memory' };
export const SKILL_NAME: Record<Skill, string> = { reading: 'Reading', number: 'Number sense', logic: 'Logic and patterns', memory: 'Memory' };
export const ITEMS_PER_TASK = 4;

export type Stage = 'helper' | 'builder' | 'engineer' | 'planner';
export const STAGE_NAME: Record<Stage, string> = { helper: 'Helper', builder: 'Builder', engineer: 'Engineer', planner: 'Planner' };
const STAGES: Stage[] = ['helper', 'builder', 'engineer', 'planner'];
export const stageForAge = (age: number): Stage => (age <= 7 ? 'helper' : age <= 10 ? 'builder' : age <= 14 ? 'engineer' : 'planner');
/** The level a child of this age is expected to reach (1 to 5). */
export const expectedLevel = (age: number): number => (age <= 6 ? 1 : age <= 8 ? 2 : age <= 10 ? 3 : age <= 13 ? 4 : 5);

export interface Item {
  task: TaskId;
  level: number;
  prompt: string;        // read aloud by the mentor
  show?: string;         // what is shown but NOT read aloud (a crate label for the reading task)
  pictures?: string[];   // crates to count, the stones of a pattern
  choices: string[];     // answers to tap
  answer: number;        // index in choices; for the route task, the sequence is in `route`
  route?: string[];      // arrows to remember
}

const shuffleIn = (rng: SeededRandom, right: string, wrong: string[]): { choices: string[]; answer: number } => {
  const all = [right, ...wrong.filter((w, i, a) => w !== right && a.indexOf(w) === i).slice(0, 3)];
  for (let i = all.length - 1; i > 0; i--) { const j = rng.range(0, i); [all[i], all[j]] = [all[j], all[i]]; }
  return { choices: all, answer: all.indexOf(right) };
};
const numberChoices = (rng: SeededRandom, right: number, spread: number) => {
  const wrong = new Set<number>();
  for (let n = 0; wrong.size < 3 && n < 50; n++) { const w = right + (rng.range(0, 1) ? 1 : -1) * rng.range(1, spread); if (w >= 0 && w !== right) wrong.add(w); }
  return shuffleIn(rng, String(right), [...wrong].map(String));
};

/* ---- 1. labels on washed-up crates (reading; the label itself is never read aloud) ---- */
const WORDS: [string, string][][] = [
  [['cat', '🐱'], ['sun', '☀️'], ['egg', '🥚'], ['hat', '🎩'], ['cup', '🥤'], ['dog', '🐶'], ['bus', '🚌']],
  [['fish', '🐟'], ['tree', '🌳'], ['milk', '🥛'], ['boat', '⛵'], ['rope', '🪢'], ['corn', '🌽'], ['star', '⭐']],
  [['hammer', '🔨'], ['carrot', '🥕'], ['bucket', '🪣'], ['candle', '🕯️'], ['lemon', '🍋'], ['pencil', '✏️'], ['rabbit', '🐰']],
  [['a fruit that grows on trees', '🍎'], ['a tool for cutting wood', '🪚'], ['something that keeps rain off', '☂️'], ['an animal that gives wool', '🐑'], ['a light for the night', '🔦'], ['a drink from cows', '🥛']],
  [['what you need to fix a loose nail', '🔨'], ['a seed that turns into bread', '🌾'], ['something that shows the way north', '🧭'], ['a thing that stops a boat from drifting', '⚓'], ['what keeps a cut clean', '🩹'], ['something that measures how hot it is', '🌡️']],
];
function labelsItem(rng: SeededRandom, level: number): Item {
  const set = WORDS[level - 1], k = rng.range(0, set.length - 1), [word, pic] = set[k];
  const others = set.filter((_, i) => i !== k).map(([, p]) => p);
  const { choices, answer } = shuffleIn(rng, pic, [others[rng.range(0, others.length - 1)], ...others]);
  return { task: 'labels', level, prompt: 'Read the label on this crate. What is inside?', show: level >= 4 ? `Inside: ${word}` : word.toUpperCase(), choices, answer };
}

/* ---- 2. counting crates (number sense) ---- */
function cratesItem(rng: SeededRandom, level: number): Item {
  if (level === 1) { const n = rng.range(2, 5); return { task: 'crates', level, prompt: 'How many crates washed up?', pictures: Array(n).fill('📦'), ...numberChoices(rng, n, 2) }; }
  if (level === 2) { const n = rng.range(6, 10); return { task: 'crates', level, prompt: 'How many crates washed up?', pictures: Array(n).fill('📦'), ...numberChoices(rng, n, 3) }; }
  if (level === 3) { const a = rng.range(12, 25), b = rng.range(5, 9); return { task: 'crates', level, prompt: `One pile has ${a} planks. Another has ${b}. How many planks in all?`, ...numberChoices(rng, a + b, 10) }; }
  if (level === 4) { const g = rng.range(3, 6), e = rng.range(4, 8); return { task: 'crates', level, prompt: `There are ${g} crates with ${e} cans in each. How many cans?`, ...numberChoices(rng, g * e, 6) }; }
  const need = rng.range(5, 12) * 10, have = rng.range(2, need / 10 - 2) * 10 + rng.range(1, 9);
  return { task: 'crates', level, prompt: `The shelter needs ${need} nails. We found ${have}. How many more do we need?`, ...numberChoices(rng, need - have, 10) };
}

/* ---- 3. safe path across the river stones (logic: what comes next) ---- */
function pathItem(rng: SeededRandom, level: number): Item {
  let seq: string[], right: string, wrong: string[];
  if (level === 1) { const [a, b] = rng.range(0, 1) ? ['🔴', '🔵'] : ['🟡', '🟢']; seq = [a, b, a, b, a]; right = b; wrong = [a, '🟣', '🟠']; }
  else if (level === 2) { const s = rng.range(1, 5); seq = [s, s + 1, s + 2, s + 3].map(String); right = String(s + 4); wrong = [s + 5, s + 3, s + 6].map(String); }
  else if (level === 3) { const st = rng.range(2, 5), s = rng.range(1, 4) * st; seq = [0, 1, 2, 3].map((i) => String(s + i * st)); right = String(s + 4 * st); wrong = [s + 4 * st + 1, s + 3 * st + 1, s + 5 * st].map(String); }
  else if (level === 4) { const s = rng.range(1, 3); seq = [0, 1, 2, 3].map((i) => String(s * 2 ** i)); right = String(s * 16); wrong = [s * 10, s * 12, s * 14].map(String); }
  else { const s = rng.range(1, 3); seq = [0, 1, 2, 3].map((i) => String((s + i) ** 2)); right = String((s + 4) ** 2); wrong = [(s + 4) ** 2 - 1, (s + 3) ** 2 + 2 * (s + 3), (s + 3) ** 2 + 4].map(String); }
  return { task: 'path', level, prompt: 'Only the stones that follow the pattern are safe. Which stone comes next?', pictures: seq, ...shuffleIn(rng, right, wrong) };
}

/* ---- 4. remember the route back to the spring (memory) ---- */
const ARROWS = ['⬆️', '➡️', '⬇️', '⬅️'];
function routeItem(rng: SeededRandom, level: number): Item {
  const len = level + 1, route: string[] = [];
  for (let i = 0; i < len; i++) { let a: string; do a = ARROWS[rng.range(0, 3)]; while (a === route[i - 1]); route.push(a); }
  return { task: 'route', level, prompt: 'Watch the way to the spring, then tap the same steps.', route, choices: ARROWS, answer: -1 };
}

const MAKERS: Record<TaskId, (rng: SeededRandom, level: number) => Item> = { labels: labelsItem, crates: cratesItem, path: pathItem, route: routeItem };

export interface TaskRun { task: TaskId; seed: number; level: number; asked: number; best: number; answers: { level: number; ok: boolean; ms: number }[] }

export const startTask = (task: TaskId, age: number, seed: number): TaskRun => ({ task, seed, level: expectedLevel(age), asked: 0, best: 0, answers: [] });

/** The next item, or null when the task is done. Same seed and answers = same items. */
export function nextItem(run: TaskRun): Item | null {
  if (run.asked >= ITEMS_PER_TASK) return null;
  const rng = new SeededRandom(run.seed * 31 + run.asked * 7 + run.level);
  return MAKERS[run.task](rng, run.level);
}

/** Check an answer: an index for choice tasks, the tapped arrows for the route task. */
export const isRight = (item: Item, given: number | string[]): boolean =>
  item.task === 'route' ? Array.isArray(given) && given.join() === item.route!.join() : given === item.answer;

export function answer(run: TaskRun, item: Item, ok: boolean, ms: number): TaskRun {
  const answers = [...run.answers, { level: item.level, ok, ms }];
  return { ...run, answers, asked: run.asked + 1, best: ok ? Math.max(run.best, item.level) : run.best, level: Math.min(5, Math.max(1, run.level + (ok ? 1 : -1))) };
}

export interface StartPoint { stage: Stage; levels: Record<Skill, number>; strengths: Skill[]; grow: Skill; at: string }

/** Starting point from the 4 tasks: the age's stage, one stage lower if number sense and logic are well below the age. */
export function startPoint(age: number, runs: Partial<Record<TaskId, TaskRun>>, now = new Date()): StartPoint {
  const levels = { reading: 0, number: 0, logic: 0, memory: 0 } as Record<Skill, number>;
  for (const t of Object.keys(TASK_SKILL) as TaskId[]) levels[TASK_SKILL[t]] = runs[t]?.best ?? 0;
  const exp = expectedLevel(age);
  let stage = stageForAge(age);
  if ((levels.number + levels.logic) / 2 <= exp - 2 && stage !== 'helper') stage = STAGES[STAGES.indexOf(stage) - 1];
  const order = (Object.keys(levels) as Skill[]).sort((a, b) => levels[b] - levels[a] || a.localeCompare(b));
  return { stage, levels, strengths: order.slice(0, 2), grow: order[order.length - 1], at: now.toISOString() };
}
