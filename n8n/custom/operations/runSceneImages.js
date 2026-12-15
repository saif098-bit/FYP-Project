const MAX_RETRY_AFTER_SECONDS = 30;
const MAX_IMAGE_BASE64_LENGTH = 12 * 1024 * 1024;
const wait = milliseconds => new Promise(resolve => setTimeout(resolve, milliseconds));

function classify(response, payload) {
  const status = response.status;
  const error = Array.isArray(payload?.errors) ? payload.errors[0] : undefined;
  const code = Number(error?.code) || undefined;
  const note = typeof error?.message === 'string' ? error.message : '';
  const quota = status === 429 && (code === 3036 || /daily free allocation|neurons (?:per day|exhausted)/i.test(note));
  if (quota) return { status, code, kind: 'quota' };
  if (![408, 429, 500, 502, 503, 504].includes(status)) return { status, code, kind: 'invalid' };
  const header = response.headers.get('retry-after');
  const seconds = !header ? 0 : /^\d+$/.test(header) ? Number(header) : (Date.parse(header) - Date.now()) / 1000;
  return { status, code, kind: 'temporary', seconds: Math.max(6, Math.ceil(seconds) || 0) };
}

async function drawScene(endpoint, authorization, form, fetchImage) {
  let response;
  try {
    response = await fetchImage(endpoint, {
      method: 'POST', headers: { Authorization: authorization }, body: form,
      redirect: 'error', signal: AbortSignal.timeout(55000),
    });
  } catch (error) {
    if (['TimeoutError', 'AbortError', 'TypeError'].includes(error.name)) {
      return { failure: { kind: 'temporary', status: 0, seconds: 6 } };
    }
    throw error;
  }
  const payload = await response.json().catch(() => undefined);
  if (!response.ok) return { failure: classify(response, payload) };
  const image = payload?.result?.image;
  if (payload?.success !== false && typeof image === 'string' && image.length <= MAX_IMAGE_BASE64_LENGTH) {
    const signature = Buffer.from(image.slice(0, 20), 'base64');
    if (signature[0] === 0xff && signature[1] === 0xd8 ||
        signature.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')) ||
        signature.toString('ascii', 0, 4) === 'RIFF' && signature.toString('ascii', 8, 12) === 'WEBP') {
      return { image };
    }
  }
  return { failure: { kind: 'invalid', status: response.status } };
}

async function sceneForm(scene, input, getReference) {
  const count = Number(scene.reference_image_count);
  const prompt = scene.scene_prompt;
  if (!Number.isInteger(count) || count < 1 || count > 3 || typeof prompt !== 'string' || !prompt.trim() || prompt.length > 875) {
    throw new Error('Invalid scene image prompt or character reference count.');
  }
  const form = new FormData();
  form.set('prompt', prompt);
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
  fetchImage = fetch, sleep = wait }) {
  const url = new URL(endpoint);
  const account = url.pathname.match(/^\/client\/v4\/accounts\/([a-f0-9]{32})\/ai\/run\/@cf\/black-forest-labs\/flux-2-klein-4b$/)?.[1];
  if (url.origin !== 'https://api.cloudflare.com' || !account || url.search || url.hash || url.username || url.password) {
    throw new Error('Invalid Cloudflare scene image endpoint.');
  }
  const route = account.slice(-6);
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
      const form = await sceneForm(scene, index, getReference);
      result = await requestImage(form);
      const failure = result.failure;
      if (failure?.kind === 'temporary' && failure.seconds <= MAX_RETRY_AFTER_SECONDS) {
        await sleep(failure.seconds * 1000);
        result = await requestImage(form);
      }
    }
    if (result.image) {
      output.push({ json: { ...scene, _imageRoute: route, _imageRecovered: recovery },
        binary: { data: await saveResponse(result.image, scene.scene_id) }, pairedItem: { item: index } });
      continue;
    }
    const failure = result.failure;
    if (failure.kind === 'invalid') {
      throw new Error(`Cloudflare scene image request was rejected or did not return an image (HTTP ${failure.status}).`);
    }
    if (recovery) {
      throw new Error(failure.kind === 'quota'
        ? 'Cloudflare reports that the configured image allocation is exhausted. Please try later.'
        : 'The configured Cloudflare image service is temporarily unavailable. Please try later.');
    }
    blocked = { ...failure, route };
    output.push({ json: { ...scene, _imageFailure: blocked }, binary: item.binary, pairedItem: { item: index } });
  }
  return output;
}

module.exports = { runSceneImages };
