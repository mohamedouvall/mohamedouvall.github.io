const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const slug = "pid-boost-converter",
  route = "/projects/" + slug + "/";
const study = JSON.parse(
  fs.readFileSync("src/content/cases/" + slug + ".json", "utf8"),
);
const out = "screenshots/phase-5-boost";
const file = (name) => path.join(out, name + ".png");
const reportErrors = [];
function watch(p) {
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => reportErrors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") reportErrors.push(m.text());
  });
  p.on("response", (r) => {
    if (r.status() >= 400) reportErrors.push(r.url());
  });
}
async function verify(browser, host) {
  for (const lang of ["en", "tr"]) {
    const tr = lang === "tr",
      prefix = tr ? "/tr" : "",
      url = host + prefix + route;
    const p = await browser.newPage({
      reducedMotion: "reduce",
      hasTouch: true,
    });
    watch(p);
    const loc = (sel) => p.locator(sel);
    const size = async (width) => {
      await p.setViewportSize({ width, height: width < 700 ? 844 : 900 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        lang + " " + width,
      );
    };
    const shot = async (sel, name) => {
      await loc(sel).screenshot({
        path: file(name),
        style: "header{visibility:hidden!important} :focus-visible{outline:none!important}",
      });
    };
    const choice = (name, i) =>
      loc('[data-choice="' + name + '"] button').nth(i);
    await p.goto(url);
    await p.evaluate(async () => {
      for (const im of document.images) im.loading = "eager";
      await Promise.all(
        [...document.images].filter((i) => i.src).map((i) => i.decode()),
      );
    });
    assert.equal(await loc("html").getAttribute("lang"), lang);
    assert(!/undefined|NaN|�|\{\w+\}/.test(await loc(".boost").textContent()));
    for (const [id, m] of Object.entries(study.media)) {
      const image = loc('img[src$="/' + m.file + '"]').first();
      if (id.startsWith("supply")) continue;
      assert.deepEqual(
        await image.evaluate((img) => [img.naturalWidth, img.naturalHeight]),
        [m.width, m.height],
        id,
      );
    }
    for (const dark of [false, true]) {
      if (dark) await p.click("#theme");
      assert.equal(await loc("html.dark").count(), Number(dark));
      for (const width of [
        1920, 1440, 1366, 1280, 1024, 820, 768, 701, 620, 390, 360,
      ]) {
        await size(width);
        if (width === 1440 || width === 390)
          await p.screenshot({
            path: file(lang + (dark ? "-dark" : "") + "-" + width),
            fullPage: true,
          });
      }
    }
    await p.click("#theme");
    await size(tr ? 360 : 1440);
    await loc("#flip-board").tap();
    assert.equal(await loc(".b-faces .b-photo[inert]").count(), 1);
    assert(await loc(".b-faces.reverse").count());
    if (!tr) await shot(".b-intro", "solder-side");
    await loc("#flip-board").press("Enter");
    assert.equal(await loc(".b-faces.reverse").count(), 0);
    const mode = async (m) => {
      assert.equal(await loc("#switching").getAttribute("data-mode"), m);
      for (const key of ["on", "off"]) {
        assert.equal(await loc(".b-flow .b-" + key).isVisible(), m === key);
        assert.equal(await loc(".b-arrows .b-" + key).isVisible(), m === key);
        assert.equal(await loc(".b-message .b-" + key).isVisible(), m === key);
      }
    };
    await mode("on");
    if (!tr) await shot("#switching", "mosfet-on");
    await choice("state", 0).press("ArrowRight");
    await mode("off");
    if (!tr) await shot("#switching", "mosfet-off");
    const slider = loc("#duty");
    const decimal = async (sel) =>
      parseFloat(
        (await loc(sel).innerText()).replace(",", ".").replace("%", ""),
      );
    for (const [d, v] of [
      [10, 13.33],
      [20, 15],
      [30, 17.14],
      [40, 20],
      [50, 24],
      [60, 30],
    ]) {
      await slider.fill(String(d));
      assert.equal(await decimal("#ideal"), v);
      assert.equal(await decimal("#on-time"), (d / 100) * 12.5);
      assert.equal(await decimal("#duty-pct"), d);
      assert.equal(
        await loc(".b-wave").getAttribute("d"),
        "M0 58" + (" V9 h" + d + " V58 h" + (100 - d)).repeat(4),
      );
      if (d === 50 && !tr) await shot("#switching", "duty-cycle");
    }
    await slider.press("ArrowLeft");
    assert.equal(await slider.inputValue(), "59");
    await slider.fill("40");
    await choice("state", 0).tap();
    await p.click("#switching summary");
    const math = (await loc(".b-math dd:last-child").allTextContents()).map(
      (v) => v.replace(",", ".").replace("%", ""),
    );
    assert.deepEqual(math, ["40", "0.60 A", "2.19 A", "12.1 mV"]);
    if (!tr) await shot("#switching details", "calculations");
    await p.click("#switching summary");
    assert.equal(await loc("dialog, [data-photo]").count(), 0);
    for (let i = 0; i < study.stages.length; i++) {
      const stage = study.stages[i];
      await choice("stages", i).tap();
      const panel = loc(".b-stage:visible");
      assert.equal(await panel.count(), 1);
      assert.equal(await panel.locator("img").count(), stage.images.length);
      for (const [index, key] of stage.images.entries()) {
        const img = panel.locator("img").nth(index);
        assert((await img.getAttribute("src")).endsWith("/" + study.media[key].file));
        await img.evaluate(node => node.decode());
      }
      await size(tr ? 360 : 1440);
      if (!tr) await shot("#development", "development-" + i);
    }
    await choice("stages", 5).press("ArrowRight");
    assert.equal(
      await choice("stages", 0).getAttribute("aria-pressed"),
      "true",
    );
    if (!tr) await shot("#control", "pid-feedback");
    for (const [i, test] of study.tests.entries()) {
      await choice("target", i).tap();
      const panel = loc(".b-result:visible");
      assert.equal(await panel.count(), 1);
      const readouts = (await panel.locator("dd").allTextContents()).map((v) =>
        v.replace(",", ".").replace("%", "").replaceAll("\u00a0", " "),
      );
      assert.deepEqual(
        readouts,
        i
          ? ["23.75 V", "≈ 2.5 s", "48–55", "1.04"]
          : ["19.72 V", "≈ 1.5 s", "≈ 40", "1.40"],
      );
      assert(
        (await panel.locator(":scope > figure img").getAttribute("src")).endsWith(
          study.media[test.trace].file,
        ),
      );
      const supply = panel.locator(".b-supply img");
      assert((await supply.getAttribute("src")).endsWith(study.media[test.supply].file));
      await supply.evaluate(img => img.decode());
      if (!tr) await shot("#results", "target-" + test.target);
    }
    await p.click(".b-load summary");
    assert.equal(await loc(".b-load img:visible").count(), 2);
    if (!tr) await shot(".b-load", "load-change");
    await size(360);
    assert.equal(
      await loc(".next a").first().getAttribute("href"),
      prefix + "/projects/femtosecond-laser-research/",
    );
    assert.equal(
      await loc(".next a").last().getAttribute("href"),
      prefix + "/projects/sellerlens/",
    );
    assert.equal(
      await loc("aside a").getAttribute("href"),
      (tr ? "" : "/tr") + route,
    );
    await p.goto(host + prefix + "/");
    await size(1440);
    const card = 'a.project[href="' + prefix + route + '"]';
    assert.equal(await loc(".skill a").count(), 0);
    const diagram = '.study-figure[data-study="converter"]:has(' + card + ')';
    assert(await loc(diagram + " .study svg").first().isVisible());
    assert.equal(await loc(diagram + " .callout").count(), 2);
    if (!tr) await shot(diagram, "homepage");
    await p.goto(host + prefix + "/projects/");
    for (const key of ["Embedded Systems", "Power Electronics"]) {
      await p.fill("#project-query",key);
      assert(await loc(card).isVisible());
    }
    const cover = loc(card + " img");
    assert.match(await cover.getAttribute("src"), /assembly\.png$/);
    await cover.scrollIntoViewIfNeeded();
    await cover.evaluate((im) => im.decode());
    if (!tr) await shot(card, "gallery");
    await size(360);
    await p.close();
  }
  const p = await browser.newPage({
    viewport: { width: 1366, height: 840 },
    reducedMotion: "no-preference",
  });
  watch(p);
  await p.goto(host + route + "#switching");
  await p.click("#b-play");
  await p.waitForSelector("[data-mode=off].running");
  assert.equal(
    await p
      .locator(".b-flow")
      .evaluate((el) => getComputedStyle(el).animationName),
    "b-current",
  );
  await p.waitForSelector("[data-mode=on].running");
  await p.click("#b-play");
  const pos = () => p.locator(".b-cursor").getAttribute("transform");
  const x = await pos();
  await p.waitForTimeout(150);
  assert.equal(await pos(), x);
  assert(parseFloat(x.split("(")[1]) >= 100);
  await p.click("#b-play");
  await p.emulateMedia({ reducedMotion: "reduce" });
  await p.waitForSelector(".running", { state: "detached" });
  await p.close();
  assert.deepEqual(reportErrors, []);
  console.log(
    "PASS EN/TR light/dark 11 widths, original images, switching, PWM, ideal outputs, timings, errors, touch, keyboard, inline figures, motion, navigation, console.",
  );
}
async function film(browser, host) {
  const size = { width: 1366, height: 860 };
  const context = await browser.newContext({
    viewport: size,
    recordVideo: { dir: os.tmpdir(), size },
  });
  const p = await context.newPage();
  watch(p);
  const wait = (ms) => p.waitForTimeout(ms);
  const go = async (sel) => {
    await p
      .locator(sel)
      .evaluate((el) =>
        el.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    await wait(1350);
  };
  const choose = async (id, i) => {
    await p
      .locator('[data-choice="' + id + '"] button')
      .nth(i)
      .click();
    await wait(1450);
  };
  await p.goto(host + route);
  await wait(1700);
  await p.click("#flip-board");
  await wait(1550);
  await p.click("#flip-board");
  await wait(1100);
  await go("#switching");
  await p.click("#b-play");
  await wait(6250);
  await p.click("#b-play");
  const bb = await p.locator("#duty").boundingBox();
  const move = (f, steps) =>
    p.mouse.move(bb.x + 8 + f * (bb.width - 16), bb.y + bb.height / 2, {
      steps,
    });
  await move(0.6, 1);
  await p.mouse.down();
  for (const f of [0.4, 0.6, 0.8]) {
    await move(f, 22);
    await wait(760);
  }
  await p.mouse.up();
  await wait(750);
  await p.click("#switching summary");
  await go("#switching details");
  await wait(1150);
  await go("#development");
  for (let i = 1; i < 6; i++) await choose("stages", i);
  await go("#control");
  await wait(1800);
  await go("#results");
  await wait(1950);
  await choose("target", 1);
  await wait(1300);
  await p.click(".b-load summary");
  await go(".b-load");
  await wait(2000);
  await p.click(".b-load summary");
  await go("#results");
  await wait(1250);
  const video = p.video();
  await context.close();
  await video.saveAs(path.join(out, "walkthrough.webm"));
  await video.delete();
  assert.deepEqual(reportErrors, []);
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  process.env.PORT ||= "4555";
  await import("./serve.mjs");
  const host = "http://127.0.0.1:" + process.env.PORT;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    if (process.argv.includes("--film")) await film(browser, host);
    else await verify(browser, host);
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
