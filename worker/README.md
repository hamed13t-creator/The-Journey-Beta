# AI voice proxy (optional)

The game works fully without this. When it is deployed and switched on in the parent area,
the creatures' lines are reworded by a free AI so they repeat less. The built-in tutor still
decides every answer, hint and next order.

What is sent: only the kind of line (order, praise, hint), the template (PV2/ADDR/ARR) and the
order's numbers. Never a name, typed answer, voice, or the answer log. The Worker stores nothing.

## Deploy (about 10 minutes, free)
1. Make a free Cloudflare account, and free API keys at console.groq.com and aistudio.google.com.
2. In this folder: `npx wrangler login`, then
   `npx wrangler secret put GROQ_API_KEY` and `npx wrangler secret put GEMINI_API_KEY` (paste each key).
3. `npx wrangler deploy`. It prints a URL like `https://journey-voice.<you>.workers.dev`.
4. In the GitHub repo: Settings → Secrets and variables → Actions → Variables → new variable
   `VITE_AI_PROXY_URL` = that URL. Re-run the deploy workflow. The "Creature voice" switch then
   appears in the parent area (off by default).

Model names change often: edit `GROQ_MODEL` / `GEMINI_MODEL` in `wrangler.toml` if a call starts failing.
