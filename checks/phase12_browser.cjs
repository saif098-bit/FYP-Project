const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')

const base = 'http://127.0.0.1:4197'
const learner = { id: 'fixture-user', name: 'Test Reader', role: 'user', email: 'reader@example.org' }
const story = { id: 'fixture', title: 'The Paper Bridge', topic: 'Strength and shape', age_group_label: 'Ages 7–11',
  status: 'completed', learning_objectives: ['Compare paper shapes'] }
const choice = (prompt, options) => ({ kind: 'choice', prompt, options, answer_index: 0, feedback: 'That matches the story.' })
const everyday = (place, action) => ({
  kind: 'branch', mode: 'transfer',
  setup: `[learners] sat at the ${place}. [learners] found two books. [learners] tried a flat page, but it sagged between them. A small toy needed to cross. Someone offered another sheet.`,
  prompt: `How could [learners] help the toy at the ${place}?`,
  options: [action, 'Use a flat page again', 'Pull the books farther apart'],
  answer_index: 0, hint: 'Think about what the folds did in the video.',
  consequences: ['Folding made the paper firmer.', 'The page still sags.', 'The gap gets harder to cross.'],
  feedback: 'Folding made the paper firmer.',
})
const activities = [
  everyday('classroom table', 'Fold the paper into ridges'),
  choice('What shape did Nia try first?', ['A flat page', 'A rolled tube']),
  choice('What did the folded bridge hold?', ['A counter', 'A heavy chair']),
  everyday('kitchen table', 'Make a folded bridge'),
  everyday('library table', 'Try a page with folds'),
]
const assets = { cover: null, scene_images: [], intro_pages: [], comic_pages: [], video: null, pdf_url: null }

async function run() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true })
  try {
    const page = await browser.newPage()
    const errors = []
    const answers = []
    let signedIn = false
    let failFirstSave = true
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/api/**', async route => {
      const path = new URL(route.request().url()).pathname
      if (path.endsWith('/auth/me')) return signedIn ? route.fulfill({ json: learner }) : route.fulfill({ status: 401, json: {} })
      if (path.endsWith('/experience')) {
        const quiz = path.includes('/legacy/') ? [{ kind: 'reflect', prompt: 'What did you learn?', feedback: 'Folds make paper stronger.' }] : activities
        return route.fulfill({ json: { story: { ...story, id: path.split('/')[3] }, assets, warnings: [], content: { quiz: { version: 1, activities: quiz } } } })
      }
      if (path.endsWith('/activity-results')) {
        const body = route.request().postDataJSON()
        answers.push(body)
        if (body.index === 0 && body.learner === 'Sam Lee' && failFirstSave) {
          failFirstSave = false
          return route.fulfill({ status: 503, json: {} })
        }
        return route.fulfill({ json: { saved: true } })
      }
      return route.fulfill({ json: { items: [], total: 0 } })
    })
    for (const width of [320, 390, 768, 1024, 1280, 1440]) {
      await page.setViewportSize({ width, height: 850 })
      await page.goto(base)
      await page.locator('.book-cover img').evaluate(img => img.decode())
      await page.evaluate(() => document.fonts.ready)
      assert((await page.locator('.atlas-nav .lernova img').getAttribute('src')).endsWith('/lernova-wordmark-v4.svg'))
      const headingFont = await page.locator('.book-copy h1').evaluate(element => getComputedStyle(element).fontFamily)
      assert(headingFont.includes('Nunito'))
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
      assert(await page.getByRole('heading', { name: 'Every lesson has a story.' }).isVisible())
      assert.equal(await page.getByRole('link', { name: 'Create a story' }).getAttribute('href'), '/register')
      assert.equal(await page.getByRole('link', { name: 'Sign in' }).getAttribute('href'), '/login')
      const menu = page.getByRole('button', { name: 'Menu' })
      if (await menu.isVisible()) {
        await menu.click()
        await page.getByRole('navigation', { name: 'Site' }).getByRole('link', { name: 'Features' }).click()
        assert.equal(await menu.getAttribute('aria-expanded'), 'false')
        assert.equal(new URL(page.url()).hash, '#features')
      }
      if (process.env.LERNOVA_SCREENSHOT_DIR) {
        await page.goto(base)
        await page.locator('.book-cover img').evaluate(img => img.decode())
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({ path: `${process.env.LERNOVA_SCREENSHOT_DIR}/landing-${width}.png` })
      }
    }
    console.log('Landing layout and links passed at six viewport widths.')
    signedIn = true
    await page.setViewportSize({ width: 390, height: 850 })
    await page.goto(base + '/stories/fixture/learn?step=watch')
    await page.getByRole('button', { name: 'Try the activities', exact: true }).click()
    await page.getByRole('textbox', { name: /^Name or nickname$/ }).waitFor()
    // A signed-in reader reopening the site should land back on this story and activity.
    await page.goto(base)
    await page.waitForURL(base + '/stories/fixture/learn?step=quiz')
    await page.getByRole('textbox', { name: /^Name or nickname$/ }).waitFor()
    await page.getByRole('radio', { name: '2 learners' }).check()
    assert.equal(await page.getByRole('textbox', { name: /Learner \d name/ }).count(), 2)
    await page.getByRole('radio', { name: '3 learners' }).check()
    for (const [i, name] of ['Mia Rose', 'Sam Lee', 'Noor Fatima'].entries()) {
      await page.getByRole('textbox', { name: `Learner ${i + 1} name or nickname` }).fill(name)
    }
    await page.getByRole('button', { name: 'Start activities' }).click()
    for (const [question, option] of [['What shape did Nia try first?', 'A flat page'], ['What did the folded bridge hold?', 'A counter']]) {
      await page.locator('section[aria-labelledby=exp-title]').getByText(question, { exact: true }).waitFor()
      await page.getByRole('button', { name: option, exact: true }).click()
      await page.getByRole('button', { name: 'Continue', exact: true }).click()
    }
    await page.getByText('How could Mia, Sam, and Noor help the toy at the classroom table?').waitFor()
    assert.equal(await page.locator('.activity-scenario p').count(), 1)
    const paragraph = await page.locator('.activity-scenario p').innerText()
    assert.equal(paragraph, 'Mia, Sam, and Noor sat at the classroom table. They found two books. They tried a flat page, but it sagged between them. A small toy needed to cross. Someone offered another sheet.')
    assert(!paragraph.includes('Mia Rose'))
    await page.getByRole('button', { name: 'Use a flat page again', exact: true }).click()
    await page.getByText('Use the clue if you need help deciding.').waitFor()
    await page.getByRole('button', { name: 'Look again and try' }).click()
    await page.getByText('Think about what the folds did in the video.', { exact: false }).waitFor()
    await page.getByRole('button', { name: 'Fold the paper into ridges' }).click()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    await page.getByRole('alert').filter({ hasText: 'Your result could not be saved' }).waitFor()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
    for (const action of ['Make a folded bridge', 'Try a page with folds']) {
      await page.getByRole('button', { name: action, exact: true }).click()
      await page.getByRole('button', { name: 'Continue', exact: true }).click()
    }
    await page.getByRole('heading', { name: 'Mission complete' }).waitFor()
    assert.deepEqual([...new Set(answers.map(answer => answer.index))], [1, 2, 0, 3, 4])
    assert.equal(new Set(answers.map(answer => answer.attempt)).size, 3)
    assert.deepEqual([...new Set(answers.map(answer => answer.learner))], ['Mia Rose', 'Sam Lee', 'Noor Fatima'])
    assert.equal(answers.filter(answer => answer.index === 0).length, 6)
    for (const answer of answers.filter(answer => answer.index === 0)) {
      assert.equal(answer.prompt, activities[0].prompt)
      assert.deepEqual([answer.first, answer.last, answer.hint], [1, 0, true])
    }
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
    await page.getByRole('button', { name: 'Remember the story' }).click()
    await page.getByRole('heading', { name: 'Remember the Story' }).waitFor()
    await page.goto(base + '/stories/legacy/learn?step=quiz')
    await page.getByRole('textbox', { name: 'Name or nickname', exact: true }).fill('Rae')
    await page.getByRole('button', { name: 'Start activities' }).click()
    await page.getByRole('button', { name: 'Show the story’s lesson' }).click()
    await page.getByText('Folds make paper stronger.').waitFor()
    for (const names of [['Malik Saifullah'], ['Muhammad Noman Nazir Qureshi', 'Muhammad Ali Qureshi']]) {
      await page.goto(base + '/stories/fixture/learn?step=quiz')
      await page.getByRole('radio', { name: names.length === 1 ? '1 learner' : '2 learners', exact: true }).check()
      for (const [position, name] of names.entries()) {
        const label = names.length === 1 ? 'Name or nickname' : `Learner ${position + 1} name or nickname`
        await page.getByRole('textbox', { name: label, exact: true }).fill(name)
      }
      await page.getByRole('button', { name: 'Start activities' }).click()
      for (const option of ['A flat page', 'A counter']) {
        await page.getByRole('button', { name: option, exact: true }).click()
        await page.getByRole('button', { name: 'Continue', exact: true }).click()
      }
      const scenario = page.locator('.activity-scenario p')
      await scenario.waitFor()
      assert.equal(await scenario.count(), 1)
      const expected = names.length === 1 ? 'Malik, you sat' : 'Muhammad Noman and Muhammad Ali sat'
      assert((await scenario.innerText()).startsWith(expected))
      assert(!(await scenario.innerText()).includes('Qureshi'))
      for (const width of [390, 1440]) {
        await page.setViewportSize({ width, height: 950 })
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
        if (process.env.LERNOVA_SCREENSHOT_DIR) {
          await page.screenshot({ path: `${process.env.LERNOVA_SCREENSHOT_DIR}/scenario-${names.length}-learners-${width}.png`, fullPage: true })
        }
      }
    }
    assert.deepEqual(errors, [])
    console.log('Group setup, question order, scenario guidance, retry persistence, and legacy quiz passed.')
  } finally {
    await browser.close()
  }
}
run().catch(error => { console.error(error); process.exitCode = 1 })
