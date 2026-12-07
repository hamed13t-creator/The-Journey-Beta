/**
 * The Journey — AI voice proxy (Cloudflare Worker).
 *
 * The game asks for ONE short creature line. This Worker:
 *  - holds the API keys (never in the public repo or the game),
 *  - accepts only a tiny fixed request shape (kind, template, numbers), so it cannot be used as a general chatbot,
 *  - builds the prompt itself, rate-limits, tries Groq first and Gemini as backup,
 *  - never logs or stores requests.
 * The game checks the reply again and falls back to its pre-written line if anything looks wrong.
 */

const KINDS = {
  order: 'Say the order to the child. You MUST include every number exactly once, as digits. Do not give the answer.',
  correct: 'Thank the child warmly for a correct delivery. Do not use any number.',
  hint_check: 'Gently say the answer was not quite right and invite the child to check the tens and ones. Do not give the answer. Do not use any number.',
  hint_ghost: 'Tell the child you put some helper blocks in the crate to help. Do not give the answer. Do not use any number.',
  moved_on: 'Kindly say good try and that you will do a different one. Do not use any number.',
};

const TEMPLATES = {
  PV2: { keys: ['target'], what: (v) => `The creature needs ${v.target} planks for the sawmill.` },
  ADDR: { keys: ['a', 'b'], what: (v) => `The creature has ${v.a} stones and needs ${v.b} more for the bridge; the child works out the total.` },
  ARR: { keys: ['cols', 'rows'], what: (v) => `The creature wants ${v.rows} rows of ${v.cols} flowers planted in the garden.` },
};

const SYSTEM =
  'You are a friendly island creature in a maths game for children aged 6 to 10. ' +
  'Write ONE short sentence (max 15 words) in simple, kind English. No emojis, no questions about the child, ' +
  'no personal questions, no links. Never change, add or invent numbers.';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean);
    const cors = {
      'access-control-allow-origin': allowed.includes(origin) ? origin : allowed[0] || 'null',
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      vary: 'origin',
    };
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'content-type': 'application/json' } });

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    const url = new URL(request.url);
    if (request.method !== 'POST' || url.pathname !== '/v1/line') return json({ error: 'not found' }, 404);
    if (!allowed.includes(origin)) return json({ error: 'origin not allowed' }, 403);

    // Rate limits: per connection address and overall. The address is only used as a counter key, never stored.
    const ip = request.headers.get('cf-connecting-ip') || 'unknown';
    if (env.PER_CLIENT_LIMIT && !(await env.PER_CLIENT_LIMIT.limit({ key: ip })).success) return json({ error: 'slow down' }, 429);
    if (env.GLOBAL_LIMIT && !(await env.GLOBAL_LIMIT.limit({ key: 'all' })).success) return json({ error: 'busy' }, 429);

    let req;
    try {
      const text = await request.text();
      if (text.length > 300) return json({ error: 'too large' }, 413);
      req = JSON.parse(text);
    } catch {
      return json({ error: 'bad json' }, 400);
    }
    const v = validate(req);
    if (!v) return json({ error: 'bad request' }, 400);

    const prompt = `${TEMPLATES[v.templateId].what(v.values)}\nTask: ${KINDS[v.kind]}`;
    const text = (await callGroq(env, prompt)) || (await callGemini(env, prompt));
    if (!text) return json({ error: 'unavailable' }, 503);
    return json({ text: clean(text) });
  },
};

/** Only these exact fields are accepted. Anything else is rejected. */
export function validate(req) {
  if (!req || typeof req !== 'object' || Array.isArray(req)) return null;
  const { kind, templateId, values } = req;
  if (!Object.keys(req).every((k) => ['kind', 'templateId', 'values'].includes(k))) return null;
  if (!(kind in KINDS) || !(templateId in TEMPLATES) || !values || typeof values !== 'object') return null;
  const keys = Object.keys(values).sort();
  const want = TEMPLATES[templateId].keys;
  if (keys.length !== want.length || !keys.every((k, i) => k === want[i])) return null;
  const clean = {};
  for (const k of keys) {
    const n = values[k];
    if (!Number.isInteger(n) || n < 0 || n > 999) return null;
    clean[k] = n;
  }
  return { kind, templateId, values: clean };
}

function clean(s) {
  return String(s).replace(/[\r\n]+/g, ' ').replace(/^["'\s]+|["'\s]+$/g, '').slice(0, 160);
}

async function withTimeout(promise, ms) {
  let t;
  return Promise.race([promise, new Promise((r) => (t = setTimeout(() => r(null), ms)))]).finally(() => clearTimeout(t));
}

async function callGroq(env, prompt) {
  if (!env.GROQ_API_KEY) return null;
  try {
    const res = await withTimeout(fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.GROQ_API_KEY}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        model: env.GROQ_MODEL || 'llama-3.1-8b-instant',
        messages: [{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt }],
        max_tokens: 40,
        temperature: 0.8,
      }),
    }), 1200);
    if (!res || !res.ok) return null;
    const data = await res.json();
    return data?.choices?.[0]?.message?.content || null;
  } catch {
    return null;
  }
}

async function callGemini(env, prompt) {
  if (!env.GEMINI_API_KEY) return null;
  try {
    const model = env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
    const res = await withTimeout(fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST',
      headers: { 'x-goog-api-key': env.GEMINI_API_KEY, 'content-type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { maxOutputTokens: 40, temperature: 0.8 },
      }),
    }), 1500);
    if (!res || !res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || null;
  } catch {
    return null;
  }
}
