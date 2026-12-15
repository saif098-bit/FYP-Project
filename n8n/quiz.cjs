function clean(value, limit) {
  return typeof value === "string" ? value.replace(/\s+/g, " ").trim().slice(0, limit) : "";
}

function createQuiz(plan, scenes, seed) {
  const activities = [];
  let offset = Array.from(String(seed || plan.title || "")).reduce((sum, letter) => sum + letter.codePointAt(0), 0);
  function branch(point, mode, setup, sceneNumber) {
    if (!point || !Array.isArray(point.choices)) return;
    const question = clean(point.question, 240);
    const choices = point.choices.map((choice) => ({
      text: clean(choice?.text, 180), right: choice?.is_correct === true,
      consequence: clean(choice?.consequence, 300),
    }));
    if (!question || choices.length < 2 || choices.length > 4 || choices.some((choice) => !choice.text)) return;
    if (new Set(choices.map((choice) => choice.text.toLowerCase())).size !== choices.length) return;
    if (choices.filter((choice) => choice.right).length !== 1) return;
    if (activities.some((activity) => activity.prompt.toLowerCase() === question.toLowerCase())) return;
    if (mode === "transfer" && (!setup || choices.some((choice) => !choice.consequence) ||
        activities.some((activity) => activity.setup?.toLowerCase() === setup.toLowerCase()))) return;
    const shift = offset++ % choices.length;
    const ordered = [...choices.slice(shift), ...choices.slice(0, shift)];
    const answerIndex = ordered.findIndex((choice) => choice.right);
    activities.push({
      kind: "branch", mode, prompt: question, setup, ...(sceneNumber ? { scene_number: sceneNumber } : {}),
      options: ordered.map((choice) => choice.text), consequences: ordered.map((choice) => choice.consequence),
      answer_index: answerIndex, hint: clean(point.hint, 220) || "Think about what helped in the story.",
      feedback: clean(point.explanation || point.reason, 400) || `In the story, the best choice was: ${ordered[answerIndex].text}`,
    });
    if (mode === "transfer") activities.at(-1).feedback = ordered[answerIndex].consequence;
  }
  for (const scene of scenes) {
    if (!scene?.decision_point?.has_decision) continue;
    const num = Number(scene.scene_number);
    branch(scene.decision_point, "practice", clean(scene.title || scene.location, 180),
      Number.isInteger(num) && num >= 1 && num <= 40 ? num : null);
    if (activities.length === 2) break;
  }
  if (!activities.length) {
    const events = [];
    const orderedScenes = [...scenes].sort((a, b) => Number(a?.scene_number) - Number(b?.scene_number));
    for (const scene of orderedScenes) {
      const text = clean(scene?.story_action || scene?.title, 180);
      if (text && !events.some((event) => event.toLowerCase() === text.toLowerCase())) events.push(text);
      if (events.length === 3) break;
    }
    if (events.length >= 2) {
      branch({
        question: "Which of these events happened first?",
        hint: "Think back to the beginning of the story.",
        choices: events.map((text, index) => ({
          text, is_correct: index === 0,
          consequence: index === 0 ? "That happened before the other events." : "That happened later in the story.",
        })),
      }, "practice", "Put yourself back at the start of the story.", null);
    }
  }
  // Older plans stored a single challenge.
  const challenges = plan.post_story_challenge;
  for (const transfer of (Array.isArray(challenges) ? challenges.slice(0, 4) : [challenges])) {
    branch(transfer, "transfer", clean(transfer?.setup, 180), null);
  }
  const lesson = clean(plan.final_answer, 400);
  if (!activities.length && lesson) {
    activities.push({ kind: "reflect", prompt: "When could you use what you learned in this story? Think of one example and tell someone.",
      feedback: lesson });
  }
  return activities.length ? { version: 1, activities } : null;
}

function validQuiz(quiz) {
  if (quiz === null) return true;
  const short = (value, limit) => typeof value === "string" && value.trim() === value && value.length > 0 && value.length <= limit;
  return quiz?.version === 1 && Array.isArray(quiz.activities) && quiz.activities.length > 0 &&
    quiz.activities.length <= 6 && quiz.activities.every((activity) => {
      if (!short(activity?.prompt, 240) || !short(activity.feedback, 400)) return false;
      if (activity.kind === "recall" || activity.kind === "reflect") return true;
      if (activity.kind === "branch" && (
        !["practice", "transfer"].includes(activity.mode) || !short(activity.hint, 220) ||
        typeof activity.setup !== "string" || activity.setup.length > 180 ||
        !Array.isArray(activity.consequences) || activity.consequences.length !== activity.options?.length ||
        activity.consequences.some((value) => typeof value !== "string" || value.length > 300) ||
        (activity.mode === "transfer" && (!activity.setup || activity.consequences.some((value) => !value)))
      )) return false;
      return ["choice", "branch"].includes(activity.kind) && Array.isArray(activity.options) && activity.options.length >= 2 &&
        activity.options.length <= 4 && activity.options.every((text) => short(text, 180)) &&
        new Set(activity.options.map((text) => text.toLowerCase())).size === activity.options.length &&
        Number.isInteger(activity.answer_index) && activity.answer_index >= 0 &&
        activity.answer_index < activity.options.length;
    });
}

module.exports = { createQuiz, validQuiz };
