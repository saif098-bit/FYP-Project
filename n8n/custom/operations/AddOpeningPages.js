module.exports = async function ($, $input, $runIndex, sendRequest) {
const sharp = require('sharp');

// ============================================================
// ADD OPENING PAGES  (goes after "Generate Adventure Image", which comes after "Add Bubbles and Captions")
// Adds two pages in FRONT of the finished comic:
//   Page 1 = "Meet the Characters"  (re-uses the character reference pictures you already have)
//   Page 2 = "Today's Adventure"    (uses the new adventure image made by the two nodes before this one)
// The existing comic pages are passed through untouched; only their page numbers move by +2.
// The only AI call in this node is ONE small text call for the wording
// (if it fails, simple fallback wording is used, so the pages are always made).
// The page colours are taken from the adventure picture, so every story gets its own look.
// ============================================================

// ===== SETTINGS =====
const USE_AI_TEXT = true; // false = never call Groq, always use the simple fallback wording

const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';
const TEXT_MODEL = 'openai/gpt-oss-20b';
const MAX_CHARACTERS = 3; // how many main characters appear on page 1 (1 to 4)
const SCENE_FOR_PAGE2 = 1; // only used if the new adventure image fails: which scene picture to use instead
const FONT_FAMILY = 'Comic Neue';
const FONT_BOLD_FILE = ''; // leave '' if Comic Neue is already installed in your container
const INK = '#141414';
const HAPPY_YELLOW = '#FFD84D';
const BURST_ORANGE = '#FF8A5B';
// =====================

const PAGE_W = 1600, PAGE_H = 2200, MARGIN = 40;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const errText = (e) => (e && e.message) ? e.message : String(e);
const clean = (s, max) => String(s ?? '').replace(/[\r\n]+/g, ' ').replace(/\s+/g, ' ').replace(/^["“'‘\s]+|["”'’\s]+$/g, '').slice(0, max).trim();
const titleCase = (t) => String(t).replace(/\b([a-z])/g, (m) => m.toUpperCase());
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const safe = (fn, dflt) => { try { const v = fn(); return v === undefined ? dflt : v; } catch (e) { return dflt; } };

// ---------- colours (all page colours come from one "theme hue") ----------
function hsl(h, s, l) {
  h = ((h % 360) + 360) % 360; s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))));
  return '#' + [f(0), f(8), f(4)].map((v) => v.toString(16).padStart(2, '0')).join('');
}
function hueOf(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
  if (d < 0.04) return 215; // grey picture: use a friendly blue
  let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return ((h * 60) + 360) % 360;
}

// ---------- text pictures ----------
async function textImage(text, size, maxWidth, color) {
  const opts = {
    text: `<span foreground="${color || INK}">${esc(text)}</span>`,
    font: `${FONT_FAMILY} Bold ${size}`,
    width: Math.max(40, Math.round(maxWidth)),
    align: 'centre',
    rgba: true,
    spacing: Math.round(size * 0.12),
  };
  if (FONT_BOLD_FILE) opts.fontfile = FONT_BOLD_FILE;
  const raw = await sharp({ text: opts }).png().toBuffer();
  const t = await sharp(raw).trim({ threshold: 1 }).png().toBuffer({ resolveWithObject: true });
  return { buf: t.data, w: t.info.width, h: t.info.height };
}

// biggest text size (from startSize down) that fits inside maxW x maxH
async function fitBox(text, maxW, maxH, startSize, minSize, color) {
  for (let s = startSize; s >= minSize; s -= 4) {
    const t = await textImage(text, s, maxW, color);
    if (t.h <= maxH && t.w <= maxW + 2) return { ...t, size: s };
  }
  const t = await textImage(text, minSize, maxW, color);
  return { ...t, size: minSize };
}

// ---------- read the story data ----------
const incoming = safe(() => $('Add Bubbles and Captions').all(), []) || [];
if (!incoming.length) throw new Error('ADD OPENING PAGES: no comic pages found in node "Add Bubbles and Captions".');
const adventureItem = $input.first();

const bible = safe(() => $('Validation1').first().json.data.character_bible, []) || [];
if (!Array.isArray(bible) || !bible.length) throw new Error('ADD OPENING PAGES: could not read the Character Bible from node "Validation1" (json.data.character_bible).');
const bibleById = {};
const idByName = {};
bible.forEach((c) => { bibleById[c.character_id] = c; idByName[String(c.name || '').toLowerCase().trim()] = c.character_id; });
const canonId = (raw) => {
  const s = String(raw || '').trim();
  if (bibleById[s]) return s;
  const low = s.toLowerCase();
  return Object.keys(bibleById).find((k) => k.toLowerCase() === low) || idByName[low] || s;
};

// panels (to know who appears most, and what is learned)
const planned = safe(() => $('Panel JSON Validation').first().json, {}) || {};
const panelList = Array.isArray(planned.panels) ? planned.panels : [];
const appearances = {};
panelList.forEach((p) => (p.characters || []).forEach((c) => { const id = canonId(c); appearances[id] = (appearances[id] || 0) + 1; }));
const learningPoints = [...new Set(panelList.map((p) => clean(p.learning_point, 140)).filter(Boolean))].slice(0, 6);

// topic words from the earlier story nodes
function scanForTopic(obj, depth, out) {
  if (!obj || depth > 4 || out.length >= 6) return;
  if (Array.isArray(obj)) { obj.slice(0, 6).forEach((v) => scanForTopic(v, depth + 1, out)); return; }
  if (typeof obj !== 'object') return;
  for (const [k, v] of Object.entries(obj)) {
    if (/^(topic|story_title|title|subject|theme|learning_objectives?|educational_topic|lesson)$/i.test(k)) {
      if (typeof v === 'string' && v.trim()) out.push(clean(v, 120));
      else if (Array.isArray(v)) v.slice(0, 3).forEach((x) => { if (typeof x === 'string') out.push(clean(x, 120)); });
    } else if (typeof v === 'object') scanForTopic(v, depth + 1, out);
  }
}
const topicHints = [];
['Validation', 'Input', 'Story Planner', 'Validation2'].forEach((n) => { const j = safe(() => $(n).first().json, null); if (j) scanForTopic(j, 0, topicHints); });
const topic = [...new Set(topicHints)][0] || '';

// the question and answer decided by the story planner
const plannerData = {
  ...safe(() => $('Validation').first().json.data, {}),
  ...safe(() => $('Validation2').first().json.reviewed_lesson, {}),
};
const agentOut = safe(() => $('Story Planner').first().json.output, {}) || {};
const storyQuestion = clean(plannerData.adventure_question || agentOut.adventure_question || '', 120);
const storyAnswer = clean(plannerData.final_answer || agentOut.final_answer || '', 200);

// ---------- character reference pictures ----------
const bibleIds = Object.keys(bibleById);
const refs = {};
const refInfo = [];
async function toBuffer(v) {
  if (!v) return null;
  if (Buffer.isBuffer(v)) return v;
  if (typeof v === 'object') {
    const inner = v.data ?? v.base64 ?? v.image ?? v.b64_json ?? v.url ?? null;
    return inner && inner !== v ? toBuffer.call(this, inner) : null;
  }
  if (typeof v !== 'string') return null;
  const str = v.trim();
  if (/^https?:\/\//i.test(str)) {
    const r = await sendRequest({ method: 'GET', url: str, encoding: 'arraybuffer', returnFullResponse: false, timeout: 15000 });
    return Buffer.from(r);
  }
  const b64 = str.replace(/^data:[^;]+;base64,/i, '');
  const buf = Buffer.from(b64, 'base64');
  return buf.length > 100 ? buf : null;
}
for (const it of (safe(() => $('Prepare Character Images').all(), []) || [])) {
  const id = canonId(it.json?.character_id);
  const b64 = it.binary?.data?.data;
  if (id && bibleById[id] && b64 && !refs[id]) {
    try {
      const buf = Buffer.from(b64, 'base64');
      await sharp(buf).metadata();
      refs[id] = buf;
    } catch (e) {
      refInfo.push(`Prepare Character Images ${id}: not a picture`);
    }
  }
}
refInfo.push('Prepare Character Images: pictures for ' + (Object.keys(refs).join(',') || 'none'));
const mapItems = Object.keys(refs).length ? null : safe(() => $('Build Character Reference Map').all(), null);
if (mapItems) {
  refInfo.push(`Build Character Reference Map: ${mapItems.length} item(s)`);
  for (const it of mapItems) {
    const m = it.json?.character_reference_map;
    refInfo.push(`  json keys: ${Object.keys(it.json || {}).slice(0, 8).join(',')} | map ids: ${m && typeof m === 'object' ? Object.keys(m).join(',') : 'none'}`);
    if (m && typeof m === 'object') {
      for (const [rawId, val] of Object.entries(m)) {
        const id = canonId(rawId);
        if (!bibleById[id] || refs[id]) continue;
        try {
          const buf = await toBuffer.call(this, val);
          if (buf) {
            await sharp(buf).metadata();
            refs[id] = buf;
          } else {
            refInfo.push(`  ${rawId}: value is not a picture (${typeof val})`);
          }
        } catch (e) {
          refInfo.push(`  ${rawId}: could not read picture (${errText(e).slice(0, 80)})`);
        }
      }
    }
  }
}

// who are the main characters?
const ranked = bibleIds
  .map((id, i) => ({ id, n: appearances[id] || 0, i }))
  .sort((a, b) => (b.n - a.n) || (a.i - b.i))
  .map((o) => o.id);
const anyAppears = ranked.some((id) => (appearances[id] || 0) > 0);
const planIds = safe(() => $('Build Adventure Image Request').first().json.main_character_ids, []) || [];
const planned_ok = Array.isArray(planIds) && planIds.length && planIds.every((id) => refs[id]);
const mainIds = planned_ok ? planIds.slice(0, 4) : ranked.filter((id) => refs[id] && (!anyAppears || (appearances[id] || 0) > 0)).slice(0, clamp(MAX_CHARACTERS, 1, 4));
if (!mainIds.length) {
  throw new Error('ADD OPENING PAGES: no character reference pictures found. Looked at: ' + (refInfo.join(' || ') || 'node "Build Character Reference Map" not found') + ' | bible ids: ' + bibleIds.join(','));
}

// the picture for page 2
let pageImage = null, imageNote = '';
try {
  if (adventureItem && adventureItem.binary && adventureItem.binary.data) {
    const raw = await this.helpers.getBinaryDataBuffer(0, 'data');
    const parsed = JSON.parse(raw.toString('utf8'));
    const b64 = parsed?.result?.image;
    if (b64) {
      const buf = Buffer.from(b64, 'base64');
      await sharp(buf).metadata();
      pageImage = buf;
    } else imageNote = 'Cloudflare answer had no image';
  } else imageNote = 'no adventure image arrived' + (adventureItem?.json?.error ? ': ' + clean(JSON.stringify(adventureItem.json.error)).slice(0, 150) : '');
} catch (e) {
  imageNote = 'adventure image could not be read (' + errText(e).slice(0, 100) + ')';
}
let imageSource = 'new adventure image';
if (!pageImage) {
  const sceneItems = (safe(() => $('Verify All Scenes Generated').all(), []) || []).filter((it) => it.binary?.image?.data);
  if (!sceneItems.length) throw new Error('ADD OPENING PAGES: no adventure image and no scene pictures found (' + imageNote + ').');
  pageImage = Buffer.from(sceneItems[clamp(SCENE_FOR_PAGE2, 0, sceneItems.length - 1)].binary.image.data, 'base64');
  imageSource = 'scene picture (fallback)';
}
const sceneBuf = pageImage;

// ---------- wording (one small AI call, with fallback) ----------
function traitsOf(c) {
  const bits = [];
  ['personality', 'personality_traits', 'traits', 'role', 'description', 'speaking_style'].forEach((k) => {
    const v = c[k];
    if (typeof v === 'string' && v.trim()) bits.push(`${k}: ${clean(v, 120)}`);
    else if (Array.isArray(v) && v.length) bits.push(`${k}: ${v.slice(0, 4).map((x) => clean(x, 40)).join(', ')}`);
  });
  return bits.join('; ');
}
const traitList = (c) => {
  const v = c.personality_traits || c.traits;
  const arr = Array.isArray(v) ? v : (typeof v === 'string' ? v.split(/,|;/) : []);
  return arr.map((x) => clean(x, 40).toLowerCase()).filter((x) => x && x.split(' ').length <= 2).slice(0, 3);
};
const firstName = (c, id) => clean(c.name || id, 30);

function fallbackText() {
  const characters = {};
  mainIds.forEach((id) => {
    const c = bibleById[id];
    const role = clean(c.role || '', 30);
    const tr = traitList(c)[0];
    characters[id] = {
      tagline: titleCase(role) || 'Adventure Friend',
      intro: tr ? `Hi, I'm ${firstName(c, id)}! I'm ${/^[aeiou]/.test(tr) ? 'an' : 'a'} ${tr} friend.` : `Hi, I'm ${firstName(c, id)}! Let's go!`,
    };
  });
  return {
    adventure_title: topic || 'A New Discovery',
    hook: storyQuestion ? storyQuestion : topic ? (/^(why|how|what|where|when|who|can|do|does|is|are)\b/i.test(topic) ? topic.replace(/[.?!]*$/, '?') : `What amazing things can we discover about ${topic.replace(/[.?!]+$/, '')}?`) : 'What amazing thing will we discover today?',
    lets_find_out: "Let's find out!",
    characters,
  };
}

async function aiText() {
  const charLines = mainIds.map((id) => `- id "${id}": name ${bibleById[id].name || id}. ${traitsOf(bibleById[id])}. Look: ${clean(bibleById[id].visual_identity_summary || '', 140)}`).join('\n');
  const prompt =
    'You write the wording for the first two pages of a children\'s comic book (readers aged 7 to 11).\n' +
    'Return ONLY a JSON object in exactly this form:\n' +
    '{"adventure_title":"...","hook":"...","lets_find_out":"...","characters":{"<id>":{"tagline":"...","intro":"..."}}}\n' +
    'Rules:\n' +
    '- adventure_title: the topic of the story in 2 to 4 words, like a book title.\n' +
    '- hook: ONE curious question, at most 14 words, simple words. If "The story final answer" is given, the question must be one that this answer answers (never a question about a different detail of the story). Do NOT give the answer. Do NOT retell the story.\n' +
    '- lets_find_out: at most 4 words, an excited invitation like "Let\'s find out!".\n' +
    '- for EVERY character id below: tagline = 2 to 3 words (like "Young Explorer"); intro = the character speaking about THEMSELVES in the first person, at most 10 words, friendly and fun, starting with "I\'m <their name>!" or "Hi, I\'m <their name>!". Only use what is described below; do not invent new facts.\n' +
    `Story hints: ${topicHints.join(' | ') || 'none'}\n` +
    `What the child learns: ${learningPoints.join(' | ') || 'not given'}\n` +
    `The story final answer: ${storyAnswer || 'not given'}\n` +
    `Characters:\n${charLines}`;

  const body = {
    model: TEXT_MODEL,
    temperature: 0.5,
    max_completion_tokens: 900,
    reasoning_effort: 'low',
    response_format: { type: 'json_object' },
    messages: [{ role: 'user', content: prompt }],
  };
  let lastErr = '';
  for (let attempt = 1; attempt <= 2; attempt++) {
    try {
      const r = await sendRequest({
        method: 'POST',
        url: GROQ_URL,
        headers: {
          
          'Content-Type': 'application/json',
        },
        body,
        json: true,
        returnFullResponse: true,
        ignoreHttpStatusErrors: true,
        timeout: 15000,
      });
      if (r.statusCode >= 200 && r.statusCode < 300) {
        let text = r.body?.choices?.[0]?.message?.content ?? '';
        text = String(text).replace(/<think>[\s\S]*?<\/think>/gi, '').replace(/```json/gi, '').replace(/```/g, '').trim();
        const s = text.indexOf('{'), e = text.lastIndexOf('}') + 1;
        const j = JSON.parse(text.slice(s, e));
        if (j && j.hook && j.characters) return j;
        lastErr = 'answer was incomplete';
      } else {
        lastErr = `Groq error ${r.statusCode}: ${String(r.body?.error?.message || '').slice(0, 120)}`;
        if (r.statusCode === 401 || r.statusCode === 403) break;
        const m = String(r.body?.error?.message || '').match(/try again in\s+(\d+(?:\.\d+)?)s/i);
        if (attempt === 1) await sleep(Math.min(((m ? Number(m[1]) : 4) + 0.5) * 1000, 8000));
      }
    } catch (e) {
      lastErr = 'request failed: ' + errText(e).slice(0, 120);
    }
  }
  throw new Error(lastErr || 'no answer');
}

// keep an intro short and in the first person
const wordCount = (t) => String(t).split(/\s+/).filter(Boolean).length;
const introOk = (t) => t && wordCount(t) <= 14 && /\b(I|I'm|I’m|my|me|I'll|I’ll)\b/i.test(t);

let words = fallbackText();
let textSource = 'fallback wording';
let textNote = '';
if (USE_AI_TEXT) {
  try {
    const ai = await aiText.call(this);
    const fb = fallbackText();
    words = {
      adventure_title: clean(ai.adventure_title, 40) || fb.adventure_title,
      hook: storyQuestion || clean(ai.hook, 120) || fb.hook,
      lets_find_out: clean(ai.lets_find_out, 24) || fb.lets_find_out,
      characters: {},
    };
    mainIds.forEach((id) => {
      const a = ai.characters?.[id] || ai.characters?.[bibleById[id].name] || {};
      const intro = clean(a.intro, 90);
      words.characters[id] = {
        tagline: clean(a.tagline, 28) || fb.characters[id].tagline,
        intro: introOk(intro) ? intro : fb.characters[id].intro,
      };
    });
    textSource = 'AI wording';
  } catch (e) {
    textNote = 'AI wording failed (' + errText(e) + '), fallback wording used';
  }
} else textNote = 'AI wording switched off or no key, fallback wording used';

// ---------- drawing helpers ----------
const svgOf = (inner, w, h) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w || PAGE_W}" height="${h || PAGE_H}">${inner}</svg>`);

function makeCanvas() {
  const list = []; let pend = '';
  const flush = () => { if (pend) { list.push({ input: svgOf(pend), left: 0, top: 0 }); pend = ''; } };
  return {
    svg(s) { pend += s; },
    img(buf, left, top) { flush(); list.push({ input: buf, left: Math.round(left), top: Math.round(top) }); },
    done() { flush(); return list; },
  };
}

async function coverImage(buf, w, h, position) {
  return sharp(buf).rotate().resize({
    width: Math.round(w),
    height: Math.round(h),
    fit: 'cover',
    position: position || sharp.strategy.attention,
  }).jpeg({ quality: 92 }).toBuffer();
}

async function roundMask(buf, w, h, rx) {
  const m = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w}" height="${h}" rx="${rx}" fill="#fff"/></svg>`);
  return sharp(buf).resize(w, h, { fit: 'cover' }).ensureAlpha().composite([{ input: m, blend: 'dest-in' }]).png().toBuffer();
}

function sparkle(cx, cy, r, fill, op) {
  return `<path d="M${cx},${cy - r} Q${cx},${cy} ${cx + r},${cy} Q${cx},${cy} ${cx},${cy + r} Q${cx},${cy} ${cx - r},${cy} Q${cx},${cy} ${cx},${cy - r}Z" fill="${fill}" opacity="${op}"/>`;
}
function starPts(cx, cy, R, r) {
  const p = [];
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2, k = i % 2 ? r : R;
    p.push(`${(cx + Math.cos(a) * k).toFixed(1)},${(cy + Math.sin(a) * k).toFixed(1)}`);
  }
  return p.join(' ');
}
const star = (cx, cy, R, fill) => `<polygon points="${starPts(cx, cy, R, R * 0.45)}" fill="${fill}" stroke="${INK}" stroke-width="${Math.max(3, R * 0.14)}" stroke-linejoin="round"/>`;

function background(cv, hue) {
  let s = `<defs><linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${hsl(hue, 85, 95)}"/><stop offset="1" stop-color="${hsl(hue + 12, 75, 83)}"/></linearGradient></defs>` +
          `<rect width="${PAGE_W}" height="${PAGE_H}" fill="url(#bg)"/>`;
  for (let y = 0; y < PAGE_H + 80; y += 80) {
    for (let x = ((y / 80) % 2) * 40; x < PAGE_W + 80; x += 80) {
      s += `<circle cx="${x}" cy="${y}" r="6" fill="#fff" opacity="0.45"/>`;
    }
  }
  let seed = 7;
  const rnd = () => { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; };
  for (let i = 0; i < 26; i++) {
    s += sparkle(Math.round(rnd() * PAGE_W), Math.round(rnd() * PAGE_H), 14 + Math.round(rnd() * 26), i % 3 ? '#fff' : HAPPY_YELLOW, i % 3 ? 0.8 : 0.9);
  }
  cv.svg(s);
}

function ribbonSvg(x, y, w, h, fill, dark) {
  const t = 46, ty0 = y + h * 0.18, ty1 = y + h * 1.0 + 4;
  const tail = (side) => {
    const edge = side < 0 ? x + 36 : x + w - 36, out = side < 0 ? x - t : x + w + t, mid = side < 0 ? x - t + 26 : x + w + t - 26;
    return `<polygon points="${edge},${ty0} ${out},${ty0} ${mid},${(ty0 + ty1) / 2} ${out},${ty1} ${edge},${ty1}" fill="${dark}" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  };
  return tail(-1) + tail(1) +
    `<rect x="${x + 8}" y="${y + 9}" width="${w}" height="${h}" rx="18" fill="#000" opacity="0.25"/>` +
    `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="${fill}" stroke="${INK}" stroke-width="8"/>` +
    `<rect x="${x + 14}" y="${y + 12}" width="${w - 28}" height="${Math.max(8, h * 0.14)}" rx="8" fill="#fff" opacity="0.22"/>`;
}

function bubbleSvg(x, y, w, h, tail) {
  let s = `<rect x="${x + 7}" y="${y + 7}" width="${w}" height="${h}" rx="46" fill="#000" opacity="0.2"/>`;
  let seam = '';
  if (tail) {
    const L = tail.len, b = 34;
    let pts, cover;
    if (tail.side === 'left') {
      const cy = y + tail.at;
      pts = `${x + 4},${cy - b} ${x - L},${cy + L * 0.45} ${x + 4},${cy + b}`;
      cover = `<rect x="${x + 2}" y="${cy - b + 3}" width="14" height="${2 * b - 6}" fill="#fff"/>`;
    } else if (tail.side === 'right') {
      const cy = y + tail.at;
      pts = `${x + w - 4},${cy - b} ${x + w + L},${cy + L * 0.45} ${x + w - 4},${cy + b}`;
      cover = `<rect x="${x + w - 16}" y="${cy - b + 3}" width="14" height="${2 * b - 6}" fill="#fff"/>`;
    } else if (tail.side === 'bottom') {
      const cx = x + tail.at;
      pts = `${cx - b},${y + h - 4} ${cx - L * 0.1},${y + h + L} ${cx + b},${y + h - 4}`;
      cover = `<rect x="${cx - b + 3}" y="${y + h - 16}" width="${2 * b - 6}" height="14" fill="#fff"/>`;
    } else {
      const cx = x + tail.at;
      pts = `${cx - b},${y + 4} ${cx - L * 0.2},${y - L} ${cx + b},${y + 4}`;
      cover = `<rect x="${cx - b + 3}" y="${y + 2}" width="${2 * b - 6}" height="14" fill="#fff"/>`;
    }
    s += `<polygon points="${pts}" fill="#fff" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>`;
    seam = cover;
  }
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="46" fill="#fff" stroke="${INK}" stroke-width="7"/>` + seam;
  return s;
}

function burstSvg(cx, cy, rx, ry, spikes, fill) {
  const pts = [];
  for (let i = 0; i < spikes * 2; i++) {
    const a = (i / (spikes * 2)) * Math.PI * 2 - Math.PI / 2;
    const k = i % 2 === 0 ? 1 : 0.8;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  const f = (arr, dx) => arr.map(([px, py]) => `${(px + dx).toFixed(1)},${(py + dx).toFixed(1)}`).join(' ');
  const inner = pts.map(([px, py]) => [cx + (px - cx) * 0.86, cy + (py - cy) * 0.86]);
  return `<polygon points="${f(pts, 8)}" fill="#000" opacity="0.25"/>` +
         `<polygon points="${f(pts, 0)}" fill="${fill}" stroke="${INK}" stroke-width="8" stroke-linejoin="round"/>` +
         `<polygon points="${f(inner, 0)}" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="3 14" stroke-linecap="round" opacity="0.8"/>`;
}

// ---------- character cut-outs ----------
async function makeCutout(buf) {
  try {
    const { data, info } = await sharp(buf).rotate().resize({ width: 640, height: 640, fit: 'inside' }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
    const W = info.width, H = info.height, N = W * H;
    const near = (p, lim) => data[p * 3] >= lim && data[p * 3 + 1] >= lim && data[p * 3 + 2] >= lim;
    const bg = new Uint8Array(N);
    const stack = [];
    const push = (x, y) => { const p = y * W + x; if (!bg[p] && near(p, 228)) { bg[p] = 1; stack.push(p); } };
    for (let x = 0; x < W; x++) { push(x, 0); push(x, H - 1); }
    for (let y = 0; y < H; y++) { push(0, y); push(W - 1, y); }
    while (stack.length) {
      const p = stack.pop(), x = p % W, y = (p - x) / W;
      if (x > 0) push(x - 1, y);
      if (x < W - 1) push(x + 1, y);
      if (y > 0) push(x, y - 1);
      if (y < H - 1) push(x, y + 1);
    }
    let cnt = 0;
    for (let i = 0; i < N; i++) cnt += bg[i];
    if (cnt < N * 0.12 || cnt > N * 0.93) return null;
    const halo = [];
    for (let p = 0; p < N; p++) {
      if (bg[p] || !near(p, 205)) continue;
      const x = p % W, y = (p - x) / W;
      if ((x > 0 && bg[p - 1]) || (x < W - 1 && bg[p + 1]) || (y > 0 && bg[p - W]) || (y < H - 1 && bg[p + W])) halo.push(p);
    }
    halo.forEach((p) => { bg[p] = 1; });
    const rgb = Buffer.from(data), a = Buffer.alloc(N);
    for (let p = 0; p < N; p++) a[p] = bg[p] ? 0 : 255;
    const soft = await sharp(a, { raw: { width: W, height: H, channels: 1 } }).blur(0.9).extractChannel(0).raw().toBuffer();
    const png = await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).joinChannel(soft, { raw: { width: W, height: H, channels: 1 } }).png().toBuffer();
    let x0 = W, y0 = H, x1 = 0, y1 = 0;
    for (let p = 0; p < N; p++) if (soft[p] > 60) {
      const x = p % W, y = (p - x) / W;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
    if (x1 <= x0 || y1 <= y0) return null;
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    let sx = 0, sc = 0;
    for (let y = y0; y < y0 + Math.max(4, Math.round(bh * 0.25)); y++) {
      for (let x = x0; x <= x1; x++) if (soft[y * W + x] > 128) { sx += x; sc++; }
    }
    const headCx = (sc ? sx / sc : (x0 + x1) / 2) - x0;
    const buf2 = await sharp(png).extract({ left: x0, top: y0, width: bw, height: bh }).png().toBuffer();
    return { buf: buf2, w: bw, h: bh, headCx };
  } catch (e) { return null; }
}

async function fitCut(cut, boxW, boxH) {
  const s = Math.min(boxW / cut.w, boxH / cut.h);
  const w = Math.max(1, Math.round(cut.w * s)), h = Math.max(1, Math.round(cut.h * s));
  return { buf: await sharp(cut.buf).resize(w, h).png().toBuffer(), w, h };
}

async function makePanel(id, S, hueI, angle) {
  const inner = S - 40;
  const g = `<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><defs><radialGradient id="g" cx="50%" cy="42%" r="75%"><stop offset="0" stop-color="${hsl(hueI, 90, 95)}"/><stop offset="1" stop-color="${hsl(hueI, 70, 76)}"/></radialGradient></defs><rect width="${inner}" height="${inner}" fill="url(#g)"/>` +
    sparkle(Math.round(inner * 0.14), Math.round(inner * 0.16), 22, '#fff', 0.9) + sparkle(Math.round(inner * 0.86), Math.round(inner * 0.3), 16, '#fff', 0.8) + sparkle(Math.round(inner * 0.8), Math.round(inner * 0.1), 12, HAPPY_YELLOW, 1) + `</svg>`;
  const parts = [];
  const cut = cuts[id];
  if (cut) {
    const f = await fitCut(cut, inner * 0.9, inner * 0.9);
    parts.push({ input: f.buf, left: Math.round((inner - f.w) / 2), top: Math.round(inner - f.h - inner * 0.04) });
  } else {
    parts.push({ input: await coverImage(refs[id], inner, inner, 'centre'), left: 0, top: 0 });
  }
  const innerImg = await sharp(Buffer.from(g)).composite(parts).png().toBuffer();
  const innerRound = await roundMask(innerImg, inner, inner, 34);
  const frame = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${S}" height="${S}"><rect x="4" y="4" width="${S - 8}" height="${S - 8}" rx="48" fill="#fff" stroke="${INK}" stroke-width="7"/></svg>`);
  const ring = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><rect x="2" y="2" width="${inner - 4}" height="${inner - 4}" rx="34" fill="none" stroke="${INK}" stroke-width="4"/></svg>`);
  const flat = await sharp(frame).composite([{ input: innerRound, left: 20, top: 20 }, { input: ring, left: 20, top: 20 }]).png().toBuffer();
  const rot = await sharp(flat).rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer({ resolveWithObject: true });
  const rw = rot.info.width, rh = rot.info.height;
  const mask = await sharp(rot.data).extractChannel(3).raw().toBuffer();
  for (let i = 0; i < mask.length; i++) mask[i] = Math.round(mask[i] * 0.28);
  const shadow = await sharp({ create: { width: rw, height: rh, channels: 3, background: '#000' } }).joinChannel(mask, { raw: { width: rw, height: rh, channels: 1 } }).png().toBuffer();
  return { shadow, pic: rot.data, w: rw, h: rh };
}

async function makeAvatar(id, d, hueI) {
  const inner = d - 28, cut = cuts[id];
  let face;
  if (cut) {
    const side = Math.round(Math.min(cut.h * 0.5, Math.max(cut.w, cut.h * 0.34)));
    const pad = side;
    const ext = await sharp(cut.buf).extend({ left: pad, right: pad, top: 0, bottom: 0, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
    const left = clamp(Math.round(cut.headCx + pad - side / 2), 0, cut.w + 2 * pad - side);
    face = await sharp(ext).extract({ left, top: 0, width: side, height: Math.min(side, cut.h) }).resize(inner, inner, { fit: 'fill' }).png().toBuffer();
  }
  const bgSvg = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${inner}" height="${inner}"><defs><radialGradient id="a" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="${hsl(hueI, 90, 95)}"/><stop offset="1" stop-color="${hsl(hueI, 70, 76)}"/></radialGradient></defs><rect width="${inner}" height="${inner}" fill="url(#a)"/></svg>`);
  let img;
  if (face) img = await sharp(bgSvg).composite([{ input: face, left: 0, top: 0 }]).png().toBuffer();
  else img = await sharp(refs[id]).rotate().resize(inner, inner, { fit: 'cover', position: 'top' }).png().toBuffer();
  return roundMask(img, inner, inner, inner / 2);
}

// ---------- the look of the pages ----------
let themeHue = 215;
try {
  const st = await sharp(sceneBuf).resize(64, 64, { fit: 'cover' }).stats();
  themeHue = Math.round(hueOf(st.channels[0].mean, st.channels[1].mean, st.channels[2].mean));
} catch (e) { /* keep the friendly blue */ }

const DEEP_L = (themeHue > 35 && themeHue < 115) ? 32 : 42;
const ribbonFill = (h) => hsl(h, 72, DEEP_L), ribbonDark = (h) => hsl(h, 70, DEEP_L - 12);
const cuts = {};
for (const id of mainIds) cuts[id] = await makeCutout(refs[id]);

// ---------- PAGE 1: Meet the Characters ----------
async function renderPage1() {
  const cv = makeCanvas();
  background(cv, themeHue);
  const rx0 = 100, ry0 = 56, rw = PAGE_W - 200, rh = 176;
  cv.svg(ribbonSvg(rx0, ry0, rw, rh, ribbonFill(themeHue), ribbonDark(themeHue)));
  const title = await fitBox('MEET THE CHARACTERS', rw - 330, 112, 100, 56, '#FFFFFF');
  cv.svg(star(rx0 + 80, ry0 + rh / 2, 40, HAPPY_YELLOW) + star(rx0 + rw - 80, ry0 + rh / 2, 40, HAPPY_YELLOW));
  cv.img(title.buf, rx0 + (rw - title.w) / 2, ry0 + (rh - title.h) / 2);
  const sub = await fitBox("Your guides for today's adventure!", PAGE_W - 300, 56, 46, 28, hsl(themeHue, 70, 22));
  cv.img(sub.buf, (PAGE_W - sub.w) / 2, ry0 + rh + 30);

  const n = mainIds.length;
  const top0 = ry0 + rh + 30 + sub.h + 44, bottom = PAGE_H - 56, gap = 30;
  const cardW = PAGE_W - 2 * 56;
  const cardH = Math.min(1060, Math.floor((bottom - top0 - gap * (n - 1)) / n));
  const usedH = cardH * n + gap * (n - 1);
  const startY = top0 + Math.max(0, Math.floor((bottom - top0 - usedH) / 2));

  for (let i = 0; i < n; i++) {
    const id = mainIds[i], c = bibleById[id], wd = words.characters[id];
    const hueI = themeHue + [0, 38, -38, 76][i % 4];
    const cy0 = startY + i * (cardH + gap), cx0 = 56;
    cv.svg(`<rect x="${cx0 + 8}" y="${cy0 + 9}" width="${cardW}" height="${cardH}" rx="48" fill="#000" opacity="0.24"/>` +
           `<rect x="${cx0}" y="${cy0}" width="${cardW}" height="${cardH}" rx="48" fill="${hsl(hueI, 90, 96)}" stroke="${INK}" stroke-width="8"/>` +
           sparkle(cx0 + cardW - 70, cy0 + 60, 24, HAPPY_YELLOW, 1) + sparkle(cx0 + 60, cy0 + cardH - 56, 18, hsl(hueI, 80, 70), 0.9));

    const S = Math.min(cardH - 56, n === 1 ? 800 : 640);
    const artLeft = i % 2 === 0;
    const ax = artLeft ? cx0 + 30 : cx0 + cardW - 30 - S, ay = cy0 + Math.round((cardH - S) / 2);
    const panel = await makePanel(id, S, hueI, artLeft ? -3 : 3);
    const px = ax - (panel.w - S) / 2, py = ay - (panel.h - S) / 2;
    cv.img(panel.shadow, px + 10, py + 12);
    cv.img(panel.pic, px, py);

    const tx = artLeft ? ax + S + 56 : cx0 + 40;
    const tw = cardW - S - 30 - 56 - 40;
    const nameT = await fitBox(String(c.name || id).toUpperCase(), tw - 190, 100, 84, 40, '#FFFFFF');
    const nh = nameT.h + 50;
    const tagT = await fitBox(wd.tagline, tw - 120, 56, 42, 26);
    const pillH = tagT.h + 26;
    const chipsT = [];
    for (const t of traitList(c)) {
      const w = clean(t, 16);
      if (w) chipsT.push(await textImage(w.charAt(0).toUpperCase() + w.slice(1), 36, 400));
    }
    const chipW = (t) => t.w + 36 + 48;
    while (chipsT.length && chipsT.reduce((s, t) => s + chipW(t), 0) + 14 * (chipsT.length - 1) > tw) chipsT.pop();
    const chipH = 62;
    const fixedH = nh + 18 + pillH + 18 + (chipsT.length ? chipH + 24 : 6);
    const bhAvail = cardH - 60 - fixedH;
    const introT = await fitBox(wd.intro, tw - 140, bhAvail - 76, 62, 30);
    const bw2 = Math.min(tw, Math.max(introT.w + 120, 340)), bh2 = Math.min(bhAvail, introT.h + 80);
    const blockH = fixedH + bh2;
    let ty = cy0 + Math.max(24, Math.round((cardH - blockH) / 2));

    const lw = nameT.w + 100, lx = tx + Math.round((tw - lw) / 2);
    cv.svg(ribbonSvg(lx, ty, lw, nh, ribbonFill(hueI), ribbonDark(hueI)));
    cv.img(nameT.buf, lx + (lw - nameT.w) / 2, ty + (nh - nameT.h) / 2);
    ty += nh + 18;

    const pw = tagT.w + 80, pxl = tx + Math.round((tw - pw) / 2);
    cv.svg(`<rect x="${pxl + 5}" y="${ty + 6}" width="${pw}" height="${pillH}" rx="${pillH / 2}" fill="#000" opacity="0.22"/><rect x="${pxl}" y="${ty}" width="${pw}" height="${pillH}" rx="${pillH / 2}" fill="${HAPPY_YELLOW}" stroke="${INK}" stroke-width="6"/>`);
    cv.img(tagT.buf, pxl + (pw - tagT.w) / 2, ty + (pillH - tagT.h) / 2);
    ty += pillH + 18;

    if (chipsT.length) {
      const total = chipsT.reduce((s, t) => s + chipW(t), 0) + 14 * (chipsT.length - 1);
      let chx = tx + Math.round((tw - total) / 2);
      for (const t of chipsT) {
        const w = chipW(t);
        cv.svg(`<rect x="${chx}" y="${ty}" width="${w}" height="${chipH}" rx="${chipH / 2}" fill="#fff" stroke="${INK}" stroke-width="5"/>` + star(chx + 34, ty + chipH / 2, 17, HAPPY_YELLOW));
        cv.img(t.buf, chx + 58 + (w - 58 - 18 - t.w) / 2, ty + (chipH - t.h) / 2);
        chx += w + 14;
      }
      ty += chipH + 24;
    } else ty += 6;

    const bx2 = tx + Math.round((tw - bw2) / 2), by2 = ty;
    cv.svg(bubbleSvg(bx2, by2, bw2, bh2, { side: artLeft ? 'left' : 'right', at: Math.min(bh2 * 0.5, bh2 - 50), len: 44 }));
    cv.img(introT.buf, bx2 + (bw2 - introT.w) / 2, by2 + (bh2 - introT.h) / 2);
  }

  const base = await sharp({ create: { width: PAGE_W, height: PAGE_H, channels: 3, background: '#ffffff' } }).png().toBuffer();
  return sharp(base).composite(cv.done()).jpeg({ quality: 92 }).toBuffer();
}

// ---------- PAGE 2: Today's Adventure ----------
async function renderPage2() {
  const cv = makeCanvas();
  background(cv, themeHue);
  const rx0 = 100, ry0 = 56, rw = PAGE_W - 200, rh = 176;
  cv.svg(ribbonSvg(rx0, ry0, rw, rh, ribbonFill(themeHue), ribbonDark(themeHue)));
  const title = await fitBox("TODAY'S ADVENTURE", rw - 330, 120, 108, 56, '#FFFFFF');
  cv.svg(star(rx0 + 80, ry0 + rh / 2, 40, HAPPY_YELLOW) + star(rx0 + rw - 80, ry0 + rh / 2, 40, HAPPY_YELLOW));
  cv.img(title.buf, rx0 + (rw - title.w) / 2, ry0 + (rh - title.h) / 2);

  const ix = 84, iw = PAGE_W - 168, iy = ry0 + rh + 52, ih = 1000;
  cv.svg(`<rect x="${ix - 12 + 9}" y="${iy - 12 + 11}" width="${iw + 24}" height="${ih + 24}" rx="48" fill="#000" opacity="0.25"/><rect x="${ix - 12}" y="${iy - 12}" width="${iw + 24}" height="${ih + 24}" rx="48" fill="#fff" stroke="${INK}" stroke-width="8"/>`);
  const pic = await roundMask(await coverImage(sceneBuf, iw, ih), iw, ih, 34);
  cv.img(pic, ix, iy);
  cv.svg(`<rect x="${ix + 2}" y="${iy + 2}" width="${iw - 4}" height="${ih - 4}" rx="34" fill="none" stroke="${INK}" stroke-width="4"/>` +
         sparkle(ix + 70, iy + 70, 34, '#fff', 0.95) + sparkle(ix + iw - 80, iy + 110, 26, '#fff', 0.9) + sparkle(ix + iw - 150, iy + 60, 16, HAPPY_YELLOW, 1));

  const capT = await fitBox(words.adventure_title, 900, 80, 70, 36, '#FFFFFF');
  const cw = capT.w + 130, ch = capT.h + 44, cx = Math.round((PAGE_W - cw) / 2), cy = iy + ih - 50;
  cv.svg(ribbonSvg(cx, cy, cw, ch, ribbonFill(themeHue + 25), ribbonDark(themeHue + 25)));
  cv.img(capT.buf, cx + (cw - capT.w) / 2, cy + (ch - capT.h) / 2);

  const n = mainIds.length;
  const qx = 90, qw = PAGE_W - 180, qy = cy + ch + 56;
  const qhMax = 1800 - qy;
  const hookT = await fitBox(words.hook, qw - 220, qhMax - 100, 80, 40);
  const hh = Math.min(qhMax, hookT.h + 110);
  const AV = n <= 2 ? 210 : 175, avGap = 16, clusterW = n * AV + (n - 1) * avGap, avX0 = 96;
  const tailAt = avX0 + AV / 2 - qx;
  cv.svg(bubbleSvg(qx, qy, qw, hh, { side: 'bottom', at: tailAt, len: 62 }));
  cv.img(hookT.buf, qx + (qw - hookT.w) / 2 + 20, qy + (hh - hookT.h) / 2);
  const qbT = await textImage('?', 84, 120);
  cv.svg(`<circle cx="${qx + 24 + 6}" cy="${qy + 6}" r="62" fill="#000" opacity="0.25"/><circle cx="${qx + 24}" cy="${qy}" r="62" fill="${HAPPY_YELLOW}" stroke="${INK}" stroke-width="7"/>`);
  cv.img(qbT.buf, qx + 24 - qbT.w / 2, qy - qbT.h / 2);

  const avTop = qy + hh + 66;
  for (let i = 0; i < n; i++) {
    const id = mainIds[i], hueI = themeHue + [0, 38, -38, 76][i % 4];
    const ax = avX0 + i * (AV + avGap);
    cv.svg(`<circle cx="${ax + AV / 2 + 6}" cy="${avTop + AV / 2 + 7}" r="${AV / 2}" fill="#000" opacity="0.25"/><circle cx="${ax + AV / 2}" cy="${avTop + AV / 2}" r="${AV / 2 - 2}" fill="#fff" stroke="${INK}" stroke-width="7"/>`);
    cv.img(await makeAvatar(id, AV, hueI), ax + 14, avTop + 14);
    cv.svg(`<circle cx="${ax + AV / 2}" cy="${avTop + AV / 2}" r="${AV / 2 - 14}" fill="none" stroke="${INK}" stroke-width="4"/>`);
    const nm = await fitBox(String(bibleById[id].name || id), AV + avGap, 44, 38, 22, hsl(themeHue, 70, 22));
    cv.img(nm.buf, ax + (AV - nm.w) / 2, avTop + AV + 10);
  }

  const bAvail = PAGE_H - 50 - avTop;
  const brx = Math.min(470, (PAGE_W - 60 - (avX0 + clusterW + 40)) / 2), bry = Math.min(165, bAvail / 2 - 6);
  const bcx = PAGE_W - 60 - brx, bcy = avTop + bAvail / 2 - 4;
  cv.svg(burstSvg(bcx, bcy, brx, bry, 14, BURST_ORANGE));
  const goT = await fitBox(words.lets_find_out.toUpperCase(), brx * 1.45, bry * 1.1, 84, 36);
  cv.img(goT.buf, bcx - goT.w / 2, bcy - goT.h / 2);

  const base = await sharp({ create: { width: PAGE_W, height: PAGE_H, channels: 3, background: '#ffffff' } }).png().toBuffer();
  return sharp(base).composite(cv.done()).jpeg({ quality: 92 }).toBuffer();
}

// ---------- build the result: 2 new pages + the untouched comic ----------
let page1, page2;
try {
  page1 = await renderPage1();
} catch (e) {
  throw new Error('ADD OPENING PAGES (page 1): ' + errText(e));
}
try {
  page2 = await renderPage2();
} catch (e) {
  throw new Error('ADD OPENING PAGES (page 2): ' + errText(e));
}

const out = [];
out.push({
  json: {
    page_number: 1,
    page_file: 'page_1.jpg',
    page_kind: 'meet_the_characters',
    characters_shown: mainIds,
    text_source: textSource,
    note: textNote,
    wording: words,
    theme_hue: themeHue,
    narration_lines: mainIds.map((id) => ({
      speaker_id: id,
      speaker_name: bibleById[id].name || id,
      text: words.characters[id].intro,
    })),
  },
  binary: { data: await this.helpers.prepareBinaryData(page1, 'page_1.jpg', 'image/jpeg') },
});
out.push({
  json: {
    page_number: 2,
    page_file: 'page_2.jpg',
    page_kind: 'todays_adventure',
    text_source: textSource,
    image_source: imageSource,
    note: [textNote, imageNote].filter(Boolean).join(' | '),
    narration_lines: [{
      speaker_id: 'narrator',
      speaker_name: 'Narrator',
      text: `${words.hook} ${words.lets_find_out}`,
    }],
  },
  binary: { data: await this.helpers.prepareBinaryData(page2, 'page_2.jpg', 'image/jpeg') },
});
incoming.forEach((it, idx) => {
  const oldNo = Number(it.json?.page_number) || idx + 1;
  const newNo = oldNo + 2;
  const name = `page_${newNo}.jpg`;
  const binary = { ...(it.binary || {}) };
  if (binary.data) binary.data = { ...binary.data, fileName: name };
  out.push({ json: { ...it.json, page_number: newNo, page_file: name, page_kind: 'comic' }, binary });
});
return out;
};
