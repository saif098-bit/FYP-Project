const assert = require('node:assert/strict')
const { chromium } = require('playwright-core')
const base = process.env.LERNOVA_TEST_URL || 'http://127.0.0.1:4197'

async function test(browser, width) {
  const context = await browser.newContext({viewport:{width,height:880}})
  let account = 'reader', failures = 0, calls = 0, login
  const errors = []
  context.on('page', p => p.on('pageerror', e => errors.push(e.message)))
  await context.route('**/api/**', route => {
    const path = new URL(route.request().url()).pathname
    const user = {id:account, role:'user', name:'Reader', email:'reader@example.invalid'}
    if (path.endsWith('/auth/me')) {
      calls++
      if (failures-- > 0) return route.fulfill({status:503,json:{}})
      return route.fulfill({status:account ? 200 : 401,json:user})
    }
    if (path.endsWith('/auth/login')) {
      login = route.request().postDataJSON()
      account = 'reader'
      return route.fulfill({json:{...user,id:account}})
    }
    if (path.endsWith('/auth/logout')) account = null
    return route.fulfill({json:path.endsWith('/learner-progress/details') ? {results:[],checkpoints:[],recent_stories:[]} : {items:[],total:0}})
  })
  const page = await context.newPage()
  page.setDefaultTimeout(9000)
  const at = async path => {
    await page.waitForURL(base + path)
    await page.locator('.shell, input[type=email]').first().waitFor()
  }
  failures = 1
  await page.goto(base+'/progress')
  await at('/progress')
  assert.equal(calls,2)
  const reopened = await context.newPage()
  await reopened.goto(base)
  await reopened.waitForURL(base+'/progress',{timeout:6000})
  await reopened.close()
  await page.goto(base+'/login')
  await at('/progress')
  failures = 3
  await page.reload()
  await page.getByRole('button',{name:'Try again'}).click()
  await at('/progress')
  await page.evaluate(() => window.dispatchEvent(new Event('online')))
  await page.waitForLoadState('networkidle')
  await at('/progress')
  await page.goto(base+'/stories/new')
  const title = page.getByPlaceholder('Give your story a name')
  await title.fill('My unfinished title')
  const prior = calls
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await page.waitForLoadState('networkidle')
  assert(calls > prior)
  assert.equal(await title.inputValue(),'My unfinished title')
  account = 'other'
  await page.goto(base)
  await at('/dashboard')
  await page.evaluate(() => localStorage.setItem('lernova:last-page:other','//example.invalid'))
  await page.goto(base)
  await at('/dashboard')
  account = null
  await page.reload()
  await at('/login')
  assert(await page.getByRole('checkbox').isChecked())
  await page.locator('input[type=email]').fill('reader@example.org')
  await page.locator('input[type=password]').fill('example-only')
  await page.locator('button[type=submit]').click()
  await at('/dashboard')
  assert.equal(login.remember_me,true)
  await page.goto(base+'/progress')
  await at('/progress')
  await page.getByRole('button',{name:/Sign out/i}).first().click()
  await at('/login')
  assert.equal(await page.evaluate(()=>localStorage.getItem('lernova:last-page:reader')),null)
  await page.goto(base+'/admin/sign-in')
  await at('/admin/sign-in')
  assert.equal(await page.getByRole('checkbox').count(),0)
  assert.deepEqual(errors,[])
  await context.close()
  console.log('Session checks passed at',width)
}

async function run() {
  const browser = await chromium.launch({channel:'chrome',headless:true})
  try { for (const width of [390,1440]) await test(browser,width) }
  finally { await browser.close() }
}
run().catch(e=>{console.error(e);process.exitCode=1})
