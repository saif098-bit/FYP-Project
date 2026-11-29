module.exports = async function ($, $input, $runIndex, sendRequest) {
// ============================================================
// VALIDATION2  (scene validation + FACT CHECK AND FIX)
// 1) the original checks (JSON, characters, decision points) - unchanged
// 2) NEW: one Groq call reads all scenes and the story planner's KEY FACTS, finds statements that are
//    wrong or reversed (for example an item put into the wrong bin) and corrects ONLY the text fields:
//    story_action, visual_description, dialogue_or_narration, continuity.from_previous, continuity.sets_up_next.
//    Character ids, scene ids and the number of scenes are never touched.
//    If the fact check cannot run (rate limit, timeout) the scenes pass through unchanged.
//    A wrong key (401/403) or a missing model (404) stops the node on purpose, so you notice at once.
// ============================================================

// ===== SETTINGS =====
const FACT_CHECK = true;                    // false = skip the fact check (original behaviour)

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const FIX_MODEL = 'openai/gpt-oss-120b';    // the same model your comic planner uses
const FIX_TIMEOUT_MS = 40000;
const MAX_FIXES = 10;
// =====================

// ── Read the model's answer (parsed object or plain text) ──
const raw = $input.first().json;
let output = raw.output;

if (!output) {
  const t = String(raw.text || '').replace(/```json|```/gi, '').trim();
  const s = t.indexOf('{');
  const e = t.lastIndexOf('}');

  if (s === -1 || e === -1) {
    throw new Error('Validation FAILED: no JSON found. Output starts with: ' + t.slice(0, 200));
  }

  // If brackets do not balance, the model was cut off
  const opens = (t.match(/[{[]/g) || []).length;
  const closes = (t.match(/[}\]]/g) || []).length;
  if (opens !== closes) {
    throw new Error('Validation FAILED: output was CUT OFF (token limit). Raise Max Tokens in Groq Chat Model2 or shorten the text. Ends with: ' + t.slice(-150));
  }

  try {
    output = JSON.parse(t.slice(s, e + 1));
  } catch (err) {
    throw new Error('Validation FAILED: invalid JSON (' + err.message + '). Output ends with: ' + t.slice(-200));
  }
}

if (!output || !Array.isArray(output.scenes) || output.scenes.length < 1) {
  throw new Error("Validation FAILED: scenes missing or empty.");
}

const characterBible = $('Validation1').first().json.data.character_bible;
const validCharacterIds = characterBible.map(c => c.character_id.toLowerCase());

const required = ["scene_id", "scene_number", "title", "location", "characters", "story_action", "learning_objective", "educational_concept", "visual_description", "dialogue_or_narration", "decision_point"];

for (const scene of output.scenes) {

  // Fix small, harmless problems instead of failing
  scene.scene_number = Number(scene.scene_number) || scene.scene_number;
  if (!scene.decision_point || typeof scene.decision_point !== 'object') {
    scene.decision_point = { has_decision: false, question: "", choices: [] };
  }
  if (!Array.isArray(scene.decision_point.choices)) scene.decision_point.choices = [];
  if (scene.decision_point.question == null) scene.decision_point.question = "";

  const missing = required.filter(f => !(f in scene));
  if (missing.length > 0) {
    throw new Error(`Validation FAILED for scene "${scene.scene_id || "unknown"}": missing ${missing.join(", ")}`);
  }

  if (!Array.isArray(scene.characters) || scene.characters.length < 1) {
    throw new Error(`Validation FAILED for scene "${scene.scene_id}": characters must be a non-empty array.`);
  }

  // Normalize character IDs to lowercase before checking AND before returning
  scene.characters = scene.characters.map(c => String(c).toLowerCase());

  const invalidChars = scene.characters.filter(c => !validCharacterIds.includes(c));
  if (invalidChars.length > 0) {
    throw new Error(`Validation FAILED for scene "${scene.scene_id}": invalid character_id(s) ${invalidChars.join(", ")}. Valid IDs are: ${validCharacterIds.join(", ")}`);
  }

  if (scene.decision_point.has_decision) {
    if (scene.decision_point.choices.length < 1) {
      throw new Error(`Validation FAILED in scene "${scene.scene_id}": has_decision is true but choices is empty.`);
    }
    for (const choice of scene.decision_point.choices) {
      const choiceRequired = ["choice_id", "text", "is_correct", "consequence", "explanation", "reflection"];
      const missingChoice = choiceRequired.filter(f => !(f in choice) || choice[f] === "");
      if (missingChoice.length > 0) {
        throw new Error(`Validation FAILED in scene "${scene.scene_id}", choice "${choice.choice_id}": missing ${missingChoice.join(", ")}`);
      }
    }
  }
}

// ── Replace special non-breaking hyphens with normal ones ──
const clean = s => typeof s === 'string' ? s.replace(/\u2011/g, '-') : s;

for (const s of output.scenes) {
  for (const k of ['title', 'story_action', 'visual_description', 'dialogue_or_narration']) {
    s[k] = clean(s[k]);
  }
}

// ============================================================
// NEW: FACT CHECK AND FIX
// ============================================================
const factFix = { checked: false, fixes: [], skipped: [], warnings: [], error: '' };

if (FACT_CHECK) {
  const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
  const planner = safe(() => $('Validation').first().json.data, {}) || {};
  const agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};
  const keyFacts = planner.key_facts || agentOut.key_facts || [];
  const finalAnswer = planner.final_answer || agentOut.final_answer || '';
  const objects = planner.recurring_objects || agentOut.recurring_objects || [];

  const sceneText = output.scenes.map((s) => {
    let t = `${s.scene_id} (scene ${s.scene_number}, ${s.title}): story_action: ${s.story_action} | visual_description: ${s.visual_description} | dialogue_or_narration: ${s.dialogue_or_narration} | continuity.from_previous: ${s.continuity?.from_previous || ''} | continuity.sets_up_next: ${s.continuity?.sets_up_next || ''}`;
    if (s.decision_point?.has_decision) {
      t += ` | decision: ${s.decision_point.question} ` + s.decision_point.choices.map((c) => `[${c.choice_id}: ${c.text}; correct=${c.is_correct}; ${c.consequence}]`).join(' ');
    }
    return t;
  }).join('\n');

  const prompt =
`You are a strict fact-checker for a children's educational story (age ${planner.target_age || 'young children'}).
Topic: ${planner.topic || 'unknown'}
Learning objectives: ${JSON.stringify(planner.learning_objectives || [])}
KEY FACTS (true and authoritative): ${JSON.stringify(keyFacts)}
Final answer: ${finalAnswer || 'not given'}
Recurring objects with a fixed look: ${JSON.stringify(objects)}

SCENES:
${sceneText}

Task: find statements in the scenes that are scientifically or practically WRONG, reversed, or that contradict the KEY FACTS, real science, everyday common knowledge, or each other (for example an item put into the wrong bin, a wrong step order, a wrong colour for a recurring object). Ignore style and wording that is merely plain.
For each wrong statement give a corrected replacement for that ONE field.
Rules for new_text: the same meaning and about the same length as the original, but correct; story_action and visual_description = exactly 1 short sentence; dialogue_or_narration = at most 2 short sentences; continuity fields = at most 12 words; no double quotes, no apostrophes, no contractions; keep the character names; do not add new events.
Allowed field values: story_action, visual_description, dialogue_or_narration, continuity.from_previous, continuity.sets_up_next.
If something wrong is only inside a decision point, do not fix it: put a short note in warnings.
Return ONLY this JSON: {"fixes":[{"scene_id":"scene_1","field":"story_action","new_text":"...","reason":"short reason"}],"warnings":["..."]}
Use an empty fixes list when everything is correct.`;

  let answer = null;
  for (let attempt = 0; attempt < 2 && !answer; attempt++) {
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL, json: true, timeout: FIX_TIMEOUT_MS, returnFullResponse: true, ignoreHttpStatusErrors: true,
        headers: {  'Content-Type': 'application/json' },
        body: {
          model: FIX_MODEL, temperature: 0, max_completion_tokens: 2500, reasoning_effort: 'low',
          messages: [
            { role: 'system', content: 'You are a strict fact-checker. Reply with ONE JSON object only, no other text.' },
            { role: 'user', content: prompt },
          ],
        },
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        const c = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
        const s0 = c.indexOf('{'), e0 = c.lastIndexOf('}') + 1;
        answer = JSON.parse(c.slice(s0, e0));
      } else if (r.statusCode === 401 || r.statusCode === 403) {
        throw new Error('VALIDATION2 FACT CHECK: Groq rejected the API key (HTTP ' + r.statusCode + '). Check the selected Groq credential.');
      } else if (r.statusCode === 404) {
        throw new Error('VALIDATION2 FACT CHECK: Groq says the model "' + FIX_MODEL + '" was not found (HTTP 404). Change FIX_MODEL at the top of this node.');
      } else {
        factFix.error = `Groq ${r.statusCode}: ` + String(r.body?.error?.message || '').slice(0, 120);
        if (attempt === 0) await new Promise((res) => setTimeout(res, 6000));   // one short pause, then one more try
      }
    } catch (e) {
      if (String(e.message || '').startsWith('VALIDATION2 FACT CHECK')) throw e;   // bad key / model: stop loudly
      factFix.error = String(e.message || e).slice(0, 150);
    }
  }

  if (answer) {
    factFix.checked = true;
    factFix.error = '';
    factFix.warnings = Array.isArray(answer.warnings) ? answer.warnings.slice(0, 6).map(String) : [];

    const ALLOWED = new Set(['story_action', 'visual_description', 'dialogue_or_narration', 'continuity.from_previous', 'continuity.sets_up_next']);
    const stripQuotes = (t) => String(t || '').replace(/["\u201C\u201D]/g, '').replace(/['\u2019]/g, '').replace(/\s+/g, ' ').trim();
    const sentences = (t, n) => ((t.match(/[^.!?]+[.!?]*/g) || [t]).slice(0, n).join(' ')).trim();
    const words = (t) => t.split(/\s+/).filter(Boolean).length;

    for (const f of (Array.isArray(answer.fixes) ? answer.fixes : [])) {
      if (factFix.fixes.length >= MAX_FIXES) { factFix.skipped.push('too many fixes'); break; }
      const scene = output.scenes.find((s) => s.scene_id === f?.scene_id);
      const field = String(f?.field || '');
      if (!scene || !ALLOWED.has(field)) { factFix.skipped.push(`${f?.scene_id}.${field}: not allowed`); continue; }
      let t = stripQuotes(f.new_text);
      if (!t) { factFix.skipped.push(`${scene.scene_id}.${field}: empty`); continue; }
      if (field === 'story_action' || field === 'visual_description') t = sentences(t, 1);
      else if (field === 'dialogue_or_narration') t = sentences(t, 2);
      else if (words(t) > 14) { factFix.skipped.push(`${scene.scene_id}.${field}: too long`); continue; }
      if (words(t) > 45) { factFix.skipped.push(`${scene.scene_id}.${field}: too long`); continue; }
      const [a, b] = field.split('.');
      const before = b ? scene[a]?.[b] : scene[a];
      if (t === before) continue;
      if (b) { scene[a] = scene[a] || {}; scene[a][b] = t; } else { scene[a] = t; }
      factFix.fixes.push({ scene_id: scene.scene_id, field, before, after: t, reason: String(f.reason || '').slice(0, 160) });
    }
  }
}

return [{ json: { status: "PASS", data: output, fact_fix: factFix } }];
};
