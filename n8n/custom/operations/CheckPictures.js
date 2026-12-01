module.exports = async function ($, $input, $runIndex, sendRequest, loadSharp = () => require("sharp")) {
const sharp = loadSharp();

// ============================================================
// CHECK PICTURES  (between "Convert Final Scene to Binary1" and "Verify All Scenes Generated")  -  version 2: RATE-LIMIT SAFE
// Looks at the scene pictures with the Groq vision model and checks:
//   - every character of the scene is drawn exactly ONCE (no duplicates, none missing)
//   - no extra figures, and no figure that mixes two characters
//   - NEW: no drawn letters, words or speech bubbles inside the picture (the comic pages add the real text later)
// Groq's vision model allows only a few calls per minute. So:
//   - only scenes with 2 or more characters are checked (that is where characters get merged)
//   - the calls are made ONE AFTER ANOTHER with small pictures
//   - if Groq says "wait", this node stops, and the "Still Checking?" IF + "Pause for Vision" Wait node send the unchecked scenes back
//     here after the pause. Nothing is skipped silently any more.
// A scene that fails the check is drawn again (at most MAX_REGEN extra times); after that the last picture is used.
// The node always outputs the FULL set of scenes, so "Verify All Scenes Generated" and everything after it work as before.
// ============================================================

// ===== SETTINGS =====
const CHECK_PICTURES = true;                 // false = no check (original behaviour)
const CHECK_SINGLE_CHARACTER_SCENES = true; // true = also check scenes with only one character (more Groq calls)
const CHECK_FOR_TEXT = true;                // true = a picture that contains drawn letters, words or speech bubbles is drawn again (the comic pages add the real text later)

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const VISION_MODEL = 'qwen/qwen3.8-27b';     // the same vision model as "Build Scene Locator Requests"
const MAX_REGEN = 2;                          // extra drawings per scene when the check fails (3 drawings in total at most)
const IMAGE_WIDTH = 512;                      // small pictures = fewer tokens = fewer rate-limit problems
const MAX_LOOPS = 12;                          // how many pauses are allowed in total; after that the unchecked scenes are accepted
const CALL_TIMEOUT_MS = 30000;
const TIME_BUDGET_MS = 48000;                 // n8n stops a Code node after 60 s
const MIN_WAIT_SECONDS = 15;                  // shortest pause that is sent to the Wait node
// =====================

const t0 = Date.now();
const safe = (fn, d) => { try { const v = fn(); return v === undefined ? d : v; } catch (e) { return d; } };
const clean = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

const incoming = $input.all();
// pictures that come back from the Wait node already carry their status; fresh pictures from "Convert Final Scene to Binary1" do not
const loopMode = incoming.length > 0 && incoming.every((i) => i.json?._status !== undefined);

const bible = {};
safe(() => ($('Validation1').first().json.data.character_bible || []).forEach((c) => { bible[c.character_id] = c; }), null);
const order = safe(() => $('Split Scenes').all().map((i) => i.json.scene_id), []) || [];

const sourceScenes = safe(() => $('Validation2').first().json.data.scenes, []) || [];
const lockedScenes = new Map(sourceScenes.map((scene) => [String(scene.scene_id), scene]));
const props = safe(() => $('Validation').first().json.data.recurring_objects, null)
  || safe(() => $('Story Planner').first().json.output.recurring_objects, []) || [];
const designs = props.slice(0, 3).map(o => o.name + ': ' + o.look).join('; ');
const places = (() => { try { return $('Validation').first().json.data.location_designs || []; } catch { return []; } })();
function settingFor(location) {
  const name = String(location || '').trim();
  const design = places.find(place => String(place.name).trim().toLowerCase() === name.toLowerCase());
  return design ? name + ', ' + design.look : name;
}

function visualEvidencePrompt(scene) {
  const point = scene?.decision_point;
  const question = point?.has_decision === true ? String(point.question || '').slice(0, 240) : '';
  return 'Compare the picture to this locked story action: ' +
    String(scene?.story_action || '').slice(0, 580) + '\nVisual brief: ' +
    String(scene?.visual_description || '').slice(0, 480) +
    '\nDecision question (when present): ' + question +
    '\nCheck only essential visible evidence: the central prop, action, and setting. ' +
    'Expected visible setting: ' + settingFor(scene?.location) + '. Report a blank studio backdrop replacing the location, incompatible landmark or furniture geometry, or an impossible grip that obscures the central action. Allow camera angle changes and intentionally distant background details. ' +
    'Canonical prop designs: ' + designs + '. Compare visible props with these designs. Report a clearly wrong colour, shape, or substitution in visual_issue, stating the observed and expected appearances. Require a prop to be visible only when essential to this moment. Compare faces, hair, clothing colours and body shapes with the character descriptions. Report a clear identity mismatch. Ignore ordinary lighting variations. ' +
    'For a single still, do not require a motion sequence, thoughts, tiny background items, or text. ' +
    'Add visual_issue to the JSON. Use an empty string when clearly consistent or uncertain. ' +
    'Otherwise describe the missing or contradicted essential evidence in at most 100 characters. ' +
    'Add decision_evidence_visible as a boolean. Use true only if the picture clearly shows the physical ' +
    'object or immediate situation necessary to understand the decision question, even if some choices are offscreen. ' +
    'Use false for absence, uncertainty, or no decision question.';
}

// ---------- the state of every scene ----------
const cur = new Map();   // scene_id -> { it, img, status, problems, note, attempt }
let loops = 0;
const waited = loopMode ? Number(incoming[0].json._vision_waited || 0) + Number(incoming[0].json._wait_seconds || 0) : 0;
if (loopMode) {
  loops = (Number(incoming[0].json._loops) || 0) + 1;
  for (const it of incoming) {
    cur.set(it.json.scene_id, { it, img: it.binary?.image, status: it.json._status, problems: it.json._problems || [], note: it.json._check_note || '', decisionVisible: it.json.decision_evidence_visible === true, attempt: it.json._attempt || 1 });
  }
} else {
  // fresh pictures: rebuild the picture of every scene from all drawing rounds so far (a later picture replaces an earlier one)
  const rounds = [];
  for (let r = 0; r < 30; r++) {
    const its = safe(() => $('Convert Final Scene to Binary1').all(0, r), null);
    if (!its || !its.length) break;
    rounds.push(its);
  }
  if (!rounds.length) rounds.push(incoming);
  const latest = new Map(), attempts = {};
  rounds.forEach((its) => its.forEach((it) => {
    const id = it.json?.scene_id;
    if (!id || !it.binary?.image?.data) return;
    latest.set(id, it); attempts[id] = (attempts[id] || 0) + 1;
  }));
  const justMade = new Set(incoming.map((i) => i.json.scene_id));
  const previous = $runIndex > 0 ? safe(() => $('Check Pictures').all(0, $runIndex - 1), []) : [];
  const previousById = new Map(previous.map((item) => [item.json.scene_id, item.json]));
  for (const [id, it] of latest) {
    const many = (it.json.characters || []).length >= 2;
    let status = justMade.has(id) ? 'pending' : 'ok';
    let note = '';
    const hasDecision = lockedScenes.get(String(id))?.decision_point?.has_decision === true;
    if (status === 'pending' && (!CHECK_PICTURES || (!many && !hasDecision && !CHECK_SINGLE_CHARACTER_SCENES))) {
      status = 'accepted_unchecked'; note = CHECK_PICTURES ? 'one character: not checked' : 'check switched off';
    }
    const prior = justMade.has(id) ? null : previousById.get(id);
    cur.set(id, { it, img: it.binary.image, status: prior?._status || status,
      problems: prior?._problems || [], note: prior?._check_note || note,
      decisionVisible: prior?.decision_evidence_visible === true, attempt: attempts[id] });
  }
}

// ---------- the check of ONE picture ----------
// returns { state: 'done', problems, note } | { state: 'wait', seconds, note } | { state: 'skip', note }
async function checkOne(id, s) {
  const expected = (s.it.json.characters || []).map(String);
  const small = await sharp(Buffer.from(s.img.data, 'base64')).resize({ width: IMAGE_WIDTH, withoutEnlargement: true }).jpeg({ quality: 70 }).toBuffer();
  const list = expected.map((cid) => `- ${cid}: ${bible[cid]?.name || cid} (${bible[cid]?.visual_identity_summary || 'no description'})`).join('\n');
  const evidence = lockedScenes.get(String(id));
  const text =
    'Inspect ONLY the attached image. First locate each distinct body by its head and torso. Count each body once. A lens, reflection, prop, or printed picture is not another body. ' +
    'Match the visible bodies to these IDs: ' + list + '\n' + visualEvidencePrompt(evidence) +
    '\nAlso flag a clearly photographic or 3D-rendered scene when the requested style is flat outlined 2D. ' +
    'Return JSON. Use these exact, case-sensitive keys in counts: ' + JSON.stringify(expected) + '. Include an explicit non-negative integer for every ID. Then include extra_figures (integer), mixed_figures (boolean), has_text (boolean), visual_issue (string), decision_evidence_visible (boolean), and note (brief visible evidence).';

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL, json: true, timeout: CALL_TIMEOUT_MS, returnFullResponse: true, ignoreHttpStatusErrors: true,
        headers: {  'Content-Type': 'application/json' },
        body: {
          model: VISION_MODEL, temperature: 0, max_completion_tokens: 1200, response_format: { type: 'json_object' },
          messages: [{ role: 'user', content: [{ type: 'text', text }, { type: 'image_url', image_url: { url: 'data:image/jpeg;base64,' + small.toString('base64') } }] }],
        },
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        const c = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
        const a = JSON.parse(c.slice(c.indexOf('{'), c.lastIndexOf('}') + 1));
        const counts = new Map();
        for (const [key, value] of Object.entries(a.counts || {})) {
          const normalized = key.trim().toLowerCase();
          if (counts.has(normalized)) throw new Error('vision response repeated a character count key');
          counts.set(normalized, value);
        }
        const problems = [];
        for (const cid of expected) {
          const raw = counts.get(cid.toLowerCase());
          const count = typeof raw === 'string' && /^\d+$/.test(raw.trim()) ? Number(raw) : raw;
          if (!Number.isInteger(count) || count < 0) {
            throw new Error('vision response did not provide a valid count for ' + (bible[cid]?.name || cid));
          }
          if (count === 0) problems.push({ type: 'missing', id: cid, detail: 'Missing character ' + (bible[cid]?.name || cid) });
          else if (count > 1) problems.push({ type: 'repeated', id: cid, count });
        }
        if (Number(a.extra_figures) > 0) problems.push({ type: 'extra', count: Number(a.extra_figures) });
        if (a.mixed_figures === true) problems.push({ type: 'mixed' });
        if (CHECK_FOR_TEXT && a.has_text === true) problems.push({ type: 'text' });
        const issue = typeof a.visual_issue === 'string' ? clean(a.visual_issue).slice(0, 100) : '';
        if (issue) problems.push({ type: 'visual_alignment', detail: issue });
        return { state: 'done', problems, note: clean(a.note).slice(0, 160),
          decisionVisible: a.decision_evidence_visible === true && !issue };
      }
      if (r.statusCode === 401 || r.statusCode === 403) throw new Error('CHECK PICTURES: Groq rejected the API key (HTTP ' + r.statusCode + '). Check the selected Groq credential.');
      if (r.statusCode === 404) throw new Error('CHECK PICTURES: Groq says the vision model "' + VISION_MODEL + '" was not found (HTTP 404). Change VISION_MODEL at the top of this node.');
      if (r.statusCode === 429 || r.statusCode >= 500) {
        const header = String(r.headers?.['retry-after'] ?? '').trim();
        const numeric = header ? Number(header) : NaN;
        const date = header && !Number.isFinite(numeric) ? Date.parse(header) : NaN;
        const text = String(r.body?.error?.message || '').split(/try again in\s+/i)[1] || '';
        const durations = [...text.matchAll(/^(?:\s*)(?:(\d+(?:\.\d+)?)h)?(?:(\d+(?:\.\d+)?)m(?!s))?(?:(\d+(?:\.\d+)?)s)?(?:(\d+(?:\.\d+)?)ms)?/gi)][0];
        const duration = durations ? durations.slice(1).reduce((total, part, i) => total + Number(part || 0) * [3600, 60, 1, 0.001][i], 0) : 0;
        const wait = Number.isFinite(numeric) ? numeric : Number.isFinite(date)
          ? (date - Date.now()) / 1000 : duration || 60;
        if (wait > 600) return { state: 'skip', note: 'Visual review quota requires a cooldown longer than 10 minutes' };
        return { state: 'wait', seconds: Math.max(MIN_WAIT_SECONDS, Math.ceil(wait) + 3),
          note: r.statusCode === 429 ? 'Waiting for visual-review quota' : 'Waiting for the visual-review service' };
      }
      return { state: 'skip', note: `check not possible (Groq ${r.statusCode})` };
    } catch (e) {
      if (String(e.message || '').startsWith('CHECK PICTURES')) throw e;          // bad key / model: stop loudly
      if (attempt === 1) return { state: 'skip', note: 'check failed: ' + String(e.message || e).slice(0, 100) };
    }
  }
  return { state: 'skip', note: 'check not possible' };
}

// ---------- check the scenes that are still waiting, one after another ----------
let waitSeconds = 0;
const ids = [...cur.keys()].sort((a, b) => (order.indexOf(a) === -1 ? 999 : order.indexOf(a)) - (order.indexOf(b) === -1 ? 999 : order.indexOf(b)));
for (const id of ids) {
  const s = cur.get(id);
  if (s.status !== 'pending') continue;
  if (Date.now() - t0 > TIME_BUDGET_MS - 8000) { waitSeconds = Math.max(waitSeconds, MIN_WAIT_SECONDS); break; }   // no time left: the rest waits for the next round
  const res = await checkOne.call(this, id, s);
  s.note = res.note || '';
  if (res.state === 'done') {
    s.problems = res.problems;
    s.decisionVisible = res.decisionVisible === true;
    if (res.problems.length === 0) s.status = 'ok';
    else if (s.attempt <= MAX_REGEN) s.status = 'retry';
    else s.status = 'accepted_with_problems';
  } else if (res.state === 'skip') {
    s.status = 'accepted_unchecked';
  } else {                      // Groq asks us to wait: stop here, the rest is checked after the pause
    waitSeconds = res.seconds;
    break;
  }
}

// too many pauses: accept what is left, so the workflow can never wait forever
if ([...cur.values()].some((s) => s.status === 'pending') && (loops >= MAX_LOOPS || waited + Math.max(waitSeconds, MIN_WAIT_SECONDS) > 90)) {
  for (const s of cur.values()) if (s.status === 'pending') { s.status = 'accepted_unchecked'; s.note = 'check not possible (rate limit, gave up)'; }
  waitSeconds = 0;
}

const anyPending = [...cur.values()].some((s) => s.status === 'pending');
const anyRetry = !anyPending && [...cur.values()].some((s) => s.status === 'retry');   // redraw only when every scene has been checked

return ids.map((id) => {
  const s = cur.get(id);
  const base = Object.fromEntries(Object.entries(s.it.json).filter(([k]) => !k.startsWith('_')));
  base.decision_evidence_visible = s.status === 'ok' && s.decisionVisible === true;
  return {
    json: {
      ...base,
      _attempt: s.attempt, _status: s.status, _problems: s.problems, _check_note: s.note,
      _any_retry: anyRetry, _any_pending: anyPending, _wait_seconds: anyPending ? Math.max(waitSeconds, MIN_WAIT_SECONDS) : 0, _loops: loops, _vision_waited: waited,
    },
    binary: { image: s.img },
  };
});
};
