const assert = require('node:assert/strict');
const { runSceneImages, consistentPrompt } = require('./custom/operations/runSceneImages');
const workflow = require('./veloura-v16.3.template.json');

const byName = new Map(workflow.nodes.map(node => [node.name, node]));
const primary = byName.get('Generate Scene Images');
const fallback = byName.get('Recover Scene Images');
// The sanitized template uses one placeholder. Supply distinct offline fixture routes.
const primaryEndpoint = primary.parameters.endpoint.replace('CLOUDFLARE_ACCOUNT_ID', 'a'.repeat(32));
const fallbackEndpoint = fallback.parameters.endpoint.replace('CLOUDFLARE_ACCOUNT_ID', 'b'.repeat(32));
assert(primaryEndpoint !== fallbackEndpoint);
assert.equal(fallback.parameters.recovery,true);
assert.equal(workflow.connections[primary.name].main[0][0].node, fallback.name);
assert.equal(workflow.connections[fallback.name].main[0][0].node, 'Convert Final Scene to Binary1');

const item = id => ({ json: { scene_id: id, scene_prompt: 'Wordless school illustration', reference_image_count: 1 },
  binary: { input_image_0: { data: 'reference' } } });
const jpeg = Buffer.concat([Buffer.from([0xff, 0xd8]), Buffer.alloc(254)]);
const response = (status, body, retryAfter) => new Response(JSON.stringify(body), {
  status, headers: retryAfter ? { 'Retry-After': retryAfter } : {},
});
const png = require('node:fs').readFileSync(require('node:path').join(__dirname,'../frontend/public/favicon-32.png'));
const ok = () => response(200, { success: true, result: { image: png.toString('base64') } });
const quota = () => response(429, { errors: [{ code: 4006, message: 'You have used up your daily free allocation of 10,000 neurons' }] });
const transient = retryAfter => response(429, { errors: [{ code: 4006, message: 'Service temporarily at capacity' }] }, retryAfter);
const options = { endpoint: primaryEndpoint, spacing: 0, getReference: async () => jpeg,
  saveResponse: async (image, scene) => ({ data: image, fileName: `${scene}.json` }) };

async function main() {
  const cast = "Exactly 2 figures, one per reference, one separate body per cast member; follow each reference's silhouette and outfit: A (image 0: red shoes); B (image 1: blue boots).";
  const locked = consistentPrompt(cast);
  assert(locked.includes('footwear') && locked.endsWith('A (image 0: red shoes); B (image 1: blue boots).'));
  const redraw = 'Ref 1 Jo. Hold the red bag.';
  assert(consistentPrompt(redraw).includes('footwear'));
  assert.equal(consistentPrompt(redraw.padEnd(875, 'x')), redraw.padEnd(875, 'x'));
  const retry = { _regen_attempt: 2, _redrawTargets: [{kind:'action', expected:'Show a snapped handle'}] };
  assert(consistentPrompt('A broken handle. Ref 1 Jo.',retry).includes('clear gap'));
  assert(!consistentPrompt('The repaired handle. Ref 1 Jo.',retry).includes('clear gap'));
  assert(!consistentPrompt('A broken handle.',{...retry,_regen_attempt:1}).includes('clear gap'));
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
  const recovered = await runSceneImages({ ...options, items: primaryResult, endpoint: fallbackEndpoint,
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
  const immediate = async () => {};
  const five = Array.from({length:5}, (_,i) => item('scene_' + (i+1)));
  const saved = [];
  calls = 0;
  const batch = await runSceneImages({...options,items:five,sleep:immediate,
    saveResponse:async (img,id)=>{ saved.push(id); return options.saveResponse(img,id); },
    fetchImage:async()=> [3,4].includes(++calls) ? new Response('{"result":') : ok()});
  assert.equal(calls,6);
  assert.deepEqual(saved,['scene_1','scene_2','scene_4','scene_5']);
  assert.equal(batch[2].json._imageFailure.reason,'unreadable response');
  assert.equal(batch[2].binary,five[2].binary);
  calls=0;
  const recover={...options,endpoint:fallbackEndpoint,recovery:true,sleep:immediate};
  const completed=await runSceneImages({...recover,items:batch,fetchImage:async()=>{calls++;return ok();}});
  assert.equal(calls,1);
  assert.deepEqual(completed.map(x=>x.json.scene_id),five.map(x=>x.json.scene_id));
  assert(completed.every(x=>x.binary.data));
  for (const index of [0,1,3,4]) assert.equal(completed[index].binary,batch[index].binary);
  calls=0;
  await assert.rejects(runSceneImages({...recover,items:batch,fetchImage:async()=>{calls++;return response(200,{result:{}});}}), /scene_3: missing image/);
  assert.equal(calls,2);
  for(const bad of [new Response(''),response(200,{result:{image:png.subarray(0,80).toString('base64')}}),
      {ok:true,status:200,arrayBuffer:async()=>{throw Error('body timeout')}}]){
    calls=0;
    const fixed=await runSceneImages({...options,items:[five[0]],sleep:immediate,fetchImage:async()=>++calls===1?bad:ok()});
    assert.equal(calls,2);
    assert(fixed[0].binary.data);
  }
  for(const good of [new Response(png,{headers:{'content-type':'image/png'}}),
    response(200,{result:{image:'data:image/png;base64,'+png.toString('base64')}})]){
    const [out]=await runSceneImages({...options,items:[five[0]],fetchImage:async()=>good});
    assert.equal(out.binary.data.data,png.toString('base64'));
  }
  calls=0;
  await assert.rejects(runSceneImages({...options,items:five,sleep:immediate,fetchImage:async()=>{
    calls++;return response(200,{success:false,errors:[{code:3003,message:'hidden'}]});
  }}),/scene_1: provider rejected the request .*code 3003/);
  assert.equal(calls,1);
  console.log('Cloudflare scene recovery contracts passed. Successful images were carried through without a second request.');
}

main().catch(error => { console.error(error); process.exitCode = 1; });
