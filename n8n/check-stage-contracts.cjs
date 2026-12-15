
const assert=require('node:assert/strict');
const w=require('./veloura.storyspark.json');
const A=Object.getPrototypeOf(async function(){}).constructor;
for(const n of w.nodes)if(n.parameters.jsCode)new A(n.parameters.jsCode);
const fn=name=>new A('$input','$','$runIndex',w.nodes.find(n=>n.name===name).parameters.jsCode);
const input=j=>({first:()=>({json:j}),all:()=>[{json:j}]});
(async()=>{
 await assert.rejects(fn('Validation')(input({}),null),/Invalid story plan contract/);
 const $=()=>({first:()=>({json:{scene_outline:['one']}})});
 const scene={scene_id:'scene_1',scene_number:1,characters:['a']};


 assert.equal((await fn('Split Scenes')(input({data:{scenes:[scene]}}),$)).length,1);
 for(const bad of [{...scene,scene_id:'scene_9'},{...scene,characters:['a','a']},{...scene,characters:['a','b','c','d']}]) await assert.rejects(fn('Split Scenes')(input({data:{scenes:[bad]}}),$));
 const recover=fn('Plan retry after provider cooldown');
 assert.equal((await recover(input({error:'Failed to parse tool call arguments as JSON'}),$,0))[0].json._plannerWait,35);
 assert.equal((await recover(input({error:'429 try again in 47s'}),$,0))[0].json._plannerWait,50);
 assert.equal((await recover(input({error:'Invalid story plan contract'}),$,0))[0].json._plannerWait,3);
 await assert.rejects(recover(input({error:'Invalid story plan contract'}),$,3));
 await assert.rejects(fn('Validation')(input({statusCode:429,body:{error:{message:'Please try again in 44s'}}}),null),/429.*44s/);
 const challenge={choices:[{is_correct:true},{is_correct:false},{is_correct:false}]};
 const plan={title:'Bridge',target_age:'7–11',topic:'Strength',learning_objectives:['Compare'],educational_concepts:['Shape'],characters_needed:[{name:'Sana'}],world:'Classroom',story_structure:'Discovery',key_facts:['One','Two','Three'],scene_outline:['Start','Look','DECISION: Predict','DECISION: Explain','Answer'],post_story_challenge:[challenge,challenge,challenge]};
 const response={statusCode:200,body:{choices:[{finish_reason:'stop',message:{content:JSON.stringify(plan)}}]}};
 assert.deepEqual((await fn('Validation')(input(response),$))[0].json,{status:'PASS',data:plan});
 const priorDiagnostic = 'incorrect scene, fact, decision, or challenge count. [line 27]';
 assert.equal((await recover(input({error:priorDiagnostic}),$,0))[0].json._plannerWait,3);
 const invalidPlan = {...plan, scene_outline: ['Start','Look','DECISION: Predict','Apply the idea','Answer']};
 const invalid = {statusCode:200,body:{choices:[{finish_reason:'stop',message:{content:JSON.stringify(invalidPlan)}}]}};
 await assert.rejects(fn('Validation')(input(invalid),$), error => {
   assert.match(error.message, /^Invalid story plan contract -/);
   assert.ok(!error.message.includes(':'));
   return true;
 });
 const validatedBible=[{character_id:'a',name:'A'}];
 const phase5Lookup=name=>{
   if(name==='Validation') return input({data:plan});
   if(name==='Validation1') return input({data:{character_bible:validatedBible}});
   throw new Error('Unexpected Phase 5 source: '+name);
 };
 const [phase5]=await fn('Prepare Phase 5 Input')(input({data:{scenes:[scene]}}),phase5Lookup);
 assert.deepEqual(phase5.json.story_plan,plan);
 assert.deepEqual(phase5.json.character_bible,validatedBible);
 assert.equal(JSON.parse(phase5.json.scenes[0].text).scenes[0].continuity.from_previous,'The story begins here.');
 await assert.rejects(recover(input({error:'401 invalid token'}),$,0));
 await assert.rejects(recover(input({error:'429 tokens per day'}),$,0));
 const convert=fn('Convert Final Scene to Binary1');
 const fake=body=>convert.call({helpers:{getBinaryDataBuffer:async()=>Buffer.from(body)}},input(scene));
 await assert.rejects(fake('bad JSON'),/invalid JSON/);
 await assert.rejects(fake('{}'),/no image/);
 await assert.rejects(fake('{"result":{"image":"abcd"}}'),/unsupported image data/);
 assert.equal((await fake('{"result":{"image":"iVBORw0KGgo="}}'))[0].binary.image.mimeType,'image/png');
 console.log('Planner recovery, scene contracts, and image envelope cases passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
