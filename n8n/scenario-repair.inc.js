  // Local scenario repair is limited to a structurally valid story and user-supplied lesson.
  OPTION_HELPER
  const goal = String(input.learning_objective || '').replace(/[.!?;“”"\[\]]+/g, ' ').trim();
  const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const seenProblems = new Set();
  const [honesty, sharing, general] = CARD_DATA;
  const bank = /\b(honest\w*|truth\w*|lying|lies?)\b/i.test(goal) ? honesty
    : /\b(sharing|share|take turns|taking turns|fair shares)\b/i.test(goal) ? sharing : general;
  for (const [index, item] of transfers.entries()) {
    let setup;
    try { setup = repairSetup(item, index); }
    catch (error) {
      if (!goal || !error.message.startsWith('post_story_challenge[')) throw error;
    }
    const invalid = !setup || seenProblems.has(normalize(setup)) ||
      item.choices.filter(c => c.is_correct).length !== 1 ||
      new Set(item.choices.map(c => normalize(c.text))).size !== 3 ||
      item.choices.some((c,i) => item.choices.slice(0,i).some(other => similarOption(c.text, other.text))) ||
      item.choices.some(c => c.text.length > 180) || item.question.length > 240 ||
      /^\[learners\]\s+[A-Z]/.test(setup);
    if (goal && invalid) {
      const [problem, question, hint, ...pairs] = bank.find(card =>
        !seenProblems.has(normalize(card[0].replace('GOAL_TEXT', () => goal.length <= 155 ? goal : 'Apply the story lesson'))));
      const label = goal.length <= 155 ? goal : 'Apply the story lesson';
      item.setup = problem.replace('GOAL_TEXT', () => label);
      item.question = question;
      item.hint = hint;
      item.choices = pairs.map(([text, consequence], i) => ({text, consequence, is_correct: i === 0}));
      setup = repairSetup(item, index);
    }
    item.setup = setup;
    seenProblems.add(normalize(setup));
  }
  check(output, schema, 'story');
