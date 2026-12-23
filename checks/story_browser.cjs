const { chromium } = require("playwright-core");
const assert = require("node:assert/strict");

async function run() {
  const browser = await chromium.launch({ channel: "chrome", headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 375, height: 812 } });
    page.setDefaultTimeout(10000);
    const errors = [], posts = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.route("**/*", route => {
      const req = route.request(), url = new URL(req.url());
      if (url.origin !== "http://127.0.0.1:4197") return route.abort();
      const path = url.pathname;
      if (!path.startsWith("/api/")) return route.continue();
      if (req.method() === "POST") posts.push(path);
      let json = { items: [], total: 0 };
      if (path.endsWith("/auth/me")) json = { id: "reader", name: "Test Reader", role: "user", email: "reader@example.com" };
      if (path.endsWith("/story-ideas")) json = { stories: [{
        title: "The Moon Clock", premise: "Observe the moon throughout the month.", goal: "Recognize lunar phases."
      }] };
      if (path.endsWith("/story-directions")) json = { approaches: ["Find a clue"], settings: ["A moonlit lake"] };
      return route.fulfill({ json });
    });
    await page.goto("http://127.0.0.1:4197/stories/new");
    await page.locator("#topic-finder").fill("Moon phases");
    const click = text => page.getByText(text, { exact: true }).click();
    await click("Suggest stories");
    await page.locator(".lesson-list button").first().click();
    const title = page.getByPlaceholder("Give your story a name");
    assert.equal(await title.inputValue(), "The Moon Clock");
    await title.fill("My Lunar Calendar");
    await click("Continue");
    await page.locator(".reader-cards button").last().click();
    await click("Continue");
    await click("Find a clue");
    await click("A moonlit lake");
    await click("Continue");
    await page.getByText("Generate story", { exact: true }).waitFor();
    const review = await page.locator(".studio-review").innerText();
    for (const phrase of ["My Lunar Calendar", "Find a clue", "A moonlit lake"]) assert(review.includes(phrase));
    assert.deepEqual(posts, ["/api/story-ideas", "/api/story-directions"]);
    assert.deepEqual(errors, []);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    console.log("Mobile story studio reached review with edited suggestions and no generation request.");
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });

