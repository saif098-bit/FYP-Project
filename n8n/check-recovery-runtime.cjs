// Run in an isolated n8n container. The HTTP fixture is served on loopback.
const assert = require("node:assert/strict");
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const http = require("node:http");
const os = require("node:os");
const path = require("node:path");

const source = JSON.parse(fs.readFileSync(path.join(__dirname, "veloura.storyspark.json"), "utf8"));
const nodes = new Map(source.nodes.map((node) => [node.name, node]));
const copy = (name) => structuredClone(nodes.get(name));
const code = (name, jsCode) => ({
  name, type: "n8n-nodes-base.code", typeVersion: 2,
  parameters: { jsCode }, position: [0, 0],
});
const payload = { messages: [{ role: "user", content: "Same comic input" }] };
const requests = [];
const server = http.createServer(async (request, response) => {
  let raw = "";
  for await (const chunk of request) raw += chunk;
  requests.push(JSON.parse(raw));
  response.setHeader("Content-Type", "application/json");
  if (requests.length === 1) {
    response.statusCode = 429;
    response.setHeader("Retry-After", "1");
    response.end(JSON.stringify({ error: { message: "Too many requests" } }));
    return;
  }
  response.end(JSON.stringify({ choices: [{ message: { content: "comic-ok" } }] }));
});

async function main() {
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const httpNode = copy("Comic Panel Planner");
  delete httpNode.credentials;
  delete httpNode.parameters.genericAuthType;
  httpNode.parameters.authentication = "none";
  httpNode.parameters.url = `http://127.0.0.1:${server.address().port}/comic`;
  const waits = ["Wait for Groq - character bible", "Wait for Groq - comic planner"].map(copy);
  for (const node of waits) node.parameters.amount = 1;
  const fakeChain = {
    ...code("Basic LLM Chain1", `
      const input = $input.first().json;
      if (!input._groqWaitSeconds) throw new Error("429 Too many requests");
      if (input.data.topic !== "fixture") throw new Error("Replayed input changed");
      return [{json:{output:"character-ok"}}];
    `),
    onError: nodes.get("Basic LLM Chain1").onError,
  };
  const testNodes = [
    { name: "Start", type: "n8n-nodes-base.manualTrigger", typeVersion: 1, parameters: {}, position: [0, 0] },
    code("Validation", 'return [{json:{data:{topic:"fixture"}}}];'),
    fakeChain,
    code("Validation1", 'if ($input.first().json.output !== "character-ok") throw new Error("Character output changed"); return $input.all();'),
    code("Build Comic Planner Request", `return [{json:{body:${JSON.stringify(payload)}}}];`),
    ...waits,
    httpNode,
    ...["Groq Recovery - character bible", "Track Groq request - comic planner",
      "Groq Recovery - comic planner", "Retry Groq - comic planner?"].map(copy),
    code("Panel JSON Validation", 'if ($input.first().json.choices[0].message.content !== "comic-ok") throw new Error("Comic output changed"); return [{json:{result:"recovery-runtime-ok"}}];'),
  ];
  const known = new Set(testNodes.map((node) => node.name));
  const connections = {};
  for (const [name, outputs] of Object.entries(source.connections)) {
    if (!known.has(name) || !outputs.main) continue;
    connections[name] = { main: outputs.main.map((branch) => branch.filter((link) => known.has(link.node))) };
  }
  const wire = (name, node) => { connections[name] = { main: [[{ node, type: "main", index: 0 }]] }; };
  wire("Start", "Validation");
  wire("Validation1", "Build Comic Planner Request");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "groq-recovery-test-"));
  const file = path.join(dir, "workflow.json");
  const workflowId = "GroqRecoveryTest";
  fs.writeFileSync(file, JSON.stringify({
    id: workflowId, name: "Groq recovery runtime fixture", active: false,
    nodes: testNodes.map((node, index) => ({ ...node, id: node.id || `test-${index}` })),
    connections, settings: { executionOrder: "v1" },
  }));
  async function n8n(args) {
    const child = spawn("n8n", args, { env: process.env });
    let output = "";
    child.stdout.on("data", (data) => { output += data; });
    child.stderr.on("data", (data) => { output += data; });
    const code = await new Promise((resolve, reject) => {
      child.once("error", reject);
      child.once("close", resolve);
    });
    assert.equal(code, 0, output.slice(-4000));
    return output;
  }
  try {
    await n8n(["import:workflow", "--input", file]);
    const output = await n8n(["execute", "--id", workflowId, "--rawOutput"]);
    assert(output.includes("recovery-runtime-ok"), output.slice(-4000));
    assert.deepEqual(requests, [payload, payload]);
    console.log("n8n replayed the character error branch and the comic HTTP 429 using identical input.");
  } finally {
    fs.rmSync(dir, { recursive: true });
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
}).finally(() => server.close());
