const assert = require('node:assert/strict')
const {chromium} = require('playwright-core')
const base = process.env.LERNOVA_TEST_URL || 'http://127.0.0.1:4197'

async function run() {
  const browser = await chromium.launch({channel:'chrome',headless:true})
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(8000)
    const errors = []
    page.on('pageerror',e => errors.push(e.message))
    const results = ['independent','with practice','reviewed','skipped','independent','independent','with practice'].map((outcome,i) => ({
      learner:i%2 ? 'Sam' : 'Mia', story_id:'fixture', title:'The Paper Bridge', prompt:'Challenge '+i,
      outcome, recorded_at:new Date(2026,11,27-Math.floor(i/2),12).toISOString(),
    }))
    results.push({...results[0],outcome:'skipped',recorded_at:'2026-12-01T00:00:00Z'})
    await page.route('**/api/**',route=>{
      const path = new URL(route.request().url()).pathname
      if(path.endsWith('/auth/me')) return route.fulfill({json:{id:'fixture',name:'Reader',email:'reader@example.invalid',role:'user'}})
      return route.fulfill({json:path.endsWith('/learner-progress') ? results : {items:[],count:0}})
    })
    for(const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:930})
      await page.goto(base+'/progress')
      const chart = page.locator('.progress-charts')
      await chart.waitFor()
      await page.evaluate(()=>document.fonts.ready)
      assert.deepEqual(await chart.locator('dd').allTextContents(),['3','2','1','1'])
      assert.deepEqual(await chart.locator('li b').allTextContents(),['0','0','0','1','2','2','2'])
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Overflow at '+width)
      if(process.env.LERNOVA_SCREENSHOT_DIR) await page.screenshot({path:process.env.LERNOVA_SCREENSHOT_DIR+'/progress-'+width+'.png',fullPage:true,animations:"disabled"})
      await page.locator('.shelf-tools select').first().selectOption('Mia')
      assert.equal(await chart.locator('strong').textContent(),'4')
      await page.locator('.shelf-tools select').last().selectOption('revisit')
      assert.equal(await chart.locator('strong').textContent(),'1')
      assert.equal(await page.locator('.story-grid .story-card').count(),1)
    }
    results.length=0
    await page.reload()
    await page.getByText(/Open a completed story/).waitFor()
    assert.equal(await page.locator('.progress-charts').count(),0)
    assert.deepEqual(errors,[])
    console.log('Progress checks passed at 320, 390, 768 and 1440px, including filters, duplicates and empty data.')
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
