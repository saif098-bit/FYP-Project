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
  const request = new Function('$json','return (' + parameters('Prepare Story Planner model request').assignments.assignments[0].value.slice(3,-2) + ')');
  for (const retry of ['', 'Check the scene outline']) {
    const message = request({topic:'A picnic',_story_retry:retry}).messages[0].content;
    const shape = JSON.parse(message.match(/JSON shape[^\n]*?: (\{.*\})\nCover/)[1]);
    assert.equal(shape.scene_outline.length,5);
    assert.equal(shape.post_story_challenge.length,3);
    assert(shape.post_story_challenge.every(t=>t.choices.length===3));
  }
  const malformed = {statusCode:400, _provider:'Groq', body:{error:{code:'json_validate_failed',failed_generation:'private malformed output'}}};
  for (const index of [0,1]) {
    const [retry] = await validate(lookups,input(malformed),index);
    assert.equal(retry.json.story_id, 'phase-12');
    assert.equal(retry.json._senseDelay, 1);
    assert(!retry.json.status);
    assert(!JSON.stringify(retry).includes('private malformed output'));
    assert(request(retry.json).messages.some(m=>m.content.includes(retry.json._story_retry)));
  }
  await assert.rejects(validate(lookups,input(malformed),2),/three attempts/);
  for (const statusCode of [400,401,403]) {
    await assert.rejects(validate(lookups,input({statusCode,_provider:'Groq',body:{error:{code:'invalid_request_error'}}}),0),/Check the Groq credential/);
  }
  assert.equal((await validate(lookups,input(modelResponse(plan)),1))[0].json.status,'PASS');

  const repeated=structuredClone(plan);
  repeated.scene_outline[2]='Should Nia fold the paper or leave it flat?';
  repeated.scene_outline[3]='Nia must decide whether to test the bridge or start over.';
  repeated.post_story_challenge.forEach((t,i)=>{
    t.question=i===0?'What should they do next?':'WHAT should they do next!';
    t.setup=t.setup.replace('walked to the', 'built a model in the');
  });
  const [fixed]=await validate(lookups,input(modelResponse(repeated)),2);
  assert.equal(fixed.json.status,'PASS');
  const repaired=fixed.json.data.post_story_challenge;
  assert.equal(new Set(repaired.map(t=>t.question.toLowerCase())).size,3);
  for(const [i,t] of repaired.entries()){
    assert.deepEqual(t.choices,repeated.post_story_challenge[i].choices);
    assert.equal(t.hint,repeated.post_story_challenge[i].hint);
    assert.equal(t.setup,repeated.post_story_challenge[i].setup);
    assert(t.question.length<=240);
  }
  const duplicate=structuredClone(repeated);
  duplicate.post_story_challenge[1].setup=duplicate.post_story_challenge[0].setup;
  assert((await validate(lookups,input(modelResponse(duplicate)),0))[0].json._story_retry);
  // A live job includes its learning objective. Repair broken scenarios without
  // throwing away the rest of the plan or changing unrelated assessments.
  for (const goal of ['Share fairly', 'Tell the truth', 'Compare paper shapes']) {
    const live = () => ({first:()=>({json:{learning_objective:goal}})});
    for (const attempt of [0,1,2]) {
      const fixture = structuredClone(duplicate);
      fixture.post_story_challenge[2].setup = '[learners] walked home. The path was wet. Rain fell.';
      const [result] = await validate(live,input(modelResponse(fixture)),attempt);
      assert.equal(result.json.status,'PASS');
      const repaired = result.json.data.post_story_challenge;
      assert.equal(repaired[0].setup, fixture.post_story_challenge[0].setup);
      assert.equal(new Set(repaired.map(t=>t.setup)).size,3);
      assert.equal(new Set(repaired.map(t=>t.question)).size,3);
      for(const t of repaired) {
        assert.equal(t.setup.split('[learners]').length,2);
        assert.equal(t.choices.filter(c=>c.is_correct).length,1);
      }
    }
  }
  const incomplete=structuredClone(repeated);
  incomplete.scene_outline.pop();
  assert((await validate(lookups,input(modelResponse(incomplete)),0))[0].json._story_retry);
  incomplete.scene_outline=plan.scene_outline.slice();
  incomplete.scene_outline[2]='Nia sits quietly.';
  assert((await validate(lookups,input(modelResponse(incomplete)),0))[0].json._story_retry);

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
