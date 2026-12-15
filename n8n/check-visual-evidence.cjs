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

async function checkImage(response, incoming = [image], prior = [], runIndex = 0, rounds = [[image]], providerError, visualChecks) {
  const sharp = () => ({ resize: () => ({ jpeg: () => ({ toBuffer: async () => Buffer.from("small image") }) }) });
  const resolve = (name) => ({
    first: () => ({ json: { data: { scenes: [{ ...scene, visual_checks: visualChecks }], character_bible: [] } } }),
    all: (_branch, run) => name === "Split Scenes" ? [image] :
      name === "Check Pictures" ? prior : rounds[run] || [],
  });
  return check.call({}, resolve, { all: () => incoming }, runIndex, async (request) => {
    assert.match(request.body.messages[0].content[0].text, /Where should Mia put the wrapper\?/);
    if (providerError) return providerError;
    return { statusCode: 200, body: { choices: [{ message: { content: JSON.stringify({
      counts: { mia: 1 }, extra_figures: 0, mixed_figures: false, has_text: false,
      visual_issue: "", decision_evidence_visible: false, ...response,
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
  const [paused] = await checkImage({}, [image], [], 0, [[image]], {
    statusCode: 429, body: { error: { message: "Try again in 1m2s" } },
  });
  assert.equal(paused.json._status, "pending");
  assert.equal(paused.json._wait_seconds, 65);
  assert.equal(paused.binary.image, image.binary.image);
  const wait = workflow.nodes.find(item => item.name === "Pause for Vision");
  assert.equal(wait.parameters.amount, '={{ Number($json._wait_seconds) }}');
  assert.equal(wait.parameters.unit, "seconds");

  const [malformed] = await checkImage({ counts: {} });
  assert.equal(malformed.json._status, "review_unavailable");
  assert.deepEqual(malformed.json._problems, []);
  assert.match(malformed.json._check_note, /did not provide a valid count/);
  const [normalized] = await checkImage({ counts: { Mia: 1 } });
  assert.equal(normalized.json._status, "ok");
  const [absent] = await checkImage({ counts: { mia: 0 } });
  assert.equal(absent.json._status, "retry");
  assert.equal(absent.json._problems[0].detail, "Missing character mia");
  const [missing] = await checkImage({ visual_issue: "The orange wrapper is missing.", decision_evidence_visible: false });
  assert.equal(missing.json._status, "retry");
  assert.equal(missing.json.decision_evidence_visible, false);
  const regenerate = new AsyncFunction("$", "$input", node("Prepare Regeneration"));
  const original = { json: { ...scene, scene_redraw_core: "Mia holds a flat orange wrapper in her hand." }, binary: image.binary };
  const [redraw] = await regenerate(() => ({ all: () => [original] }), { all: () => [missing] });
  assert.match(redraw.json.scene_prompt, /Mia holds a flat orange wrapper in her hand/);
  assert.doesNotMatch(redraw.json.scene_prompt, /orange wrapper is missing/);
  assert.equal(redraw.binary, original.binary);

  const tower = { scene_id: "scene_3", location: "table_center", characters: ["child"],
    story_action: "The child taps the tower and then it settles.",
    visual_description: "A tower rests on its base.",
    visual_checks: ["yellow_cubes are stacked two high on blue_base", "Both yellow cubes remain upright"] };
  const data = { Validation: { data: { recurring_objects: [
    { name: "red_base", look: "short and narrow" },
    { name: "blue_base", look: "wide and flat" },
    { name: "yellow_cubes", look: "exactly two equal bright yellow blocks" },
  ] } }, "Build Character Reference Map": { character_reference_map: { child: "reference" } } };
  const build = new AsyncFunction("$", "$input", node("Build Scene Reference + Prompt"));
  const [built] = await build(name => ({ first: () => ({ json: data[name] || {} }) }), { all: () => [{ json: tower }] });
  assert.match(built.json.scene_prompt, /yellow cubes are stacked two high on blue base/);
  assert.match(built.json.scene_prompt, /blue base: wide and flat.*yellow cubes: exactly two equal bright yellow blocks/);
  assert.doesNotMatch(built.json.scene_prompt, /red base|taps/);
  const towerFailure = { json: { scene_id: tower.scene_id, _status: "retry", _problems: [
    { type: "visual_alignment", detail: "Yellow cubes are stacked on the floor; Pip stands on the blue base." },
    { type: "required_evidence", detail: tower.visual_checks[0] },
  ] } };
  const [towerRedraw] = await regenerate(() => ({ all: () => [built] }), { all: () => [towerFailure] });
  assert.match(towerRedraw.json.scene_prompt, /Create a fresh composition.*yellow cubes are stacked two high on blue base/);
  assert.match(towerRedraw.json.scene_prompt, /foreground props fully visible with their support surface/);
  assert.doesNotMatch(towerRedraw.json.scene_prompt, /stacked on the floor|Pip stands on the blue base/);
  assert.ok(towerRedraw.json.scene_prompt.length <= 875);
  const [exhausted] = await checkImage({ visual_issue: "The orange wrapper is still missing." }, [image], [], 2,
    [[image], [image], [image]]);
  assert.equal(exhausted.json._status, "rejected");
  const [shown] = await checkImage({ visual_issue: "", decision_evidence_visible: true });
  assert.equal(shown.json.decision_evidence_visible, true);
  const [resumed] = await checkImage({}, [shown], [shown], 1);
  assert.equal(resumed.json.decision_evidence_visible, true);
  assert.equal((await mission(false)).scene_number, undefined);
  assert.equal((await mission(true)).scene_number, 1);
  const requirements = ["One red base block touches the table.", "Two brown blocks stand on the red base."];
  const judge = async (required_evidence) => (await checkImage(
    { required_evidence, decision_evidence_visible: true }, [image], [], 0, [[image]], undefined, requirements
  ))[0].json;
  const seen = { observed: "One block touches the table", verdict: "visible" };
  const wrong = { observed: "The two blocks are on the floor", verdict: "mismatch" };
  const unclear = { observed: "The support is obscured by a hand", verdict: "unclear" };
  const mismatch = await judge([seen, wrong]);
  assert.equal(mismatch._status, "retry");
  assert.deepEqual(mismatch._problems, [{ type: "required_evidence", detail: requirements[1], observed: wrong.observed }]);
  assert.equal(mismatch.decision_evidence_visible, false);
  for (const result of [await judge(), await judge([seen]), await judge(["visible", "visible"])]) {
    assert.equal(result._status, "review_unavailable");
    assert.equal(result.decision_evidence_visible, false);
  }
  assert.equal((await judge([seen, unclear]))._status, "retry");
  assert.equal((await judge([seen, seen]))._status, "ok");
  console.log("Visual mismatch triggers redraw; only confirmed evidence links to the mission.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
