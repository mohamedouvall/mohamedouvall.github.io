const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os"),
  assert = require("node:assert/strict");
const out = "screenshots/phase-6-products",
  file = (name) => path.join(out, name + ".png");
const slugs = ["sellerlens", "orderlens"];
const read = (slug) =>
  JSON.parse(fs.readFileSync("src/content/cases/" + slug + ".json", "utf8"));
const errors = [];
function watch(page) {
  page.setDefaultTimeout(9000);
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });
}
async function unit() {
  const { estimate, parseField, startOrder, moveOrder } = await import(
    "../src/scripts/product-models.mjs"
  );
  const defaults = Object.fromEntries(
    read("sellerlens").fields.map((f) => [f.key, String(f.value)]),
  );
  const quote = (change) =>
    estimate(
      Object.fromEntries(
        Object.entries({ ...defaults, ...change }).map(([k, v]) => [
          k,
          parseField(v, k.endsWith("_rate")),
        ]),
      ),
    );
  for (const [overrides, key, expected] of [
    [{}, "profit", "150.00"],
    [{}, "margin", "30.00"],
    [{}, "break_even", "323.53"],
    [{ selling_price: "100" }, "profit", "-190.00"],
    [{ selling_price: "0" }, "margin", null],
    [{ commission_rate: "0", selling_price: "275" }, "outcome", "even"],
    [{ payment_processing_rate: "2" }, "profit", "140.00"],
    [{ fixed_transaction_fee: "10" }, "expenses", "360.00"],
    [{ return_cost: "3" }, "profit", "147.00"],
    [{ discount_rate: "10" }, "profit", "107.50"],
    [{ discount_rate: "50" }, "break_even", "647.06"],
    [{ discount_rate: "100" }, "break_even", null],
    [{ commission_rate: "100" }, "break_even", null],
    [{ selling_price: "0.10", commission_rate: "5" }, "expenses", "275.01"],
  ])
    assert.equal(quote(overrides)[key], expected);
  for (const s of ["-1", "", "0.001", "1e4", "NaN", "1,2.3", "1000000000000"])
    assert.equal(parseField(s, false), null);
  for (const s of ["101", "100.01", "0.00001", "-2"])
    assert.equal(parseField(s, true), null);
  let current = startOrder(20);
  for (const stage of [
    "imported",
    "reserved",
    "preparing",
    "ready",
    "shipped",
    "requested",
    "received",
    "inspected",
    "restocked",
    "closed",
  ]) {
    const prev = current;
    current = moveOrder(current, stage, 5, 2);
    assert.notEqual(current, prev);
    assert.equal(current, moveOrder(current, stage, 5, 2));
    assert.equal(current.available, current.onHand - current.reserved);
    if (stage === "shipped")
      assert.equal(current, moveOrder(current, "cancelled", 5, 2));
    if (stage === "received")
      assert.equal(current, moveOrder(current, "restocked", 5, 2));
  }
  assert.equal(current.available, 17);
}
async function verify(browser, host) {
  await unit();
  for (const tr of [false, true]) {
    const lang = tr ? "tr" : "en",
      prefix = tr ? "/tr" : "";
    const p = await browser.newPage({
      hasTouch: true,
      reducedMotion: "reduce",
      viewport: { width: 1440, height: 900 },
    });
    watch(p);
    const l = (selector) => p.locator(selector);
    const shot = async (sel, name) =>
      l(sel).screenshot({
        path: file(name),
        style:
          "header{visibility:hidden!important}:focus-visible{outline:0!important}",
      });
    const fit = async (w) => {
      await p.setViewportSize({ width: w, height: w < 620 ? 844 : 900 });
      assert.equal(
        await p.evaluate(() => document.documentElement.scrollWidth),
        w,
        p.url() + " at " + w,
      );
    };
    for (const slug of slugs) {
      const app = read(slug),
        base = slug + "-" + lang,
        seller = slug === "sellerlens",
        url = prefix + "/projects/" + slug + "/";
      await p.goto(host + url);
      assert.equal(await l("html").getAttribute("lang"), lang);
      assert(!(await l(".lens").innerText()).match(/undefined|NaN|�/));
      assert.equal(
        await l(".l-partner").getAttribute("href"),
        prefix + "/projects/" + slugs[Number(seller)] + "/",
      );
      assert.equal(
        await l("aside a").getAttribute("href"),
        (tr ? "" : "/tr") + "/projects/" + slug + "/",
      );
      assert.equal(
        await l(".l-links a").last().getAttribute("href"),
        "https://github.com/mohamedouvall/" +
          (seller ? "SellerLens" : "OrderLens"),
      );
      await p.evaluate(async () => {
        for (const i of document.images) i.loading = "eager";
        await Promise.all([...document.images].map((i) => i.decode()));
      });
      for (const dark of [false, true]) {
        if (dark) await p.click("#theme");
        assert.equal(await l("html.dark").count(), Number(dark));
        for (const w of [
          1920, 1440, 1366, 1280, 1024, 860, 820, 768, 690, 600, 390, 360,
        ]) {
          await fit(w);
          if ([1440, 390].includes(w))
            await p.screenshot({
              path: file(base + (dark ? "-dark" : "") + "-" + w),
              fullPage: true,
            });
        }
      }
      await p.click("#theme");
      await fit(tr ? 360 : 1440);
      const tabs = l(".l-tabs button"),
        visual = l(".l-shots figure:visible");
      for (const [i, item] of app.tour.entries()) {
        await tabs.nth(i).tap();
        assert.equal(await visual.count(), 1);
        assert.equal(
          await visual.locator("img").getAttribute("src"),
          "/images/projects/" + slug + "/" + item.key + "-" + lang + ".webp",
        );
        assert.equal(
          await visual.locator("figcaption").innerText(),
          item.caption[Number(tr)],
        );
        if (!tr) await shot(".l-tour", slug + "-tour-" + item.key);
      }
      await tabs.last().press("ArrowRight");
      assert.equal(await tabs.first().getAttribute("aria-pressed"), "true");
      await visual.locator("img").tap();
      assert.equal(await l(".l-shots a, dialog").count(), 0);
      await tabs.first().press("ArrowRight");
      assert((await visual.locator("img").getAttribute("src")).includes(app.tour[1].key));
      await l(".l-arrows button").last().tap();
      assert.equal(await tabs.nth(2).getAttribute("aria-pressed"), "true");
      await l(".l-arrows button[aria-label]").first().tap();
      if (tr) {
        await visual.scrollIntoViewIfNeeded();
        const bb = await visual.boundingBox(),
          cdp = await p.context().newCDPSession(p),
          y = bb.y + 65;
        for (const [type, x] of [
          ["touchStart", bb.x + 250],
          ["touchMove", bb.x + 155],
          ["touchMove", bb.x + 82],
          ["touchEnd", 0],
        ])
          await cdp.send("Input.dispatchTouchEvent", {
            type,
            touchPoints: x ? [{ x, y }] : [],
          });
        assert.equal(await tabs.nth(2).getAttribute("aria-pressed"), "true");
        assert.equal(await l("dialog").isVisible(), false);
      }
      await l(".l-links a").first().click();
      if (seller) {
        const field = (name) => l('[name="' + name + '"]');
        const check = async (value) =>
          assert.equal(
            await l("#profit").innerText(),
            value.replace(".", tr ? "," : "."),
          );
        await check("₺150.00");
        await l("#discount").fill("10");
        await check("₺107.50");
        await shot("#demo", base + "-discount");
        await l("#discount").press("ArrowRight");
        assert.equal(await field("discount_rate").inputValue(), "11");
        await p.click("#reset");
        await field("selling_price").fill("100");
        await check("−₺190.00");
        await shot("#demo", base + "-loss");
        await field("selling_price").fill("0");
        assert.equal(await l("#margin").innerText(), app.undefined[Number(tr)]);
        await field("selling_price").fill("");
        await check("—");
        assert(await l("#price-error").isVisible());
        await p.click("#reset");
        await field("commission_rate").fill("101");
        await check("—");
        await field("commission_rate").fill("100");
        assert.equal(
          await l("#break-even").innerText(),
          app.impossible[Number(tr)],
        );
        await p.click("#reset");
        await l("summary").press("Enter");
        await field("payment_processing_rate").fill("2,5");
        await check("₺137.50");
        await field("fixed_transaction_fee").fill("1.50");
        await field("other_costs").fill("1");
        await field("return_cost").fill("5");
        await check("₺130.00");
        await field("discount_rate").fill("100");
        await check("−₺282.50");
        await field("selling_price").fill("999999999999.99");
        await field("discount_rate").fill("99.9999");
        await fit(360);
        await p.click("#reset");
        await check("₺150.00");
      } else {
        const counts = async (a, b, c) => {
          assert.deepEqual(
            (await l(".l-counts dd").allTextContents()).map(Number),
            [a, b, c],
          );
          assert.equal(await l(".l-shelf .held").count(), b);
          assert.equal(await l(".l-shelf .free").count(), c);
        };
        const advance = async (name, key = false) => {
          const control = l('[data-move="' + name + '"]');
          if (key) await control.press("Enter");
          else await control.tap();
          assert.equal(
            await l(".l-stories div:visible").getAttribute("data-state"),
            name,
          );
          const finished = name === "closed" || name === "cancelled";
          assert.equal(await l("#reset").isVisible(), !finished);
          assert.equal(await l('[data-move="start"]').isVisible(), finished);
          if (finished) assert.equal(await l('[data-move="start"]').innerText(),
            tr ? "Yeniden başla" : "Start again");
        };
        await counts(20, 0, 20);
        await advance("imported");
        await counts(20, 0, 20);
        await advance("reserved", true);
        await counts(20, 5, 15);
        await shot("#demo", base + "-reserved");
        await advance("cancelled");
        await counts(20, 0, 20);
        if (!tr) await shot("#demo", base + "-cancelled");
        for (const decision of ["restocked", "unsellable"]) {
          await advance("start", true);
          for (const state of [
            "imported",
            "reserved",
            "preparing",
            "ready",
            "shipped",
            "requested",
            "received",
            "inspected",
          ]) {
            await advance(state);
            if (
              ["shipped", "requested", "received", "inspected"].includes(state)
            )
              await counts(15, 0, 15);
            if (
              decision === "restocked" &&
              ["shipped", "inspected"].includes(state)
            )
              await shot("#demo", base + "-" + state);
          }
          await advance(decision);
          const total = decision === "restocked" ? 17 : 15;
          await counts(total, 0, total);
          if (!tr || decision === "restocked")
            await shot("#demo", base + "-" + decision);
          await advance("closed");
          await counts(total, 0, total);
        }
        await advance("start");
        await counts(20, 0, 20);
      }
      const examples = seller ? ["discount", "break-even"] : ["reserve", "returns"];
      for (const name of examples) {
        await p.goto(host + prefix + "/");
        const href = url + "?scenario=" + name + "#demo";
        const link = l('a[href="' + href + '"]');
        const point = link.locator("xpath=ancestor::figure").locator("[data-pin]");
        await point.nth(examples.indexOf(name)).click();
        await link.click();
        await p.waitForURL(host + href);
        assert(await l('[data-scenario="' + name + '"]').isVisible());
        if (seller) {
          assert.equal(await l("#discount").inputValue(), "20");
          if (name === "break-even") {
            const price = l('[name="selling_price"]');
            assert.equal(await price.inputValue(), tr ? "404,42" : "404.42");
            assert.equal(await l(".l-results").getAttribute("data-outcome"), "result");
            await price.fill(tr ? "404,41" : "404.41");
            assert.equal(await l(".l-results").getAttribute("data-outcome"), "loss");
          } else {
            assert.equal(await l("#profit").textContent(), tr ? "₺65,00" : "₺65.00");
          }
        } else {
          const counts = l(".l-counts dd");
          assert.deepEqual(await counts.allTextContents(),
            name === "reserve" ? ["20", "5", "15"] : ["15", "0", "15"]);
          if (name === "returns") {
            await l('[data-move="restocked"]').click();
            assert.equal(await l("#available").textContent(), "17");
          }
        }
        await l("#reset").click();
        assert.equal(new URL(p.url()).search, "");
        assert(await l('[data-scenario=""]').isVisible());
        if (seller) assert.equal(await l("#discount").inputValue(), "0");
        else assert.equal(await l("#available").textContent(), "20");
      }
      await l(".l-partner").click();
      assert(p.url().endsWith("/projects/" + slugs[Number(seller)] + "/"));
    }
    for (const [where, label] of [
      ["/", "home"],
      ["/projects/", "gallery"],
    ]) {
      await p.goto(host + prefix + where);
      await fit(1440);
      if (label === "gallery")
        await p.fill("#project-query", "Software Development");
      for (const slug of slugs) {
        const card = 'a.project[href="' + prefix + "/projects/" + slug + '/"]';
        assert(await l(card).isVisible());
        await l(card).scrollIntoViewIfNeeded();
        const figure = ".study-figure:has(" + card + ")";
        if (label === "home") {
          assert(await l(figure + " .study svg").first().isVisible());
          assert.equal(await l(figure + " .callout").count(), 2);
        } else {
          await l(card + " img").evaluate((im) => im.decode());
        }
        await shot(label === "home" ? figure : card, label + "-" + slug + "-" + lang);
      }
    }
    await p.emulateMedia({ reducedMotion: "no-preference" });
    await fit(1366);
    await p.goto(host + prefix + "/projects/sellerlens/");
    for (const slug of ["orderlens", "sellerlens"]) {
      await l(".l-partner").scrollIntoViewIfNeeded();
      await l(".l-partner").click();
      await p.waitForURL(host + prefix + "/projects/" + slug + "/");
      await p.waitForTimeout(550);
      assert(await l(".l-text").isVisible());
    }
    await p.close();
  }
  assert.deepEqual(errors, []);
  console.log(
    "PASS price, inventory, EN/TR, light/dark, 12 widths, inline galleries, swipe, focus, disclosures, previews and links.",
  );
}
async function film(browser, host) {
  const size = { width: 1366, height: 860 };
  const c = await browser.newContext({
    viewport: size,
    recordVideo: { dir: os.tmpdir(), size },
  });
  const p = await c.newPage();
  watch(p);
  const pause = (ms) => p.waitForTimeout(ms);
  const go = async (sel) => {
    await p
      .locator(sel)
      .evaluate((el) =>
        el.scrollIntoView({ behavior: "smooth", block: "center" }),
      );
    await pause(1300);
  };
  const tour = async (indices) => {
    for (const i of indices) {
      await p.locator(".l-tabs button").nth(i).click();
      await pause(1450);
    }
  };
  await p.goto(host + "/projects/sellerlens/");
  await pause(1900);
  await tour([1, 2, 3]);
  await go("#demo");
  const bb = await p.locator("#discount").boundingBox();
  const move = (val, steps = 1) =>
    p.mouse.move(bb.x + 8 + val * (bb.width - 16), bb.y + bb.height / 2, {
      steps,
    });
  await move(0);
  await p.mouse.down();
  for (const v of [0.1, 0.45, 0.2]) {
    await move(v, 33);
    await pause(880);
  }
  await p.mouse.up();
  await p.click("#reset");
  await pause(850);
  await p.locator('[name="shipping_cost"]').fill("60");
  await pause(1600);
  await go(".l-partner");
  await p.click(".l-partner");
  await pause(1850);
  await tour([1, 2, 3, 4]);
  await go("#demo");
  for (const key of [
    "imported",
    "reserved",
    "cancelled",
    "start",
    "imported",
    "reserved",
    "preparing",
    "ready",
    "shipped",
    "requested",
    "received",
    "inspected",
    "restocked",
    "closed",
  ]) {
    await p.click('[data-move="' + key + '"]');
    await pause(
      ["reserved", "shipped", "restocked", "cancelled"].includes(key)
        ? 1920
        : 1150,
    );
  }
  await pause(850);
  const film = p.video();
  await c.close();
  await film.saveAs(path.join(out, "walkthrough.webm"));
  await film.delete();
  assert.deepEqual(errors, []);
}
(async () => {
  fs.mkdirSync(out, { recursive: true });
  process.env.PORT ||= "4632";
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
