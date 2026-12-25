/**
 * The hidden starting level (Ak, 2026-12-22: no quiz screens). The child never sees a task: what they do in the story
 * is quietly noticed. A course around the rocks is logic, the lentils and the water are number sense, reading alone is reading,
 * finding a thing again is memory.
 * Each skill is a staircase over 5 levels (it worked = one level up, not yet = one level down). It starts from the age
 * and the school year the parent gave. No score is ever shown to the child. Pure TypeScript, seeded, so it can be tested.
 */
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
/** The four groups the player chooses from. `age` is the age the game reckons with until it knows the player better. */
export interface Band { id: string; name: string; age: number }
export const BANDS: Band[] = [{ id: '5-8', name: '5 to 8', age: 7 }, { id: '9-14', name: '9 to 14', age: 10 }, { id: '15-18', name: '15 to 18', age: 16 }, { id: '18+', name: 'Over 18', age: 20 }];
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

export interface TaskRun { task: TaskId; level: number; asked: number; best: number; answers: { level: number; ok: boolean; ms: number }[] }

const TASK_OF: Record<Skill, TaskId> = { reading: 'labels', number: 'crates', logic: 'path', memory: 'route' };
export type Runs = Partial<Record<TaskId, TaskRun>>;
export interface Who { age?: number; grade?: string; band?: string }
export const startTask = (task: TaskId, who: Who): TaskRun => ({ task, level: startLevel(who.age ?? 8, who.grade), asked: 0, best: 0, answers: [] });
/** The level to use for the next moment of this skill. */
export const levelNow = (runs: Runs, skill: Skill, who: Who): number => runs[TASK_OF[skill]]?.level ?? startLevel(who.age ?? 8, who.grade);
/** Something the child did worked, or not yet: one step on that skill's staircase. */
export function notice(runs: Runs, skill: Skill, ok: boolean, who: Who, ms = 0): Runs {
  const task = TASK_OF[skill], r = runs[task] ?? startTask(task, who);
  if (r.asked >= ENOUGH) return runs;
  return { ...runs, [task]: { ...r, answers: [...r.answers, { level: r.level, ok, ms }], asked: r.asked + 1, best: ok ? Math.max(r.best, r.level) : r.best, level: Math.min(5, Math.max(1, r.level + (ok ? 1 : -1))) } };
}

/** Everything noticed so far in number sense and logic was above the level of the age. */
const doingWell = (runs: Runs, who: Who): boolean => { const r = [runs.crates, runs.path].filter((x) => !!x); return r.length > 0 && r.every((x) => x!.level > expectedLevel(who.age ?? 8)); };
/** The stage before the start is settled. From 9 to 14 is a wide group: it begins gently, and grows as soon as the player shows that they can do more. */
export const stageSoFar = (runs: Runs, who: Who): Stage => (who.band === '9-14' && doingWell(runs, who) ? 'engineer' : stageForAge(who.age ?? 8));

export interface StartPoint { stage: Stage; levels: Record<Skill, number>; strengths: Skill[]; grow: Skill; at: string }

/**
 * Starting point from what was noticed: the age's stage, one stage lower if number sense and logic were both well below
 * the age. A skill nobody saw yet counts as the level expected from the age and the school year.
 */
export function startPoint(age: number, runs: Runs, grade?: string, now = new Date(), band?: string): StartPoint {
  const levels = { reading: 0, number: 0, logic: 0, memory: 0 } as Record<Skill, number>;
  for (const t of Object.keys(TASK_SKILL) as TaskId[]) levels[TASK_SKILL[t]] = runs[t] ? runs[t]!.best || runs[t]!.level : startLevel(age, grade);
  const exp = expectedLevel(age);
  let stage = stageSoFar(runs, { age, band });
  if ((levels.number + levels.logic) / 2 <= exp - 2 && stage !== 'helper') stage = STAGES[STAGES.indexOf(stage) - 1];
  const order = (Object.keys(levels) as Skill[]).sort((a, b) => levels[b] - levels[a] || a.localeCompare(b));
  return { stage, levels, strengths: order.slice(0, 2), grow: order[order.length - 1], at: now.toISOString() };
}
