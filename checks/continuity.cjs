const assert = require('node:assert/strict')
const workflow = require('../n8n/veloura-v16.3.template.json')
const AsyncFunction = Object.getPrototypeOf(async function(){}).constructor
async function check({characters, scenes, inputs}) {
  const data = {
    Validation: {}, Validation1: {character_bible:characters}, Validation2:{scenes}
  }
  const masters = characters.map(c => ({json:c,binary:{data:{data:Buffer.from(c.character_id).toString('base64')}}}))
  const $ = name => ({first:()=>({json:{data:data[name]}}),all:()=>masters})
  const sharp = bytes => ({resize(){return this},jpeg(){return this},async toBuffer(){return bytes}})
  const run = (name,items) => new AsyncFunction('$','$input','require',workflow.nodes.find(n=>n.name===name).parameters.jsCode)
    .call({helpers:{getBinaryDataBuffer:async()=>Buffer.from('scene')}},$,{all:()=>items},()=>sharp)
  const originals = await run('Prepare Scene Reference Images',inputs.map(json=>({json})))
  assert.equal(originals.length,inputs.length)
  for (const {json,binary} of originals) {
    const ids=json.characters
    assert(json.scene_prompt.length<=875)
    for (const [i,id] of ids.entries()) {
      const c=characters.find(c=>c.character_id===id)
      assert(json.scene_prompt.includes('Image '+i+': '+c.name))
      if(c.species_kind==='human' && c.visual_traits.skin_tone) assert(json.scene_prompt.includes(c.visual_traits.skin_tone.split(' ')[0]))
    }
    for (const [attempt,kind] of [[1,'identity'],[1,'position'],[2,'color']]) {
      const audit={required_corrections:[{character_id:ids[0],kind,expected:'Keep the original outfit'}]}
      const [edit]=await run('Edit Reviewed Illustration',[{json:{...json,_visualAudit:audit,_regen_attempt:attempt},binary}])
      const offset=kind==='position' && ids.length<3 ? 1 : 0
      assert.equal(edit.json.reference_image_count,ids.length+offset)
      assert(edit.json.scene_prompt.length<=875 && edit.json.scene_prompt.includes('Keep the original outfit'))
      ids.forEach((id,i)=>assert.equal(Buffer.from(edit.binary['input_image_'+(i+offset)].data,'base64').toString(),id))
    }
  }
}
async function main(){
  const characters=['A','B','C'].map((name,i)=>({name,character_id:name,species_kind:i===1?'animal':'human',
    visual_traits:{hair:'short wavy hair',skin_tone:'warm brown',clothing:'teal jacket',body_shape:'small round',primary_color:'gold'}}))
  for(const ids of [['A'],['C','A'],['B','A','C']]){
    const scene={scene_id:'s',characters:ids,visual_checks:['Look at the kite.'],location:'park',story_action:'They follow the kite.'}
    await check({characters,scenes:[scene],inputs:[scene]})
  }
  for(const path of process.argv.slice(2))await check(JSON.parse(require('fs').readFileSync(path,'utf8')))
  console.log('PASS: references, order, identity traits, prompt budgets and both redraw passes')
}
main().catch(e=>{console.error(e);process.exitCode=1})
