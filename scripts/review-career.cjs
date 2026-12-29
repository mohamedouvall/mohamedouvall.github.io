const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const cv = JSON.parse(fs.readFileSync("src/content/cv.json", "utf8"));
const contact = JSON.parse(fs.readFileSync("src/content/contact.json", "utf8"));
const dir = "screenshots/phase-11";
const port = (process.env.PORT ||= "5022");
fs.mkdirSync(dir, { recursive: true });
(async () => {
  await import("./serve.mjs");
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const errors = [];
    for (const lang of [0, 1]) {
      const code = lang ? "tr" : "en";
      const host = "http://127.0.0.1:" + port;
      const base = host + (lang ? "/tr" : "");
      const p = await browser.newPage({ reducedMotion: "reduce" });
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      for (const route of ["/#contact", "/cv/"]) {
        await p.goto(base + route);
        const home = route === "/#contact";
        const area = p.locator(home ? "#contact" : ".resume");
        const text = await area.innerText();
        assert(text.includes(contact.availability[lang]));
        assert(!/\+90|552\s*464|Eaton|Beckhoff|DuPont|�/.test(text));
        for (const href of [
          "mailto:" + contact.email,
          contact.linkedin,
          contact.github,
        ])
          assert.equal(await area.locator('a[href="' + href + '"]').count(), 1);
        const button = area.locator("[download]");
        assert.equal(await button.getAttribute("href"), cv.pdf[lang]);
        if (!home) {
          assert.equal(
            await area.locator('a[target="_blank"]').getAttribute("href"),
            cv.pdf[lang],
          );
          assert.equal(await area.locator(".cv-job").count(), 3);
          assert(
            text.includes(cv.gpa[lang]) && text.includes(cv.languages[lang]),
          );
        }
        assert.equal(await area.locator(".cv-picker").count(), 0);
        if (!home) assert(await area.locator(".cv-body a").evaluateAll(links =>
          links.length > 0 && links.every(a => getComputedStyle(a).textDecorationLine === "none")));
        await button.focus();
        assert(await button.evaluate((e) => e.matches(":focus-visible")));
        const [download] = await Promise.all([
          p.waitForEvent("download"),
          p.keyboard.press("Enter"),
        ]);
        assert(
          fs
            .readFileSync(await download.path())
            .equals(fs.readFileSync("public" + cv.pdf[lang])),
        );
        await p.evaluate(() => document.activeElement.blur());
        for (const dark of [false, true]) {
          if ((await p.locator("html.dark").count()) !== Number(dark))
            await p.click("#theme");
          for (const width of [
            320, 360, 390, 430, 620, 621, 760, 768, 940, 941, 1024, 1280, 1440,
            1920,
          ]) {
            await p.setViewportSize({ width, height: width < 680 ? 844 : 940 });
            const bad = await p.evaluate(() =>
              [
                document.documentElement,
                ...document.querySelectorAll(".resume *,#contact *,footer"),
              ]
                .filter(
                  (e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1,
                )
                .map((e) => e.className || e.tagName),
            );
            assert.deepEqual(
              bad,
              [],
              code + " " + route + " " + width + " " + bad.join(","),
            );
            if ([390, 768, 1440].includes(width)) {
              await p.evaluate(
                (home) =>
                  window.scrollTo({
                    top: home ? document.body.scrollHeight : 0,
                    behavior: "instant",
                  }),
                home,
              );
              await p.screenshot({
                path:
                  dir +
                  "/" +
                  code +
                  "-" +
                  (home ? "contact" : "cv") +
                  "-" +
                  width +
                  (dark ? "-dark" : "") +
                  ".png",
                fullPage: !home,
              });
            }
          }
        }
        if (home) {
          await area.evaluate((e) => e.scrollIntoView());
          await p.waitForFunction(
            () => document.querySelector("header aside a").hash === "#contact",
          );
          await area.locator('a[href$="/cv/"]').click();
          await p.waitForURL(base + "/cv/");
        } else {
          await p.click("header aside a");
          await p.waitForURL(host + (lang ? "" : "/tr") + "/cv/");
          assert.equal(
            await p.locator(".cv-download").getAttribute("href"),
            cv.pdf[1 - lang],
          );
        }
      }
      await p.goto(base + "/projects/");
      await p.fill(
        "#project-query",
        lang ? "Gömülü Sistemler" : "Embedded Systems",
      );
      assert(await p.locator('a[href$="search-rescue-uav/"]:visible').count());
      await p.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS CV and contact EN/TR, 14 widths, both themes, keyboard download, file contents, contact links, language switch, project search",
    );
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
