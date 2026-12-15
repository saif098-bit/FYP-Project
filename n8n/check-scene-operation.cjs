
const assert=require('node:assert/strict');
const validate=require('./custom/operations/Validation2');
const scene={scene_id:'scene_1',scene_number:1,title:'A { mark',location:'park',characters:['nora'],story_action:'Nora points at the { mark.',learning_objective:'sort',educational_concept:'sorting',visual_description:'Nora points to a bin.',dialogue_or_narration:'Look there.',decision_point:{has_decision:false}};
const $=(key)=>({first:()=>({json:{data:key==='Validation1'?{character_bible:[{character_id:'nora'}]}:{}}})});
const input=output=>({first:()=>({json:{output}})});
const ok=async()=>({statusCode:200,body:{choices:[{message:{content:'{"fixes":[],"warnings":[]}'}}]}});
(async()=>{
 const fenced='```json\n'+JSON.stringify({scenes:[scene]})+'\n```';
 assert.equal((await validate($,input(fenced),0,ok))[0].json.data.scenes[0].title,'A { mark');
 await assert.rejects(validate($,input(''),0,ok),/empty scene/);
 await assert.rejects(validate($,input('{"scenes":[}'),0,ok),/truncated JSON/);
 await assert.rejects(validate($,input({scenes:[null]}),0,ok),/each scene/);
 let calls=0;
 const unavailable=await validate($,input({scenes:[scene]}),0,async()=>{calls++;return {statusCode:429}});
 assert.equal(calls,1);
 assert.equal(unavailable[0].json.fact_fix.checked,false);
 assert.equal(unavailable[0].json.data.scenes[0].scene_id,'scene_1');

 const choices=['Watch without touching','Blow again','Shake the wheel'].map((text,i)=>({
   choice_id:String(i+1),text,is_correct:i===0,
   consequence:'You see the result.',explanation:'Keep the test fair.',reflection:'What did you see?'
 }));
 const proposed={...scene,decision_point:{has_decision:true,question:'Is air moving now?',choices}};
 const withLiteralClosingBrace={...proposed,story_action:'A literal }}] sequence inside a string.',continuity:{from_previous:'Test'}};
 const malformed=JSON.stringify({scenes:[withLiteralClosingBrace]}).replace('"What did you see?"}]','"What did you see?"}}]');
 const [repaired]=await validate($,input(malformed),0,ok);
 assert.equal(repaired.json.data.scenes[0].story_action,withLiteralClosingBrace.story_action);
 assert.deepEqual(repaired.json.data.scenes[0].decision_point.choices,choices);
 const transposed=JSON.stringify({scenes:[withLiteralClosingBrace]}).replace('"What did you see?"}]},"continuity"','"What did you see?"}}],"continuity"');
 const [reshaped]=await validate($,input(transposed),0,ok);
 assert.deepEqual(reshaped.json.data.scenes[0].decision_point.choices,choices);
 assert.deepEqual(reshaped.json.data.scenes[0].continuity,withLiteralClosingBrace.continuity);

 const lesson={key_facts:['Moving air can turn the wheel.','Watch without touching it.','Very soft air may not turn it.']};
 const response=decision=>async()=>({statusCode:200,body:{choices:[{message:{content:JSON.stringify({
   fixes:[],warnings:[],lesson,decisions:[decision]
 })}}]}});
 const valid={scene_id:'scene_1',question:'How can you observe a breeze without making one?',choices};
 const [reviewed]=await validate($,input({scenes:[proposed]}),0,response(valid));
 assert.deepEqual(reviewed.json.reviewed_lesson.key_facts,lesson.key_facts);
 assert.equal(reviewed.json.data.scenes[0].decision_point.question,valid.question);
 const invalid={...valid,choices:choices.map(choice=>({...choice,is_correct:true}))};
 const [untouched]=await validate($,input({scenes:[proposed]}),0,response(invalid));
 assert.equal(untouched.json.data.scenes[0].decision_point.question,proposed.decision_point.question);
 assert.deepEqual(unavailable[0].json.reviewed_lesson,{});
 const contradictory={...scene,visual_checks:['One tower has fallen','Both towers are upright']};
 const [withEvidence]=await validate($,input({scenes:[contradictory]}),0,async request=>{
   assert.match(request.body.messages[1].content,/visual_checks: \["One tower has fallen","Both towers are upright"\]/);
   assert.match(request.body.messages[1].content,/single inventory of props cannot be shown in two assemblies/);
   return {statusCode:200,body:{choices:[{message:{content:JSON.stringify({fixes:[],warnings:[],
     scene_evidence:[{scene_id:scene.scene_id,visual_checks:['Only the blue tower stands','The red base is empty']}]})}}]}};
 });
 assert.deepEqual(withEvidence.json.data.scenes[0].visual_checks,['Only the blue tower stands','The red base is empty']);
 console.log('Scene parser and optional fact-check cooldown contracts passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
