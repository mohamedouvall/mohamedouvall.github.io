const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const out = "screenshots/phase-3-8-uav";
const route = "/projects/search-rescue-uav/";

async function screenshots(browser, host) {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  async function shot(selector, name) {
    await page.locator(selector).screenshot({
      path: path.join(out, name + ".png"),
      style: "header,.u-index{visibility:hidden!important}",
    });
  }
  for (const lang of ["en", "tr"]) {
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto(host + (lang === "tr" ? "/tr" : "") + route);
      await page.evaluate(async () => {
        for (const image of document.images) image.loading = "eager";
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      await page.locator("video").evaluate(async (video) => {
        video.currentTime = video.duration - 0.15;
        await video.play();
        await new Promise((resolve) =>
          video.addEventListener("ended", resolve, { once: true }),
        );
      });
      await page.screenshot({
        path: path.join(out, lang + "-" + width + ".png"),
        fullPage: true,
      });
      if (lang === "tr") continue;
      await page.click("#theme");
      await page.screenshot({
        path: path.join(out, "dark-" + width + ".png"),
        fullPage: true,
      });
      await page.click("#theme");
      if (width === 1440) {
        await page.screenshot({ path: path.join(out, "introduction.png") });
        for (const [id, name] of [
          ["system", "architecture"],
          ["dataset", "dataset"],
          ["models", "models"],
          ["deployment", "deployment"],
          ["field", "field"],
          ["results", "conclusion"],
        ])
          await shot("#" + id, name);
        await shot(".u-overlap", "box-overlap");
        await page.locator("#deployment").evaluate((el) => el.scrollIntoView());
        await page.screenshot({ path: path.join(out, "stream-to-field.png") });
        await shot("#hardware", "hardware-collapsed");
        await page.click("#hardware summary");
        await shot("#hardware", "hardware-expanded");
      } else {
        await page.click("#hardware summary");
        await shot("#hardware", "mobile-hardware");
        await shot("#dataset", "mobile-dataset");
        await shot(".u-overlap", "mobile-box-overlap");
        await page.locator(".u-selectors button").last().click();
        await shot("#field", "mobile-field");
    await page.locator("#hardware [data-photo]").first().click();
        await page.screenshot({ path: path.join(out, "mobile-lightbox.png") });
        await page.keyboard.press("Escape");
      }
    }
  }
  await page.close();
}

async function walkthrough(browser, host, mobile) {
  const size = mobile
    ? { width: 390, height: 844 }
    : { width: 1280, height: 800 };
  const context = await browser.newContext({
    viewport: size,
    isMobile: mobile,
    hasTouch: mobile,
    recordVideo: { dir: os.tmpdir(), size },
  });
  const p = await context.newPage();
  const pause = (ms) => p.waitForTimeout(ms);
  async function go(selector, hold = 2300) {
    await p
      .locator(selector)
      .first()
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "smooth" }),
      );
    await pause(hold);
  }
  await p.goto(host + route);
  if (mobile) await go(".u-video");
  await p.locator(".u-replay").waitFor({ state: "visible" });
  await pause(1200);
  await p.locator(".u-replay").click();
  await pause(1800);
  await go("#overview summary", 1200);
  await p.click("#overview summary");
  await pause(mobile ? 1200 : 2400);
  await p.click("#overview summary");
  await go(".u-system", 3500);
  await go("#hardware", 1100);
  await p.click("#hardware summary");
  await pause(1500);
  await p.locator("#hardware [data-photo]").nth(3).click();
  await pause(1500);
  await p.locator(".u-close").click();
  await go(".u-examples", 2600);
  await go(".u-split");
  await go(".u-overlap", 2000);
  const shift = p.locator(".u-overlap input");
  await shift.focus();
  await shift.press("Home");
  await pause(950);
  for (let i = 0; i < 8; i++) {
    await shift.press("ArrowRight");
    await pause(150);
  }
  await pause(900);
  await shift.fill("4");
  await go(".u-chart", mobile ? 3500 : 5500);
  await go("#deployment", 3000);
  await go("#field-title", 2200);
  await go(".u-field", 2300);
  for (const a of (await p.locator(".u-selectors button").all()).slice(1)) {
    await a.click();
    await pause(1800);
  }
  await go("#results", mobile ? 2500 : 4800);
  await go("#results details:last-of-type", 1800);
  await p.locator("#results details:last-of-type summary").click();
  await pause(2400);
  const film = p.video();
  await context.close();
  await film.saveAs(
    path.join(out, (mobile ? "mobile" : "desktop") + "-walkthrough.webm"),
  );
  await film.delete();
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  process.env.PORT ||= "4372";
  await import("./serve.mjs");
  const host = "http://127.0.0.1:" + process.env.PORT;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    if (process.argv.includes("--film")) {
      await walkthrough(browser, host, false);
      await walkthrough(browser, host, true);
    } else await screenshots(browser, host);
  } finally {
    await browser.close();
  }
  console.log("Review files saved to " + out);
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
