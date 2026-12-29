const assert = require("node:assert/strict");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");

async function run() {
  process.env.PORT ||= "4304";
  await import("./serve.mjs");
  const host = "http://127.0.0.1:" + process.env.PORT;
  const route = "/projects/search-rescue-uav/";
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text());
    });
    for (const locale of ["en", "tr"]) {
      await page.goto(host + (locale === "tr" ? "/tr" : "") + route);
      assert.equal(await page.locator("html").getAttribute("lang"), locale);
      await page.evaluate(async () => {
        for (const img of document.images) img.loading = "eager";
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      for (const width of [1920, 1440, 1366, 1280, 1024, 768, 390, 360, 320]) {
        await page.setViewportSize({ width, height: 900 });
        assert(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          locale + width,
        );
        if (width >= 768) {
          assert(
            await page.locator(".u-toc").evaluate((nav) => {
              const links = nav.querySelectorAll("a");
              const bar = nav.getBoundingClientRect();
              return (
                Math.abs(links[0].getBoundingClientRect().left - bar.left) <
                  1 &&
                Math.abs(
                  links[links.length - 1].getBoundingClientRect().right -
                    bar.right,
                ) < 1
              );
            }),
            "Chapter navigation width " + locale + width,
          );
        }
        assert(
          await page.locator(".u-path ol").evaluateAll((paths) =>
            paths.every((path) => {
              const steps = [...path.querySelectorAll("span")];
              return steps.every(
                (step, i) =>
                  i === 0 ||
                  (getComputedStyle(path).flexDirection === "column"
                    ? step.getBoundingClientRect().top > steps[i - 1].getBoundingClientRect().bottom
                    : step.getBoundingClientRect().left > steps[i - 1].getBoundingClientRect().right),
              );
            }),
          ),
          "Overlapping path labels at " + locale + width,
        );
        const sizes = await page
          .locator(".u-examples img,.u-field .current img,video")
          .evaluateAll((els) =>
            els.map((el) => {
              const r = el.getBoundingClientRect();
              return [
                r.width,
                r.height,
                el.naturalWidth || el.videoWidth || 1280,
                el.naturalHeight || el.videoHeight || 720,
              ];
            }),
          );
        for (const [w, h, nw, nh] of sizes)
          assert(Math.abs((w * nh) / nw - h) < 1, "Media proportions");
        assert(sizes[0][0] <= 700);
        if (width >= 768)
          assert(
            Math.max(...sizes.slice(1, 4).map((s) => s[1])) -
              Math.min(...sizes.slice(1, 4).map((s) => s[1])) <
              1,
          );
      }
      const clip = page.locator("video");
      const playback = page.locator(".u-playback");
      assert(await clip.evaluate((v) => v.paused && !v.controls));
      assert.equal(await page.locator(".u-moments").count(), 0);
      await playback.click();
      await page.waitForFunction(
        () => document.querySelector("video").currentTime > 0.1,
      );
      assert(await clip.evaluate((v) => !v.paused && !v.controls));
      assert(await playback.locator("svg").isHidden());
      assert(await page.locator(".u-replay").isHidden());
      assert(await page.locator(".u-fullscreen").isHidden());
      await playback.press("Space");
      assert(await clip.evaluate((v) => v.paused));
      assert.equal(
        await page.locator("#hardware").evaluate((e) => e.open),
        false,
      );
      await page.locator("#hardware summary").click();
      const samples = page.locator("#hardware [data-photo]");
      assert.equal(await samples.count(), 5);
      await samples.first().click();
      for (let i = 1; i < 5; i++) {
        await page.keyboard.press("ArrowRight");
        assert.equal(
          await page.locator("dialog img").getAttribute("src"),
          await samples.nth(i).evaluate((a) => a.href),
        );
      }
      await page.keyboard.press("Escape");
      assert(
        await samples.first().evaluate((a) => a === document.activeElement),
      );
      assert.equal(await page.locator("a[data-photo]").count(), 5);
      for (const group of [".u-examples", ".u-system figure"]) {
        await page.locator(group + " img").first().click();
        assert(await page.locator("dialog").isHidden());
      }
      const slider = page.locator(".u-overlap input");
      const scores = async () =>
        (await page.locator(".u-target b").allTextContents()).map((value) =>
          value.replace(",", "."),
        );
      assert.deepEqual(await scores(), ["0.50", "0.80"]);
      await slider.focus();
      await slider.press("Home");
      assert.deepEqual(await scores(), ["1.00", "1.00"]);
      await slider.press("End");
      assert.deepEqual(await scores(), ["0.00", "0.50"]);
      await slider.fill("4");
      const tabs = page.locator(".u-selectors button");
      await tabs.first().scrollIntoViewIfNeeded();
      const y = await page.evaluate(() => scrollY);
      await tabs.nth(1).click();
      assert.equal(await page.evaluate(() => scrollY), y);
      await page.keyboard.press("ArrowRight");
      assert.equal(await tabs.nth(2).getAttribute("aria-current"), "true");
      const touchTarget = page.locator(".u-frames");
      await touchTarget.evaluate((el) => {
        for (const [type, x] of [
          ["touchstart", 185],
          ["touchend", 70],
        ]) {
          const t = new Touch({
            identifier: 1,
            target: el,
            clientX: x,
            clientY: 80,
          });
          el.dispatchEvent(
            new TouchEvent(type, {
              bubbles: true,
              changedTouches: [t],
              touches: type === "touchstart" ? [t] : [],
            }),
          );
        }
      });
      assert.equal(await tabs.first().getAttribute("aria-current"), "true");
      await page.locator(".u-frames .current img").click();
      assert(await page.locator("dialog").isHidden());
      await samples.last().press("Enter");
      await page.locator("dialog [data-step='1']").click();
      assert.equal(await page.locator("dialog img").getAttribute("src"), await samples.first().evaluate(a => a.href));
      await page.keyboard.press("Escape");
      assert(await samples.last().evaluate(a => a === document.activeElement));
      assert.deepEqual(
        (await page.locator(".u-bar b").allTextContents()).map((s) =>
          s.replace(",", "."),
        ),
        [
          "0.8997",
          "0.9109",
          "0.7953",
          "0.8065",
          "0.8433",
          "0.8694",
          "0.4013",
          "0.4481",
        ],
      );
      await page.locator('.u-toc a[href="#deployment"]').click();
      await page.waitForFunction(
        () =>
          document.querySelector(".u-toc [aria-current]").hash ===
          "#deployment",
      );
      await page.click("#theme");
      assert(await page.locator("html.dark").count());
      await page.click("#theme");
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(host + route);
    const video = page.locator("video");
    for (const codec of ["flight-av1.mp4", "flight-h264.mp4"]) {
      const decoded = await video.evaluate(async (v, file) => {
        v.src = "/videos/projects/search-rescue-uav/" + file;
        await v.play();
        await new Promise((resolve) => v.requestVideoFrameCallback(resolve));
        v.pause();
        return [v.videoWidth, v.videoHeight, v.duration];
      }, codec);
      assert.deepEqual(decoded.slice(0, 2), [1280, 720]);
      assert(Math.abs(decoded[2] - 7.4) < 0.1);
    }
    const fallback = await video.evaluate(async (v) => {
      v.removeAttribute("src");
      v.querySelector("source").type = "video/unsupported";
      v.load();
      await v.play();
      await new Promise((resolve) => v.requestVideoFrameCallback(resolve));
      v.pause();
      return v.currentSrc;
    });
    assert(fallback.endsWith("flight-h264.mp4"));
    await page.locator(".u-fullscreen").click();
    await page.waitForFunction(
      () => document.fullscreenElement === document.querySelector(".u-player"),
    );
    await page.locator(".u-fullscreen").click();
    await page.waitForFunction(() => !document.fullscreenElement);
    await video.evaluate(async (v) => {
      v.currentTime = v.duration - 0.12;
      const ended = new Promise((resolve) =>
        v.addEventListener("ended", resolve, { once: true }),
      );
      await v.play();
      await ended;
    });
    const replay = page.locator(".u-replay");
    assert(await replay.isVisible());
    assert.equal(await page.locator(".u-player button:visible").count(), 1);
    assert(await video.evaluate((v) => !v.controls));
    await replay.focus();
    await page.keyboard.press("Enter");
    await video.evaluate(async (v) => {
      await new Promise((resolve) => v.requestVideoFrameCallback(resolve));
      if (v.currentTime >= 1) throw Error("Video replay");
      v.pause();
    });
    assert(await replay.isHidden());
    assert(await video.evaluate((v) => !v.controls));
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.reload();
    await page.waitForFunction(
      () => document.querySelector("video").currentTime > 0.1,
    );
    await page.locator("#dataset").scrollIntoViewIfNeeded();
    await page.waitForFunction(() => document.querySelector("video").paused);
    for (const s of [".u-path ol", ".u-distribution", ".u-chart"]) {
      await page.locator(s).first().scrollIntoViewIfNeeded();
      await page.waitForFunction(
        (sel) => document.querySelector(sel).classList.contains("seen"),
        s,
      );
    }
    await page
      .locator("#field-title")
      .evaluate((el) =>
        el.scrollIntoView({ behavior: "instant", block: "center" }),
      );
    await page.waitForFunction(() => {
      const path = document.querySelector(".u-link-path path");
      return (
        path.getTotalLength() > 100 &&
        parseFloat(getComputedStyle(path).strokeDashoffset) === 0
      );
    });
    await page.locator(".u-examples img").first().click();
    await page.locator("dialog").waitFor({ state: "hidden" });
    assert.deepEqual(errors, []);
    console.log(
      "PASS: EN/TR at nine widths, uncropped media, full gallery navigation, focus, swipe, reduced motion, control-free playback and Replay, both codecs, fallback, visibility playback, chart and signal entrances.",
    );
  } finally {
    await browser.close();
  }
}
run()
  .then(() => process.exit(0))
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
