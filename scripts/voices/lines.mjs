// Every sentence that somebody says in the game, with the voice that says it: node scripts/voices/lines.mjs [heard.jsonl] > lines.json
import { readFileSync, readdirSync } from 'node:fs';
import { parseSync } from 'rolldown/utils';
import { DOG, HERO, keyOf, sentences } from '../../src/island/lines.ts';

const WHO = ['tamo', 'mira', 'hero', 'cousin'], GAP = '\u0003', out = new Map(), lost = new Set();
const files = readdirSync('src', { recursive: true }).filter((f) => f.endsWith('.ts') && !/lines\.ts$/.test(f));
/** All words that a piece of code can stand for; GAP = something that is only known while playing. */
const all = (n) => {
  if (!n) return [''];
  if (n.type === 'Literal') return [typeof n.value === 'string' ? n.value : typeof n.value === 'number' ? String(n.value) : GAP];
  if (n.type === 'ConditionalExpression') return [...all(n.consequent), ...all(n.alternate)];
  if (n.type === 'LogicalExpression') return [...all(n.left), ...all(n.right)];
  if (n.type === 'BinaryExpression' && n.operator === '+') return all(n.left).flatMap((a) => all(n.right).map((b) => a + b));
  if (n.type === 'TemplateLiteral') return n.quasis.reduce((list, q, i) => { const next = i < n.expressions.length ? all(n.expressions[i]) : ['']; return list.flatMap((a) => next.map((b) => a + q.value.cooked + b)); }, ['']);
  const id = n.type === 'Identifier' ? n.name : n.type === 'MemberExpression' ? n.property.name : '';
  return [id === 'dog' || (id === 'name' && n.type === 'Identifier') ? DOG : id === 'name' && n.object.name === 'ctx' ? HERO : GAP];
};
const put = (who, text, file) => { const key = keyOf(who, text); if (!out.has(key)) out.set(key, { key, who, text, file }); };
const isWho = (n) => (n?.type === 'Literal' && WHO.includes(n.value) ? [n.value] : n?.type === 'ConditionalExpression' ? [...(isWho(n.consequent) ?? []), ...(isWho(n.alternate) ?? [])] : null);
for (const f of files) {
  const src = readFileSync(`src/${f}`, 'utf8'), tree = parseSync(f, src).program;
  const visit = (n, up, who) => {
    if (!n || typeof n !== 'object') return; if (Array.isArray(n)) { n.forEach((q) => visit(q, up, who)); return; } if (!n.type) return;
    if (/^Import|^Export(All)|^TS/.test(n.type) && n.type !== 'TSAsExpression' && n.type !== 'TSSatisfiesExpression' && n.type !== 'TSNonNullExpression') return;
    let w = who;
    if (n.type === 'CallExpression') { const c = n.callee.property?.name ?? n.callee.name, a = n.arguments.map(isWho).find((q) => q?.length); if (a) w = a; else if (['h', 'svg', 'querySelector', 'querySelectorAll', 'word', 'has', 'add', 'M', 'tint', 'classList', 'createElement', 'until'].includes(c)) { n.arguments.slice(1).forEach((q) => visit(q, n, w)); return; } }
    if (n.type === 'ObjectExpression') { const p = n.properties.find((q) => q.key?.name === 'who'), a = p && isWho(p.value); if (a?.length) w = a; }
    if (n.type === 'ArrayExpression') { const a = isWho(n.elements[0]); if (a?.length) w = a; }
    if (n.type === 'Property') { const k = n.key.name ?? n.key.value; if (['icon', 'id', 'label', 'class', 'type', 'aria-label', 'sign', 'go', 'unit'].includes(k)) return; visit(n.value, n, k === 'radio' ? ['mira'] : w); return; }
    if (n.type === 'Literal' || n.type === 'TemplateLiteral') {
      for (const q of w ?? ['hero']) for (const t of all(n)) for (const s of sentences(q, t.replaceAll(DOG, '{dog}').replaceAll(HERO, '{hero}'), '{dog}', '{hero}')) {
        if (s.includes(GAP)) { if (/[a-z]{3,} [a-z]{2,}/i.test(s)) lost.add(`${f}: ${s.replaceAll(GAP, '…')}`); continue; }
        if (/[{};<>=#_|]|\w\.\w{2}|^\.|px|vec[234]|\/[a-z]|^(M|L|H)-?[\d ]/.test(s) || (!/^[A-Z]/.test(s) && !/^["'(.\d]/.test(s)) || (!/[a-z]/.test(s) && !/[!?.]$/.test(s)) || !(w ? /[.!?\s]/ : /[.!?]/).test(s)) continue;
        put(q, s, f);
      }
      return;
    }
    for (const k of Object.keys(n)) if (k !== 'type' && k !== 'start' && k !== 'end') visit(n[k], n, w);
  };
  visit(tree.body, null, null);
}
// sentences with a number in them, as the robot has heard them (UNSAID=file node e2e/story.mjs)
const heard = process.argv.find((a) => a.endsWith('.jsonl')); if (heard) for (const l of new Set(readFileSync(heard, 'utf8').trim().split('\n'))) { const { who, missing } = JSON.parse(l); for (const s of missing) put(who, s, 'heard'); }
if (process.argv[2] === 'lost') console.log([...lost].join('\n')); else console.log(JSON.stringify([...out.values()], null, 0));
