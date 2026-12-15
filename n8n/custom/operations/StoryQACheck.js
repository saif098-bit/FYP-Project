module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// STORY QA CHECK  (works for ANY topic - nothing is specific to one story)
// Put it right AFTER "Panel JSON Validation" (or any node that still has the planned panels).
// Every item passes through unchanged and gets a "_story_qa" report.
// The ONLY things that stop the node: a wrong Groq key (401/403) or a model that does not exist (404).
//   1) repeat check (no AI): finds captions/bubbles that say almost the same thing
//   2) AI check (one Groq call): reads the LOCKED SCENES and the comic lines: false facts, contradictions,
//      unanswered questions, repeated facts.
//      Mistakes in the locked scene text are listed in scene_text_problems (needs_scene_fix = true):
//      the comic loop cannot fix those, they must be fixed upstream.
// ============================================================

// ===== SETTINGS =====

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const MODEL = 'openai/gpt-oss-120b';       // the same model your comic planner uses, so it exists on your Groq account
const USE_AI_CHECK = true;                 // false = only the free repeat check
const SIMILARITY = 0.7;                    // 0-1, higher = only flag near-identical lines
const TIMEOUT_MS = 30000;
const MAX_RETRIES = 2;                     // after this many loop-backs the check passes anyway, so the workflow can never loop forever
// =====================

const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

// ---- collect every readable story sentence from the planned panels (any field names) ----
const planned = safe(() => $('Panel JSON Validation').first().json, {}) || {};
const texts = [];
(function walk(o, path, depth) {
  if (depth > 6 || o == null) return;
  if (Array.isArray(o)) return o.forEach((v, i) => walk(v, path, depth + 1));
  if (typeof o === 'object') return Object.entries(o).forEach(([k, v]) => walk(v, k, depth + 1));
  if (typeof o === 'string' && /caption|bubble|dialog|speech|narrat|text|line|fact|concept|explain/i.test(path)) {
    const t = clean(o); if (t.split(' ').length >= 3 && t.split(' ').length <= 40) texts.push(t);
  }
})(planned.panels || planned, 'root', 0);

// ---- the LOCKED SCENE texts (the pictures are drawn from these, so a wrong fact here ends up in the pictures) ----
const sceneLines = [];
const objectives = new Set();
for (const sc of (Array.isArray(planned.scene_contexts) ? planned.scene_contexts : [])) {
  const n = sc.scene_number ?? '?';
  const parts = [];
  if (sc.story_action) parts.push('action: ' + clean(sc.story_action));
  if (sc.visual_description) parts.push('picture: ' + clean(sc.visual_description));
  if (sc.narrator_story) parts.push('narration: ' + clean(sc.narrator_story));
  if (sc.continuity?.sets_up_next) parts.push('next: ' + clean(sc.continuity.sets_up_next));
  if (parts.length) sceneLines.push(`Scene ${n} (${clean(sc.title)}): ` + parts.join(' | '));
  if (sc.learning_objective) objectives.add(clean(sc.learning_objective));
}

// ---- topic / question (generic scan, same idea as the adventure node) ----
let topic = '';
(function scan(o, d) {
  if (topic || !o || d > 4 || typeof o !== 'object') return;
  for (const [k, v] of Object.entries(o)) {
    if (/^(topic|story_title|title|subject|theme|question|big_question)$/i.test(k) && typeof v === 'string' && v.trim()) { topic = clean(v); return; }
    if (typeof v === 'object') scan(v, d + 1);
  }
})({ a: safe(() => $('Validation').first().json, {}), b: planned }, 0);

// ---- the adventure question shown to the child, and the answer the story is supposed to give ----
const plannerData = {
  ...safe(() => $('Validation').first().json.data, {}),
  ...safe(() => $('Validation2').first().json.reviewed_lesson, {}),
};
const agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};
const adventureQuestion = clean(plannerData.adventure_question || agentOut.adventure_question || '');
const finalAnswer = clean(plannerData.final_answer || agentOut.final_answer || '');

// ---- 1) repeat check (no AI) ----
const STOP = new Set('the a an and or of to in on at is are was were it its this that with for from as by be they their them he she his her you your we our i'.split(' '));
const words = (t) => new Set(t.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter((w) => w && !STOP.has(w)));
const uniq = [...new Set(texts)];
const repeats = [];
for (let i = 0; i < uniq.length; i++) for (let j = i + 1; j < uniq.length; j++) {
  const a = words(uniq[i]), b = words(uniq[j]);
  if (a.size < 3 || b.size < 3) continue;
  let inter = 0; a.forEach((w) => { if (b.has(w)) inter++; });
  const sim = inter / Math.min(a.size, b.size);
  if (sim >= SIMILARITY) repeats.push([uniq[i], uniq[j]]);
}

// ---- 2) AI check ----
let ai = null, aiError = '';
if (USE_AI_CHECK && uniq.length) {
  try {
    const r = await sendRequest({
      method: 'POST', url: GROQ_URL, json: true, timeout: TIMEOUT_MS, returnFullResponse: true, ignoreHttpStatusErrors: true,
      headers: {  'Content-Type': 'application/json' },
      body: {
        model: MODEL, temperature: 0, max_completion_tokens: 2500, reasoning_effort: 'low',
        messages: [
          { role: 'system', content: 'You are a strict fact-checker and editor of short educational comics for children aged 7-11. Reply with ONE JSON object only, no other text.' },
          { role: 'user', content: `Story topic: "${topic || 'unknown'}"\nAdventure question shown to the child: "${adventureQuestion || 'none'}"\nThe answer the story must give: "${finalAnswer || 'none'}"\nLearning goals: ${[...objectives].join(' / ') || 'unknown'}\n\nLOCKED SCENES (these texts were used to draw the pictures):\n${sceneLines.join('\n') || '(none)'}\n\nCOMIC LINES (captions and speech bubbles, in order):\n${uniq.map((t, i) => `${i + 1}. ${t}`).join('\n')}\n\nCheck carefully:\n- Is every statement TRUE according to real science and common knowledge, in the scenes AND in the comic lines? A child must never learn something false (for example the wrong item in the wrong recycling bin).\n- Do any two lines contradict each other, or does a scene contradict the comic?\n- Is every question asked by a character answered later?\n- Does the story clearly answer the adventure question in words (in the comic lines), and give the intended answer? Does it state the facts needed for the learning goals (not only show them)?\n- Is the same fact told twice?\n\nReturn JSON: {"answers_the_question": true|false, "missing": "what the story never states (empty if fine)", "unanswered_questions": ["..."], "repeated_facts": ["..."], "factual_problems": ["start each with 'scene N:' if the mistake is in the locked scene text, or 'comic:' if it is only in the comic lines; then say what is wrong and the correct fact"], "contradictions": ["..."], "verdict": "pass"|"needs_fix"}` },
        ],
      },
    });
    if (r.statusCode >= 200 && r.statusCode < 300) {
      let c = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
      const s = c.indexOf('{'), e = c.lastIndexOf('}') + 1;
      ai = JSON.parse(c.slice(s, e));
    } else if (r.statusCode === 401 || r.statusCode === 403) {
      throw new Error('STORY QA CHECK: Groq rejected the API key (HTTP ' + r.statusCode + '). Check the selected Groq credential. (The check cannot run without it, so the node stops here on purpose.)');
    } else if (r.statusCode === 404) {
      throw new Error('STORY QA CHECK: Groq says the model "' + MODEL + '" was not found (HTTP 404). Change MODEL at the top of this node to a model your Groq account can use. (The check cannot run without it, so the node stops here on purpose.)');
    } else aiError = `Groq ${r.statusCode}: ` + String(r.body?.error?.message || '').slice(0, 120);
  } catch (e) {
    if (String(e.message || '').startsWith('STORY QA CHECK')) throw e;   // bad key / model: stop loudly
    aiError = String(e.message || e).slice(0, 150);
  }
}

const problems = [];
const sceneProblems = [];      // mistakes inside the LOCKED scene text: the comic loop cannot fix these, they must be fixed upstream
if (repeats.length) problems.push(`${repeats.length} repeated line pair(s)`);
if (ai && ai.answers_the_question === false) problems.push('story does not state its answer clearly: ' + clean(ai.missing));
if (ai && Array.isArray(ai.factual_problems)) {
  for (const f of ai.factual_problems) {
    const t = clean(typeof f === 'string' ? f : JSON.stringify(f));
    if (/^scene\s*\d+/i.test(t)) sceneProblems.push(t); else problems.push('facts: ' + t);
  }
}
if (ai && Array.isArray(ai.unanswered_questions) && ai.unanswered_questions.length) problems.push('unanswered questions: ' + ai.unanswered_questions.join(' | '));
if (ai && Array.isArray(ai.contradictions) && ai.contradictions.length) problems.push('contradictions: ' + ai.contradictions.join(' | '));
if (ai && Array.isArray(ai.repeated_facts) && ai.repeated_facts.length) problems.push('repeated facts: ' + ai.repeated_facts.join(' | '));

const report = { ok: problems.length === 0, topic, lines_checked: uniq.length, scenes_checked: sceneLines.length, problems, scene_text_problems: sceneProblems, needs_scene_fix: sceneProblems.length > 0, repeated_lines: repeats, ai_checked: !!ai, ai_error: aiError, attempt: $runIndex };
if (!report.ok && $runIndex >= MAX_RETRIES) { report.ok = true; report.forced_pass = true; }   // give up retrying: use the best version we have
const items = $input.all();
if (!items.length) return [{ json: { _story_qa: report } }];
return items.map((it) => ({ ...it, json: { ...it.json, _story_qa: report } }));   // every item carries the report, so the IF node works on any of them
};
