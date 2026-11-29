const assert = require("node:assert/strict");
const workflow = require("./veloura.storyspark.json");
const { createQuiz, validQuiz } = require("./quiz.cjs");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const plan = { title: "The Clean Park", adventure_question: "How can we keep the park clean?",
  final_answer: "Put litter in the right bin.", post_story_challenge: {
    setup: "At a picnic, a paper cup rolls under your table.",
    question: "What should you do with the cup?", hint: "Think about where litter belongs.",
    choices: [
      { text: "Put it in the bin", is_correct: true, consequence: "The area stays clean." },
      { text: "Kick it away", is_correct: false, consequence: "It is still on the ground." },
      { text: "Leave it under the table", is_correct: false, consequence: "The next visitor still finds litter." },
    ],
  } };
const point = [{ decision_point: { has_decision: true, question: "What should Mia do with the wrapper?",
  choices: [{ text: "Use the bin", is_correct: true }, { text: "Leave it on the ground" }, { text: "Hide it under a bench" }] } }];

function actual(name) {
  const node = workflow.nodes.find((node) => node.name === name);
  return new AsyncFunction("$input", "$", node.parameters.jsCode);
}

async function main() {
  const quiz = createQuiz(plan, point, "A");
  assert.deepEqual(quiz.activities.map((item) => item.mode), ["practice", "transfer"]);
  assert(validQuiz(quiz));
  const first = quiz.activities[0];
  assert.equal(first.options[first.answer_index], "Use the bin");
  assert.notEqual(first.answer_index, 0);
  assert.equal(createQuiz({}, [], ""), null);
  assert.equal(createQuiz(plan, [{ decision_point: { ...point[0].decision_point,
    choices: [{ text: "Use the bin", is_correct: true }, { text: "USE THE BIN" }] } }], "A").activities[0].mode, "transfer");
  const science = createQuiz({
    title: "Which plant needs light?", final_answer: "Plants need light to grow.",
    post_story_challenge: { setup: "You find a pot in a dark cupboard.", question: "Where should you move it?",
      choices: [
        { text: "Beside a sunny window", is_correct: true, consequence: "The plant gets more light." },
        { text: "Under a closed box", consequence: "The box blocks light." },
        { text: "To a deeper cupboard", consequence: "The plant still gets little light." },
      ] },
  }, [], "plant");
  assert(validQuiz(science));
  assert.equal(science.activities[0].mode, "transfer");
  assert.equal(science.activities[0].options[science.activities[0].answer_index], "Beside a sunny window");
  assert.equal(createQuiz({ final_answer: "Plants need light." }, [], "").activities[0].kind, "reflect");
  const sequence = createQuiz({}, [
    { scene_number: 2, story_action: "A seed sprouts." },
    { scene_number: 1, story_action: "A seed is planted." },
  ], "sequence").activities[0];
  assert.equal(sequence.options[sequence.answer_index], "A seed is planted.");
  assert.equal(validQuiz({ version: 1, activities: [{ ...first, answer_index: 4 }] }), false);
  const item = { json: { title: "The Clean Park" }, binary: { payload: { id: "renderer-payload" } } };
  const inputs = { Validation: { data: plan }, Validation2: { data: { scenes: point } }, Input: { story_id: "A" } };
  const [authored] = await actual("Build Story Quiz")({ first: () => item }, (name) => ({
    first: () => ({ json: inputs[name] }),
  }));
  assert.deepEqual(authored.json.quiz, quiz);
  const [validated] = await actual("Validate Story Quiz")({ first: () => authored });
  assert.equal(validated.json.quiz_activity_count, 2);
  assert.equal(validated.binary, item.binary);
  const [invalid] = await actual("Validate Story Quiz")({ first: () => ({
    ...item, json: { quiz: { version: 1, activities: [{}] } },
  }) });
  assert.equal(invalid.json.quiz, null);
  assert.equal(invalid.binary, item.binary);
  const uploaded = [{ json: { kind: "video", index: 0 } }];
  const context = {
    Input: { callback_base_url: "http://example.invalid", job_id: "fixture", callback_token: "fixture" },
    Validation: { data: plan },
    "Validate Story Quiz": validated.json,
  };
  let posted;
  await actual("SS Finish").call({ helpers: { httpRequest: async (request) => {
    posted = request.body;
    return { status: "completed" };
  } } }, { all: () => uploaded }, (name) => ({
    first: () => ({ json: context[name] }),
    all: () => uploaded,
  }));
  assert.deepEqual(posted.content.quiz, quiz);
  console.log("Quiz generation, video input preservation, and completion callback checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
