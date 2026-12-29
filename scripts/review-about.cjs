const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const bio = JSON.parse(fs.readFileSync("src/content/biography.json", "utf8"));
const widths = [
  320, 360, 390, 430, 620, 720, 721, 768, 900, 912, 1024, 1280, 1440, 1920,
];
const dir = "screenshots/phase-9-5-about";
const host = "http://127.0.0.1:" + (process.env.PORT ||= "4911");
(async () => {
  await import("./serve.mjs");
  const b = await chromium.launch({ executablePath: process.env.CHROME_PATH });
  const errors = [];
  function listen(p) {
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
      listen(p);
      const go = (path) => p.goto(base + path);
      const size = (width) =>
        p.setViewportSize({ width, height: width <= 720 ? 844 : 920 });
      const photo = async (name, selector) => {
        const path = dir + "/" + lang + "-" + name + ".png";
        await p.evaluate(() => {
          document.activeElement.blur();
          window.scrollTo(0, 0);
        });
        if (selector) await p.locator(selector).screenshot({ path });
        else await p.screenshot({ fullPage: true, path });
      };
      const fit = async () => {
        // The two angled prints extend outside the album by design. Check the active page and the viewport.
        const issues = await p.evaluate(() =>
          [
            ...document.querySelectorAll(
              "html, .album-pages, .album figcaption, .bio-story p, .bio-story summary, .aspire-story summary, .atlas, .bio-preview, .mount, .mountcopy",
            ),
          ]
            .filter((e) => e.clientWidth && e.scrollWidth > e.clientWidth + 1)
            .map((e) => e.outerHTML.slice(0, 120)),
        );
        assert.deepEqual(
          issues,
          [],
          p.url() + " " + p.viewportSize().width + " " + issues,
        );
      };
      await go("/about/");
      await p.evaluate(async () => {
        for (const img of document.images) {
          img.loading = "eager";
          await img.decode();
        }
      });
      assert.equal(
        await p.locator('.bio-story img[alt]:not([alt=""])').count(),
        7,
      );
      assert.equal(
        await p.locator(".bio-story figure .print + figcaption").count(),
        7,
      );
      assert.equal(await p.locator(".lessons details").count(), 3);
      assert.equal(await p.locator("h1").textContent(), bio.intro.title[tr]);
      const text = await p.locator("main").textContent();
      for (const v of [...bio.languages, "C1", "IsDB–YTB", bio.graduation[tr]])
        assert(text.includes(v), v);
      assert.doesNotMatch(text, /forthcoming|eklenecek|placeholder|�/i);
      const prev = p.locator(".album-nav button").first(),
        next = p.locator(".album-nav button").last();
      const frame = async (i) =>
        assert(
          (
            await p.locator(".album figure:visible img").getAttribute("src")
          ).endsWith(bio.photos[bio.album[i]].file + ".webp"),
        );
      await prev.focus();
      await p.keyboard.press("Enter");
      await frame(2);
      assert(
        await prev.evaluate(
          (e) =>
            e.matches(":focus-visible") &&
            getComputedStyle(e).outlineStyle !== "none",
        ),
      );
      await p.keyboard.press("ArrowRight");
      await frame(0);
      await p.keyboard.press("ArrowLeft");
      await frame(2);
      await p.keyboard.press("Tab");
      await p.keyboard.press("Space");
      await frame(0);
      for (const s of await p.locator(".bio-story summary, .aspire-story summary").all()) {
        await s.focus();
        await p.keyboard.press("Enter");
        assert(
          await s.evaluate(
            (e) =>
              e.parentNode.open && e.nextElementSibling.innerText.length > 60,
          ),
        );
        await p.keyboard.press("Space");
      }
      const originals = p.locator(".bio-story .print");
      assert.equal(await p.locator(".bio-story a.print, .photo-viewer").count(), 0);
      const order = [...bio.album, "field", "view", "aselsan", "flag"];
      for (const [i, key] of order.entries()) {
        const photo = originals.nth(i);
        assert((await photo.locator("img").getAttribute("src")).endsWith(bio.photos[key].file + ".webp"));
        assert.equal(await photo.locator("+ figcaption .photo-caption").textContent(), bio.photos[key].caption[tr]);
      }
      for (const dark of [false, true]) {
        if (dark) await p.click("#theme");
        for (const w of widths) {
          await size(w);
          const label = (dark ? "dark-" : "light-") + w;
          const capture = w === 390 || w === 1440 || (!dark && w === 768);
          await fit();
          if (capture) {
            await photo("about-" + label);
            await photo("intro-" + label, ".bio-intro");
          }
          for (let i = 1; i <= 3; i++) {
            await next.evaluate((e) => e.click());
            await frame(i % 3);
            await fit();
            assert(
              await p.evaluate(() => {
                const btn = document
                  .querySelector(".album-nav")
                  .getBoundingClientRect();
                const cap = document.querySelector(
                  ".album figure:not([hidden]) figcaption",
                );
                const range = document.createRange();
                range.selectNodeContents(cap);
                return [...range.getClientRects()].every(
                  (r) => r.right <= btn.left + 1 || r.bottom < btn.top,
                );
              }),
            );
            if (capture && i < 3 && dark === (w === 390))
              await photo("album-" + i + "-" + label, ".album");
          }
          await p
            .locator("details")
            .evaluateAll((d) => d.forEach((n) => (n.open = true)));
          await fit();
          if (capture && dark === (w === 390)) await photo("expanded-" + label);
          await p
            .locator("details")
            .evaluateAll((d) => d.forEach((n) => (n.open = false)));
        }
      }
      await size(390);
      await p.locator('.chapters a[href="#journey"]').click();
      assert(
        await p.evaluate(
          () =>
            location.hash === "#journey" &&
            document.querySelector("#journey").getBoundingClientRect().y > 60,
        ),
      );
      assert(
        await p.evaluate(() =>
          document
            .getAnimations()
            .every((a) => a.effect.getTiming().duration < 2),
        ),
      );
      await p.locator(".terrain").scrollIntoViewIfNeeded();
      await p.locator(".playing .milestone span").first().waitFor();
      assert.equal(await p.locator(".playing .milestone span:visible").count(), 5);
      await p.locator("#menu").click();
      await p.locator('header nav a[href$="/cv/"]').click();
      await p.waitForURL(base + "/cv/");
      for (const v of [
        bio.award[tr],
        bio.rank[tr],
        bio.degree[tr],
        bio.graduation[tr],
      ])
        assert((await p.locator(".resume").innerText()).includes(v));
      await size(1440);
      await photo("education", ".resume .section:nth-of-type(2)");
      await p.emulateMedia({ media: "print" });
      assert(await p.locator("header").isHidden());
      await fit();
      await p.emulateMedia({ media: "screen" });
      await go("/");
      await p.click("#theme");
      for (const w of widths) {
        await size(w);
        await fit();
        if ([1440, 390].includes(w)) await photo("home-" + w, "#about");
      }
      await p.locator("#about a").click();
      await p.waitForURL(base + "/about/");
      await p.locator("aside a").click();
      await p.waitForURL(host + (tr ? "" : "/tr") + "/about/");
      await p.close();
      const m = await b.newPage({
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      });
      listen(m);
      await m.goto(base + "/about/");
      await m.locator(".album").scrollIntoViewIfNeeded();
      const box = await m.locator(".album img:visible").boundingBox();
      const cdp = await m.context().newCDPSession(m);
      const touch = async (type, x) => {
        // Space touch events so a swipe is not interpreted as an instantaneous fling.
        await m.waitForTimeout(90);
        await cdp.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: x ? [{ x, y: box.y + 92 }] : [],
        });
      };
      await touch("touchStart", 300);
      await touch("touchMove", 180);
      await touch("touchEnd");
      assert(
        (
          await m.locator(".album figure:visible img").getAttribute("src")
        ).endsWith("forum.webp"),
      );
      await m.waitForTimeout(550);
      await m.locator(".album-nav button").first().tap();
      await m
        .locator('.album figure:visible img[src$="project.webp"]')
        .waitFor({ timeout: 3000 });
      await m.locator(".album .print:visible").tap();
      assert.equal(await m.locator("dialog").count(), 0);
      await m.locator('.chapters a[href="#journey"]').tap();
      await m.locator(".traced").waitFor({ timeout: 4000 });
      await m.locator(".bio-move summary").tap();
      await m.locator(".bio-move details[open] p").first().waitFor();
      await m.locator(".field-ending a").first().tap();
      await m.waitForURL(base + "/projects/search-rescue-uav/");
      await m.close();
      const plain = await b.newPage({ javaScriptEnabled: false });
      await plain.goto(base + "/about/");
      assert(await plain.locator(".album-nav").isHidden());
      assert(await plain.locator(".album figure").first().isVisible());
      await plain.locator(".bio-move summary").click();
      await plain.locator(".bio-move details p").first().waitFor();
      await plain.close();
    }
    assert.deepEqual(errors, []);
    console.log(
      "PASS bilingual About at 14 widths, both themes, 7 photos, inline captions, album, swipe, keyboard, map, reduced motion, disclosures, links, home, CV, print and no JS",
    );
  } finally {
    await b.close();
  }
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
