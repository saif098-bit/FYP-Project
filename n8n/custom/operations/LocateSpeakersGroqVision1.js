module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// GROQ VISION CALL WITH RETRY (replaces the HTTP Request node)
// Sends every incoming item's "body" to Groq, ONE AT A TIME, and does not
// move on to the next item until it got a USABLE answer (or ran out of tries).
// If Groq says "rate limit, try again in 8s" it waits exactly that long.
// An answer that is cut off, empty or unreadable also counts as a failure and is retried.
// FIX: the node now stops itself before n8n's code-runner limit (60 s by default).
// ============================================================

// ===== SETTINGS =====

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';  // same URL as in your old HTTP Request node
const MAX_TRIES = 6;                // tries per item
const PAUSE_BETWEEN_ITEMS_MS = 1500; // small pause after every successful item
// How long this node may run in total.
// 50  = safe with n8n's default 60 s runner limit.
// 240 = only use this after you set N8N_RUNNERS_TASK_TIMEOUT=300 on n8n and n8n-sharp-runner.
const MAX_TOTAL_SECONDS = 50;
// =====================

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const startedAt = Date.now();
const elapsed = () => (Date.now() - startedAt) / 1000;
const remainingMs = () => Math.max(0, (MAX_TOTAL_SECONDS - elapsed()) * 1000);

function readAnswer(resp) {
  let text = resp?.choices?.[0]?.message?.content ?? '';
  if (typeof text !== 'string') text = JSON.stringify(text);
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const s = text.indexOf('{'), e = text.lastIndexOf('}') + 1;
  if (s === -1 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e)); } catch (err) { return null; }
}

// is this answer usable?
function checkAnswer(body, resp) {
  if ((body.max_completion_tokens || 0) <= 50) return { ok: true };            // tiny dummy request: any answer is fine
  if (resp?.choices?.[0]?.finish_reason === 'length') return { ok: false, why: 'answer was cut off (too long)', moreTokens: true };
  const a = readAnswer(resp);
  if (!a) return { ok: false, why: 'answer is not readable JSON' };
  const imgs = Array.isArray(a.images) ? a.images : [];
  const found = imgs.some((x) => (Array.isArray(x.characters) && x.characters.length) || (Array.isArray(x.heads) && x.heads.length))
    || (Array.isArray(a.speakers) && a.speakers.length);
  return found ? { ok: true } : { ok: false, why: 'answer has no characters in it' };
}

// "Please try again in 7.5s" / "1m3.2s" / "250ms"  ->  milliseconds
function waitFromMessage(msg, headers) {
  const ra = Number(headers?.['retry-after']);
  if (Number.isFinite(ra) && ra > 0) return ra * 1000;
  const m = String(msg || '').match(/try again in\s+(?:(\d+(?:\.\d+)?)m(?!s))?\s*(?:(\d+(?:\.\d+)?)s)?\s*(?:(\d+(?:\.\d+)?)ms)?/i);
  if (m && (m[1] || m[2] || m[3])) return (Number(m[1] || 0) * 60 + Number(m[2] || 0)) * 1000 + Number(m[3] || 0);
  return null;
}

const items = $input.all();
const out = [];

for (let i = 0; i < items.length; i++) {
  const baseBody = items[i].json.body;
  if (!baseBody) { out.push({ json: { error: { message: 'item has no body' }, _attempts: 0, _note: 'item has no body' } }); continue; }

  let body = JSON.parse(JSON.stringify(baseBody));
  let result = null, lastNote = '';
  let attempts = 0;

  for (let t = 1; t <= MAX_TRIES; t++) {
    // stop before n8n kills the whole node
    if (remainingMs() < 4000) { lastNote = lastNote || 'time limit reached'; break; }
    attempts = t;
    let wait = null;
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL,
        headers: {  'Content-Type': 'application/json' },
        body, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true,
        timeout: Math.max(4000, Math.min(90000, remainingMs() - 1000)),
      });
      const status = r.statusCode, data = r.body;
      if (status >= 200 && status < 300) {
        const chk = checkAnswer(body, data);
        if (chk.ok) { result = data; lastNote = ''; break; }
        lastNote = chk.why;
        if (chk.moreTokens) body.max_completion_tokens = Math.min(Math.round((body.max_completion_tokens || 1500) * 1.7), 4000);
        wait = 1500;
      } else {
        const msg = data?.error?.message || JSON.stringify(data).slice(0, 300);
        lastNote = `Groq error ${status}: ${String(msg).slice(0, 220)}`;
        if (status === 401 || status === 403) break;                                   // wrong key: retrying never helps
        if (status === 429 || status >= 500) wait = (waitFromMessage(msg, r.headers) ?? 8000 * t) + 1000;
        else if (t >= 2) break;                                                        // other 4xx: one retry, then stop
        else wait = 1500;
      }
    } catch (e) {
      lastNote = 'request failed: ' + (e.message || String(e)).slice(0, 200);
      wait = 4000 * t;
    }
    if (t < MAX_TRIES) {
      const pause = Math.min(wait ?? 3000, 70000);
      // if the wait is longer than the time we have left, stop instead of being killed
      if (pause >= remainingMs()) { lastNote = lastNote + ' (time limit reached)'; break; }
      await sleep(pause);
    }
  }

  if (result) out.push({ json: { ...result, _attempts: attempts, _note: '' } });
  else out.push({ json: { error: { message: lastNote || 'no answer' }, _attempts: attempts, _note: lastNote || 'no answer' } });

  if (i < items.length - 1) await sleep(Math.min(PAUSE_BETWEEN_ITEMS_MS, remainingMs()));
}

return out;
};
