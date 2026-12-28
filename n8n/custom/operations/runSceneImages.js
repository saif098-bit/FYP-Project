const MAX_RETRY_AFTER_SECONDS = 30;
const MAX_IMAGE_BASE64_LENGTH = 12 * 1024 * 1024;
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function classify(response, payload) {
  const status = response.status;
  const errors = Array.isArray(payload?.errors) ? payload.errors : [];
  const error = errors.find(e => Number(e?.code) === 8007) ?? errors[0] ?? payload?.error ?? payload?.result?.error;
  const code = Number(error?.code) || undefined;
  const note = typeof error?.message === 'string' ? error.message : '';
  if (code === 8007 || payload?.blocked || payload?.filtered || payload?.result?.blocked || payload?.result?.filtered)
    return { status, code, kind: 'invalid', reason: 'content review required' };
  const quota = code === 3036 || /daily free allocation|neurons (?:per day|exhausted)/i.test(note);
  if (quota) return { status, code, kind: 'quota' };
  if (![408, 429, 500, 502, 503, 504].includes(status)) return { status, code, kind: 'invalid',
    reason: [401,403].includes(status) ? 'check image credentials and permissions' : 'provider rejected the request' };
  const header = response.headers.get('retry-after');
  const seconds = !header ? 0 : /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000;
  return { status, code, kind: 'temporary', seconds: Math.max(6, Math.ceil(seconds) || 0) };
}

async function drawScene(endpoint, authorization, form, fetchImage) {
  let response;
  try {
    response = await fetchImage(endpoint, {
      method: 'POST', headers: { Authorization: authorization,
        ...(typeof form === 'string' ? {'Content-Type':'application/json'} : {}) }, body: form,
      redirect: 'error', signal: AbortSignal.timeout(55000),
    });
  } catch (error) {
    if (['TimeoutError', 'AbortError', 'TypeError'].includes(error.name)) {
      return { failure: { kind: 'temporary', status: 0, seconds: 6 } };
    }
    throw error;
  }
  // A 2xx status can precede a truncated response or a provider error.
  // Record only the category and numeric code, never the response body.
  const failure = (kind, reason, code) => ({
    failure: { kind, status: response.status, reason, code, seconds: 6 },
  });
  let bytes;
  try {
    bytes = Buffer.from(await response.arrayBuffer());
  } catch {
    return response.ok ? failure('incomplete', 'interrupted response') : { failure: classify(response) };
  }
  const type = response.headers.get('content-type') || '';
  const raw = /^image\/(jpeg|png|webp)\b/i.test(type);
  let payload;
  if (!raw) {
    try {
      payload = JSON.parse(bytes.toString('utf8').replace(/^\uFEFF/, ''));
    } catch {
      if (response.ok) return failure('incomplete', bytes.length ? 'unreadable response' : 'empty response');
    }
  }
  if (!response.ok) return { failure: classify(response, payload) };
  if (payload?.success === false || payload?.blocked || payload?.filtered || payload?.error || payload?.errors?.length ||
      payload?.result?.error || payload?.result?.blocked || payload?.result?.filtered) {
    return { failure: classify(response, payload) };
  }
  let image = raw ? bytes.toString('base64') : payload?.result?.image ?? payload?.image;
  if (typeof image !== 'string' || !image.trim()) return failure('incomplete', 'missing image');
  image = image.trim().replace(/^data:image\/(?:jpeg|png|webp);base64,/i, '').replace(/\s/g, '');
  if (image.length > MAX_IMAGE_BASE64_LENGTH) return failure('invalid', 'image exceeds size limit');
  const data = Buffer.from(image, 'base64');
  if (data.toString('base64').replace(/=+$/, '') !== image.replace(/={1,2}$/, '')) {
    return failure('incomplete', 'invalid base64');
  }
  const jpeg = data[0] === 0xff && data[1] === 0xd8 && data.at(-2) === 0xff && data.at(-1) === 0xd9;
  const png = data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) &&
    data.subarray(-12).equals(Buffer.from('0000000049454e44ae426082', 'hex'));
  const webp = data.length > 20 && data.toString('ascii', 0, 4) === 'RIFF' &&
    data.toString('ascii', 8, 12) === 'WEBP' && data.readUInt32LE(4) + 8 === data.length;
  if (!jpeg && !png && !webp) return failure('incomplete', 'truncated or unsupported image');
  return { image: data.toString('base64') };
}

// Reserve identity and style space without trimming scene evidence or redraw instructions.
function consistentPrompt(prompt, scene = {}) {
  const compact = prompt
    .replace("one per reference, one separate body per cast member; follow each reference's silhouette and outfit:",
      "one per reference. Match face, build, hair, outfit and footwear exactly:")
    .replace("Poses, not the reference pose:", "Action:")
    .replace("Objects, exact colour and shape every time:", "Fixed props:")
    .replace("Wordless 2D storybook art, faces show the mood. Full painted background, no blank backdrop. No signs, lettering or speech bubbles",
      "Wordless 2D storybook, expressive faces, painted setting. No letters, signs or banners.");
  const lock = " Match reference faces, hair, clothes and footwear. No lettering.";
  let result = compact;
  // The redraw summaries sometimes reduce clothing to a list of colours and
  // drop facial traits. Prefer the character bible only for a verified match.
  if (scene._regen_attempt && typeof scene.scene_redraw_core === 'string') {
    const identities = new Map();
    for (const [, index, name, traits] of scene.scene_redraw_core.matchAll(
      /\bImage (\d+): ([^,.\n]+), human, ([^.\n]{10,220})\./g)) {
      if (/\b(?:hair|braids|curls|bald)\b/i.test(traits) && /\b(?:face|eyes)\b/i.test(traits)) {
        identities.set((Number(index) + 1) + ':' + name, traits);
      }
    }
    const revised = compact.replace(/\bRef (\d+) ([^().\n]+) \(human\): [^.\n]{1,240}\./g,
      (original, number, name) => {
        const traits = identities.get(number + ':' + name);
        return traits ? 'Ref ' + number + ' ' + name + ' (human): ' + traits + '.' : original;
      });
    if (revised.length <= 875) result = revised;
  }
  if (scene._regen_attempt >= 2 && Array.isArray(scene._redrawTargets)) {
    const targets = scene._redrawTargets.filter(t => t && ['action','object','prop','visual_alignment'].includes(t.kind));
    const split = targets.some(t => /\b(?:snapped|in two pieces|two (?:separate|broken) (?:[\w-]+ ){0,4}pieces)\b/i.test(t.expected)
      && !/\b(?:not|never|unbroken|fixed|repaired|no longer)\b/i.test(t.expected)
      && /\b(?:snapped|broken|in two pieces)\b/i.test(compact));
    // Change composition on a repeated failure. Never cut the original evidence to fit.
    const focus = split ? 'Foreground: two separate pieces with a clear gap and visible broken ends. '
      : 'Keep the key action large, unobstructed and in focus. ';
    if (targets.length && result.length + focus.length <= 875) result = focus + result;
  }
  return result.includes("Ref 1 ") && !result.includes(lock) && result.length + lock.length <= 875
    ? result + lock : result;
}

function validateScene(scene) {
  const count = Number(scene.reference_image_count);
  const prompt = scene.scene_prompt;
  if (!Number.isInteger(count) || count < 1 || count > 3 || typeof prompt !== 'string' || !prompt.trim() || prompt.length > 875) {
    throw new Error('Invalid scene image prompt or character reference count.');
  }
}

async function sceneForm(scene, input, getReference) {
  const count = Number(scene.reference_image_count);
  const prompt = scene.scene_prompt;
  const form = new FormData();
  const revised = consistentPrompt(prompt, scene);
  form.set('prompt', revised.length <= 875 ? revised : prompt);
  form.set('width', '1024');
  form.set('height', '1024');
  for (let ref = 0; ref < count; ref++) {
    const key = `input_image_${ref}`;
    const reference = await getReference(input, key);
    if (reference.length < 128 || reference.length > 1024 * 1024 || reference[0] !== 0xff || reference[1] !== 0xd8) {
      throw new Error('Invalid scene character reference image.');
    }
    form.set(key, new Blob([reference], { type: 'image/jpeg' }), `character-${ref}.jpg`);
  }
  return form;
}

async function runSceneImages({ items, endpoint, recovery, spacing, authorization, getReference, saveResponse,
  portraits = false,
  fetchImage = fetch, sleep = wait }) {
  const url = new URL(endpoint);
  const match = url.pathname.match(/^\/client\/v4\/accounts\/([a-f0-9]{32})\/ai\/run\/@cf\/black-forest-labs\/(flux-2-klein-4b|flux-1-schnell)$/);
  const account = match?.[2] === (portraits ? 'flux-1-schnell' : 'flux-2-klein-4b') && match[1];
  if (url.origin !== 'https://api.cloudflare.com' || !account || url.search || url.hash || url.username || url.password) {
    throw new Error('Invalid Cloudflare scene image endpoint.');
  }
  const route = account.slice(-6);
  // Validate the entire cast before spending credits on the first character.
  const seen = new Set();
  if (portraits && recovery) throw new Error('Unsupported character recovery route.');
  for (const {json} of items) {
    const id = portraits ? json.character_id : json.scene_id;
    if (typeof id !== 'string' || !id.trim() || seen.has(id)) throw new Error('Missing or duplicate image identity.');
    seen.add(id);
    if (!portraits && (!recovery || json._imageFailure)) validateScene(json);
    if (portraits && (typeof json.reference_prompt !== 'string' || !json.reference_prompt.trim() ||
        json.reference_prompt.length > 875 || /[\x00-\x08\x0B\x0C\x0E-\x1F]/.test(json.reference_prompt)))
      throw new Error('Invalid character reference prompt.');
  }
  let blocked;
  let lastStart;
  async function requestImage(form) {
    const remaining = lastStart === undefined ? 0 : spacing - (performance.now() - lastStart);
    if (remaining > 0) await sleep(remaining);
    lastStart = performance.now();
    return drawScene(url, authorization, form, fetchImage);
  }
  const output = [];
  for (const [index, item] of items.entries()) {
    const { _imageFailure: prior, ...scene } = item.json;
    if (recovery && !prior) {
      output.push({ ...item, pairedItem: { item: index } });
      continue;
    }
    let result = { failure: blocked || prior };
    if (!blocked && (!recovery || prior.route !== route)) {
      const form = portraits ? JSON.stringify({prompt:scene.reference_prompt.trim(), steps:4})
        : await sceneForm(scene, index, getReference);
      result = await requestImage(form);
      const failure = result.failure;
      if (['temporary', 'incomplete'].includes(failure?.kind) && failure.seconds <= MAX_RETRY_AFTER_SECONDS) {
        await sleep(failure.seconds * 1000);
        result = await requestImage(form);
      }
    }
    if (result.image) {
      if (portraits) {
        output.push({ json: { result: { image: result.image } }, pairedItem: { item: index } });
        continue;
      }
      output.push({ json: { ...scene, _imageRoute: route, _imageRecovered: recovery },
        binary: { data: await saveResponse(result.image, scene.scene_id) }, pairedItem: { item: index } });
      continue;
    }
    const failure = result.failure;
    if (portraits || failure.kind === 'invalid' || (recovery && failure.kind === 'incomplete')) {
      const detail = failure.reason || (failure.kind === 'quota' ? 'image allocation exhausted' : 'temporarily unavailable');
      const code = failure.code ? ', code ' + failure.code : '';
      const label = portraits ? 'character ' + (index + 1) : 'scene ' + scene.scene_id;
      throw new Error('Cloudflare ' + label + ': ' + detail + ' (' + (failure.status ? 'HTTP ' + failure.status : 'connection failed') + code + ').');
    }
    if (recovery) {
      throw new Error(failure.kind === 'quota'
        ? 'Cloudflare reports that the configured image allocation is exhausted. Please try later.'
        : 'The configured Cloudflare image service is temporarily unavailable. Please try later.');
    }
    const sceneFailure = { ...failure, route };
    if (failure.kind !== 'incomplete') blocked = sceneFailure;
    output.push({ json: { ...scene, _imageFailure: sceneFailure }, binary: item.binary, pairedItem: { item: index } });
  }
  return output;
}

module.exports = { runSceneImages, consistentPrompt };
