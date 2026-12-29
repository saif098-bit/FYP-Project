const assert = require('node:assert/strict')
const workflow = require('../n8n/veloura-v16.3.template.json')
const {nodes, connections} = workflow
const sections = nodes.filter(n => n.type === 'n8n-nodes-base.stickyNote')
const steps = nodes.filter(n => !sections.includes(n))
assert.equal(sections.length,5)
assert.equal(steps.length,98)
const order = (w, edges) => {
  const position = name => w.nodes.find(n => n.name === name).position
  return edges.map(e => e.node).sort((a,b) => position(a)[1]-position(b)[1] || position(a)[0]-position(b)[0])
}
for (const n of steps) {
  const [x,y] = n.position
  const inside = sections.filter(({position:[left,top],parameters:{width,height}}) =>
    x >= left+40 && x+140 <= left+width && y >= top+70 && y+175 <= top+height)
  assert.equal(inside.length,1,n.name + ' outside its section')
  for (const other of steps) {
    if (other === n) continue
    assert(Math.abs(x-other.position[0]) >= 180 || Math.abs(y-other.position[1]) >= 180,
      n.name + ' overlaps ' + other.name)
  }
}
if (process.argv[2]) {
  const old = JSON.parse(require('node:child_process').execFileSync('git',
    ['show',process.argv[2]+':n8n/veloura-v16.3.template.json'],{maxBuffer:5e6}))
  const strip = w => ({...w, nodes:w.nodes.map(({position,...node}) => node)})
  assert.deepEqual(strip(workflow),strip(old))
  for (const outputs of Object.values(connections)) {
    assert.deepEqual(order(workflow,outputs.main.flat()),order(old,outputs.main.flat()))
    for (const edges of outputs.main) assert.deepEqual(order(workflow,edges),order(old,edges))
  }
  console.log('Only coordinates changed. All outgoing branch priorities preserved.')
}
console.log('All 98 steps fit in five labeled sections with label clearance.')
