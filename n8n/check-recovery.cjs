const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { recovery } = require("./groq-recovery.cjs");

const nodes = JSON.parse(fs.readFileSync(path.join(__dirname, "veloura.storyspark.json"), "utf8"));
const named = (name) => nodes.nodes.find((node) => node.name === name);
const graph = (name) => nodes.connections[name].main.map((branch) => branch.map((link) => link.node));
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const comic = "Groq Recovery - comic planner";
const chain = "Groq Recovery - character bible";
const deterministic = (error, retry = 0) => recovery(error, retry, () => 0);

assert.deepEqual(deterministic({ statusCode: 429, headers: { "Retry-After": "27" } }), {
  kind: "retry", waitSeconds: 27,
});
assert.equal(deterministic({ error: { message: "Rate limit reached. Please try again in 1m2.5s." } }).waitSeconds, 63);
assert.equal(deterministic({ error: "429 too many requests" }, 2).waitSeconds, 32);
assert.equal(deterministic({ statusCode: 429, headers: { "retry-after": "600" } }).kind, "quota");
assert.equal(deterministic({ statusCode: 429, headers: { "x-ratelimit-remaining-requests": 0 } }).kind, "quota");
assert.equal(deterministic({ error: "Rate limit reached on tokens per day (TPD)" }).kind, "quota");
assert.equal(deterministic({ statusCode: 429 }, 3).kind, "exhausted");
assert.equal(deterministic({ statusCode: 401 }, 0).kind, "fatal");
assert.equal(deterministic({ error: "Cannot parse the structured output" }).kind, "fatal");
assert.equal(deterministic({ error: { code: "ECONNRESET" } }).kind, "retry");
assert.equal(deterministic({ statusCode: 503 }).kind, "retry");
assert.equal(deterministic({ statusCode: 400, error: "rate limit" }).kind, "fatal");
assert.deepEqual(graph("Basic LLM Chain1"), [["Validation1"], [chain]]);
assert.deepEqual(graph("Comic Panel Planner"), [[comic], [comic]]);
assert.deepEqual(graph("Retry Groq - comic planner?"), [
  ["Wait for Groq - comic planner"], ["Panel JSON Validation"],
]);

async function run(name, input, lookup, idx = 0) {
  const code = named(name).parameters.jsCode;
  const prefix = code.slice(0, code.indexOf("\nconst "));
  assert.equal(prefix.trim(), fs.readFileSync(path.join(__dirname, "groq-recovery.cjs"), "utf8").split("\nmodule.exports")[0].trim());
  return new AsyncFunction("$input", "$", "$runIndex", code)({ first: () => ({ json: input }) }, lookup, idx);
}

async function main() {
  const original = { body: { messages: [{ role: "user", content: "Same prompt" }] } };
  let request = structuredClone(original);
  const resolve = () => ({ itemMatching: (index) => {
    assert.equal(index, 0);
    return { json: request };
  } });
  for (let retry = 1; retry <= 3; retry++) {
    const [next] = await run(comic, { statusCode: 429, headers: { "retry-after": "29" } }, resolve);
    assert.deepEqual(next.json.body, original.body);
    assert.equal(next.json._groqRetryIndex, retry);
    assert(next.json._groqWaitSeconds >= 29);
    request = next.json;
  }
  await assert.rejects(run(comic, { statusCode: 429 }, resolve), /exhausted/);
  await assert.rejects(run(comic, { statusCode: 403 }, resolve), /fatal/);
  const success = { choices: [{ message: { content: "valid output" } }] };
  assert.deepEqual(await run(comic, { statusCode: 200, body: success }, () => {
    throw new Error("Successful requests need no replay.");
  }), [{ json: success, pairedItem: { item: 0 } }]);
  const payload = { data: { topic: "Read-only fixture" } };
  const [decision] = await run(chain, { error: { message: "429, rate limit" } }, () => ({
    first: () => ({ json: payload }),
  }));
  assert.deepEqual(decision.json.data, payload.data);
  assert(decision.json._groqWaitSeconds >= 8);
  await assert.rejects(run(chain, { error: "rate limit" }, () => ({}), 3), /exhausted/);
  console.log("Groq recovery policy, payload replay, unwrapping, and workflow routing checks passed.");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
