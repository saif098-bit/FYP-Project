module.exports = async function ($, $input, $runIndex, sendRequest, loadSharp = () => require("sharp")) {
const sharp = loadSharp();

// Reviews the conclusion and decisions first, using up to two scenes per vision
// request. Missing or malformed evidence never verifies a scene. The Wait
// node handles quota cooldowns and the redraw branch handles confirmed defects.

// ===== SETTINGS =====
const CHECK_PICTURES = true;                 // false = no check (original behaviour)
const CHECK_SINGLE_CHARACTER_SCENES = true; // true = also check scenes with only one character (more Groq calls)
const CHECK_FOR_TEXT = true;                // true = a picture that contains drawn letters, words or speech bubbles is drawn again (the comic pages add the real text later)

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const VISION_MODEL = 'qwen/qwen3.8-27b';     // the same vision model as "Build Scene Locator Requests"
const MAX_REGEN = 2;                          // extra drawings per scene when the check fails (3 drawings in total at most)
const IMAGE_WIDTH = 640;                      // small pictures = fewer tokens = fewer rate-limit problems
const REVIEW_GROUP_SIZE = 2;
const MAX_LOOPS = 12;                          // maximum pauses before rejecting unverified scenes
const CALL_TIMEOUT_MS = 30000;
const TIME_BUDGET_MS = 48000;                 // n8n stops a Code node after 60 s
const MAX_TOTAL_WAIT_SECONDS = 210;           // 3 typical one-minute cooldowns across the complete review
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
const referenceMap = safe(() => $('Build Character Reference Map').first().json.character_reference_map, {}) || {};
const referenceTiles = new Map();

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
    'Expected visible setting: ' + settingFor(scene?.location) + '. Report a blank studio backdrop replacing the location, incompatible landmark or furniture geometry, or an impossible grip that obscures the central action. Allow camera angle changes. In a comparison, the unchanged prop must have the same geometry and size across adjacent panels. Allow only the state change the brief explicitly describes. The central prop must match its design, number, size, holder or support, and current physical state. Flag substituted or duplicated props and extra limbs interacting with them. If the action names a visible observer, count them and report an absent face. Check that objects visibly touch their support and are oriented consistently with the action. Report a child standing on the tested object if it obstructs the experiment. ' +
    'Canonical prop designs: ' + designs + '. Compare visible props with these designs. Report a clearly wrong colour, shape, or substitution in visual_issue, stating the observed and expected appearances. Require a prop to be visible only when essential to this moment. Compare faces, hair, clothing colours and body shapes with the character descriptions. Report a clear identity mismatch. Ignore ordinary lighting variations and facial expression differences unless they contradict the visible action, safety cue, or emotional point being taught. ' +
    'Count distinct animals named in the locked action even when they are not in the character bible. Report a visibly duplicated essential animal or key prop in visual_issue when the brief requires just one. Do not count shadows or reflections. ' +
    'For a single still, do not require a motion sequence, thoughts, tiny background items, or text. ' +
    'Add visual_issue to the JSON. Use an empty string only when clearly consistent. For an uncertain essential detail describe what cannot be verified. ' +
    'Otherwise describe the missing or contradicted essential evidence in at most 100 characters. ' +
    'Add decision_evidence_visible as a boolean. Use true only if the picture clearly shows the physical ' +
    'object or immediate situation necessary to understand the decision question, even if some choices are offscreen. ' +
    'Use false for absence, uncertainty, or no decision question.';
}

// ---------- the state of every scene ----------
const cur = new Map();   // scene_id -> { it, img, status, problems, note, attempt }
let loops = 0;
let waited = loopMode ? Number(incoming[0].json._vision_waited || 0) + Number(incoming[0].json._wait_seconds || 0) : 0;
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
  waited = previous.reduce((max, item) => Math.max(max, Number(item.json._vision_waited || 0)), waited);
  const previousById = new Map(previous.map((item) => [item.json.scene_id, item.json]));
  for (const [id, it] of latest) {
    const many = (it.json.characters || []).length >= 2;
    let status = 'pending';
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

// Read a scene's review against its own cast, independent of the other tile.
function assess(a, expected, checks) {
  if (!a || typeof a !== 'object' || Array.isArray(a)) throw new Error('vision response is missing a scene review');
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
  if (!Number.isInteger(a.extra_figures) || a.extra_figures < 0 ||
      typeof a.mixed_figures !== 'boolean' || typeof a.has_text !== 'boolean' ||
      typeof a.visual_issue !== 'string' || typeof a.decision_evidence_visible !== 'boolean') {
    throw new Error('vision response omitted a required quality field');
  }
  if (a.extra_figures > 0) problems.push({ type: 'extra', count: Number(a.extra_figures) });
  if (a.mixed_figures === true) problems.push({ type: 'mixed' });
  if (CHECK_FOR_TEXT && a.has_text === true) problems.push({ type: 'text' });
  if (typeof a.anatomy_issue !== 'string') throw new Error('vision response omitted limb inspection');
  const anatomy = clean(a.anatomy_issue);
  if (anatomy) problems.push({ type: 'anatomy', detail: anatomy.slice(0, 140) });
  const issue = typeof a.visual_issue === 'string' ? clean(a.visual_issue).slice(0, 100) : '';
  if (issue) problems.push({ type: 'visual_alignment', detail: issue });

  if (checks.length) {
    const evidence = a.required_evidence;
    const valid = Array.isArray(evidence) && evidence.length === checks.length && evidence.every(entry =>
      entry && typeof entry.observed === 'string' && clean(entry.observed).length >= 5 &&
      ['visible', 'mismatch', 'unclear'].includes(entry.verdict));
    if (!valid) {
      if (!problems.length) throw new Error('vision response omitted an explicit verdict on required visual evidence');
    } else {
      for (const [i, entry] of evidence.entries()) {
        if (entry.verdict === 'mismatch') {
          problems.push({ type: 'required_evidence', detail: checks[i], observed: clean(entry.observed).slice(0, 120) });
        }
      }
      if (!problems.length && evidence.some(entry => entry.verdict === 'unclear')) {
        for (const [i, entry] of evidence.entries()) {
          if (entry.verdict === 'unclear') {
            problems.push({ type: 'required_evidence', detail: checks[i], observed: clean(entry.observed).slice(0, 120) });
          }
        }
      }
    }
  }

  return { state: 'done', problems, note: clean(a.note).slice(0, 160),
    decisionVisible: a.decision_evidence_visible === true && problems.length === 0 };
}

function requiredEvidence(id) {
  const checks = lockedScenes.get(String(id))?.visual_checks;
  return Array.isArray(checks) ? checks.map(clean).filter(Boolean).slice(0, 2) : [];
}

function sceneInstructions(id) {
  const item = cur.get(id).it;
  const expected = (item.json.characters || []).map(String);
  const cast = expected.map(cid =>
    `- ${cid}: ${bible[cid]?.name || cid} (${bible[cid]?.visual_identity_summary || 'no description'})`
  ).join('\n');
  const checks = requiredEvidence(id);
  const requirement = checks.length ? '\nRequired visual evidence, in order: ' + JSON.stringify(checks) +
    '\nReturn required_evidence as an array of ' + checks.length +
    ' objects in exactly that order, each with "observed" (short literal evidence) and "verdict" ("visible", "mismatch", or "unclear"). First describe only visible facts without paraphrasing the expected result. Count matching objects, including accessories on both wrists and on bystanders. A singular worn item shown twice or on a different person is a mismatch. Identify shape by its distinguishing working end or surface. For a handoff, describe separately what each person grips and whether they grip the same continuous object. Then compare to the requirement. A similar color does not establish object identity. An extra object or substitute makes a one-object or shared-object requirement a mismatch. Mark unclear if key features or contact cannot be seen.' : '';
  return 'Match the visible bodies to these IDs: ' + cast + '\n' +
    visualEvidencePrompt(lockedScenes.get(String(id))) +
    '\nUse these exact keys in counts: ' + JSON.stringify(expected) +
    '. Include an explicit non-negative integer for every ID.' + requirement;
}

async function checkGroup(group) {
  const tiles = await Promise.all(group.map(id => {
    const image = Buffer.from(cur.get(id).img.data, 'base64');
    return sharp(image).resize(group.length === 1
      ? { width: IMAGE_WIDTH, withoutEnlargement: true }
      : { width: IMAGE_WIDTH, height: IMAGE_WIDTH, fit: 'contain', background: '#fff' }
    ).jpeg({ quality: 70 }).toBuffer();
  }));
  const small = tiles.length === 1 ? tiles[0] : await sharp({
    create: { width: IMAGE_WIDTH, height: IMAGE_WIDTH * tiles.length, channels: 3, background: '#fff' },
  }).composite(tiles.map((input, i) => ({ input, top: IMAGE_WIDTH * i, left: 0 })))
    .jpeg({ quality: 72 }).toBuffer();
  const outputFields = 'For each scene, return counts (object), extra_figures (integer), mixed_figures (boolean), has_text (boolean), anatomy_issue (string), visual_issue (string), decision_evidence_visible (boolean), required_evidence (array, one object per check in the given order), and note (brief visible evidence). Every required_evidence entry MUST have this exact structure: {"observed":"what the pixels show","verdict":"visible"}. Allowed verdicts: visible, mismatch, unclear.';
  const counting = 'Inspect pixels before reading the expected description. Look for contradictory objects and actions before approving a scene. Trace each visible arm from shoulder through elbow to hand, including hands hanging beside the body. Report any duplicated, detached or merged limb in anatomy_issue with the character and location. Allow hidden limbs and species-specific anatomy. Use an empty string if sound. Count distinct head-and-torso figures within the relevant image only. Reflections and printed figures do not count. Inspect the whole image, including walls, signs, labels, clothing and corners, for readable or pseudo lettering. Natural patterns and drawings without lettering are allowed. Flag a clearly photographic or 3D image when the brief expects 2D. ';
  const text = group.length === 1
    ? counting + sceneInstructions(group[0]) + '\nReturn one JSON object. ' + outputFields
    : counting + 'This contact sheet contains two separate scenes, TOP then BOTTOM. Evaluate each tile against its own instructions. When the same prop is in both tiles, compare its appearance, quantity and physical state using the requirements for that tile. Allow only the stated scene changes. Never count bodies across tile boundaries. Return an object named reviews keyed by these exact scene IDs: ' +
      JSON.stringify(group) + '. ' + outputFields + '\n' +
      group.map((id, i) => `${i === 0 ? 'TOP' : 'BOTTOM'} (${id}):\n${sceneInstructions(id)}`).join('\n\n');

  const ids = [...new Set(group.flatMap(id => cur.get(id).it.json.characters || []))]
    .filter(id => /^data:image\/(?:png|jpeg|webp);base64,/.test(referenceMap[id] || ''));
  const content = [{ type:'text', text }, { type:'image_url', image_url:{url:'data:image/jpeg;base64,' + small.toString('base64')} }];
  if (ids.length > 0) {
    const width = 128;
    const photos = await Promise.all(ids.map(async (id, i) => {
      if (!referenceTiles.has(id)) {
        const bytes = Buffer.from(referenceMap[id].split(',', 2)[1], 'base64');
        referenceTiles.set(id, await sharp(bytes).resize({width, height:144, fit:'contain', background:'#fff'}).jpeg({quality:70}).toBuffer());
      }
      return {input:referenceTiles.get(id),top:0,left:i*width};
    }));
    const strip = await sharp({create:{width:width*ids.length,height:144,channels:3,background:'#fff'}}).composite(photos).jpeg({quality:72}).toBuffer();
    content.push({type:'text',text:'The second image is a reference strip, not part of any scene. Left-to-right character IDs: ' + JSON.stringify(ids) + '. Match each scene figure’s identity, hair and outfit to these references. Do not count reference portraits.'},
      {type:'image_url',image_url:{url:'data:image/jpeg;base64,' + strip.toString('base64')}});
  }

  for (let attempt = 0; attempt < 2; attempt++) {
    const timeLeft = TIME_BUDGET_MS - (Date.now() - t0);
    if (timeLeft < 4000) return { state: 'wait', seconds: MIN_WAIT_SECONDS, note: 'Visual review time slice elapsed' };
    try {
      const r = await sendRequest({
        method: 'POST', url: GROQ_URL, json: true, timeout: Math.min(timeLeft, CALL_TIMEOUT_MS), returnFullResponse: true, ignoreHttpStatusErrors: true,
        headers: { 'Content-Type': 'application/json' },
        body: {
          model: VISION_MODEL, temperature: 0, max_completion_tokens: group.length === 1 ? 1200 : 1600,
          response_format: { type: 'json_object' },
          messages: [{ role: 'user', content }],
        },
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        const content = String(r.body?.choices?.[0]?.message?.content || '').replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json|```/gi, '');
        const answer = JSON.parse(content.slice(content.indexOf('{'), content.lastIndexOf('}') + 1));
        const results = group.map(id => {
          try {
            const scene = group.length === 1 ? answer : answer?.reviews?.[id];
            return assess(scene, (cur.get(id).it.json.characters || []).map(String), requiredEvidence(id));
          } catch (error) {
            return { state: 'skip', note: 'check failed: ' + String(error.message || error).slice(0, 100) };
          }
        });
        if (group.length === 1 && results[0].state === 'skip' && attempt === 0) continue;
        return { state: 'results', results };
      }
      if (r.statusCode === 401 || r.statusCode === 403) throw new Error('CHECK PICTURES: The vision provider rejected the API key (HTTP ' + r.statusCode + '). Check the configured visual review credential.');
      if (r.statusCode === 404) throw new Error('CHECK PICTURES: The configured vision model was not found (HTTP 404). Check the visual review provider.');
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
      return { state: 'skip', note: `check not possible (vision HTTP ${r.statusCode})` };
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
// Compare the decision scenes together when they show an experiment's two trials.
const priority = id => lockedScenes.get(String(id))?.decision_point?.has_decision === true ? 0 :
  id === order.at(-1) ? 1 : 2;
const reviewOrder = [...ids].sort((a, b) => priority(a) - priority(b));
function applyResult(scene, result) {
  scene.note = result.note || '';
  if (result.state === 'skip') {
    scene.status = 'review_unavailable';
    return;
  }
  scene.problems = result.problems;
  scene.decisionVisible = result.decisionVisible === true;
  if (result.problems.length === 0) scene.status = 'ok';
  else scene.status = scene.attempt <= MAX_REGEN ? 'retry' : 'rejected';
}

const pending = reviewOrder.filter(id => cur.get(id).status === 'pending');
for (let i = 0; i < pending.length; i += REVIEW_GROUP_SIZE) {
  const group = pending.slice(i, i + REVIEW_GROUP_SIZE);
  const response = await checkGroup(group);
  if (response.state === 'wait') {
    for (const id of group) cur.get(id).note = response.note;
    waitSeconds = response.seconds;
    break;
  }
  const results = response.results || group.map(() => response);
  let waitForQuota = false;
  for (const [position, id] of group.entries()) {
    let result = results[position];
    if (group.length > 1 && result.state === 'skip' && result.note.startsWith('check failed:')) {
      if (waitForQuota) continue;
      // Recover an unreadable tile on its own. Keep every valid sibling result.
      const retry = await checkGroup([id]);
      result = retry.results?.[0] || retry;
      if (result.state === 'wait') {
        cur.get(id).note = result.note;
        waitSeconds = result.seconds;
        waitForQuota = true;
        continue;
      }
    }
    applyResult(cur.get(id), result);
  }
  if (waitForQuota) break;
}

// Reject unverified scenes when the bounded wait budget expires.
if ([...cur.values()].some((s) => s.status === 'pending') && (loops >= MAX_LOOPS || waited + Math.max(waitSeconds, MIN_WAIT_SECONDS) > MAX_TOTAL_WAIT_SECONDS)) {
  for (const s of cur.values()) if (s.status === 'pending') { s.status = 'review_unavailable'; s.note = 'Visual review could not finish within its quota and time budget'; }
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
