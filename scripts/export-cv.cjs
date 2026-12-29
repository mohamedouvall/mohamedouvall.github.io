// Run after the site build. Application-specific PDFs stay outside the public site.
const fs = require("node:fs");
const path = require("node:path");
const { chromium } = require(process.env.PLAYWRIGHT_PATH || "playwright");
const cv = JSON.parse(fs.readFileSync("src/content/cv.json", "utf8"));
const out = "output/pdf";
const port = (process.env.PORT ||= "5021");
(async () => {
  await import("./serve.mjs");
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH,
  });
  try {
    const page = await browser.newPage({ reducedMotion: "reduce" });
    await page.emulateMedia({ media: "print" });
    fs.mkdirSync(out, { recursive: true });
    for (const lang of [0, 1]) {
      const base = "http://127.0.0.1:" + port + (lang ? "/tr" : "");
      const name = path.basename(cv.pdf[lang]);
      for (const [track, target] of Object.entries({
        CV: null,
        ...cv.targets,
      })) {
        const filename = name.replace("-CV-", "-" + track + "-");
        await page.goto(base + "/cv/");
        await page.evaluate(
          ({ lang, target, track }) => {
            const el = (sel) => document.querySelector(sel);
            if (target) {
              el(".cv-profile").textContent = target.summary[lang];
              el(".cv-role").textContent = target.role[lang];
            }
            if (track === "MENA") {
              const skills = el(".cv-skills");
              skills.prepend(skills.lastElementChild);
              el(".cv-projects").prepend(el('[data-project="sellerlens"]'));
            } else if (track === "Engineering") {
              el(".cv-projects").append(el('[data-project="sellerlens"]'));
            }
            document
              .querySelectorAll('.resume a[href^="/"]')
              .forEach((a) => a.removeAttribute("href"));
            document.title =
              el("h1").textContent + " | " + el(".cv-role").textContent;
          },
          { lang, target, track },
        );
        const bytes = await page.pdf({
          format: "A4",
          printBackground: true,
          preferCSSPageSize: true,
          tagged: true,
          displayHeaderFooter: false,
        });
        const count = bytes
          .toString("latin1")
          .match(/\/Type\s*\/Page\b/g)?.length;
        console.log(filename, count, "page(s)");
        fs.writeFileSync(path.join(out, filename), bytes);
        if (count !== 1) process.exitCode = 1;
      }
    }
    if (!process.exitCode)
      for (const pdf of cv.pdf) {
        for (const folder of ["public", "dist"]) {
          fs.mkdirSync(path.dirname(folder + pdf), { recursive: true });
          fs.copyFileSync(path.join(out, path.basename(pdf)), folder + pdf);
        }
      }
  } finally {
    await browser.close();
  }
  process.exit(process.exitCode || 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
