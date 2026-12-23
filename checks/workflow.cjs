const assert = require("node:assert/strict");
const workflow = require("../n8n/veloura-v16.3.template.json");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
let embedded = 0;
function inspect(w) {
  assert.equal(w.active, false);
  const names = new Set(w.nodes.map(n => n.name));
  assert.equal(names.size, w.nodes.length);
  for (const [source, outputs] of Object.entries(w.connections)) {
    assert(names.has(source), source);
    for (const edge of Object.values(outputs).flat(2)) assert(names.has(edge.node), edge.node);
  }
  for (const n of w.nodes) {
    if (n.parameters.jsCode) new AsyncFunction(n.parameters.jsCode);
    if (n.parameters.workflowJson) {
      embedded++;
      inspect(JSON.parse(n.parameters.workflowJson));
    }
    for (const ref of Object.values(n.credentials || {})) assert(!ref.id);
  }
}
inspect(workflow);
assert.equal(embedded, 7);
const node = name => workflow.nodes.find(n => n.name === name).parameters;
assert.equal(node("StorySpark Webhook").authentication, "headerAuth");
const input = body => new Function("$input", node("Input").jsCode)({first:()=>({json:{body}})});
const brief = {topic:"How trees grow", age_group:"7-11", learning_objectives:["Identify roots"]};
assert.deepEqual(input({...brief,validate_only:true}), []);
assert.throws(()=>input(brief), /job and callback/);
const job = {...brief,job_id:"ci-42", callback:{base_url:"http://host.docker.internal:8000",token:"sample"}};
assert.equal(input(job)[0].json.learning_objective, "Identify roots");
assert.throws(()=>input({...job,topic:"a".repeat(301)}), /limits/);
const verify = new Function("$","$input",node("Verify All Scenes Generated").jsCode);
const picture = id=>({json:{scene_id:id,_status:"ok",_review:{cast:{}}},binary:{image:{data:"fixture"}}});
const run = items=>verify(name=>({all:()=>name==="Split Scenes"?[picture("a"),picture("b")]:[]}),{all:()=>items});
assert.throws(()=>run([picture("a"),picture("a")]), /incomplete/);
const flagged=picture("b");
flagged.json._status="rejected";
const result=run([flagged,picture("a")]);
assert.deepEqual(result.map(i=>i.json.scene_id),["a","b"]);
assert.equal(result[1].json._accepted_with_warnings,true);
assert.throws(()=>run([picture("a"),{json:flagged.json}]), /illustration image/i);
console.log("Checked the v16.3 graph, embedded gateways, request validation and illustration selection.");

