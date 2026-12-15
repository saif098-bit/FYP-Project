const assert = require('node:assert/strict');
const { runSceneImages } = require('./custom/operations/runSceneImages');
const workflow = require('./veloura.storyspark.json');

const byName = new Map(workflow.nodes.map(node => [node.name, node]));
const primary = byName.get('Generate Final Scene (1 ref)');
const alternate = byName.get('Generate Final Scene (3 refs)');
const fallback = byName.get('Recover Scene Images');
assert.notEqual(primary.parameters.endpoint, fallback.parameters.endpoint);
assert.equal(alternate.parameters.endpoint, fallback.parameters.endpoint);
assert.deepEqual(alternate.credentials, fallback.credentials);
assert.equal(workflow.connections.Merge1.main[0][0].node, fallback.name);
assert.equal(workflow.connections[fallback.name].main[0][0].node, 'Convert Final Scene to Binary1');

const item = id => ({ json: { scene_id: id, scene_prompt: 'Wordless school illustration', reference_image_count: 1 },
  binary: { input_image_0: { data: 'reference' } } });
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(254)]);
const response = (status, body, retryAfter) => new Response(JSON.stringify(body), {
  status, headers: retryAfter ? { 'Retry-After': retryAfter } : {},
});
const ok = () => response(200, { success: true, result: { image: jpeg.toString('base64') } });
const quota = () => response(429, { errors: [{ code: 4006, message: 'You have used up your daily free allocation of 10,000 neurons' }] });
const transient = retryAfter => response(429, { errors: [{ code: 4006, message: 'Service temporarily at capacity' }] }, retryAfter);
const options = { endpoint: primary.parameters.endpoint, spacing: 0, getReference: async () => jpeg,
  saveResponse: async (image, scene) => ({ data: image, fileName: `${scene}.json` }) };

async function main() {
  let calls = 0;
  const input = [item('scene_1'), item('scene_2'), item('scene_3')];
  const primaryResult = await runSceneImages({ ...options, items: input, fetchImage: async (_url, request) => {
    assert.equal(request.body.get('prompt'), 'Wordless school illustration');
    assert.equal(request.body.get('input_image_0').size, jpeg.length);
    return ++calls === 1 ? ok() : quota();
  } });
  assert.equal(calls, 2);
  assert.ok(primaryResult[0].binary.data);
  assert.equal(primaryResult[1].json._imageFailure.kind, 'quota');
  assert.deepEqual(primaryResult[1].binary, input[1].binary);
  assert.deepEqual(primaryResult[2].json._imageFailure, primaryResult[1].json._imageFailure);

  calls = 0;
  const recovered = await runSceneImages({ ...options, items: primaryResult, endpoint: fallback.parameters.endpoint,
    recovery: true, fetchImage: async () => { calls++; return ok(); } });
  assert.equal(calls, 2);
  assert.deepEqual(recovered[0], primaryResult[0]);
  assert.equal(recovered[1].json._imageRecovered, true);
  assert.deepEqual(recovered.map(({ json }) => json.scene_id), input.map(({ json }) => json.scene_id));

  calls = 0;
  const waits = [];
  const retried = await runSceneImages({ ...options, items: [item('scene_1')],
    sleep: async delay => waits.push(delay), fetchImage: async () => ++calls === 1 ? transient('11') : ok() });
  assert.equal(calls, 2);
  assert.deepEqual(waits, [11000]);
  assert.ok(retried[0].binary.data);

  const deferred = await runSceneImages({ ...options, items: [item('scene_1')],
    sleep: async () => assert.fail('Do not sleep beyond the retry budget'), fetchImage: async () => transient('100') });
  assert.equal(deferred[0].json._imageFailure.kind, 'temporary');
  await assert.rejects(runSceneImages({ ...options, items: [primaryResult[1]], recovery: true,
    fetchImage: async () => assert.fail('Do not reuse the same failed account') }), /allocation is exhausted/);
  await assert.rejects(runSceneImages({ ...options, items: [item('scene_1')],
    fetchImage: async () => response(400, { errors: [{ code: 3003 }] }) }), /HTTP 400/);
  await assert.rejects(runSceneImages({ ...options, items: [item('scene_1')],
    fetchImage: async () => new Response('not a JSON envelope') }), /did not return an image/);
  console.log('Cloudflare scene recovery contracts passed. Successful images were carried through without a second request.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
