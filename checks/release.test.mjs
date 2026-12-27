import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {release,setupOnly} from '../deploy/release.mjs'

function fixture() {
  const deployment = id => ({id,projectId:'p',target:'production',readyState:'READY',meta:{lernovaCommit:'tested'}})
  let live='dpl_old'
  const writes=[]
  return {sha:'tested',project:'p',writes,head:async()=> 'tested',
    current:async()=>deployment(live),stage:async()=>deployment('dpl_new'),
    sleep:async()=>{},healthy:async()=>true,promote:async id=>{writes.push(id);live=id}}
}

test('production requires successful checks on a main push',()=>{
  const yaml=readFileSync('.github/workflows/lernova.yml','utf8')
  assert.match(yaml,/push:\s+branches: \['phase-\*', 'main'\]/)
  assert.match(yaml,/deploy:\s+needs: verify\s+if: success\(\) && github.event_name == 'push' && github.ref == 'refs\/heads\/main'/)
  assert(!yaml.split('  deploy:')[0].includes('secrets.'))
  assert(!yaml.includes('continue-on-error'))
})
test('first setup cannot exempt future code changes',()=>{
  const base='d5e5d0f7bf52c6f9cedff28211d4067280b15e55'
  assert(setupOnly(base,['deploy/release.mjs']))
  assert(!setupOnly(base,['frontend/index.html']))
  assert(!setupOnly('other',['deploy/release.mjs']))
})
test('setup validates without switching production',async()=>{
  const io=fixture()
  await release({...io,setup:true})
  assert.deepEqual(io.writes,[])
})
test('passing build promotes once',async()=>{
  const io=fixture()
  assert.match(await release(io),/verified/)
  assert.deepEqual(io.writes,['dpl_new'])
})
test('stale main before and after build cannot promote',async()=>{
  for(const staleAt of [1,2]){
    const io=fixture()
    let calls=0
    io.head=async()=> ++calls === staleAt ? 'newer' : 'tested'
    assert.match(await release(io),/Superseded/)
    assert.deepEqual(io.writes,[])
  }
})
test('build failure or invalid deployment cannot promote',async()=>{
  for(const patch of [null,{target:'preview'},{projectId:'wrong'},{readyState:'ERROR'},{meta:{}}]){
    const io=fixture()
    io.stage=async()=>{if(!patch)throw Error('failed');return {...await io.current(),id:'dpl_new',...patch}}
    await assert.rejects(release(io))
    assert.deepEqual(io.writes,[])
  }
})
test('unhealthy release restores the prior deployment and fails CI',async()=>{
  const io=fixture()
  io.healthy=async()=>io.writes.length===2
  await assert.rejects(release(io),/restored and verified/)
  assert.deepEqual(io.writes,['dpl_new','dpl_old'])
})
test('unconfirmed rollback fails loudly',async()=>{
  const io=fixture()
  io.healthy=async()=>false
  await assert.rejects(release(io),/Rollback unconfirmed/)
})
test('external promotion is left alone',async()=>{
  const io=fixture()
  const current=io.current
  io.current=async()=>io.writes.length ? {id:'dpl_external'} : current()
  await assert.rejects(release(io),/External/)
  assert.deepEqual(io.writes,['dpl_new'])
})
