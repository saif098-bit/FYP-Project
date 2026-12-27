const assert = require('node:assert/strict')
const {chromium} = require('playwright-core')
const base = 'http://127.0.0.1:4197'
async function run() {
  const browser = await chromium.launch({channel:'chrome',headless:true})
  try {
    const page = await browser.newPage()
    const errors = []
    let authenticated = false
    page.on('pageerror',error=>errors.push(error.message))
    await page.route('**/api/**',async route=>{
      const url = new URL(route.request().url())
      if(url.pathname.endsWith('/auth/me')) return authenticated
        ? route.fulfill({json:{id:'brand-fixture',name:'Test Reader',email:'reader@example.invalid',role:'admin'}})
        : route.fulfill({status:401,json:{}})
      if(url.pathname.includes('/overview')) return route.fulfill({json:{metrics:{users:0,active_users:0,stories:0,videos:0,comics:0,generations:0,failed:0},trend:[],statuses:{},registrations:[],recent_jobs:[]}})
      if(url.pathname.includes('/notifications')) return route.fulfill({json:{items:[],count:0}})
      if(url.pathname.includes('/storage/usage')) return route.fulfill({json:{used:0,local:0,limit:1e10,free:1e10}})
      return route.fulfill({json:{items:[],total:0,completed:0,failed:0}})
    })
    for(const width of [320,390,768,1440]) {
      await page.setViewportSize({width,height:950})
      for(const route of ['/', '/login', '/register', '/admin/sign-in', '/dashboard', '/admin']) {
        authenticated = route==='/dashboard'||route==='/admin'
        await page.goto(base+route)
        if(route==='/admin') {
          await page.getByRole('heading',{name:'Overview',exact:true}).waitFor()
          const menu=page.getByRole('button',{name:'Open administration menu'})
          if(width<=810) {
            await menu.waitFor()
            await menu.click()
            await page.locator('.adm-sidebar.is-open').waitFor()
          }
        }
        const logos = page.locator('.lernova:visible img')
        await logos.first().waitFor()
        for(const logo of await logos.all()) {
          await logo.evaluate(image=>image.decode())
          const bounds = await logo.boundingBox()
          assert(bounds && bounds.width>90 && bounds.height>20)
          assert(Math.abs(bounds.width/bounds.height-1100/275)<0.03)
          const expected=route==='/admin'?'lernova-wordmark-reversed-v4.svg':'lernova-wordmark-v4.svg'
          assert((await logo.getAttribute('src')).endsWith(expected))
        }
        if(route==='/' && width<=1150) {
          const logo=await page.locator('.atlas-nav .lernova').boundingBox()
          const menu=await page.getByRole('button',{name:'Menu',exact:true}).boundingBox()
          assert(logo && menu && logo.x+logo.width<=menu.x,'Logo overlaps the mobile menu')
        }
        assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),route+' overflows at '+width)
        if(process.env.LERNOVA_SCREENSHOT_DIR && ['/', '/login', '/admin'].includes(route)) {
          await page.evaluate(()=>document.fonts.ready)
          await page.waitForFunction(()=>{
            const card=document.querySelector('.auth-card')
            return !card || Number(getComputedStyle(card).opacity)>0.99
          })
          const name=route==='/'?'landing':route.slice(1)
          await page.screenshot({path:process.env.LERNOVA_SCREENSHOT_DIR+'/brand-'+name+'-'+width+'.png',fullPage:true})
        }
      }
    }
    assert.deepEqual(errors,[])
    console.log('Phase 13 logo proportions, light/dark variants and page layouts passed at four widths.')
  } finally {await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
