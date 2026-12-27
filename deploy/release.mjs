import {execFileSync} from 'node:child_process'
import {readFileSync} from 'node:fs'
import {setTimeout as pause} from 'node:timers/promises'
import {pathToFileURL} from 'node:url'

const host = 'lernova-cloud-library.vercel.app'
const repo = 'saif098-bit/FYP-Project'
const initialBase = 'd5e5d0f7bf52c6f9cedff28211d4067280b15e55'
const setupFiles = ['.github/workflows/lernova.yml','README.md','MILESTONES.md','deploy/release.mjs','checks/release.test.mjs']

export function setupOnly(before, files) {
  return before === initialBase && files.length > 0 && files.every(file => setupFiles.includes(file))
}

export async function release(io) {
  const {sha, project, setup} = io
  const ready = d => d.projectId === project && d.readyState === 'READY' && d.target === 'production' && /^dpl_[\w-]+$/.test(d.id)
  if (await io.head() !== sha) return 'Superseded before build'
  const old = await io.current()
  if (!ready(old)) throw Error('Unrecognized production deployment')
  const next = await io.stage()
  if (!ready(next) || next.meta?.lernovaCommit !== sha) throw Error('Build identity check failed')
  if (await io.head() !== sha) return 'Superseded before promotion'
  if ((await io.current()).id !== old.id) throw Error('Production changed independently')
  if (setup || old.id === next.id) {
    if (!await io.healthy()) throw Error('Existing site failed health checks')
    return 'Build verified, existing live version retained'
  }
  async function waitFor(id, allowed) {
    for (let attempt=0; attempt<12; attempt++) {
      await io.sleep()
      const active = await io.current().catch(() => null)
      if (!active) continue
      if (active.id !== id && active.id !== allowed) throw Error('External deployment detected')
      if (active.id === id && await io.healthy()) return true
    }
    return false
  }
  // A timeout may follow a successful API write. Check the alias before acting.
  await io.promote(next.id).catch(() => console.warn('Checking promotion outcome'))
  if (await waitFor(next.id,old.id)) return 'Promoted and verified'
  if ((await io.current()).id !== next.id) throw Error('Promotion unconfirmed, check Vercel')
  await io.promote(old.id)
  if (!await waitFor(old.id,next.id)) throw Error('Rollback unconfirmed, inspect production immediately')
  throw Error('Health checks failed. Previous deployment restored and verified')
}

async function main() {
  const env = process.env
  const {GITHUB_SHA:sha,VERCEL_PROJECT_ID:project,VERCEL_ORG_ID:org,VERCEL_TOKEN:token} = env
  if (env.GITHUB_EVENT_NAME !== 'push' || env.GITHUB_REF !== 'refs/heads/main' ||
      env.GITHUB_REPOSITORY !== repo || !project || !org || !token || !env.GH_TOKEN)
    throw Error('Missing credentials or invalid release context')
  const git = (...args) => execFileSync('git',args,{encoding:'utf8'}).trim()
  if (git('rev-parse','HEAD') !== sha) throw Error('Wrong checkout')
  const before = JSON.parse(readFileSync(env.GITHUB_EVENT_PATH)).before
  const setup = before === initialBase && setupOnly(before,git('diff','--name-only',before,sha).split('\n'))
  async function request(url, key, method='GET') {
    const r = await fetch(url,{method,headers:{Authorization:'Bearer '+key},redirect:'error',signal:AbortSignal.timeout(12000)})
    if (!r.ok) throw Error(new URL(url).hostname+' returned '+r.status)
    return method === 'GET' ? r.json() : undefined
  }
  const api = (path,method) => request('https://api.vercel.com/'+path+'?teamId='+encodeURIComponent(org),token,method)
  const config = await api('v9/projects/'+project)
  if (config.accountId !== org || config.name !== 'lernova-cloud-library' || config.link)
    throw Error('Unexpected Vercel project, owner or Git integration')
  const result = await release({
    sha,project,setup,
    head:async () => (await request('https://api.github.com/repos/'+repo+'/git/ref/heads/main',env.GH_TOKEN)).object.sha,
    current:() => api('v13/deployments/'+host),
    stage:async () => {
      const output = execFileSync(env.RUNNER_TEMP+'/cli/node_modules/.bin/vercel',
        ['deploy','--prod','--skip-domain','--yes','--meta','lernovaCommit='+sha,'--token',token],
        {cwd:env.RUNNER_TEMP+'/source',encoding:'utf8',stdio:['ignore','pipe','inherit'],
         env:{PATH:env.PATH,HOME:env.HOME,CI:'1',VERCEL_TELEMETRY_DISABLED:'1',VERCEL_ORG_ID:org,VERCEL_PROJECT_ID:project}})
      const url = new URL(output.trim())
      if (!/^lernova-cloud-library-[a-z0-9-]+\.vercel\.app$/.test(url.hostname)) throw Error('Unknown build URL')
      return api('v13/deployments/'+url.hostname)
    },
    promote:id => api('v10/projects/'+project+'/promote/'+id,'POST'),
    sleep:() => pause(4000),
    healthy:async () => {
      try {
        const [api,site] = await Promise.all(['/api/health','/stories/new'].map(path =>
          fetch('https://'+host+path,{redirect:'error',signal:AbortSignal.timeout(8000)})))
        return api.ok && (await api.json()).status === 'ok' && site.ok && (await site.text()).includes('id="root"')
      } catch { return false }
    },
  })
  console.log(result,sha)
}
if (import.meta.url === pathToFileURL(process.argv[1]).href)
  main().catch(e => { console.error(e.cmd ? 'Release command failed' : e.message); process.exitCode=1 })
