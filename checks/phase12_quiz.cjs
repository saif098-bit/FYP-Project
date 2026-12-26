const assert = require("node:assert/strict");
const { nodes } = require("../n8n/veloura-v16.3.template.json");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const parameters = name => nodes.find(node => node.name === name).parameters;
const evaluate = name => new AsyncFunction("$", "$input", "$runIndex", parameters(name).jsCode);

const setup = (place) => `[learners] walked to the ${place} after lunch. They found two blocks a short distance apart. A flat sheet of paper bent down when they set it on top. A toy stood beside the gap. There was enough paper to test a different shape.`;
const challenges = ["classroom", "library", "kitchen"].map(place => ({
  setup: setup(place), question: `How could [learners] help the toy cross in the ${place}?`,
  hint: "Remember what made Nia's bridge firmer.",
  choices: [{ text: "Fold the paper", is_correct: true, consequence: "The folds make the paper firmer." },
    { text: "Use a flat sheet", is_correct: false, consequence: "The flat sheet still bends." },
    { text: "Move the blocks apart", is_correct: false, consequence: "That makes the gap wider." }],
}));
const plan = {
  title: "The Paper Bridge", target_age: "7-11", topic: "Paper shapes",
  learning_objectives: ["Compare shapes"], educational_concepts: ["Strength"],
  key_facts: ["Paper can bend.", "Folds change its shape.", "Supports hold it up."],
  adventure_question: "Which bridge is firmer?", final_answer: "The folded bridge is firmer.",
  recurring_objects: [{ name: "Paper", look: "White" }],
  characters_needed: [{ name: "Nia", role: "learner", description: "A curious child" }],
  world: "Home", story_structure: "Try different shapes", location_designs: [],
  scene_outline: ["Nia finds two blocks.", "She sets down a flat page.", "DECISION: Choose a shape.",
    "DECISION: Test the bridge.", "The toy crosses."], post_story_challenge: challenges,
};
const scenes = plan.scene_outline.map((story_action, i) => ({ scene_number: i + 1, story_action }));
const lookups = name => ({
  first: () => ({ json: {
    "Validation2": { data: { scenes }, reviewed_lesson: {} },
    "Validation": { data: plan },
    "Input": { story_id: "phase-12" },
  }[name] }),
  all: () => [],
});
const input = json => ({ first: () => ({ json }) });
const modelResponse = content => ({
  choices: [{ finish_reason: "stop", message: { content: JSON.stringify(content) } }],
});

async function run() {
  const validate = evaluate("Check Story Response");
  const [pass] = await validate(() => ({ first: () => ({ json: {} }) }), input(modelResponse(plan)), 0);
  assert.equal(pass.json.status, "PASS");
  const [bad] = await validate(() => ({ first: () => ({ json: {} }) }),
    input(modelResponse({ ...plan, post_story_challenge: [{ ...challenges[0], setup: "Short." }, ...challenges.slice(1)] })), 0);
  assert.notEqual(bad.json.status, "PASS");
  const replay = async (setup, attempt = 0) => {
    const copy = structuredClone(plan);
    copy.post_story_challenge[1].setup = setup;
    return (await validate(lookups, input(modelResponse(copy)), attempt))[0].json;
  };
  for (const text of [
    setup("library").replace("[learners]", "After lunch, they"),
    setup("library").replace("[learners]", "Nia"),
    setup("library").replace("They found", "[learners] found"),
    setup("library").replace("[learners]", "[Learner]"),
  ]) {
    const repaired = await replay(text);
    assert.equal(repaired.status, "PASS");
    const result = repaired.data.post_story_challenge[1].setup;
    assert.equal(result.split("[learners]").length, 2);
    assert.deepEqual((await replay(result)).data, repaired.data);
  }
  assert.match((await replay("The paper bent."))._story_retry, /post_story_challenge\[1\]/);
  const fallback = (await replay("The paper bent.", 2)).data.post_story_challenge[1];
  for (const choice of fallback.choices) {
    assert(fallback.setup.includes(choice.text));
    assert(!fallback.setup.includes(choice.consequence));
  }
  await assert.rejects(replay("A. B. C. D. E. F. G.", 2), /5 or 6 sentences/);
  await assert.rejects(replay("x".repeat(601), 2), /600 characters/);
  const [built] = await evaluate("Build Story Quiz")(lookups, input({}));
  const quiz = built.json.quiz;
  assert.deepEqual(quiz.activities.map(activity => activity.mode), ["practice", "practice", "transfer", "transfer", "transfer"]);
  assert.match(quiz.activities[0].prompt, /first/);
  assert.match(quiz.activities[1].prompt, /last/);
  for (const [index, activity] of quiz.activities.slice(2).entries()) {
    assert.equal(activity.setup, challenges[index].setup);
    assert(activity.setup.length > 180);
    assert.equal(activity.options[activity.answer_index], "Fold the paper");
    assert.equal(activity.consequences.length, 3);
  }
  const [verified] = await evaluate("Validate Story Quiz")(lookups, input(built.json));
  assert.equal(verified.json.quiz_activity_count, 5);
  console.log("Veloura planner validation, two story questions and three detailed transfer challenges passed.");
}

run().catch(error => { console.error(error); process.exitCode = 1 });
