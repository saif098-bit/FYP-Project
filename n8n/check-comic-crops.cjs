const assert = require("node:assert/strict");
const workflow = require("./veloura.storyspark.json");
const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor;
const cropNode = workflow.nodes.find((node) => node.name === "Crop Comic Panels");
const visionAnswer = {
  images: [{
    image: 1,
    characters: [
      {
        id: "sam",
        head: { x: 0.3, y: 0.4, r: 0.07 },
        body: { x0: 0.2, y0: 0.25, x1: 0.42, y1: 0.85 },
      },
      {
        id: "luna",
        head: { x: 0.72, y: 0.4, r: 0.07 },
        body: { x0: 0.62, y0: 0.25, x1: 0.84, y1: 0.85 },
      },
    ],
  }],
};

async function renderWithSpeakers(speakers) {
  const panels = speakers.map((speaker, index) => ({
    panel_id: `panel_${index + 1}`,
    page_number: 1,
    panel_number: index + 1,
    scene_id: "scene_1",
    panel_type: "character_dialogue",
    characters: index === 0 ? ["sam", "luna"] : [speaker],
    dialogue: [{ character_id: speaker, text: `Line ${index + 1}` }],
    crop_strategy: ["full_wide", "center_zoom", "character_focus"][index],
  }));
  const sceneItem = {
    json: { scene_id: "scene_1" },
    binary: { image: { data: Buffer.from("source-image").toString("base64") } },
  };
  const requests = [];
  const resizeOptions = [];
  const sharp = () => {
    const chain = {
      metadata: async () => ({ width: 1000, height: 1000 }),
      extract(rect) {
        requests.push(rect);
        return chain;
      },
      resize(options) {
        resizeOptions.push(options);
        return chain;
      },
      jpeg() { return chain; },
      toBuffer: async () => Buffer.from("cropped-panel"),
    };
    return chain;
  };
  const resolveNode = (name) => {
    if (name === "Build Scene Locator Requests") {
      return { all: () => [{ json: { panels, scene_ids: ["scene_1"] } }] };
    }
    if (name === "Validation1") {
      return {
        first: () => ({
          json: {
            data: {
              character_bible: [
                { character_id: "sam", name: "Sam" },
                { character_id: "luna", name: "Luna" },
              ],
            },
          },
        }),
      };
    }
    if (name === "Verify All Scenes Generated") return { all: () => [sceneItem] };
    throw new Error(`Unexpected workflow node: ${name}`);
  };
  const $input = { all: () => [{ json: { choices: [{ message: { content: JSON.stringify(visionAnswer) } }] } }] };
  const requireMock = (name) => {
    assert.equal(name, "sharp");
    return sharp;
  };
  const run = new AsyncFunction("$", "$input", "require", cropNode.parameters.jsCode);
  const result = await run(resolveNode, $input, requireMock);
  return { result, requests, resizeOptions };
}

(async () => {
  const differentSpeakers = await renderWithSpeakers(["sam", "sam", "luna"]);
  assert.equal(differentSpeakers.result.length, 3);
  assert.equal(differentSpeakers.result[0].json.crop_source, "full scene (establishing panel)");
  assert.equal(differentSpeakers.result[0].json.shot, "wide");
  assert.deepEqual(differentSpeakers.requests[0], { left: 0, top: 0, width: 1000, height: 1000 });
  assert.equal(differentSpeakers.resizeOptions[0].fit, "contain");
  assert.equal(differentSpeakers.result[1].json.focus_character, "sam");
  assert.equal(differentSpeakers.result[2].json.focus_character, "luna");
  assert.notDeepEqual(differentSpeakers.requests[1], differentSpeakers.requests[2]);

  const sameSpeaker = await renderWithSpeakers(["sam", "sam", "sam"]);
  assert.equal(sameSpeaker.result[1].json.focus_character, "sam");
  assert.equal(sameSpeaker.result[2].json.focus_character, "sam");
  assert.notEqual(sameSpeaker.result[1].json.shot, sameSpeaker.result[2].json.shot);
  assert.notDeepEqual(sameSpeaker.requests[1], sameSpeaker.requests[2]);

  const multiplePages = await renderWithSpeakers(["sam", "sam", "luna", "luna"]);
  assert.equal(multiplePages.result[0].json.crop_source, "full scene (establishing panel)");
  assert.equal(multiplePages.result[2].json.crop_source, "full scene (establishing panel)");
  assert.equal(multiplePages.resizeOptions[0].fit, "contain");
  assert.equal(multiplePages.resizeOptions[2].fit, "contain");
  console.log("Comic crop tests passed: full-scene establishing panel and independent speaker-focused lower panels.");
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
