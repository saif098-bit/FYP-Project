const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const base = process.env.LERNOVA_TEST_URL || 'http://127.0.0.1:4197'

async function run() {
  const browser = await chromium.launch({channel:'chrome', headless:true})
  try {
    const page = await browser.newPage()
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const story = {story_id:'bridge', title:'The Paper Bridge'}
    const newStory = {story_id:'train', title:'The Midnight Train'}
    const row = { ...story, learner:'Mia', prompt:'What should [learners] do?', outcome:'independent',
      recorded_at:'2026-12-29T12:00:00Z' }
    const check = { ...story, generation_id:'version-1', index:0, learner:'Mia', prompt:row.prompt,
      phase:'pre', correct:false, recorded_at:'2026-12-28T12:00:00Z' }
    let data = {results:[{...row, learner:' mia ', outcome:'skipped', recorded_at:'2026-12-01T12:00:00Z'},
      row, {...row, learner:'Sam', outcome:'with practice'}],
      checkpoints:[check, {...check, phase:'delayed', correct:true, recorded_at:'2026-12-30T12:00:00Z'},
        {...check, learner:'Taylor with a long hyphenated last-name', ...newStory},
        {...check, learner:'Noah', phase:'delayed', correct:true, generation_id:'version-2'},
        {...check, learner:'Noah'}],
      recent_stories:[newStory, {...newStory, story_id:'kite', title:'The Golden Kite'}, story]}
    let failOnce = false
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname
      if(path.endsWith('/auth/me')) return route.fulfill({json:{id:'fixture',name:'Reader',email:'reader@example.invalid',role:'user'}})
      if(path.endsWith('/learner-progress/details')) {
        if (failOnce) {
          failOnce = false
          return route.fulfill({status:503,json:{}})
        }
        return route.fulfill({json:data})
      }
      return route.fulfill({json:{items:[],count:0}})
    })
    for (const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:900})
      await page.goto(base+'/progress')
      await page.getByText('Awaiting first learner activity').waitFor()
      await page.getByRole('button',{name:/^Mia/}).click()
      assert.equal(await page.locator('.progress-charts strong').textContent(),'1')
      await page.locator('.lp-record summary').click()
      assert.equal(await page.locator('.lp-answers li').count(),1)
      assert.deepEqual(await page.locator('.lp-check dd').allTextContents(),['Incorrect','Correct'])
      assert.equal(await page.getByText('What should [learners] do?', {exact:true}).count(),0)
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1))
      if (process.env.LERNOVA_SCREENSHOT_DIR) {
        await page.evaluate(() => document.fonts.ready)
        await page.screenshot({path:process.env.LERNOVA_SCREENSHOT_DIR+'/progress22-'+width+'.png',fullPage:true,animations:'disabled'})
      }
      await page.getByRole('button',{name:/^Taylor/}).click()
      assert.equal(await page.locator('.progress-charts').count(),0)
      await page.getByText('The Midnight Train',{exact:true}).waitFor()
      await page.getByRole('button',{name:/^Noah/}).click()
      await page.locator('.lp-record summary').click()
      assert.equal(await page.locator('.lp-check dd').count(),0)
      await page.getByText(/matching prediction is needed/).waitFor()
    }
    data = {results:[],checkpoints:[],recent_stories:[]}
    failOnce = true
    await page.reload()
    await page.getByRole('alert').getByRole('button',{name:'Try again'}).click()
    await page.getByText(/Completed stories will appear here/).waitFor()
    assert.deepEqual(errors,[])
    console.log('Progress passed at 320, 390, 768 and 1440px: profiles, prompts, comparisons, errors and retry.')
  } finally { await browser.close() }
}
run().catch(error=>{console.error(error);process.exitCode=1})
