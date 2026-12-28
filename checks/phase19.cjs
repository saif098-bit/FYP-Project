const assert = require('node:assert/strict')
const {nodes} = require('../n8n/veloura-v16.3.template.json')
const source = name => nodes.find(n=>n.name===name).parameters.jsCode
const quiz = source('Build Story Quiz')
const [similar, build] = new Function(quiz.slice(0,quiz.indexOf('const item = $input.first()')) + '\nreturn [similarOption,createQuiz]')()
const start = 'Sam sits under the oak tree with his green bag, while Noor sits in the '
const a = start+'sunny patch.', b = start+'hot sun.'
assert(similar(a,b))
assert(similar('Pass the book!', 'pass a book'))
for(const [x,y] of [['Sam helps Noor','Noor helps Sam'],['Give two apples','Give three apples'],
  ['Share the book','Do not share the book'],['Sit under the tree','Sit beside the tree']]) assert(!similar(x,y))
const scenes = [a,b,'Sam moves his bag.', 'Noor joins Sam.'].map((story_action,i)=>({scene_number:i+1,story_action}))
for(let i=0;i<12;i++){
  const q=build({},scenes,i).activities[0]
  assert.equal(q.options.length,3)
  assert.equal(q.options[q.answer_index],a)
  assert(!q.options.includes(b))
  assert(q.consequences[q.answer_index].startsWith('That matches'))
}
const decision_point={has_decision:true,question:'What helps?',choices:[b,a,'Walk away'].map((text,i)=>({
  text,is_correct:i===1,consequence:i===1?'Helpful':'Try again'}))}
const question=build({},[{...scenes[0],decision_point},...scenes.slice(1)],'demo').activities[0]
assert.deepEqual(new Set(question.options),new Set([a,'Walk away']))
assert.equal(question.consequences[question.answer_index],'Helpful')

const AsyncFunction=Object.getPrototypeOf(async function(){}).constructor
async function check(name,look,expected){
  const cast=['Sam','Noor'].map((name,i)=>({name,character_id:name,species_kind:'human',
    visual_traits:{skin_tone:i?'warm light-brown':'warm medium-brown',face_features:i?'oval face':'round face',hair:'black hair',clothing:'green shirt'}}))
  const scenes=[0,1].map(i=>({scene_id:'s'+i,story_action:'Sam carries the '+name,location:'garden',
    characters:i?['Noor','Sam']:['Sam','Noor'],visual_checks:['Keep the strap visible.']}))
  const landmark='stone wall with a blue gate'
  const plan={Validation:{recurring_objects:[{name,look}],location_designs:[{name:'garden',look:landmark}]},Validation1:{character_bible:cast},Validation2:{scenes}}
  const $=key=>({first:()=>({json:{data:plan[key]}}),all:()=>cast.map(json=>({json,binary:{data:{data:'YWJj'}}}))})
  const run=(name,items)=>new AsyncFunction('$','$input','require',source(name))($,{all:()=>items},()=>()=>({
    resize(){return this},jpeg(){return this},toBuffer(){return Buffer.from('abc')}}))
  const items=await run('Prepare Scene Reference Images',scenes.map(json=>({json})))
  assert.equal(items[0].json.prop_designs,items[1].json.prop_designs)
  for(const item of items){
    const j=item.json
    assert.equal(j.prop_designs,name+': '+expected)
    for(const [index,id] of j.characters.entries()){
      const c=cast.find(c=>c.name===id)
      assert(j.scene_prompt.includes('Image '+index+': '+id+', human, skin tone '+c.visual_traits.skin_tone+', '+c.visual_traits.face_features))
    }
    j._regen_attempt=2
    j._visualAudit={required_corrections:[{kind:'identity',character_id:'Sam',expected:'Restore the round face'}]}
    const [edit]=await run('Edit Reviewed Illustration',[item])
    for(const prompt of [j.scene_prompt,edit.json.scene_prompt]){
      assert(prompt.length<=875 && prompt.includes(expected))
      assert(prompt.includes(landmark))
      assert(prompt.includes('warm medium-brown') && prompt.includes('warm light-brown'))
    }
  }
}
Promise.all([check('green bag','blue strap','rectangular body, rounded corners, blue strap'),
  check('red bag','round with a buckle','round with a buckle'),check('kite','yellow diamond','yellow diamond')])
  .then(()=>console.log('Phase 19 reference identities, prop continuity and distinct quiz answers passed.'))
  .catch(e=>{console.error(e);process.exitCode=1})
