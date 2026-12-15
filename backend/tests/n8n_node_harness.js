// Runs the StorySpark nodes of n8n/veloura.storyspark.json outside n8n, with a mocked n8n environment.
// Usage: node n8n_node_harness.js <config.json>   (config is written by test_n8n_workflow.py)
// It evaluates the real Input / Story Planner / SS Upload File expressions and executes the real Code-node source.
const fs = require('fs');
const cfg = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const wf = JSON.parse(fs.readFileSync(cfg.workflow, 'utf8'));
const byName = Object.fromEntries(wf.nodes.map((n) => [n.name, n]));
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const b64 = (label, base) => Buffer.concat([Buffer.from(base, 'base64'), Buffer.from('\n' + label)]).toString('base64');
const out = { scenario: cfg.scenario, errors: [], notes: {} };

// ---- n8n expression evaluation ("={{ ... }}" strings) ----
function evalExpr(str, scope) {
  if (typeof str !== 'string' || !str.startsWith('=')) return str;
  return str.slice(1).replace(/\{\{([\s\S]*?)\}\}/g, (_, e) => {
    const fn = new Function('$json', '$', '$input', `return (${e});`);
    const v = fn(scope.$json, scope.$, scope.$input);
    return v === undefined || v === null ? '' : String(v);
  });
}
const mkNode = (items) => ({ first: () => items[0], all: () => items, item: items[0] });
function mkDollar(nodes) {
  return (name) => { if (!nodes[name]) throw new Error(`Node "${name}" hasn't been executed`); return mkNode(nodes[name]); };
}

// ---- 1. the Input node, evaluated for the webhook body (or an empty manual run) ----
function runInput(jsonIn) {
  const o = {};
  for (const a of byName['Input'].parameters.assignments.assignments) {
    let v = evalExpr(a.value, { $json: jsonIn });
    o[a.name] = a.type === 'number' ? Number(v) : v;
  }
  return o;
}
const inputJson = runInput(cfg.manual ? {} : { body: cfg.body });
out.input = inputJson;

// ---- 2. the Story Planner prompt, evaluated against that Input ----
const plannerModel = cfg.planner_model || 'openai/gpt-oss-120b';
const plannerRequest = JSON.parse(evalExpr(byName['Story Planner'].parameters.jsonBody, {
  $json: { _plannerModel: plannerModel }, $: mkDollar({ Input: [{ json: inputJson }] }),
}));
out.planner_model = plannerRequest.model;
out.planner_strict = plannerRequest.response_format?.json_schema?.strict;
if (out.planner_strict !== true) throw new Error('Planner request must retain strict schema validation');
const planner = plannerRequest.messages[0].content;
out.planner_prompt_head = planner.slice(planner.indexOf('Topic:'), planner.indexOf('STORY SHAPE'));

// ---- fake n8n helpers ----
function helpers() {
  return {
    async httpRequest(o) {
      const init = { method: o.method, headers: { ...(o.headers || {}) } };
      if (o.body !== undefined) { init.body = o.json ? JSON.stringify(o.body) : o.body; if (o.json) init.headers['Content-Type'] = 'application/json'; }
      const r = await fetch(o.url, init);
      const text = await r.text();
      if (!r.ok) { const e = new Error(`HTTP ${r.status}`); e.httpCode = String(r.status); throw e; }
      try { return JSON.parse(text); } catch { return text; }
    },
  };
}
const nodesData = {
  'Input': [{ json: inputJson }],
  'Validation': [{ json: { status: 'PASS', data: cfg.plan } }],
};
const pageKinds = cfg.page_kinds || ['meet_the_characters', 'todays_adventure', 'comic', 'comic', 'comic', 'comic'];
nodesData['Add Opening Pages'] = pageKinds.map((k, i) => ({
  json: { page_number: i + 1, page_file: `page_${i + 1}.jpg`, page_kind: k },
  binary: { data: { data: b64(`page${i + 1}`, cfg.jpeg), mimeType: 'image/jpeg', fileName: `page_${i + 1}.jpg` } },
})).reverse(); // deliberately out of order: the node must sort
nodesData['Verify All Scenes Generated'] = (cfg.scene_numbers || [3, 1, 2, 5, 4]).map((n) => ({
  json: { scene_id: `scene_${n}`, scene_number: n },
  binary: { image: { data: b64(`scene${n}`, cfg.jpeg), mimeType: 'image/jpeg', fileName: `scene_${n}_final.jpg` } },
}));
const renderItems = [{ json: {}, binary: { video: { data: Buffer.from(cfg.mp4, 'base64').toString('base64'), mimeType: 'video/mp4', fileName: 'story.mp4' } } }];

async function runCode(name, inputItems, extraNodes = {}) {
  const nodes = { ...nodesData, ...extraNodes };
  const $input = { all: () => inputItems, first: () => inputItems[0] };
  const fn = new AsyncFunction('$', '$input', '$execution', byName[name].parameters.jsCode);
  return fn.call({ helpers: helpers() }, mkDollar(nodes), $input, { id: '4711' });
}

(async () => {
  try {
    // ---- 3. progress side-branches, in pipeline order ----
    const progressNodes = wf.nodes.filter((n) => n.name.startsWith('SS Progress:')).map((n) => n.name);
    out.progress_nodes = progressNodes.length;
    for (const name of cfg.progress_order) {
      const r = await runCode(name, [{ json: {} }]);
      if (!Array.isArray(r) || r.length !== 0) out.errors.push(`${name} must return no items`);
    }
    // ---- 4. build uploads ----
    const built = await runCode('SS Build Uploads', renderItems);
    out.built = built.map((i) => `${i.json.kind}:${i.json.index}`);
    if (!built.length) return;
    // ---- 5. emulate the "SS Upload File" HTTP Request node (real expressions, real bytes) ----
    const p = byName['SS Upload File'].parameters;
    const responses = [];
    for (const item of built) {
      const scope = { $json: item.json, $: mkDollar(nodesData) };
      const url = evalExpr(p.url, scope);
      const headers = {};
      for (const h of p.headerParameters.parameters) headers[h.name] = evalExpr(h.value, scope);
      const r = await fetch(url, { method: p.method, headers, body: Buffer.from(item.binary[p.inputDataFieldName].data, 'base64') });
      if (!r.ok) throw new Error(`SS Upload File: HTTP ${r.status} for ${item.json.kind}:${item.json.index}`);
      responses.push({ json: await r.json() });
    }
    const dropped = cfg.drop_response ? responses.slice(0, -1) : responses;
    // ---- 6. finish ----
    const fin = await runCode('SS Finish', dropped, { 'SS Build Uploads': built });
    out.finish = fin[0].json;
  } catch (e) {
    out.thrown = String(e && e.message || e);
  }
})().then(() => { console.log(JSON.stringify(out)); });
