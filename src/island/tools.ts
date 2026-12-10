/**
 * Story beta S3: tools, gentle needs and working animals (rules only, no DOM or 3D).
 *
 * Real figures (checked 2026-12-09):
 * - A fit donkey should carry at most about 50 kg, with the load balanced on both sides (The Donkey Sanctuary's
 *   UK guidance, quoted in Frontiers in Veterinary Science 2022: https://pmc.ncbi.nlm.nih.gov/articles/PMC9186103 ).
 * - A sun hat for a child needs a brim of about 6 cm to shade the face, ears and neck (Cancer Council NSW:
 *   https://www.cancercouncil.com.au/cancer-prevention/sun-protection/preventing-skin-cancer/sun-smart-hats/ ).
 * - Herding dogs move a flock; livestock guardian dogs live with the animals and bark to keep foxes and wolves away
 *   (https://en.wikipedia.org/wiki/Livestock_guardian_dog ).
 * - A twisted 3-strand rope is close to 3 times as strong as one strand, a bit less because twisting bends the fibres.
 * The tool and donkey speed-ups are game rates, not facts.
 */
import type { Stage } from './placement';
import type { Problem } from './problems';
import type { Pet } from './animals';
import type { Rates } from './shelter';
import { LOG_TRIP_M, REED_TRIP_M2 } from './shelter';
import { SeededRandom } from '../core/rng';

export type ToolId = 'rope' | 'axe';
/** The ladder: rope first (to tie bundles and bind the axe), then the stone axe. quest.tools counts the rungs. */
export const TOOL_ORDER: ToolId[] = ['rope', 'axe'];
export const TOOL_INFO: Record<ToolId, { emoji: string; name: string; gain: string }> = {
  rope: { emoji: '🪢', name: 'Rope', gain: 'Reeds tied in tight bundles: more per trip' },
  axe: { emoji: '🪓', name: 'Stone axe', gain: 'Cutting is quicker: more logs per trip' },
};
export const nextTool = (tools: number): ToolId | null => TOOL_ORDER[tools] ?? null;

export const DONKEY_MAX_KG = 50, DONKEY_KG = 180, BUNDLE_KG = 10;
export const HAT_BRIM_CM = 6;

/** What one trip brings with the tools made so far and the donkey (game rates). */
export function tripRates(tools: number, donkey: boolean): Rates {
  return { logM: LOG_TRIP_M + (tools >= 2 ? 4 : 0) + (donkey ? 4 : 0), reedM2: REED_TRIP_M2 + (tools >= 1 ? 2 : 0) + (donkey ? 2 : 0) };
}

const shuffle = <T,>(a: T[], rng: SeededRandom) => { for (let i = a.length - 1; i > 0; i--) { const j = rng.range(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = (right: string, wrong: string[], rng: SeededRandom) => { const c = shuffle([right, ...wrong], rng); return { choices: c, answer: c.indexOf(right) }; };

/** The question while making a tool (none for helpers: they make it with their hands). */
export function toolQuestion(tool: ToolId, stage: Stage, level: number, rng: SeededRandom): Problem | null {
  if (stage === 'helper') return null;
  if (tool === 'rope') {
    if (stage === 'builder') return { family: 'gather', level, input: 'choice', unit: 'kg', ...pick('60', ['20', '23', '200'], rng),
      text: 'One strand of plant fibre holds about 20 kg. We twist 3 strands together into a rope. About how much can the rope hold?',
      explain: '3 × 20 = 60 kg. In real life a bit less, because twisting bends the fibres, but it is far stronger than one strand.', demo: 'short' };
    if (stage === 'engineer') return { family: 'gather', level, input: 'pad', unit: 'm', answer: 6,
      text: 'We need a halter of 2 m, and 8 ties of 50 cm for the reed bundles. How many metres of rope do we make?',
      explain: '8 × 50 cm = 400 cm = 4 m. 4 m + 2 m = 6 m.', demo: 'short' };
    return { family: 'gather', level, input: 'choice', unit: 'm', ...pick('6.6', ['6', '6.1', '7.5'], rng),
      text: 'A halter of 2 m and 8 ties of 50 cm, plus 10% extra for the knots. How many metres of rope?',
      explain: '2 + 8 × 0.5 = 6 m. 10% of 6 is 0.6, so 6.6 m.', demo: 'short' };
  }
  if (stage === 'builder') return { family: 'gather', level, input: 'choice', ...pick('About 40 cm, like a hatchet', ['10 cm, like a spoon', '2 m, as long as a door'], rng),
    text: 'A stone axe: a sharp stone, a stick for the handle, and rope to tie them. Which handle is best for us?',
    explain: 'About 40 cm: long enough to swing with force, short enough to control. Too long is hard to aim, too short has no swing.', demo: 'short' };
  if (stage === 'engineer') return { family: 'gather', level, input: 'choice', ...pick('The thin, sharp edge', ['The thick, round edge', 'Both the same'], rng),
    text: 'An axe edge is a wedge: it turns a push down into a push sideways that splits the wood. Which edge splits wood more easily?',
    explain: 'A thin wedge pushes the wood apart with less force: the same idea as a knife, a nail or a door wedge.', demo: 'short' };
  return { family: 'gather', level, input: 'pad', unit: 'm/s', answer: 4,
    text: 'You swing the axe from your wrist. Your grip is 10 cm from the wrist and moves at 1 m/s. The stone head is 40 cm from the wrist. How fast does the head move?',
    explain: 'Everything turns together, so speed grows with distance from the pivot: 40 ÷ 10 = 4 times, 4 m/s. That is why a longer handle hits harder.', demo: 'short' };
}

/** The donkey's load question, once, when she joins (none for helpers). */
export function donkeyQuestion(stage: Stage, level: number, rng: SeededRandom): Problem | null {
  if (stage === 'helper') return null;
  if (stage === 'builder') return { family: 'gather', level, input: level >= 3 ? 'pad' : 'choice', unit: 'bundles', ...(level >= 3 ? { answer: 5 } : pick('5', ['4', '10', '50'], rng)),
    text: `A donkey should carry no more than ${DONKEY_MAX_KG} kg. Each bundle of reeds weighs ${BUNDLE_KG} kg. How many bundles can Dusty carry?`,
    explain: `${DONKEY_MAX_KG} ÷ ${BUNDLE_KG} = 5 bundles.`, demo: 'weight' };
  if (stage === 'engineer') return { family: 'gather', level, input: 'pad', unit: 'kg', answer: 25,
    text: `The load must be balanced: the same on both sides of the pack saddle, and at most ${DONKEY_MAX_KG} kg in all. What is the most each side can hold?`,
    explain: `${DONKEY_MAX_KG} ÷ 2 = 25 kg a side. An uneven load rubs and hurts the donkey's back.`, demo: 'weight' };
  return { family: 'gather', level, input: 'choice', unit: '%', ...pick('About 28%', ['About 5%', 'About 50%', 'About 80%'], rng),
    text: `Dusty weighs about ${DONKEY_KG} kg. The safe load is ${DONKEY_MAX_KG} kg. What percentage of her body weight is that?`,
    explain: `${DONKEY_MAX_KG} ÷ ${DONKEY_KG} ≈ 0.28, about 28%. Animal charities set limits like this so working donkeys stay healthy.`, demo: 'weight' };
}

/** Each animal friend's job on the farm (a real working-animal role). */
export const PET_JOB: Record<Pet, { title: string; say: (name: string) => string }> = {
  dog: { title: 'Shepherd and guard',
    say: (n) => `At dusk ${n} runs round the goats and brings them into the pen on its own. In the night a fox sniffs at the hen house… ${n} barks, and the fox runs away. People and dogs have herded and guarded animals together for thousands of years.` },
  cat: { title: 'Mouse patrol',
    say: (n) => `${n} sleeps by the food basket. Mice smell a cat and stay away, so our seeds and figs are safe. Farm cats have guarded grain stores for thousands of years.` },
  goat: { title: 'Leader of the herd',
    say: (n) => `${n} walks into the pen first, and Mira's goats follow. Goats follow a leader, so a calm leader makes the whole herd easy to move.` },
};

/** The child's gentle needs today (no harm ever: they only explain what comes next). */
export type Need = 'hungry' | 'ready' | 'tired';
export function needOf(fedDay: number, workedDay: number, day: number): Need {
  if (workedDay === day) return 'tired';
  return fedDay === day ? 'ready' : 'hungry';
}
export const NEED_INFO: Record<Need, { emoji: string; text: string }> = {
  hungry: { emoji: '🍽️', text: 'Hungry: breakfast first (figs and boiled water), then work.' },
  ready: { emoji: '💪', text: 'Fed and rested: ready to work.' },
  tired: { emoji: '😴', text: 'Tired after a day of carrying. Rest tonight.' },
};
