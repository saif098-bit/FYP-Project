const assert = require('node:assert/strict');
const workflow = require('../n8n/veloura-v16.3.template.json');
const run = name => new Function('$','$input','$runIndex',workflow.nodes.find(n=>n.name===name).parameters.jsCode);
const cast = {character_id:'guide',name:'Ari',species_kind:'human',visual_traits:{clothing:'green coat and brown shoes'}};
const scene = {scene_id:'dock',characters:['guide'],visual_checks:['Ari holds one shell on the pier.'],visual_description:'Ari holds one shell.',location:'Pier',story_action:'Ari lifts a shell.'};
const scenes=[scene,{...scene,scene_id:'shore'}];
const state=scenes.map(s=>({...s,_attempt:1,_reviewChecks:0,_status:'pending'}));
const prepared=state.map(s=>({json:{scene_id:s.scene_id,required_redraw_checks:[1],state},binary:{scene0:{data:'a'},scene1:{data:'b'}}}));
const data={Validation:{},Validation1:{character_bible:[cast]},Validation2:{scenes}};
const $=n=>({first:()=>({json:{data:data[n]}}),all:()=>n==='Prepare Visual Review'?prepared:scenes.map(s=>({json:s,binary:{input_image_0:{data:'example'}}}))});
const audit={preserve:['Ari stands on the pier'],cast:{guide:{count:1,color:'mismatch',identity:'match'}},hybrid:false,text:true,extra:0,issue:'Incorrect coat and text',decision_visible:false,
 verified_evidence_indices:[1],repair_results:[],repairs:[
 {kind:'identity',source:'cast',subject:'Ari',aspect:'coat',character_id:'guide',observed:'red coat',expected:'Ari wears a green coat'},
 {kind:'action',source:'scene',source_excerpt:'two shells',subject:'Ari',observed:'one shell',expected:'Add a second shell'},
 {kind:'text',source:'frame',subject:'title',observed:'a label',expected:'Correct the spelling'}]};
const response=v=>({json:{choices:[{finish_reason:'stop',message:{content:JSON.stringify(v)}}]}});
const unavailable={json:{statusCode:403}};
const check=run('Check Pictures');
const batch=check($,{all:()=>[response(audit),unavailable]},0);
assert(batch.every(i=>i.json._any_retry));
assert.equal(batch[1].json._status,'review_unavailable');
const quality=batch[0].json._review;
assert.equal(quality.unsupported_repairs.length,1);
assert.match(quality.full_image_prompt,/green coat/);
assert.match(quality.full_image_prompt,/Remove lettering/);
assert.doesNotMatch(quality.full_image_prompt,/second shell|Correct the spelling/);
const edits=run('Prepare Regeneration')($,{all:()=>batch},0);
assert.equal(edits.length,1);
assert.equal(edits[0].binary.review_source.data,'a');
const onlyUnsupported={...audit,text:false,repairs:[audit.repairs[1]]};
assert.equal(check($,{all:()=>[response(onlyUnsupported),unavailable]},0)[0].json._status,'pending');
const missing=check($,{all:()=>[unavailable,unavailable]},0);
assert(missing.every(x=>!x.json._any_retry && x.json._status!=='ok'));
console.log('PASS: mixed availability, unsupported evidence, clothing, unwanted labels, source binding, no false passes.');
