module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// LOCATE CHARACTERS (Groq vision) - "resumable + parallel" version
// Each run makes up to CALLS_PER_RUN Groq calls AT THE SAME TIME, then returns.
// Total run time = the slowest single call (max CALL_TIMEOUT_MS), so the 60 s limit is safe.
// Items marked _limited tell the Wait node that Groq asked us to slow down.
// ============================================================

// ===== SETTINGS =====

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const CALLS_PER_RUN = 2;           // Groq calls made AT ONCE in one run (try 3; use 2 if you see many rate limits; 1 = old behaviour)
const CALL_TIMEOUT_MS = 30000;     // one Groq call may take at most this long (keep below 60 s)
const MAX_RATE_LIMIT_ROUNDS = 12;
const MAX_BAD_ANSWERS = 3;
// =====================

function readAnswer(resp) {
  let text = resp?.choices?.[0]?.message?.content ?? '';
  if (typeof text !== 'string') text = JSON.stringify(text);
  text = text.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();
  const s = text.indexOf('{'), e = text.lastIndexOf('}') + 1;
  if (s === -1 || e <= s) return null;
  try { return JSON.parse(text.slice(s, e)); } catch (err) { return null; }
}

function checkAnswer(body, resp) {
  if (resp?.choices?.[0]?.finish_reason === 'length') return { ok: false, why: 'answer was cut off (too long)', moreTokens: true };
  const a = readAnswer(resp);
  if (!a) return { ok: false, why: 'answer is not readable JSON' };
  const imgs = Array.isArray(a.images) ? a.images : [];
  const found = imgs.some((x) => Array.isArray(x.characters) && x.characters.length);
  return found ? { ok: true } : { ok: false, why: 'answer has no characters in it' };
}

// Makes ONE Groq call for ONE item. Returns { json, limited }.
const helpers = this.helpers;
async function processItem(j) {
  const st = { rate: j._rate_rounds || 0, bad: j._bad_rounds || 0, tokens: j._tokens || null };
  const baseBody = j.body;
  if (!baseBody) return { json: { error: { message: 'item has no body' }, _done: true, _note: 'item has no body' }, limited: false };

  const body = JSON.parse(JSON.stringify(baseBody));
  if (st.tokens) body.max_completion_tokens = st.tokens;

  let note = '', result = null, giveUp = false, limited = false;
  try {
    const r = await sendRequest({
      method: 'POST', url: GROQ_URL,
      headers: {  'Content-Type': 'application/json' },
      body, json: true, returnFullResponse: true, ignoreHttpStatusErrors: true, timeout: CALL_TIMEOUT_MS,
    });
    const status = r.statusCode, data = r.body;
    if (status >= 200 && status < 300) {
      const chk = checkAnswer(body, data);
      if (chk.ok) result = data;
      else {
        note = chk.why; st.bad++;
        if (chk.moreTokens) st.tokens = Math.min(Math.round((body.max_completion_tokens || 1500) * 1.7), 4000);
      }
    } else {
      const msg = String(data?.error?.message || JSON.stringify(data).slice(0, 300)).slice(0, 220);
      note = `Groq error ${status}: ${msg}`;
      if (status === 401 || status === 403) giveUp = true;
      else if (status === 429 || status >= 500) { st.rate++; limited = true; }
      else st.bad++;
    }
  } catch (e) {
    note = 'request failed: ' + (e.message || String(e)).slice(0, 200);
    st.bad++;
  }

  if (result) return { json: { ...result, _done: true, _note: '', _rate_rounds: st.rate, _bad_rounds: st.bad }, limited };
  if (giveUp || st.rate >= MAX_RATE_LIMIT_ROUNDS || st.bad >= MAX_BAD_ANSWERS)
    return { json: { error: { message: note || 'no answer' }, _done: true, _note: note || 'no answer', _rate_rounds: st.rate, _bad_rounds: st.bad }, limited };
  return { json: { ...j, _done: false, _note: note, _rate_rounds: st.rate, _bad_rounds: st.bad, _tokens: st.tokens }, limited };
}

const items = $input.all();
const results = new Array(items.length);

// pick the first CALLS_PER_RUN unfinished items
const todo = [];
for (let i = 0; i < items.length; i++) {
  const j = items[i].json;
  if (!j._done && todo.length < CALLS_PER_RUN) todo.push(i);
  else results[i] = { json: j, limited: false };
}

// run them at the same time
const done = await Promise.all(todo.map((i) => processItem(items[i].json)));
todo.forEach((i, k) => { results[i] = done[k]; });

const anyLimited = results.some((r) => r.limited);
// _limited tells the Wait node whether Groq asked us to slow down in this run
return results.map((r) => ({ json: { ...r.json, _limited: anyLimited && !r.json._done } }));
};
