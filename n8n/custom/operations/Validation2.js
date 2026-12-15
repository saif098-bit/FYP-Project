module.exports = async function ($, $input, $runIndex, sendRequest) {
// Validates scene structure and calls the existing educational reviewer.
// Accepted curriculum corrections are returned separately for the quiz, recap,
// and saved lesson. A provider cooldown keeps the generated story available
// while recording that the optional review could not finish.

// ===== SETTINGS =====
const FACT_CHECK = true;                    // false = skip the fact check (original behaviour)

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const FIX_MODEL = 'openai/gpt-oss-120b';    // the same model your comic planner uses
const FIX_TIMEOUT_MS = 40000;
const MAX_FIXES = 10;
// =====================

// Repair a duplicated final-choice brace or one placed before the choices array closes.
// The parser identifies the token outside strings. Every other syntax error remains invalid.
function parseSceneJson(text) {
  let source = text;
  for (let repaired = 0; repaired <= 3; repaired++) {
    try {
      return JSON.parse(source);
    } catch (error) {
      const match = /^Expected ',' or '\]' after array element in JSON at position (\d+)/.exec(error.message);
      if (!match || repaired === 3) throw error;
      const index = Number(match[1]);
      // Some model responses close the scene before its final continuity
      // field, or omit the opening brace before the next scene_id.
      if (source[index] === ':') {
        const prefix = source.slice(0, index);
        const continuity = /\]\s*\}\s*\}(\s*,\s*"continuity"\s*)$/.exec(prefix);
        if (continuity && /^:\s*\{\s*"from_previous"\s*:/.test(source.slice(index))) {
          source = prefix.slice(0, continuity.index) + ']}' + continuity[1] + source.slice(index);
          continue;
        }
        const nextScene = /\}\s*\}\s*,\s*("scene_id"\s*)$/.exec(prefix);
        if (nextScene && /^:\s*"scene_\d+"\s*,\s*"scene_number"\s*:/.test(source.slice(index))) {
          source = prefix.slice(0, index - nextScene[1].length) + '{' + nextScene[1] + source.slice(index);
          continue;
        }
      }
      if (source[index] !== '}' || !source.slice(0, index).trimEnd().endsWith('}') ||
          !source.slice(index + 1).trimStart().startsWith(']')) throw error;
      const suffix = source.slice(index + 1);
      // The decision object must close before its scene's continuity property.
      const boundary = /^(\s*\])(?=\s*,\s*"continuity"\s*:)/.exec(suffix);
      source = source.slice(0, index) + (boundary ? boundary[1] + '}' + suffix.slice(boundary[1].length) : suffix);
    }
  }
}

// Scene model responses may be parsed objects or JSON wrapped in Markdown.
const raw = $input.first().json;
let output = raw.output ?? raw.text;
if (typeof output === 'string') {
  const text = output.replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```(?:json)?/gi, '').trim();
  if (!text) throw new Error('Validation FAILED: empty scene model response.');
  const start = text.indexOf('{'), end = text.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error('Validation FAILED: scene response has no complete JSON object.');
  try {
    output = parseSceneJson(text.slice(start, end + 1));
  } catch {
    throw new Error('Validation FAILED: scene response contains invalid or truncated JSON.');
  }
}

if (!output || !Array.isArray(output.scenes) || output.scenes.length < 1) {
  throw new Error("Validation FAILED: scenes missing or empty.");
}

const characterBible = $('Validation1').first().json.data.character_bible;
const validCharacterIds = characterBible.map(c => c.character_id.toLowerCase());

const required = ["scene_id", "scene_number", "title", "location", "characters", "story_action", "learning_objective", "educational_concept", "visual_description", "dialogue_or_narration", "decision_point"];

for (const scene of output.scenes) {
  if (!scene || typeof scene !== 'object' || Array.isArray(scene)) {
    throw new Error('Validation FAILED: each scene must be a JSON object.');
  }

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

  // The image reference map, reviewer and narration must use the same cast.
  const visibleClauses = [scene.story_action, scene.visual_description].flatMap(value =>
    String(value || "").split(/[.;!?]/).filter(clause =>
      !/\b(offscreen|out of sight|remembers?|imagines?|looks for|absent|earlier|later)\b/i.test(clause)));
  const present = new Set(scene.characters);
  for (const character of characterBible) {
    const name = String(character.name || "").trim();
    if (!name) continue;
    const literal = name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    if (visibleClauses.some(clause => new RegExp(`\\b${literal}\\b`).test(clause))) {
      present.add(character.character_id.toLowerCase());
    }
  }
  scene.characters = [...present];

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
function evidenceFor(scene) {
  const candidates = Array.isArray(scene.visual_checks) ? scene.visual_checks : [];
  const checks = [...new Set(candidates.filter(check => typeof check === 'string')
    .map(check => check.replace(/\s+/g, ' ').trim()).filter(check => check && check.length <= 150))].slice(0, 2);
  if (checks.length === 2) return checks;
  return [...new Set([scene.story_action, scene.visual_description]
    .filter(value => typeof value === 'string').map(value => value.trim()).filter(Boolean))];
}
const reviewedLesson = {};
const factFix = { checked: false, fixes: [], skipped: [], warnings: [], error: '' };

if (FACT_CHECK) {
  const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
  const planner = safe(() => $('Validation').first().json.data, {}) || {};
  const agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};
  const keyFacts = planner.key_facts || agentOut.key_facts || [];
  const finalAnswer = planner.final_answer || agentOut.final_answer || '';
  const objects = planner.recurring_objects || agentOut.recurring_objects || [];

  const sceneText = output.scenes.map((s) => {
    let t = `${s.scene_id} (scene ${s.scene_number}, ${s.title}): story_action: ${s.story_action} | visual_description: ${s.visual_description} | dialogue_or_narration: ${s.dialogue_or_narration} | continuity.from_previous: ${s.continuity?.from_previous || ''} | continuity.sets_up_next: ${s.continuity?.sets_up_next || ''} | visual_checks: ${JSON.stringify(s.visual_checks || [])}`;
    if (s.decision_point?.has_decision) {
      t += ` | decision: ${s.decision_point.question} ` + s.decision_point.choices.map((c) => `[${c.choice_id}: ${c.text}; correct=${c.is_correct}; ${c.consequence}]`).join(' ');
    }
    return t;
  }).join('\n');

  const prompt =
`You are a strict fact-checker for a children's educational story (age ${planner.target_age || 'young children'}).
Topic: ${planner.topic || 'unknown'}
Learning objectives: ${JSON.stringify(planner.learning_objectives || [])}
PROPOSED KEY FACTS (independently verify; they may be incorrect): ${JSON.stringify(keyFacts)}
Proposed final answer: ${finalAnswer || 'not given'}
Proposed transfer activities in zero-based index order: ${JSON.stringify(planner.post_story_challenge || [])}
Recurring objects with a fixed look: ${JSON.stringify(objects)}

SCENES:
${sceneText}

Task: find statements in the scenes that are scientifically or practically WRONG, reversed, or that contradict the KEY FACTS, real science, everyday common knowledge, or each other (for example an item put into the wrong bin, a wrong step order, a wrong colour for a recurring object). Ignore style and wording that is merely plain.
For each wrong statement give a corrected replacement for that ONE field.
Rules for new_text: the same meaning and about the same length as the original, but correct; story_action and visual_description = exactly 1 short sentence; dialogue_or_narration = at most 2 short sentences; continuity fields = at most 12 words; no double quotes, no apostrophes, no contractions; keep the character names; do not add new events.
Allowed field values: story_action, visual_description, dialogue_or_narration, continuity.from_previous, continuity.sets_up_next.
Independently check the proposed lesson and questions for overgeneralization, misleading cause and effect, and two defensible choices. A demonstration may create the effect. To observe whether a condition already exists, the correct choice must not create or change that condition. The absence of an effect does not by itself prove its cause is absent. Avoid precision claims for qualitative indicators. Specifically assess transfer setup and feedback. Reject a setup if a child cannot do it as described or if it assumes the original mechanism applies to equipment that works differently. When comparing a design, judge whether the test isolates the variable and explain how, without promising the result before measurement. For a physical trial, check that the requested controls can coexist. Do not say that height, block count, or positions are the same if the described actions change them. Check that the specified still matches the exact phase of the experiment. Preserve the visible checklist or replace it when the action is corrected.
Use the canonical recurring-object descriptions for color, material and shape in story_action, visual_description and every visual_checks entry. Correct any descriptor that conflicts with those designs. Describe static, visible contact or position rather than asking a still image to prove motion. Validate every visual_checks list against one physically possible still and the preceding scene. Quantities, height and positions must describe that instant. A fallen structure and an upright structure cannot show equal standing height; if earlier heights matched, that is a narration detail. A single inventory of props cannot be shown in two assemblies at once. Show the current assembly and use narration to recall the previous one. Do not infer a lower center of mass from width alone; explain how the wider support can make the same object harder to tip under comparable conditions. For a physical or visual discrepancy, correct story_action, visual_description and visual_checks to depict the same instant, and revise narration if the claim was incorrect. Do not add materials, duplicate props, or show a historical comparison as if both results coexist.
If a decision needs a correction, replace its complete question and choices under decisions. Keep it in the same scene, make exactly three age-appropriate choices with exactly one correct answer, and make any change directly consistent with what the scenes teach. Keep field types and return choice_id, text, is_correct, consequence, explanation and reflection. Do not change the number of scene decisions.
Use lesson only for fields that need correction. key_facts must contain three short, correct strings. final_answer must be a short answer to the same adventure question. For transfer corrections return only the affected entries in transfer_fixes. An entry has a zero-based index and one complete replacement activity in the original schema. Each question must check the intended objective and use one defensible answer.
Return ONLY this JSON: {"fixes":[{"scene_id":"scene_1","field":"story_action","new_text":"...","reason":"short reason"}],"scene_evidence":[{"scene_id":"scene_3","visual_checks":["...","..."]}],"decisions":[{"scene_id":"scene_3","question":"...","choices":[{"choice_id":"a","text":"...","is_correct":true,"consequence":"...","explanation":"...","reflection":"..."}]}],"lesson":{"key_facts":["..."],"final_answer":"..."},"transfer_fixes":[{"index":0,"activity":{"setup":"...","question":"...","hint":"...","choices":[{"text":"...","is_correct":true,"consequence":"..."}]}}],"warnings":["..."]}
Use empty arrays or an empty lesson object when no corrections are needed. Use warnings only for issues you cannot resolve without changing the events.`;

  let answer = null;
  for (let attempt = 0; attempt < 2 && !answer; attempt++) {
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL, json: true, timeout: FIX_TIMEOUT_MS, returnFullResponse: true, ignoreHttpStatusErrors: true,
        headers: {  'Content-Type': 'application/json' },
        body: {
          model: FIX_MODEL, temperature: 0, max_completion_tokens: 3000, reasoning_effort: 'low',
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: 'You are a strict fact-checker. Reply with ONE JSON object only, no other text.' },
            { role: 'user', content: prompt },
          ],
        },
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        const c = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
        const s0 = c.indexOf('{'), e0 = c.lastIndexOf('}') + 1;
        const parsed = JSON.parse(c.slice(s0, e0));
        if (!parsed || !Array.isArray(parsed.fixes) || !Array.isArray(parsed.warnings)) {
          throw new Error('Fact check response did not contain fixes and warnings arrays.');
        }
        answer = parsed;
      } else if (r.statusCode === 401 || r.statusCode === 403) {
        throw new Error('VALIDATION2 FACT CHECK: Groq rejected the API key (HTTP ' + r.statusCode + '). Check the selected Groq credential.');
      } else if (r.statusCode === 404) {
        throw new Error('VALIDATION2 FACT CHECK: Groq says the model "' + FIX_MODEL + '" was not found (HTTP 404). Change FIX_MODEL at the top of this node.');
      } else {
        factFix.error = `Groq ${r.statusCode}: ` + String(r.body?.error?.message || '').slice(0, 120);
        // Fact-checking is optional. Leave validated scenes intact during a quota cooldown.
        if (r.statusCode === 429) break;
        if (attempt === 0) await new Promise((res) => setTimeout(res, 6000));
      }
    } catch (e) {
      if (String(e.message || '').startsWith('VALIDATION2 FACT CHECK')) throw e;   // bad key / model: stop loudly
      factFix.error = String(e.message || e).slice(0, 150);
    }
  }

  if (answer) {
    const bounded = (text, max) => typeof text === 'string' && Boolean(text.trim()) && text.trim().length <= max;
    const validChoices = (choices, fields) => Array.isArray(choices) && choices.length === 3 &&
      choices.every(choice => typeof choice?.is_correct === 'boolean' && fields.every(([key, max]) => bounded(choice[key], max))) &&
      choices.filter(choice => choice.is_correct).length === 1 &&
      new Set(choices.map(choice => choice.text.trim().toLowerCase())).size === 3;
    const choiceFields = [['text', 180], ['consequence', 300]];
    const decisionFields = [...choiceFields, ['choice_id', 30], ['explanation', 220], ['reflection', 220]];
    const decisions = Array.isArray(answer.decisions) ? answer.decisions : [];
    const updatedScenes = new Set();
    for (const correction of decisions) {
      const scene = output.scenes.find(item => item.scene_id === correction?.scene_id);
      if (!scene?.decision_point?.has_decision || updatedScenes.has(scene.scene_id) ||
          !bounded(correction.question, 240) || !validChoices(correction.choices, decisionFields) ||
          new Set(correction.choices.map(choice => choice.choice_id.trim())).size !== 3) continue;
      scene.decision_point = { ...scene.decision_point, question: correction.question.trim(), choices: correction.choices };
      updatedScenes.add(scene.scene_id);
    }
    factFix.corrected_decisions = [...updatedScenes];
    const lesson = answer.lesson;
    if (Array.isArray(lesson?.key_facts) && lesson.key_facts.length === 3 &&
        lesson.key_facts.every(fact => bounded(fact, 160))) {
      reviewedLesson.key_facts = lesson.key_facts.map(fact => fact.trim());
    }
    if (bounded(lesson?.final_answer, 300)) reviewedLesson.final_answer = lesson.final_answer.trim();
    const validTransfer = item => bounded(item?.setup, 180) && bounded(item.question, 240) &&
      bounded(item.hint, 220) && validChoices(item.choices, choiceFields);
    const originals = planner.post_story_challenge;
    const transfers = Array.isArray(lesson?.post_story_challenge) ? [...lesson.post_story_challenge]
      : Array.isArray(originals) ? [...originals] : [];
    const fixes = Array.isArray(answer.transfer_fixes) ? answer.transfer_fixes : [];
    const changed = new Set();
    for (const fix of fixes) {
      const index = fix?.index;
      if (!Number.isInteger(index) || index < 0 || index >= transfers.length ||
          changed.has(index) || !validTransfer(fix.activity)) continue;
      transfers[index] = fix.activity;
      changed.add(index);
    }
    if ((changed.size || Array.isArray(lesson?.post_story_challenge)) &&
        [3, 4].includes(transfers.length) && transfers.every(validTransfer) &&
        ['setup', 'question'].every(key =>
          new Set(transfers.map(item => item[key].trim().toLowerCase())).size === transfers.length)) {
      reviewedLesson.post_story_challenge = transfers;
    }
    const evidence = Array.isArray(answer.scene_evidence) ? answer.scene_evidence : [];
    for (const item of evidence) {
      const scene = output.scenes.find(candidate => candidate.scene_id === item?.scene_id);
      if (scene && Array.isArray(item.visual_checks) && item.visual_checks.length === 2 &&
          item.visual_checks.every(check => bounded(check, 150))) {
        scene.visual_checks = item.visual_checks;
      }
    }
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

// Keep named, recurring props consistent with the declared design. A named
// prop can still be described without a color, and adjacent objects keep theirs.
function alignPropAppearance(text, objects) {
  const colors = 'red|orange|yellow|green|blue|purple|pink|brown|black|white|gray|grey|silver|gold|teal';
  const palette = new RegExp('\\b(?:' + colors + ')\\b', 'gi');
  for (const item of objects) {
    const name = String(item?.name || '').trim();
    const design = String(item?.look || '');
    if (!name || !design) continue;
    const approved = [...new Set((design.match(palette) || []).map(color => color.toLowerCase()))];
    const metallicFinish = /\b(?:shiny|polished|bare|unpainted)\s+(?:metal|steel|aluminium|aluminum)\b/i.exec(design);
    if (approved.length !== 1 && !(approved.length === 0 && metallicFinish)) continue;
    const phrase = name.split(/\s+/).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('\\s+');
    const match = new RegExp('\\b(' + colors + ')\\s+(' + phrase + ')\\b', 'gi');
    text = text.replace(match, (whole, color, prop) => {
      if (approved.includes(color.toLowerCase())) return whole;
      const replacement = (approved[0] || metallicFinish[0]).toLowerCase();
      const prefix = /^[A-Z]/.test(whole) ? replacement[0].toUpperCase() + replacement.slice(1) : replacement;
      return prefix + ' ' + prop;
    });
  }
  return text;
}

let canonicalProps = [];
try {
  const recurring = $('Validation').first().json.data.recurring_objects;
  if (Array.isArray(recurring)) canonicalProps = recurring;
} catch { /* Legacy workflows may omit the story plan. */ }
for (const scene of output.scenes) {
  for (const field of ['story_action', 'visual_description', 'dialogue_or_narration']) {
    if (typeof scene[field] === 'string') scene[field] = alignPropAppearance(scene[field], canonicalProps);
  }
  scene.visual_checks = evidenceFor(scene).map(check => alignPropAppearance(check, canonicalProps));
}

return [{ json: { status: "PASS", data: output, reviewed_lesson: reviewedLesson, fact_fix: factFix } }];
};
