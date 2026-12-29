const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const records = JSON.parse(
  fs.readFileSync("src/content/experience.json", "utf8"),
);
const dir = "output/experience-review/checks";
const widths = [
  320, 360, 390, 430, 620, 700, 701, 768, 1000, 1001, 1024, 1280, 1440, 1920,
];
const host = "http://127.0.0.1:" + (process.env.PORT ||= "4820");
(async () => {
  await import("./serve.mjs");
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  const errors = [];
  const observe = (p) => {
    p.on("pageerror", (e) => errors.push([p.url(), e.message, e.stack]));
    p.on("console", (m) => {
      if (m.type() === "error") errors.push([p.url(), m.text(), m.location()]);
    });
  };
  try {
    for (const tr of [0, 1]) {
      const lang = tr ? "tr" : "en",
        base = host + (tr ? "/tr" : "");
      const p = await browser.newPage({
        reducedMotion: "reduce",
        viewport: { width: 1440, height: 900 },
      });
      observe(p);
      const go = (path) => p.goto(base + path);
      const shot = async (name, selector) => {
        await p.evaluate(() => {
          document.activeElement.blur();
          window.scrollTo(0, 0);
        });
        const path = dir + "/" + lang + "-" + name + ".png";
        if (selector) await p.locator(selector).screenshot({ path });
        else await p.screenshot({ path, fullPage: true });
      };
      const fit = async (selector) => {
        const issues = await p.evaluate(
          (sel) =>
            [...document.querySelectorAll(sel)]
              .filter((e) => e.scrollWidth > e.clientWidth + 1 && e.clientWidth)
              .map((e) => e.className || e.tagName),
          selector,
        );
        assert.deepEqual(
          issues,
          [],
          p.url() + " " + p.viewportSize().width + " overflow " + issues,
        );
      };
      const size = (width) =>
        p.setViewportSize({ width, height: width > 700 ? 900 : 844 });
      for (const [route, group, entry, name] of [
        ["/experience/", ".timeline", ".placement", "experience"],
        ["/", "#experience", ".job-link", "home"],
        ["/cv/", ".resume .section:has(.cv-jobs)", ".cv-job", "cv"],
      ]) {
        await go(route);
        const entries = p.locator(entry);
        assert.equal(await entries.count(), 3);
        assert.doesNotMatch(
          await p.locator(group).innerText(),
          /forthcoming|eklenecek|Third internship|Üçüncü staj|placeholder|�/i,
        );
        for (const [i, r] of records.entries()) {
          const item = entries.nth(i);
          assert((await item.innerText()).includes(r.role[tr]));
          assert((await item.innerText()).includes(r.name));
          assert.deepEqual(
            await item
              .locator("time")
              .evaluateAll((nodes) => nodes.map((n) => n.dateTime)),
            [r.start, r.end],
          );
          if (name !== "experience")
            assert.equal(
              await (name === "cv" ? item.locator("a") : item).getAttribute(
                "href",
              ),
              (tr ? "/tr" : "") + "/experience/#" + r.id,
            );
        }
        if (name === "experience") {
          assert.equal(
            await p.locator("#infinitus details, #infinitus a").count(),
            0,
          );
          assert.equal(
            await p.locator("#aselsan a").getAttribute("href"),
            "https://www.linkedin.com/feed/update/urn:li:activity:7375955329655681024/",
          );
          assert.equal(await p.locator(".placement details, .placement summary").count(), 0);
          assert.equal(await p.locator(".baseline").count(), 1);
          assert.equal(
            await p
              .locator("#z-sistem .baseline")
              .count(),
            1,
          );
          assert.match(
            await p.locator("#z-sistem .assignment > p").first().innerText(),
            /29[,.]642/,
          );
          assert.match(
            await p.locator("#z-sistem .assignment > p").first().innerText(),
            /YOLO26s/,
          );
          assert.doesNotMatch(
            await p.locator("#z-sistem .assignment > p").first().innerText(),
            /mAP|914/,
          );
          for (const link of await p.locator(".career-beyond a").all()) {
            await link.focus();
            assert(await link.evaluate((el) => el === document.activeElement));
          }
        }
        for (const dark of [false, true]) {
          if ((await p.locator("html.dark").count()) > 0 !== dark)
            await p.click("#theme");
          for (const w of widths) {
            await size(w);
            // The Home section's backdrop intentionally extends into both page margins.
            const content = name === "home" ? "#experience > *" : group;
            await fit("html," + content + "," + entry + ",.assignment");
            const capture =
              [390, 1440].includes(w) ||
              (!dark && w === 768 && name === "experience");
            const suffix = (dark ? "dark" : "light") + "-" + w;
            if (capture)
              await shot(
                name + "-" + suffix,
                name === "experience" ? null : group,
              );
            if (name === "experience") {
              await fit("html,.assignment,.baseline,.career-beyond");
              assert(await p.locator("#aselsan .assignment").isVisible());
              assert.match(
                await p.locator(".baseline").innerText(),
                tr ? /0,792.*0,914/ : /0\.792.*0\.914/,
              );
              assert.match(await p.locator(".baseline").innerText(), /YOLO11s/);
              assert.doesNotMatch(
                await p.locator(".baseline").innerText(),
                /YOLO26/,
              );
              assert.equal(
                await p.evaluate(
                  () =>
                    document
                      .getAnimations()
                      .filter((a) => a.effect.getTiming().duration > 1).length,
                ),
                0,
              );

            }
          }
        }
        if (name === "home" || name === "cv") {
          await size(390);
          await p
            .locator(name === "home" ? ".job-link" : ".cv-job a")
            .nth(name === "home" ? 1 : 2)
            .click();
          const id = name === "home" ? "aselsan" : "infinitus";
          await p.waitForURL(base + "/experience/#" + id);
          await p.waitForFunction((key) => {
            const y = document.getElementById(key).getBoundingClientRect().y;
            return y >= 60 && y < innerHeight - 80;
          }, id);
          await go(route);
        }
        if (name === "cv") {
          await size(1280);
          await p.emulateMedia({ media: "print" });
          assert(await p.locator("header").isHidden());
          for (const job of await entries.all()) assert(await job.isVisible());
          await fit("html,.cv-job");
          await shot("cv-print", group);
          await p.emulateMedia({ media: "screen" });
        }
      }
      await p.close();
      const mobile = await browser.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      });
      observe(mobile);
      await mobile.goto(base + "/experience/");
      assert.equal(await mobile.locator(".placement details").count(), 0);
      await mobile.locator("#menu").tap();
      await mobile.locator('header nav a[href$="/cv/"]').tap();
      await mobile.waitForURL(base + "/cv/");
      await mobile.locator(".cv-jobs").waitFor();
      await mobile.locator(".cv-job a").first().tap();
      await mobile.waitForURL(base + "/experience/#z-sistem");
      await mobile.locator(".logo").tap();
      await mobile.waitForURL(base + "/");
      await mobile.locator(".job-link").nth(1).tap();
      await mobile.waitForURL(base + "/experience/#aselsan");
      await mobile.locator("#aselsan .assignment").waitFor();
      await mobile.close();
      const plain = await browser.newPage({ javaScriptEnabled: false });
      await plain.goto(base + "/experience/");
      await plain
        .locator(".baseline")
        .waitFor({ state: "visible", timeout: 3000 });
      await plain.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS EN/TR Experience, home and CV at " +
        widths.length +
        " widths, light and dark, links, dates, results, keyboard, touch, reduced motion, print, no JS and console",
    );
  } finally {
    await browser.close();
  }
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
