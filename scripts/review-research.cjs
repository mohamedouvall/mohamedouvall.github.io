const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const slug = "femtosecond-laser-research";
const route = "/projects/" + slug + "/";
const out = "screenshots/phase-4-research";
const study = JSON.parse(
  fs.readFileSync("src/content/cases/" + slug + ".json", "utf8"),
);

async function verify(browser, host) {
  const p = await browser.newPage({ reducedMotion: "reduce" });
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const shot = async (selector, name) =>
    p
      .locator(selector)
      .screenshot({
        path: path.join(out, name + ".png"),
        style: "header,.r-index {visibility:hidden!important}",
      });
  const pageShot = async (name) =>
    p.screenshot({ path: path.join(out, name + ".png"), fullPage: true });
  const size = async (width) => {
    await p.setViewportSize({ width, height: width < 600 ? 844 : 900 });
    assert(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      "Horizontal overflow at " + width,
    );
  };
  for (const lang of ["en", "tr"]) {
    const prefix = lang === "tr" ? "/tr" : "";
    const url = host + prefix + route;
    await p.goto(url);
    await p.evaluate(async () => {
      for (const img of document.images) img.loading = "eager";
      await Promise.all([...document.images].map((img) => img.decode()));
    });
    await p.waitForFunction(
      () =>
        document.querySelector(".r-spectrum output b").textContent.length > 0,
    );
    assert.equal(await p.locator("html").getAttribute("lang"), lang);
    assert(
      !/undefined|NaN|�|\{count\}/.test(
        await p.locator(".research").textContent(),
      ),
    );
    for (const w of [1920, 1440, 1366, 1280, 1024, 820, 768, 600, 390, 360]) {
      await size(w);
      if (w === 1440 || w === 390) await pageShot(lang + "-" + w);
    }
    await p.click("#theme");
    assert(await p.locator("html.dark").count());
    await size(390);
    await pageShot(lang + "-dark-390");
    await size(1440);
    await pageShot(lang + "-dark-1440");
    await p.click("#theme");
    if (lang === "en") {
      for (const [id, name] of [
        ["overview", "introduction"],
        ["materials", "material-explorer"],
        ["preparation", "preprocessing"],
        [".r-lab", "feature-extraction"],
        ["comparison", "five-models"],
        ["fluence", "energy"],
        ["publication", "publication"],
      ]) {
        await shot(id.startsWith(".") ? id : "#" + id, name);
      }
    }
    await size(lang === "tr" ? 360 : 1440);
    const divider = p.locator(".r-reveal input");
    await divider.press("Home");
    assert.equal(await divider.inputValue(), "0");
    await divider.press("End");
    assert.equal(await divider.inputValue(), "100");
    for (let i = 0; i < study.materials.length; i++) {
      await p.locator(".r-picks button").nth(i).click();
      assert.equal(
        await p.locator(".r-readout > div:visible h3").innerText(),
        study.materials[i].name[lang === "tr" ? 1 : 0],
      );
      assert.equal(await p.locator(".r-readout > div:visible").count(), 1);
    }
    await p.locator(".r-picks button").last().press("ArrowRight");
    assert(await p.locator("#material-0").isVisible());
    const maps = p.locator(".r-maps img");
    await maps.scrollIntoViewIfNeeded();
    await maps.evaluate(img => img.decode());
    assert.equal(await p.locator("dialog, a[data-enlarge]").count(), 0);
    const labels = await p.locator("[data-process]").evaluateAll(links =>
      links.map(link => [link.getAttribute("aria-label"), link.parentElement.querySelector("h3").textContent]));
    assert.equal(new Set(labels.map(([name]) => name)).size, 6);
    assert(labels.every(([name, material]) => name.endsWith(material)));
    await p.locator("[data-process]:visible").click();
    assert(
      (await p.locator("#thermal-source").inputValue()).endsWith(
        "aluminum.png",
      ),
    );
    await p.selectOption("#thermal-source", { index: 0 });
    await p.waitForFunction(
      () => document.getElementById("thermal-image").width === 281,
    );
    const stages = p.locator(".r-stages button");
    for (const i of [0, 1, 2, 3]) {
      await stages.nth(i).click();
      const dimensions = await p
        .locator("#thermal-image")
        .evaluate((c) => [c.width, c.height]);
      assert.deepEqual(dimensions, i === 0 ? [281, 561] : [585, 395]);
      if (lang === "en" && i < 2) await shot(".r-lab", i ? "padded" : "source");
    }
    const histogramCorrect = await p.evaluate(() => {
      const canvas = document.querySelector("#thermal-image");
      const pixels = canvas
        .getContext("2d")
        .getImageData(0, 0, canvas.width, canvas.height).data;
      const counts = new Uint32Array(256);
      for (let i = 0; i < pixels.length; i += 4) {
        if (pixels[i] !== pixels[i + 1] || pixels[i] !== pixels[i + 2])
          return false;
        counts[pixels[i]]++;
      }
      const slider = document.querySelector(".r-plot input");
      return counts.every((expected, i) => {
        slider.value = i;
        slider.dispatchEvent(new Event("input"));
        return (
          expected ===
          Number(
            document
              .querySelector(".r-spectrum output span:last-child b")
              .textContent.replace(/[^0-9]/g, ""),
          )
        );
      });
    });
    assert(histogramCorrect);
    await p.locator("#preparation summary").click();
    if (lang === "en") await shot("#preparation details", "augmentation");
    await p.locator("#preparation summary").click();
    await p.locator(".r-index a[href='#comparison']").click();
    await p.waitForFunction(
      () =>
        document.querySelector(".r-index [aria-current]")?.hash ===
        "#comparison",
    );
    const rows = p.locator(".r-row:visible");
    assert.equal(await rows.count(), 5);
    await p.locator(".r-groups button").first().press("ArrowRight");
    assert.equal(await rows.count(), 11);
    if (lang === "en") await shot("#comparison", "all-eleven-models");
    for (const [metricIndex] of study.metrics.entries()) {
      await p.selectOption("#research-metric", { index: metricIndex });
      for (const datasetIndex of [0, 1, 2]) {
        await p.selectOption("#research-dataset", { index: datasetIndex });
        const sets =
          datasetIndex === 0
            ? ["original", "augmented"]
            : [datasetIndex === 1 ? "original" : "augmented"];
        const expected = study.models.flatMap((m) =>
          sets.map(
            (set) =>
              m[set][metricIndex].map((n) => n.toFixed(2)).join(" ± ") + "%",
          ),
        );
        const visible = (
          await p.locator(".r-series:visible b").allTextContents()
        ).map((t) => t.replaceAll(",", "."));
        assert.deepEqual(visible, expected);
      }
    }
    await p.locator("#comparison details").last().locator("summary").click();
    assert.equal(await p.locator("table:visible td").count(), 88);
    await size(360);
    assert.equal(
      await p.locator(".next a").first().getAttribute("href"),
      prefix + "/projects/search-rescue-uav/",
    );
    assert.equal(
      await p.locator(".next a").last().getAttribute("href"),
      prefix + "/projects/pid-boost-converter/",
    );
    await p.goto(host + prefix + "/");
    const card = 'a.project[href="' + prefix + route + '"]';
    await size(1440);
    if (lang === "en") {
      await shot("#work " + card, "homepage-project");
      await p.click(".paper summary");
      assert(await p.locator(".paper[open] a").isVisible());
      await shot(".paper", "homepage-publication");
    }
    assert.equal(await p.locator(".skill a").count(), 0);
    await p.goto(host + prefix + "/projects/");
    await p.fill("#project-query", "Machine Learning");
    assert(await p.locator(card).isVisible());
    if (lang === "en") await shot(card, "gallery-entry");
  }
  await p.emulateMedia({ reducedMotion: "no-preference" });
  await p.goto(host + route);
  await p.locator(".r-bars").scrollIntoViewIfNeeded();
  await p.waitForSelector(".r-bars.seen");
  await p.locator(".r-energy").scrollIntoViewIfNeeded();
  await p.waitForSelector(".r-energy.seen");
  assert.deepEqual(errors, []);
  console.log(
    "PASS bilingual layouts and themes, integration, keyboard, all six materials, actual 256 bins, 88 mean/SD pairs, all chart modes, transitions and console",
  );
  await p.close();
}

async function record(browser, host) {
  const size = { width: 1366, height: 860 };
  const context = await browser.newContext({
    viewport: size,
    recordVideo: { dir: os.tmpdir(), size },
  });
  const p = await context.newPage();
  const pause = (ms) => p.waitForTimeout(ms);
  async function go(sel, hold = 1700) {
    await p
      .locator(sel)
      .first()
      .evaluate((el) =>
        el.scrollIntoView({ block: "center", behavior: "smooth" }),
      );
    await pause(hold);
  }
  await p.goto(host + route);
  await pause(1700);
  const bounds = await p.locator(".r-reveal").boundingBox();
  const y = bounds.y + bounds.height / 2;
  await p.mouse.move(bounds.x + bounds.width * 0.64, y);
  await p.mouse.down();
  for (const pos of [0.18, 0.95, 0.64])
    await p.mouse.move(bounds.x + bounds.width * pos, y, { steps: 32 });
  await p.mouse.up();
  await p.click("#overview summary");
  await pause(1800);
  await p.click("#overview summary");
  await go("#materials", 2200);
  for (const i of [0, 3, 4, 5]) {
    await p.locator(".r-picks button").nth(i).click();
    await pause(1100);
  }
  await go("#preparation h2", 1300);
  await go(".r-lab", 1600);
  for (const button of await p.locator(".r-stages button").all()) {
    await button.click();
    await pause(1050);
  }
  const plot = await p.locator(".r-plot").boundingBox();
  await p.mouse.move(plot.x + 2, plot.y + 30);
  await p.mouse.move(plot.x + plot.width * 0.68, plot.y + 30, { steps: 60 });
  await pause(1000);
  await p.selectOption("#thermal-source", { index: 2 });
  await pause(1700);
  await go("#comparison h2");
  await go(".r-bars", 2600);
  await p.locator(".r-groups button").last().click();
  await go(".r-bars", 2100);
  await p.selectOption("#research-metric", { index: 3 });
  await pause(1800);
  await p.selectOption("#research-dataset", { index: 2 });
  await pause(1600);
  await go(".r-hybrid", 2300);
  await go("#fluence", 2700);
  await go("#publication", 3200);
  const film = p.video();
  await context.close();
  await film.saveAs(path.join(out, "walkthrough.webm"));
  await film.delete();
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  process.env.PORT ||= "4504";
  await import("./serve.mjs");
  const host = "http://127.0.0.1:" + process.env.PORT;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    if (process.argv.includes("--film")) await record(browser, host);
    else await verify(browser, host);
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
