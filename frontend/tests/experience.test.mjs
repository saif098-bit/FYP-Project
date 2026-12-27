// Unit tests for the pure helpers of the guided experience and History.
// Run from frontend/:  npm test   (compiles src/utils/experience.ts, then runs node:test)
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  STEPS, clampPage, curiosityPrompt, filenameFromDisposition, isInProgress, loadStep, neighbourStep, pageProgress,
  parseStep, questionIsSafe, resolveMediaUrl, saveStep, selectSceneReplay, statusChipClass, stepIndex, storyFiles, withRetry,
} from '../.test-build/utils/experience.js'
import { personalize, scenarioText, scenarioParagraph, shortLearnerNames } from '../.test-build/utils/quizActivities.js'

test('scenario names stay short and distinguish learners with a shared first name', () => {
  assert.deepEqual(shortLearnerNames(['  Malik   Saifullah ', 'Muhammad Noman Nazir Qureshi']), ['Malik', 'Muhammad'])
  assert.deepEqual(shortLearnerNames(['Muhammad Noman Nazir', 'Muhammad Ali Qureshi', 'Noor']), ['Muhammad Noman', 'Muhammad Ali', 'Noor'])
  assert.deepEqual(shortLearnerNames(['Mia', 'Mia Noor']), ['Mia', 'Mia Noor'])
  assert.deepEqual(shortLearnerNames(['نور فاطمہ', "Anne-Marie O’Neill"]), ['نور', 'Anne-Marie'])
  assert.equal(personalize('What should [learners] do? Ask [learner].', ['Malik Saifullah', 'Noor Fatima']),
    'What should Malik and Noor do? Ask Malik.')
})

test('saved scenarios become one paragraph with clear short names and consecutive subjects', () => {
  const setup = 'A family put a puzzle on the kitchen table.\n[learners] found one piece under a cup.\n[learners] heard a timer ring.\n[learners] saw another piece by a plate.\n[learners] wanted to finish alone.\nA sibling asked to help.'
  assert.equal(scenarioParagraph(setup, ['Malik Saifullah']),
    'Malik, a family put a puzzle on the kitchen table. You found one piece under a cup. You heard a timer ring. You saw another piece by a plate. You wanted to finish alone. A sibling asked to help.')
  assert.equal(scenarioParagraph('[learners] found a marble. [learners] was worried. A friend asked for help. [learners] returned it.', ['Malik Saifullah']),
    'Malik, you found a marble. You were worried. A friend asked for help. You returned it.')
  assert.equal(scenarioParagraph('[learners] met Dr. Khan. [learners] asked a question.', ['Mia Rose', 'Sam Lee']),
    'Mia and Sam met Dr. Khan. Mia and Sam asked a question.')
})

test('paragraph personalization preserves questions, possessives, older text and saved inputs', () => {
  const text = "[learners] found a leaf. It landed beside [learner]'s shoe. [learners] looked closely."
  assert.equal(scenarioParagraph(text, ['Noor Fatima']), "Noor, you found a leaf. It landed beside your shoe. You looked closely.")
  assert.equal(scenarioParagraph('  A cup rolled.\n  A friend noticed. ', ['Malik Saifullah']),
    'Imagine this happens to Malik. A cup rolled. A friend noticed.')
  assert.equal(scenarioParagraph('', ['Malik Saifullah']), '')
  assert.equal(text, "[learners] found a leaf. It landed beside [learner]'s shoe. [learners] looked closely.")
})

test('steps are in the required order', () => {
  assert.deepEqual(STEPS.map((s) => s.id), ['curious', 'watch', 'remember'])
  assert.deepEqual(STEPS.map((s) => s.title), ['Get Curious', 'Watch the Story', 'Remember the Story'])
  assert.equal(parseStep('watch'), 'watch')
  assert.equal(parseStep('nonsense'), null)
  assert.equal(parseStep(null), null)
  assert.equal(neighbourStep('curious', 1), 'watch')
  assert.equal(neighbourStep('watch', 1), 'remember')
  assert.equal(neighbourStep('remember', 1), 'remember') // cannot go past the last step
  assert.equal(neighbourStep('curious', -1), 'curious')
  assert.equal(stepIndex('remember'), 2)
})

test('the activities are available directly after the video when saved', () => {
  assert.equal(parseStep('quiz'), 'quiz')
  assert.equal(neighbourStep('watch', 1, true), 'quiz')
  assert.equal(neighbourStep('quiz', 1, true), 'remember')
  assert.equal(neighbourStep('remember', -1, true), 'quiz')
  assert.equal(neighbourStep('watch', 1, false), 'remember')
})

test('page navigation stays inside the story pages', () => {
  assert.equal(clampPage(-3, 5), 0)
  assert.equal(clampPage(99, 5), 4)
  assert.equal(clampPage(2, 5), 2)
  assert.equal(clampPage(NaN, 5), 0)
  assert.equal(clampPage(3, 0), 0)
  assert.equal(pageProgress(0, 5), 20)
  assert.equal(pageProgress(4, 5), 100)
  assert.equal(pageProgress(0, 0), 0)
})

test('the curiosity question comes from the workflow when it is suitable', () => {
  const content = { curiosity_question: 'Why is it important to tell the truth?', final_answer: 'Telling the truth builds trust between friends.' }
  assert.deepEqual(curiosityPrompt('The Fox and the Grapes', content), { text: 'Why is it important to tell the truth?', fromStory: true })
})

test('an unsuitable or missing question falls back to a title-only prompt', () => {
  const fb = curiosityPrompt('The Fox and the Grapes', null)
  assert.equal(fb.fromStory, false)
  assert.match(fb.text, /The Fox and the Grapes/)
  assert.ok(!/trust|honest|truth|because/i.test(fb.text)) // nothing about the lesson
  assert.equal(curiosityPrompt('T', { curiosity_question: '   ' }).fromStory, false)
  assert.equal(curiosityPrompt('T', { curiosity_question: 'Not a question' }).fromStory, false)
  assert.equal(curiosityPrompt('T', {}).fromStory, false)
})

test('a question that gives the answer away is not shown', () => {
  assert.equal(questionIsSafe('Do you know that honesty builds trust because friends feel safe?', undefined), false) // "because"
  const answer = 'Telling the truth builds trust'
  assert.equal(questionIsSafe(`Is it true that ${answer.toLowerCase()}?`, answer), false) // contains the answer
  assert.equal(questionIsSafe('Why do friends like honest people?', answer), true)
  assert.equal(questionIsSafe('Why?', undefined), false) // too short
  assert.equal(questionIsSafe('x'.repeat(250) + '?', undefined), false) // too long
})

test('media addresses', () => {
  assert.equal(resolveMediaUrl('/api/stories/1/media/video', '/api'), '/api/stories/1/media/video')
  assert.equal(resolveMediaUrl('/api/stories/1/media/video', 'http://localhost:8000/api'), 'http://localhost:8000/api/stories/1/media/video')
  assert.equal(resolveMediaUrl('http://x.test/a.jpg', '/api'), 'http://x.test/a.jpg')
  assert.equal(withRetry('/a?index=2', 0), '/a?index=2')
  assert.equal(withRetry('/a?index=2', 1), '/a?index=2&r=1')
  assert.equal(withRetry('/a', 2), '/a?r=2')
  const f = storyFiles('abc 1', '/api/')
  assert.equal(f.video, '/api/stories/abc%201/media/video')
  assert.equal(f.videoDownload, '/api/stories/abc%201/media/video?download=1')
  assert.equal(f.pdf, '/api/stories/abc%201/comic.pdf')
})

test('download file names are taken from the server and sanitised', () => {
  assert.equal(filenameFromDisposition('attachment; filename="ali-and-the-park-comic.pdf"'), 'ali-and-the-park-comic.pdf')
  assert.equal(filenameFromDisposition("attachment; filename*=UTF-8''my%20story.pdf"), 'my story.pdf')
  assert.equal(filenameFromDisposition('attachment; filename="../../evil.pdf"'), '.._.._evil.pdf')
  assert.equal(filenameFromDisposition(null), null)
  assert.equal(filenameFromDisposition('attachment'), null)
})

test('status helpers', () => {
  assert.equal(isInProgress('queued'), true)
  assert.equal(isInProgress('generating'), true)
  assert.equal(isInProgress('completed'), false)
  assert.equal(isInProgress('failed'), false)
  assert.equal(statusChipClass('completed'), 'chip chip-ok')
  assert.equal(statusChipClass('failed'), 'chip chip-fail')
  assert.equal(statusChipClass('draft'), 'chip chip-status')
})

test('the remembered step survives and never throws', () => {
  const mem = new Map()
  const store = { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => void mem.set(k, v) }
  assert.equal(loadStep('s1', store), null)
  saveStep('s1', 'remember', store)
  assert.equal(loadStep('s1', store), 'remember')
  assert.equal(loadStep('s2', store), null) // per story
  mem.set('storyspark:step:s3', 'junk')
  assert.equal(loadStep('s3', store), null)
  assert.equal(loadStep('s1', null), null)
  assert.doesNotThrow(() => saveStep('s1', 'watch', { setItem() { throw new Error('quota') } }))
  assert.doesNotThrow(() => saveStep('s1', 'watch', null))
  assert.equal(loadStep('s1', { getItem() { throw new Error('blocked') } }), null)
})

test('scene replay uses the saved illustration referenced by a practice cue', () => {
  const opening = { index: 1, url: '/scene/1' }
  const lesson = { index: 3, url: '/scene/3' }
  const practice = { kind: 'branch', mode: 'practice', scene_number: 3, hint: 'Look at the soil.' }
  const transfer = { ...practice, mode: 'transfer', scene_number: 1, hint: 'Imagine another garden.' }
  assert.deepEqual(selectSceneReplay([opening, lesson], [transfer, practice]), { image: lesson, cue: practice.hint })
})

test('scene replay handles older stories and unavailable practice illustrations', () => {
  const opening = { index: 1, url: '/scene/1' }
  const later = { index: 3, url: '/scene/3' }
  const unmatched = { kind: 'branch', mode: 'practice', scene_number: 2, hint: 'Look up.' }
  const replay = selectSceneReplay([later, opening], [unmatched])
  assert.equal(replay.image, opening)
  assert.notEqual(replay.cue, unmatched.hint)
  assert.equal(selectSceneReplay([], [unmatched]), null)
})

test('solo transfer uses direct address across the question, hints and options', () => {
  const names = ['Sam Lee']
  assert.equal(scenarioParagraph('[learners] found stickers. They wanted to keep them all. Their friend looked sad.', names),
    'Sam, you found stickers. You wanted to keep them all. Your friend looked sad.')
  assert.equal(scenarioText('What should they do if they find more marbles?', names), 'What should you do if you find more marbles?')
  assert.equal(scenarioText('Keep all the stickers for themselves.', names), 'Keep all the stickers for yourself.')
  assert.equal(scenarioText('[learners] saw a friend crying because they lost their toy. They remembered Milo.', names),
    'You saw a friend crying because they lost their toy. You remembered Milo.')
  assert.equal(scenarioText('What should they do?', ['Sam','Mia']), 'What should they do?')
  assert.equal(scenarioText('[learner] has a choice. They can ask their teacher.', names), 'You have a choice. You can ask your teacher.')
})
