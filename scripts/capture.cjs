const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const root = "screenshots/phase-1-5";
const baseline = process.argv.includes("--before");
const slug = (r) => r.split("/").filter(Boolean).pop() || "home";
const pages = [
  "/",
  "/projects/",
  "/experience/",
  "/about/",
  "/cv/",
  ...[
    "search-rescue-uav",
    "femtosecond-laser-research",
    "pid-boost-converter",
    "sellerlens",
    "orderlens",
    "fourier-transform-visualizer",
  ].map((s) => "/projects/" + s + "/"),
];
(async () => {
  process.env.PORT = process.env.PORT || "4263";
  await import("./serve.mjs");
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
  });
  const page = await browser.newPage();
  const base = "http://127.0.0.1:" + process.env.PORT;
  for (const width of [1440, 390]) {
    const folder = root + "/" + (baseline ? "before/" : "after/") + width;
    fs.mkdirSync(folder, { recursive: true });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const route of pages) {
      await page.goto(base + route);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.evaluate(async () => {
        for (
          let y = 0;
          y < document.body.scrollHeight;
          y += innerHeight * 0.8
        ) {
          scrollTo({ top: y, behavior: "instant" });
          await new Promise((r) => setTimeout(r, 35));
        }
        document.querySelectorAll("img").forEach(image => image.loading = "eager");
        await Promise.all(
          [...document.images].map((i) => i.decode().catch(() => {})),
        );
        scrollTo({ top: 0, behavior: "instant" });
      });
      await page.screenshot({
        path: folder + "/" + slug(route) + ".png",
        fullPage: true,
      });
      if (route === "/") await page.screenshot({ path: folder + "/hero.png" });
    }
  }
  if (!baseline) {
    const folder = root + "/details";
    fs.mkdirSync(folder, { recursive: true });
    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto(base + "/");
    await page
      .locator(".instrument")
      .screenshot({ path: folder + "/signal.png" });
    await page.locator("#work").screenshot({ path: folder + "/selected.png" });
    await page.locator("#aspire a").click();
    await page.locator(".lessons summary").first().click();
    await page
      .locator("#aspire")
      .screenshot({ path: folder + "/aspire.png" });
    await page.goto(base + "/");
    await page.locator(".mount").screenshot({ path: folder + "/mountain.png" });
    await page.goto(base + "/experience/");
    await page.locator("summary").first().click();
    await page
      .locator(".timeline")
      .screenshot({ path: folder + "/timeline.png" });
    await page.goto(base + "/projects/");
    await page.getByRole("button", { name: "Software", exact: true }).click();
    await page.screenshot({ path: folder + "/filter.png" });
    await page.click("#theme");
    await page.goto(base + "/");
    await page.screenshot({ path: folder + "/dark-home.png" });
    await page
      .locator(".mount")
      .screenshot({ path: folder + "/dark-mountain.png" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }));
    await page.click("#menu");
    await page.screenshot({ path: folder + "/mobile-navigation.png" });
    await page.locator("#theme").click();
    const context = await browser.newContext({
      viewport: { width: 1000, height: 720 },
      recordVideo: {
        dir: root + "/recording",
        size: { width: 1000, height: 720 },
      },
    });
    const film = await context.newPage();
    await film.goto(base + "/");
    await film.waitForTimeout(1200);
    await film.locator("#phase").fill("120");
    await film.locator(".actions a").first().click();
    await film.waitForTimeout(900);
    await film.locator("#work .project").first().click();
    await film.waitForTimeout(900);
    await film.goBack();
    await film.locator(".terrain").scrollIntoViewIfNeeded();
    await film.waitForTimeout(5000);
    const video = film.video();
    await context.close();
    await video.saveAs(root + "/walkthrough.webm");
    await video.delete();
  }
  await browser.close();
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
