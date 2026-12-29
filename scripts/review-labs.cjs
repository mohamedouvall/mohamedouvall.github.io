const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const dir = "screenshots/phase-7-labs";
const slugs = [
  "fourier-transform-visualizer",
  "ms5611-jetson-i2c",
  "rc522-jetson-spi",
];
const errors = [];
async function verify(b, host) {
  const { analyze } = await import("../src/scripts/spectrum.mjs");
  const { compensate } = await import("../src/scripts/sensor.mjs");
  const original = analyze("Square", 10, 3, 45);
  assert.deepEqual(
    original.bins.flatMap((bin, k) => (bin.mag > 0.1 ? [k] : [])),
    [10, 30, 50, 70, 90],
  );
  assert(Math.abs(original.bins[10].mag - 3.82) < 0.01);
  const reading = compensate(
    [40127, 36924, 23317, 23282, 33464, 28312],
    9085466,
    8569150,
  );
  assert.equal(reading.temperature.toFixed(2), "20.08");
  assert.equal(reading.pressure.toFixed(2), "1000.09");
  for (const tr of [false, true]) {
    const p = await b.newPage({ hasTouch: true, reducedMotion: "reduce" });
    p.setDefaultTimeout(7000);
    p.on("pageerror", (e) => errors.push(e.message));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push(r.url());
    });
    const prefix = tr ? "/tr" : "",
      lang = tr ? "tr" : "en";
    const l = (s) => p.locator(s);
    const fit = async (width) => {
      await p.setViewportSize({ width, height: width < 620 ? 844 : 900 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        width,
        p.url(),
      );
    };
    const page = async (name) =>
      p.screenshot({ fullPage: true, path: path.join(dir, name + ".png") });
    const shot = async (sel, name) =>
      l(sel).screenshot({
        path: path.join(dir, lang + "-" + name + ".png"),
        style:
          "header{visibility:hidden!important}:focus-visible{outline:none!important}",
      });
    for (const [index, slug] of slugs.entries()) {
      const route = "/projects/" + slug + "/";
      const study = JSON.parse(
        fs.readFileSync("src/content/cases/" + slug + ".json", "utf8"),
      );
      await p.goto(host + prefix + route);
      assert.equal(await l("html").getAttribute("lang"), lang);
      assert.equal(
        await l("aside a").getAttribute("href"),
        (tr ? "" : "/tr") + route,
      );
      assert(!(await l("main").innerText()).match(/undefined|NaN|�/));
      const key = lang + "-" + slug.split("-")[0];
      for (const theme of ["", "-dark"]) {
        if (theme) await p.click("#theme");
        for (const w of [
          1920, 1440, 1366, 1280, 1024, 820, 768, 720, 600, 390, 360,
        ]) {
          await fit(w);
          if ([1440, 390].includes(w) || (!theme && w === 768))
            await page(key + theme + "-" + w);
        }
      }
      await p.click("#theme");
      await fit(tr ? 360 : 1440);
      if (index === 0) {
        await l(".signal figure img").first().tap();
        assert.equal(await l("dialog, a[href$='.png']").count(), 0);
        assert.equal(await l("#shape option").count(), 7);
        const outputs = new Set();
        for (const [val] of study.shapes) {
          await p.selectOption("#shape", val);
          outputs.add(await l("#wave").evaluate((c) => c.toDataURL()));
        }
        assert.equal(outputs.size, 7);
        await p.click("#reset");
        await l("#bin").fill("30");
        assert.equal(await l(".x-values dd").first().innerText(), "30 Hz");
        await shot("#spectrum", "harmonic");
        await l("#bin").press("ArrowRight");
        assert.equal(await l(".x-values dd").last().innerText(), "—");
        await l("#freq").fill("499");
        assert(await l("#limit").isVisible());
        await l("#amp").fill("0");
        assert.equal(await l(".x-values dd").last().innerText(), "—");
        await l("#angle").fill("-180");
        await l("#freq").fill("0");
        await p.click("#reset");
        assert.equal(await l("#freq").inputValue(), "10");
        assert.equal(await l("#amp").inputValue(), "3");
        assert.equal(await l("#angle").inputValue(), "45");
      } else {
        const wires = l(".x-wires button");
        for (const [i, row] of study.pins.entries()) {
          await wires.nth(i).tap();
          assert.equal(await l(".x-hint").innerText(), row.hint[Number(tr)]);
          assert.equal(await l(".x-wires [aria-pressed=true]").count(), 1);
          assert.equal(
            await wires.nth(i).locator("b").innerText(),
            String(row.pin),
          );
        }
        await wires.last().press("ArrowDown");
        assert.equal(await wires.first().getAttribute("aria-pressed"), "true");
        assert(await l('.next a[href$="/' + slugs[3 - index] + '/"]').count());
        for (const [i, step] of study.steps.entries()) {
          await l(".x-seq button").nth(i).tap();
          assert.equal(await l("#step-note").innerText(), step[Number(tr)]);
        }
        await p.click("#sequence");
        await p.waitForSelector(".x-seq button:first-child[aria-pressed=true]");
        await p.click("#sequence");
        if (index === 1) {
          const val = async (id) =>
            parseFloat((await l(id).innerText()).replace(",", "."));
          assert.equal(await val("#pressure"), 1000.09);
          assert.equal(await val("#temperature"), 20.08);
          await l("#d1").fill("9000000");
          assert.notEqual(await val("#pressure"), 1000.09);
          for (const [n, state] of [
            [8300000, "cold"],
            [7400000, "ice"],
            [9240000, "warm"],
          ]) {
            await l("#d2").fill(String(n));
            assert.equal(
              await l("#correction").innerText(),
              study.copy[state][Number(tr)],
            );
            if (state === "ice") await shot("#demo", "cold");
          }
          await p.click("#reset");
          assert.equal(await val("#pressure"), 1000.09);
          await l("summary").press("Enter");
          assert.equal(await l(".x-coeff code:visible").count(), 6);
        } else {
          const tag = l("#virtual-tag");
          assert(await l("#write").isDisabled());
          if (tr) await tag.tap();
          else {
            await l(".x-field").scrollIntoViewIfNeeded();
            const bb = await tag.boundingBox(),
              end = await l(".x-reader-board").boundingBox();
            await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2);
            await p.mouse.down();
            await p.mouse.move(end.x + end.width / 2, end.y + end.height / 2, {
              steps: 20,
            });
            await p.mouse.up();
          }
          assert.equal(await tag.getAttribute("aria-pressed"), "true");
          assert((await l("#tag-state").innerText()).includes(study.uid));
          for (const invalid of ["ç", "A".repeat(49)]) {
            await l("#message").fill(invalid);
            assert(await l("#write").isDisabled());
          }
          const text = "ABCDEFGHIJKLMNOP1234567890abcdef0123456789ABCDEF";
          await l("#message").fill(text);
          await p.click("#write");
          assert.deepEqual(
            await l(".x-blocks code").allTextContents(),
            text.match(/.{16}/g),
          );
          await shot("#demo", "written");
          await tag.press("Enter");
          assert(await l("#read").isDisabled());
          await tag.press("Enter");
          await l("#message").fill("");
          await p.click("#read");
          assert.equal(await l("#message").inputValue(), text);
          await l("#message").fill("ABC  ");
          await p.click("#write");
          await p.click("#read");
          assert.equal(await l("#message").inputValue(), "ABC");
          await p.click("#clear");
          await p.click("#read");
          assert.equal(await l("#message").inputValue(), "");
          await p.click("#reset");
          assert(await l("#write").isDisabled());
        }
      }
      await fit(360);
    }
    await p.goto(host + prefix + "/");
    assert.equal(await l("#work .project").count(), 4);
    assert.equal(await l(".skill a").count(), 0);
    await p.goto(host + prefix + "/projects/");
    await fit(1440);
    await p.fill("#project-query", "Embedded Systems");
    for (const slug of slugs.slice(1))
      assert(await l('a.project[href$="/' + slug + '/"]').isVisible());
    await shot(".experiments .gallery", "embedded-gallery");
    await p.fill("#project-query", "Digital Signal Processing");
    assert.equal(await l("a.project:visible").count(), 1);
    await shot("a.project:visible", "fourier-card");
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS seven waveforms, ADC example, pin maps, RFID actions, keyboard and touch, previews, 11 widths EN/TR and themes",
  );
}
(async () => {
  fs.mkdirSync(dir, { recursive: true });
  process.env.PORT ||= "4711";
  await import("./serve.mjs");
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  try {
    await verify(b, "http://127.0.0.1:" + process.env.PORT);
  } finally {
    await b.close();
  }
  process.exit();
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
