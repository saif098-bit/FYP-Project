const assert = require("node:assert/strict");
const workflow = require("./veloura.storyspark.json");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const node = (name) => workflow.nodes.find((item) => item.name === name).parameters.jsCode;
const check = require('./custom/operations/CheckPictures');
const plan = new AsyncFunction("$", "$input", node("Build Story Quiz"));
const scene = {
  scene_id: "park", scene_number: 1, title: "At the park", characters: ["mia"],
  story_action: "Mia holds an orange wrapper.", visual_description: "The orange wrapper is clearly visible.",
  decision_point: { has_decision: true, question: "Where should Mia put the wrapper?",
    choices: [{ text: "In the bin", is_correct: true }, { text: "On the grass" }] },
};
const image = { json: scene, binary: { image: { data: Buffer.from("mock image").toString("base64") } } };

async function checkImage(response, incoming = [image], prior = [], runIndex = 0, rounds = [[image]]) {
  const sharp = () => ({ resize: () => ({ jpeg: () => ({ toBuffer: async () => Buffer.from("small image") }) }) });
  const resolve = (name) => ({
    first: () => ({ json: { data: { scenes: [scene], character_bible: [] } } }),
    all: (_branch, run) => name === "Split Scenes" ? [image] :
      name === "Check Pictures" ? prior : rounds[run] || [],
  });
  return check.call({}, resolve, { all: () => incoming }, runIndex, async (request) => {
    assert.match(request.body.messages[0].content[0].text, /Where should Mia put the wrapper\?/);
    return { statusCode: 200, body: { choices: [{ message: { content: JSON.stringify({
      counts: { mia: 1 }, ...response,
    }) } }] } };
  }, () => sharp);
}

async function mission(verified) {
  const [item] = await plan((name) => ({
    first: () => ({ json: { data: { scenes: [scene] }, story_id: "park" } }),
    all: () => [{ json: { scene_number: 1, decision_evidence_visible: verified } }],
  }), { first: () => ({ json: {} }) });
  return item.json.quiz.activities[0];
}

async function main() {
  const [missing] = await checkImage({ visual_issue: "The orange wrapper is missing.", decision_evidence_visible: false });
  assert.equal(missing.json._status, "retry");
  assert.equal(missing.json.decision_evidence_visible, false);
  const regenerate = new AsyncFunction("$", "$input", node("Prepare Regeneration"));
  const [redraw] = await regenerate(() => ({ all: () => [image] }), { all: () => [missing] });
  assert.match(redraw.json.scene_prompt, /orange wrapper is missing/);
  const [exhausted] = await checkImage({ visual_issue: "The orange wrapper is still missing." }, [image], [], 2,
    [[image], [image], [image]]);
  assert.equal(exhausted.json._status, "accepted_with_problems");
  const [shown] = await checkImage({ visual_issue: "", decision_evidence_visible: true });
  assert.equal(shown.json.decision_evidence_visible, true);
  const [resumed] = await checkImage({}, [shown], [shown], 1);
  assert.equal(resumed.json.decision_evidence_visible, true);
  assert.equal((await mission(false)).scene_number, undefined);
  assert.equal((await mission(true)).scene_number, 1);
  console.log("Visual mismatch triggers redraw; only confirmed evidence links to the mission.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
