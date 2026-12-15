const assert = require("node:assert/strict");
const workflow = require("./veloura.storyspark.json");
const execute = name => new Function("$", "$input", workflow.nodes.find(n => n.name === name).parameters.jsCode);
for (const [name, look] of [["watering can", "yellow metal with a curved spout"], ["magnifying glass", "purple handle and round clear lens"]]) {
  const scene = {scene_id:"s2", characters:["child"], location:"garden", title:"Too Much Water",
    story_action:"She raises the tool to show her friend.", visual_description:"A sunny garden. ".repeat(100)};
  const planned = {location_designs:[{name:"garden",look:"stone wall and square oak table"}],recurring_objects:[{name, look}]};
  const originalData = {
    "Validation":{data:planned}, "Build Character Reference Map":{character_reference_map:{child:"reference"}},
    "Validation1":{data:{character_bible:[{character_id:"child",name:"Mina",visual_identity_summary:"short black hair"}]}}
  };
  const lookup = key => ({first:()=>({json:originalData[key] || {}})});
  const [first] = execute("Build Scene Reference + Prompt")(lookup,{all:()=>[{json:scene}]});
  for (const text of ["stone wall and square oak table",look,"short black hair","She raises","wordless"]) assert.ok(first.json.scene_prompt.includes(text),text);
  assert.ok(!first.json.scene_prompt.includes(scene.title));
  const retryLookup = key => key === "Prepare Scene Reference Images" ? {all:()=>[first]} : lookup(key);
  const [retry] = execute("Prepare Regeneration")(retryLookup,{all:()=>[{json:{scene_id:"s2",_status:"retry",_problems:[{type:"visual_alignment",detail:"Blue wrapper appears as a rigid block instead of a flat wrapper"}]}}]});
  assert.ok(retry.json.scene_prompt.includes(look));
  assert.ok(retry.json.scene_prompt.includes("square oak table"));
  assert.ok(retry.json.scene_prompt.includes("She raises"));
  assert.ok(!retry.json.scene_prompt.includes("rigid block"));
  assert.ok(retry.json.scene_prompt.length <= 875);
}
console.log("Both prop designs survive indirect scene wording, long descriptions and redraw.");
const review = execute("Verify All Scenes Generated");
const source = () => ({all: () => [{json: {scene_id: "s2"}}]});
for (const status of ["accepted_with_problems","accepted_unchecked",undefined,"ok"]) {
  const frame = {json:{scene_id:"s2", _status:status},binary:{image:{data:"fixture"}}};
  const run = () => review(source,{all:()=>[frame]});
  if (status === "ok") assert.deepEqual(run(),[frame]);
  else assert.throws(run,/Visual review blocked rendering/);
}

const knownMismatch = {json:{scene_id:"s2", _status:"accepted_unchecked", _problems:[{type:"missing"}]},binary:{image:{data:"fixture"}}};
assert.throws(() => review(source, {all:()=>[knownMismatch]}), /Visual review blocked rendering/);
assert.throws(() => review(source, {all:()=>[]}), /Scene image check FAILED/);

