const assert = require("node:assert/strict");
const fs = require("node:fs");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
(async () => {
  process.env.PORT = process.env.PORT || "4187";
  await import("./serve.mjs");
  const b = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
    headless: true,
  });
  const p = await b.newPage({ reducedMotion: "reduce" }),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  const host = "http://127.0.0.1:" + process.env.PORT,
    go = (r) => p.goto(host + r),
    links = new Set();
  const routes = fs
    .readdirSync("dist", { recursive: true })
    .filter((x) => x.endsWith("index.html"))
    .map((x) => "/" + x.replaceAll("\\", "/").replace("index.html", ""));
  assert.equal(routes.length, 30);
  const locked = fs.readdirSync("src/content/projects")
    .map(name => JSON.parse(fs.readFileSync("src/content/projects/" + name, "utf8")))
    .filter(project => project.locked)
    .map(project => "/projects/" + project.slug + "/");
  for (const r of routes) {
    assert.equal((await go(r)).status(), 200);
    assert.equal(
      await p.locator("html").getAttribute("lang"),
      r.startsWith("/tr/") ? "tr" : "en",
    );
    assert.equal(await p.locator("h1").count(), 1);
    const route = r.replace(/^\/tr\//, "/");
    assert(await p.locator(".languages a").evaluate(a =>
      a.getAttribute("aria-label").startsWith(a.textContent.trim())));
    if (route === "/cv/") {
      assert(await p.locator(".cv-body a").evaluateAll(links =>
        links.length > 0 && links.every(a => a.querySelector('.link-arrow[aria-hidden="true"]'))));
    }
    if (route === "/projects/search-rescue-uav/") {
      const repo = await p.locator(".u-meta a").getAttribute("href");
      assert.equal(await p.locator(`main a[href="${repo}"]`).count(), 1);
      assert.equal(await p.locator('#results a[href="#overview"]').count(), 0);
      assert.equal(await p.locator('.u-toc a[href="#overview"]').count(), 1);
    }
    if (route === "/projects/femtosecond-laser-research/") {
      assert.equal(await p.locator(".r-paper-link").count(), 1);
      assert.equal(await p.locator("#publication a").count(), 1);
      assert.equal(await p.locator("#publication .r-paper-link").count(), 1);
    }
    if (route === "/projects/pid-boost-converter/") {
      const duty = p.locator("#duty");
      const limit = p.locator("#duty-limit");
      const initial = await duty.inputValue();
      await duty.fill(await limit.getAttribute("data-limit"));
      assert.equal(await limit.locator("span").innerText(), await limit.getAttribute("data-label"));
      await duty.press("ArrowRight");
      const warning = await limit.getAttribute("data-simulation");
      assert((await limit.innerText()).includes(warning));
      assert((await duty.getAttribute("aria-valuetext")).includes(warning));
      await duty.fill(initial);
      assert(!(await limit.innerText()).includes(warning));
      const ending = await p.locator(".b-ending").innerText();
      for (const error of await p.locator(".b-result dl > div:last-child dd").allTextContents())
        assert(ending.includes(error));
    }
    if (locked.includes(route)) {
      assert.equal(await p.locator('meta[name="robots"]').getAttribute("content"), "noindex");
      assert.equal(await p.locator(".upcoming-page .project-lock").innerText(),
        r.startsWith("/tr/") ? "Yakında" : "Coming soon");
      assert.equal(await p.locator("main input, main button, .demopanel").count(), 0);
    }
    if (route === "/about/") {
      assert.equal(await p.locator(".bio-intro a").count(), 0);
      assert.equal(await p.locator('.chapters a[href="#journey"]').count(), 1);
      const note = p.locator("#journey .bac-note");
      await p.locator("#journey summary").press("Enter");
      assert(await note.isVisible());
      assert((await note.innerText()).includes("Bac C"));
      assert(await p.locator("main p").evaluateAll(items =>
        items.every(el => getComputedStyle(el).textAlign === "justify")));
      const portrait = p.locator("#graduation .print img");
      assert(await portrait.evaluate(img => img.src.endsWith("/flag.webp")));
      await portrait.click();
      assert.equal(await p.locator("dialog").count(), 0);
    }
    const hardware = route === "/projects/search-rescue-uav/";
    assert.equal(await p.locator("main dialog").count(), hardware ? 1 : 0);
    assert.equal(await p.locator('main a[href^="/images/"]:not(#hardware a, dialog a)').count(), 0);
    if (route === "/experience/") {
      assert.equal(await p.locator('main a[href$="/cv/"]').count(), 0);
      assert.equal(await p.locator(".placement").count(), 3);
      assert.equal(await p.locator(".placement details, .placement summary").count(), 0);
      for (const id of ["z-sistem", "aselsan", "infinitus"]) {
        assert(await p.locator("#" + id + " .assignment > p").first().isVisible());
      }
      assert.match(await p.locator("#z-sistem .assignment").innerText(), /SPI.*I²C/);
      assert.equal(await p.locator(".career-beyond a").count(), 2);
      assert.match(await p.locator("#z-sistem .baseline").innerText(), /YOLO11s.*mAP@50/);
      assert.match(await p.locator("#z-sistem .assignment > p").first().innerText(), /YOLO26s[\s\S]*58–60/);
      assert(await p.locator("#aselsan .internship-post").isVisible());
    }
    if (route === "/projects/") {
      assert.equal(await p.locator("article.upcoming").count(), locked.length);
      assert.equal(await p.locator(".experiments + .university-work + .planned").count(), 1);
      assert.equal(await p.locator(".university-work .lab-sheet").count(), 3);
      assert.equal(await p.locator(".university-work :is(button, a, [tabindex])").count(), 0);
      assert.equal(await p.locator(".upcoming a, .upcoming button, .upcoming[tabindex]").count(), 0);
    }
    for (const path of locked)
      assert.equal(await p.locator('main a[href$="' + path + '"]').count(), 0);
    const body = await p.locator("body").innerText();
    assert(!/[\u00e2][\u20ac]|\ufffd/.test(body));
    for (const href of await p
      .locator('a[href^="/"]')
      .evaluateAll((els) => els.map((e) => e.pathname)))
      links.add(href);
    assert(
      await p.evaluate(async () => {
        document.querySelectorAll("img").forEach((i) => (i.loading = "eager"));
        // Let the browser finish choosing responsive sources before decoding.
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        await Promise.all([...document.images].map(async (image) => {
          try {
            await image.decode();
          } catch (error) {
            throw new Error(location.pathname + " failed to decode " + (image.currentSrc || image.src) + ": " + error.message);
          }
        }));
        return [...document.images].every((i) => i.naturalWidth > 0);
      }),
    );
    for (const width of [1920, 1440, 1280, 1100, 1024, 768, 621, 390, 360, 320]) {
      await p.setViewportSize({ width, height: 900 });
      assert(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Overflow " + width + " " + r,
      );
      if (route === "/" || route === "/about/") {
        assert.equal(await p.locator(".mount button:not(.milestone button)").count(), 0);
        assert.equal(await p.locator(".milestone button[aria-labelledby]").count(), 5);
        assert(await p.locator("main p").evaluateAll(items =>
          items.every(el => getComputedStyle(el).textAlign === "justify")));
        const styles = await p.locator(".mountcopy p").evaluateAll(paragraphs =>
          paragraphs.map(el => {
            const s = getComputedStyle(el);
            return [s.fontFamily, s.fontSize, s.fontWeight, s.lineHeight, s.letterSpacing, s.color];
          }));
        assert.equal(styles.length, 2);
        assert.deepEqual(styles[0], styles[1]);
        const clear = await p.locator(".terrain").evaluate(terrain => {
          const labels = [...terrain.querySelectorAll(".milestone span")].map(node => node.getBoundingClientRect());
          return labels.every((a, i) => labels.slice(i + 1).every(b =>
            a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom));
        });
        assert(clear, "Overlapping milestone labels at " + width + " on " + r);
      }
    }
  }
  links.forEach((r) => assert(routes.includes(r) || fs.statSync("dist"+r,{throwIfNoEntry:false})?.isFile(), "broken " + r));
  await go("/projects/");
  await p.keyboard.press("Tab");
  await p.keyboard.press("Enter");
  assert.equal(await p.evaluate(() => document.activeElement.id), "main");
  assert.equal(await p.locator("#category, #list-view, #filter").count(), 0);
  const preview = p.locator("#test-flight");
  const flightControl = p.locator(".field-actions button");
  assert(await preview.isHidden());
  await flightControl.press("Enter");
  await p.waitForFunction(() => document.querySelector("#test-flight").currentTime > 0);
  await preview.evaluate(video => { video.currentTime = video.duration - 0.2; });
  await p.waitForFunction(() => document.querySelector("#test-flight").ended);
  assert.equal(await flightControl.innerText(), "Replay");
  await flightControl.click();
  await p.waitForFunction(() => !document.querySelector("#test-flight").paused);
  await p.fill("#project-query", "I2C");
  assert(await preview.evaluate(video => video.paused && video.hidden));
  assert.equal(await p.locator(".collection:visible").count(), 1);
  assert(await p.locator(".university-work").isHidden());
  await p.press("#project-query", "Escape");
  assert.equal(await p.locator(".collection:visible").count(), 4);
  assert(await p.locator(".university-work").isVisible());
  await p.fill("#project-query", "I2C");
  assert.equal(await p.locator(".project:visible").count(), 1);
  await p.locator(".project:visible").click();
  await p.goBack();
  assert.equal(await p.locator(".project:visible").count(), 1);
  assert.equal(await p.inputValue("#project-query"), "I2C");
  await p.goForward();
  assert(p.url().includes("ms5611"));
  await p.fill("#d2", "7600000");
  assert.equal(await p.inputValue("#d2"), "7600000");
  assert.equal(await p.locator("#initial-temperature").innerText(), "-12.63 °C");
  assert.equal(await p.locator("#temperature").innerText(), "-16.98 °C");
  const correction = p.locator("#correction");
  assert.equal(await correction.innerText(), await correction.getAttribute("data-cold"));
  await p.fill("#d2", "7500000");
  assert.equal(await correction.innerText(), await correction.getAttribute("data-ice"));
  await p.click("#reset");
  assert.equal(await p.locator("#initial-temperature").innerText(), await p.locator("#temperature").innerText());
  await go("/projects/");
  await p.fill("#project-query", "no-such-project");
  assert(await p.locator(".empty-projects").isVisible());
  await p.click(".project-search button");
  assert.equal(await p.locator(".project:visible").count(), 10);
  assert(await p.locator("#project-query").evaluate(e => e === document.activeElement));
  await p.fill("#project-query", "Software");
  assert.equal(await p.locator(".project:visible").count(), 2);
  await p.click("#theme");
  await p.reload();
  assert(await p.locator("html.dark").count());
  await p.locator("aside a").click();
  await p.waitForLoadState("load");
  assert.equal(await p.locator("html").getAttribute("lang"), "tr");
  await p.locator("#menu").focus();
  await p.keyboard.press("Enter");
  assert.equal(await p.locator("#menu").getAttribute("aria-expanded"), "true");
  await p.keyboard.press("Escape");
  assert.equal(await p.locator("#menu").getAttribute("aria-expanded"), "false");
  await go("/projects/sellerlens/");
  await p.fill('[name="selling_price"]', "400");
  assert.equal(await p.locator("#profit").innerText(), "₺65.00");
  await go("/projects/orderlens/");
  await p.click('[data-move="imported"]');
  await p.click('[data-move="reserved"]');
  assert.equal(await p.locator("#available").innerText(), "15");
  if (!locked.includes("/projects/pic-led-animation/")) {
    await go("/projects/pic-led-animation/");
    await p.fill("#frame", "7");
    assert(await p.locator("#leds i:last-child.on").count());
  }
  await go("/projects/fourier-transform-visualizer/");
  const chart = () => p.locator("#wave").evaluate((e) => e.toDataURL());
  const initial = await chart();
  await p.fill("#bin", "30");
  await p.selectOption("#shape", "Triangle");
  assert.equal(await p.inputValue("#bin"), "30");
  await p.fill("#angle", "90");
  assert.equal(await p.inputValue("#bin"), "30");
  await p.fill("#amp", "1.7");
  assert.equal(await p.inputValue("#bin"), "30");
  assert.notEqual(await chart(), initial);
  await p.fill("#freq", "13");
  assert.equal(await p.inputValue("#bin"), "13");
  await p.click("#reset");
  assert.equal(await p.inputValue("#bin"), "10");
  await go("/");
  const featured = await p.locator(".schematic .views a:visible, #work a.project").evaluateAll(links=>links.map(a=>a.pathname));
  assert.equal(featured[0], "/projects/search-rescue-uav/");
  assert.equal(featured.length, 5);
  assert.equal(new Set(featured).size, featured.length);
  assert.equal(await p.locator("#work .art-1").count(), 0);
  assert.equal(await p.locator(".lab-story .project").count(), 2);
  assert.equal(await p.locator("#work .sectionhead a, .placements > a:not(.job-link)").count(), 0);
  assert.equal(await p.locator(".placements > .job-link").count(), 3);
  assert.equal(await p.locator(".sale-story .project").count(), 2);
  for (const selector of [".paper", ".toolkit"]) {
    await p.locator(selector+" summary").focus();
    await p.keyboard.press("Enter");
    assert(await p.locator(selector+" > div").isVisible());
    await p.keyboard.press("Enter");
    assert(await p.locator(selector+" > div").isHidden());
  }
  assert.match(await p.getAttribute("#work .art-3 image", "href"), /assembly\.png$/);
  assert.equal(await p.locator("#work .study image").count(), 4);
  assert(await p.locator("#work .study .raised").evaluateAll(parts =>
    parts.every(part => getComputedStyle(part).animationName === "none")));
  await p.locator("#work .study image").evaluateAll(images =>
    Promise.all(images.map(image => {
      const source = new Image();
      source.src = image.getAttribute("href");
      return source.decode();
    })));
  assert.equal(await p.locator(".toolkit .skill a").count(), 0);
  assert.equal(await p.locator(".toolkit .skill").count(), 8);
  const studies = p.locator(".study-figure");
  assert.equal(await studies.count(), 4);
  for (const figure of await studies.all()) {
    const pins = figure.locator("[data-pin]");
    const notes = figure.locator(".study-copy > div:visible");
    assert.equal(await pins.count(), 2);
    const original = await notes.innerText();
    const height = await figure.evaluate(el => el.offsetHeight);
    await pins.first().click();
    assert.equal(await pins.first().getAttribute("aria-pressed"), "true");
    assert.equal(await figure.locator(".frame-count").innerText(), "02 / 03");
    assert.notEqual(await notes.innerText(), original);
    await p.keyboard.press("ArrowRight");
    assert.equal(await pins.last().getAttribute("aria-pressed"), "true");
    assert.equal(await notes.locator("a").count(), 1);
    await notes.locator("a").focus();
    await p.keyboard.press("Escape");
    assert.equal(await notes.innerText(), original);
    assert(await figure.locator("a.project").evaluate(el => document.activeElement === el));
    await figure.locator(".study-dot").first().click();
    assert.equal(await figure.getAttribute("data-mode"), "1");
    await figure.locator('[data-view="-1"]').click();
    assert.equal(await figure.getAttribute("data-mode"), "0");
    assert.equal(await figure.evaluate(el => el.offsetHeight), height);
  }
  assert.equal(await p.locator("header .logo svg").count(), 1);
  const photos = p.locator(".home-album");
  await photos.locator('[data-view="1"]').click();
  assert.equal(await photos.locator("[data-photo]:visible").getAttribute("data-photo"), "forum");
  await p.keyboard.press("ArrowRight");
  assert.equal(await photos.locator(".frame-count").innerText(), "03 / 03");
  assert.equal(await photos.locator("[data-photo]:visible").getAttribute("data-photo"), "flag");
  await p.keyboard.press("Escape");
  assert.equal(await photos.locator("[data-photo]:visible").getAttribute("data-photo"), "project");
  assert.equal(await p.getAttribute(".hero .primary", "href"), "/projects/");
  const diagram = p.locator(".schematic");
  await diagram.locator('[data-pin="1"]').focus();
  await p.keyboard.press("Enter");
  assert.equal(await diagram.getAttribute("data-mode"), "1");
  assert.equal(await diagram.locator(".views a:visible").getAttribute("href"), "/projects/search-rescue-uav/#flight-control");
  await p.keyboard.press("ArrowRight");
  assert.equal(await diagram.getAttribute("data-mode"), "2");
  assert.equal(await diagram.locator(".views a:visible").getAttribute("href"), "/projects/search-rescue-uav/#onboard-vision");
  await p.keyboard.press("Escape");
  assert.equal(await diagram.getAttribute("data-mode"), "0");
  await p.locator("#phase").scrollIntoViewIfNeeded();
  await p.fill("#phase", "90");
  await p.waitForTimeout(150);
  assert.equal(await p.locator(".instrument output").innerText(), "90°");
  const frame = () => p.locator("#plot canvas").evaluate(canvas => canvas.toDataURL());
  const art = await frame();
  await p.waitForTimeout(160);
  assert.equal(await frame(), art);
  await p.click("#drift");
  await p.waitForFunction((before) => document.querySelector("#plot canvas").toDataURL() !== before, art);
  await p.click("#drift");
  const paused = await frame();
  await p.waitForTimeout(160);
  assert.equal(await frame(),paused);
  const fraction = await p.locator(".terrain").evaluate(terrain => {
    const done = terrain.querySelector(".climb").getTotalLength();
    return done / (done + terrain.querySelector(".future").getTotalLength());
  });
  assert(Math.abs(fraction - 2/3) < 0.01);
  assert.doesNotMatch(await p.locator(".terrain").innerText(), /\b20\d\d\b/);
  await p.locator(".terrain").scrollIntoViewIfNeeded();
  await p.locator(".playing .milestone span").first().waitFor();
  assert.equal(await p.locator(".playing .milestone span:visible").count(), 5);
  assert.match(await p.locator(".milestone").last().innerText(), /3rd in my department/);
  const stops = p.locator(".milestone button");
  await p.mouse.move(1, 1);
  await p.waitForSelector(".exploring", { timeout: 8500 });
  const visibleStops = () => p.locator(".milestone span").evaluateAll(labels =>
    labels.flatMap((node, i) => getComputedStyle(node).opacity === "1" ? [i] : []));
  assert.deepEqual(await visibleStops(), []);
  for (let i = 0; i < 5; i++) {
    await stops.nth(i).hover();
    assert.deepEqual(await visibleStops(), [i]);
  }
  await p.mouse.move(1, 1);
  assert.deepEqual(await visibleStops(), []);
  await stops.first().focus();
  await p.keyboard.press("Tab");
  assert.deepEqual(await visibleStops(), [1]);
  await p.keyboard.press("Escape");
  assert.deepEqual(await visibleStops(), []);
  if (await p.evaluate(() => CSS.supports("animation-timeline: view()"))) {
    await p.emulateMedia({reducedMotion: "no-preference"});
    for (const [route, width] of [["/", 1440], ["/tr/", 390]]) {
      await p.setViewportSize({width, height: 840});
      await go(route);
      await p.evaluate(() => document.fonts.ready);
      const assembled = (ready) => {
        const part = document.querySelector(".sale-story .raised");
        return new DOMMatrix(getComputedStyle(part).transform).isIdentity === ready;
      };
      await p.waitForFunction(assembled, false);
      await p.locator(".sale-story .study").first().evaluate(el =>
        el.scrollIntoView({block:"center", behavior:"instant"}));
      await p.waitForFunction(assembled, true);
      await p.evaluate(() => scrollTo({top:0, behavior:"instant"}));
      await p.waitForFunction(assembled, false);
    }
    await p.emulateMedia({reducedMotion: "reduce"});
  }
  await go("/about/");
  await p.click('.chapters a[href="#practice"]');
  assert(p.url().endsWith("/about/#practice"));
  for (const value of ["العربية", "Français", "Türkçe"])
    assert((await p.locator("body").innerText()).includes(value));
  await p.locator(".lessons summary").first().focus();
  await p.keyboard.press("Enter");
  assert.equal(await p.locator(".lessons details[open]").count(), 1);
  await go("/projects/search-rescue-uav/");
  assert((await p.locator("body").innerText()).includes("bachelor’s"));
  await go("/cv/");
  await p.emulateMedia({ media: "print" });
  assert(await p.locator("header").isHidden());
  assert.deepEqual(errors, []);
  console.log(
    "PASS: 30 routes × 10 widths, internal links and project images, EN/TR, history, controls, theme, keyboard, reduced motion, Unicode, CV print and console.",
  );
  await b.close();
  process.exit(0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
