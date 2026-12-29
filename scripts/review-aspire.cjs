const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const content = JSON.parse(
  fs.readFileSync("src/content/leadership.json", "utf8"),
);
const widths = [
  320, 360, 390, 430, 620, 621, 720, 768, 880, 881, 1024, 1280, 1440, 1920,
];
const host = "http://127.0.0.1:" + (process.env.PORT ||= "5012");
const dir = "screenshots/phase-10-aspire-revised";
fs.mkdirSync(dir, { recursive: true });
(async () => {
  await import("./serve.mjs");
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const errors = [];
  function observe(p) {
    p.on("pageerror", (e) => errors.push([p.url(), e.message]));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push([p.url(), m.text()]);
    });
    p.on("response", (r) => {
      if (r.status() >= 400) errors.push([r.url(), r.status()]);
    });
  }
  try {
    for (const tr of [0, 1]) {
      const base = host + (tr ? "/tr" : ""),
        lang = tr ? "tr" : "en";
      const p = await b.newPage({ reducedMotion: "reduce" });
      observe(p);
      const width = (w) =>
        p.setViewportSize({ width: w, height: w < 700 ? 844 : 950 });
      const section = p.locator("#aspire");
      const rows = section.locator("details");
      const fit = async () => {
        const issues = await p.evaluate(() =>
          [
            document.documentElement,
            ...document.querySelectorAll(
              "#aspire, #aspire h2, #aspire p, #aspire summary, #aspire a, #aspire figcaption",
            ),
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.tagName),
        );
        assert.deepEqual(
          issues,
          [],
          p.url() + " overflow at " + p.viewportSize().width,
        );
      };
      const shot = async (name) => {
        await p.evaluate(() => {
          document.activeElement.blur();
          document
            .getElementById("aspire")
            .scrollIntoView({ block: "center", behavior: "instant" });
        });
        await p.screenshot({ path: dir + "/" + lang + "-" + name + ".png" });
      };
      const open = (ids) =>
        rows.evaluateAll(
          (list, active) =>
            list.forEach((e, i) => (e.open = active.includes(i))),
          ids,
        );
      await width(1440);
      await p.goto(base + "/#aspire");
      assert.equal(await section.count(), 1);
      assert((await section.innerText()).includes(content.preview[tr]));
      assert((await section.innerText()).includes(content.program));
      assert((await section.innerText()).includes(content.homeTitle[tr]));
      for (const w of widths) {
        await width(w);
        await fit();
      }
      await width(1440);
      await shot("home");
      await section.locator("a").click();
      await p.waitForURL(base + "/about/#aspire");
      await p.waitForFunction(
        () => document.querySelector("header aside a").hash === "#aspire",
      );
      assert.equal(await section.count(), 1);
      assert.equal(await rows.count(), content.lessons.length);
      assert.equal(await section.locator("a, img, iframe, object").count(), 0);
      assert.equal(await section.locator(".round-table").count(), 1);
      for (const info of [
        content.title,
        content.direction,
        content.intro,
        content.takeaway,
      ]) {
        assert((await section.innerText()).includes(info[tr]));
      }
      for (const [i, l] of content.lessons.entries()) {
        const row = rows.nth(i);
        const summary = row.locator("summary");
        await summary.focus();
        await p.keyboard.press("Enter");
        assert(
          await summary.evaluate(
            (e) => e.matches(":focus-visible") && e.parentNode.open,
          ),
        );
        assert((await row.innerText()).includes(l.reflection[tr]));
        assert((await row.innerText()).includes(l.practice[tr]));
        await p.keyboard.press("Space");
        assert(await row.evaluate((e) => !e.open));
      }
      for (const dark of [false, true]) {
        if (dark) await p.click("#theme");
        await p.evaluate(() => document.activeElement.blur());
        for (const w of widths) {
          await width(w);
          await open([]);
          await fit();
          const name = (dark ? "dark" : "light") + "-" + w;
          if (w === 390 || w === 768) {
            await section.screenshot({
              style: "header { visibility: hidden !important; }",
              path: dir + "/" + lang + "-" + name + ".png",
            });
          } else if (w === 1440) await shot(name);
          await open([0, 1, 2]);
          await fit();
          assert(
            await section.evaluate((e) =>
              e
                .getAnimations({ subtree: true })
                .every((a) => a.effect.getTiming().duration < 2),
            ),
          );
          if ((w === 1440 && !dark) || (w === 390 && dark)) {
            await open([1]);
            if (w < 700) {
              await rows
                .nth(1)
                .evaluate((e) => e.scrollIntoView({ block: "center" }));
              await p.screenshot({
                path: dir + "/" + lang + "-ai-" + name + ".png",
              });
            } else await shot("ai-" + name);
            await open([0, 1, 2]);
            await p.evaluate(() => window.scrollTo(0, 0));
            await p.screenshot({
              path: dir + "/" + lang + "-story-" + name + ".png",
              fullPage: true,
            });
          }
        }
      }
      await width(390);
      await open([]);
      await section.evaluate((e) => e.scrollIntoView());
      await p.waitForFunction(
        () => document.querySelector("header aside a").hash === "#aspire",
      );
      await p.locator("header aside a").click();
      await p.waitForURL(host + (tr ? "" : "/tr") + "/about/#aspire");
      assert(
        await section.evaluate(
          (e) =>
            e.getBoundingClientRect().top >= 55 &&
            e.getBoundingClientRect().top < innerHeight,
        ),
      );
      await p.close();
      for (const js of [false, true]) {
        const phone = await b.newPage({
          javaScriptEnabled: js,
          reducedMotion: js ? "no-preference" : "reduce",
          viewport: { width: 390, height: 844 },
          hasTouch: true,
          isMobile: true,
        });
        observe(phone);
        await phone.goto(base + "/about/#aspire");
        const first = phone.locator(".lessons summary").first();
        console.log("Touch", lang, { js });
        await first.evaluate((e) =>
          e.scrollIntoView({ behavior: "instant", block: "center" }),
        );
        await first.tap({ timeout: 7000 });
        await phone
          .locator(".lessons details[open] p")
          .first()
          .waitFor({ timeout: 3500 });
        assert(
          (await phone.locator(".lessons details[open]").innerText()).includes(
            content.lessons[0].practice[tr],
          ),
        );
        await phone.close();
      }
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS Aspire EN/TR at 14 widths, light/dark, homepage and language links, all reflections, programme and career goals, no attached media, keyboard, reduced motion, touch, no JS, console",
    );
  } finally {
    await b.close();
  }
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
