const assert = require('node:assert/strict')
const {nodes, connections} = require('../n8n/veloura-v16.3.template.json')
const params = name => nodes.find(n => n.name === name).parameters
const next = (name, index = 0) => connections[name].main[index].map(edge => edge.node)
const validate = new Function('$input', '$', '$runIndex', params('Check Story Response').jsCode)
const evaluate = (json, attempt) => validate({first: () => ({json})},
  () => ({first: () => ({json: {story_id:'fixture', title:'Practice'}})}), attempt)
const failure = {
  _provider:'Groq', statusCode:400,
  body:{error:{type:'invalid_request_error',code:'json_validate_failed',
    failed_generation:'{"hint":"Share."],"choices":[]}'}}}
assert.deepEqual(next('Check Story Response'), ['Story Plan Valid?'])
assert.deepEqual(next('Story Plan Valid?',1), ['Wait before retrying Story Planner'])
assert.deepEqual(next('Wait before retrying Story Planner'), ['Prepare Story Planner model request'])
assert.deepEqual(next('Prepare Story Planner model request'), ['Story Planner'])
assert.deepEqual(next('Story Planner'), ['Check Story Response'])
assert.deepEqual(next('Story Plan Valid?'), ['Validation'])
const valid = new Function('$json', 'return (' + params('Story Plan Valid?').conditions.conditions[0].leftValue.slice(3,-2) + ')')
for (const index of [0,1]) {
  const [{json}] = evaluate(failure,index)
  assert.equal(valid(json),false)
  assert.equal(json.story_id,'fixture')
  assert.match(json._story_retry,/5 or 6/)
  assert.match(json._story_retry,/\[learners\]/)
  assert.equal(json.body,undefined)
}
assert.throws(()=>evaluate(failure,2),/three attempts/)
assert.throws(()=>evaluate({...failure,statusCode:403},0),/Groq credential/)
assert.throws(()=>evaluate({statusCode:400,body:{error:{code:'invalid_model'}}},0),/SenseNova credential/)
assert.equal(evaluate({statusCode:429,headers:{'retry-after':'12'}},0)[0].json._senseDelay,12)
console.log('Planner retry routing, limits, provider errors and cooldown checks passed.')
