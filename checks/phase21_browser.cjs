const { chromium } = require('playwright-core')
const assert = require('node:assert/strict')
const base = 'http://127.0.0.1:4197'
const fallback = '/api/stories/sample/media/scene_image?index=1'
const preview = 'https://preview.example.invalid/cover'
const story = { id:'sample', title:'The Paper Bridge', topic:'Why do bridges stay up?',
  age_group_label:'Ages 7–11', learning_objectives:['Compare shapes'], status:'completed',
  updated_at:'2026-12-12', cover_url:fallback, cover_preview_url:preview }

async function run() {
  const browser = await chromium.launch({ channel:'chrome', headless:true })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(10000)
    let fail = false, redirects = 0, releaseHistory
    const blocked = new Promise(resolve => { releaseHistory = resolve })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.route('**/*', async route => {
      const url = new URL(route.request().url())
      const path = url.pathname
      if (url.href === preview && fail) return route.fulfill({status:403,body:'Expired'})
      if (url.href === preview || url.href === base+fallback) {
        if (url.href === base+fallback) redirects++
        return route.fulfill({path:'frontend/src/assets/garden.webp',contentType:'image/webp'})
      }
      if (path==='/demo.webm') return route.fulfill({path:'frontend/src/assets/sample.webm',contentType:'video/webm'})
      if (url.origin !== base) return route.abort()
      if (!path.startsWith('/api/')) return route.continue()
      if (path.endsWith('/auth/me')) return route.fulfill({json:{id:'reader',role:'user',name:'Reader',email:'reader@example.invalid'}})
      if (path.endsWith('/history')) {
        await blocked
        return route.fulfill({json:{items:[{story,cover_url:fallback,cover_preview_url:preview}],total:1}})
      }
      if (path.endsWith('/experience')) return route.fulfill({json:{story,curious_image_url:fallback,cover_preview_url:preview,
        assets:{scene_images:[],comic_pages:[],intro_pages:[],video:{url:'/demo.webm'}},warnings:[],content:{}}})
      if (path.endsWith('/stories')) return route.fulfill({json:{items:[story],total:1}})
      return route.fulfill({json:[]})
    })
    for (const width of [1440,390]) {
      await page.setViewportSize({width,height:860})
      for (fail of [false,true]) {
        await page.goto('about:blank')
        for (const [path,selector] of [['/dashboard','.recent-cover'],['/stories','.recent-cover'],['/history','.history-thumb img'],['/stories/sample/learn?step=curious','.exp-image'],['/stories/sample/learn?step=watch','video']]) {
          await page.goto(base+path,{waitUntil:'domcontentloaded'})
          const expected = fail ? base+fallback : preview
          await page.waitForFunction(([selector,expected])=>{
            const el=document.querySelector(selector)
            return el && (selector==='video' ? el.poster===expected : el.src===expected && el.naturalWidth>0)
          },[selector,expected])
          if (path==='/dashboard') releaseHistory()
          if (path==='/stories') assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1))
        }
        if (!fail && width===1440) assert.equal(redirects,0)
      }
      console.log('Direct and expired cover links passed at',width)
    }
    assert(redirects>0)
    assert.deepEqual(errors,[])
  } finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
