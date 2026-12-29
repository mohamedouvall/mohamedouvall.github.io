import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { preview, site } from "../src/layouts/metadata.mjs";
const root = "dist";
const files = fs
  .readdirSync(root, { recursive: true })
  .map((f) => f.replaceAll("\\", "/"))
  .filter((f) => fs.statSync(path.join(root, f)).isFile());
const pages = new Map(
  files
    .filter((f) => f.endsWith(".html"))
    .map((f) => [
      "/" + f.replace(/index\.html$/, ""),
      fs.readFileSync(path.join(root, f), "utf8"),
    ]),
);
const publicPages = [],
  links = new Set(),
  external = new Set(),
  descriptions = new Set();
const checkOrigin = site.origin;
const valid = (file) => files.includes(file.slice(1)) || pages.has(file);
function checkLink(route, target) {
  if (!target || target.startsWith("mailto:")) return;
  const link = new URL(
    target.replaceAll("&amp;", "&"),
    checkOrigin + route,
  );
  if (link.origin !== checkOrigin) {
    assert.equal(link.protocol, "https:", target);
    external.add(link.href);
    return;
  }
  assert(valid(link.pathname), route + " links to missing " + target);
  if (link.hash && pages.has(link.pathname)) {
    const fragment = decodeURIComponent(link.hash.slice(1));
    assert(
      pages.get(link.pathname).includes('id="' + fragment + '"'),
      route + " missing fragment " + target,
    );
  }
  links.add(link.pathname + link.hash);
}
assert.equal(pages.size, 31);
for (const [route, html] of pages) {
  assert(
    !/localhost|127\.0\.0\.1|file:\/\/|[A-Z]:\\\\?Users|\uFFFD|\+90\s?552/i.test(
      html,
    ),
    route,
  );
  for (const m of html.matchAll(/\s(?:href|src|poster)="([^"]+)"/g))
    checkLink(route, m[1]);
  for (const m of html.matchAll(/\ssrcset="([^"]+)"/g))
    for (const entry of m[1].split(","))
      checkLink(route, entry.trim().split(" ")[0]);
  const ids = [...html.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, route + " duplicate IDs");
  const locked =
    html.includes('class="upcoming-page"') || route === "/404.html";
  assert.equal(
    html.includes('name="robots" content="noindex"'),
    locked || preview,
    route,
  );
  if (locked) continue;
  publicPages.push(route);
  const description = html.match(/name="description" content="([^"]+)"/)?.[1];
  assert(
    description && !descriptions.has(description),
    route + " duplicate description",
  );
  descriptions.add(description);
  assert(
    html.includes('rel="canonical" href="' + checkOrigin + route + '"'),
    route,
  );
  const en = route.replace(/^\/tr\//, "/");
  for (const lang of ["en", "tr", "x-default"]) {
    const target = (lang === "tr" ? "/tr" : "") + en;
    assert(
      pages.has(target) &&
        html.includes(
          'hreflang="' + lang + '" href="' + checkOrigin + target + '"',
        ),
      route,
    );
  }
  const image = html.match(/property="og:image" content="([^"]+)"/)?.[1];
  assert(html.includes('property="og:url" content="' + checkOrigin + route + '"'), route);
  assert(
    image?.startsWith(checkOrigin + "/") && valid(new URL(image).pathname),
    route,
  );
}
assert.equal(publicPages.length, 26);
assert.equal(files.includes("sitemap.xml"), !preview);
if (!preview) {
  const sitemap = fs.readFileSync(root + "/sitemap.xml", "utf8");
  const indexed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    (m) => m[1],
  );
  assert.deepEqual(
    indexed.sort(),
    publicPages.map((p) => checkOrigin + p).sort(),
  );
  assert(
    fs
      .readFileSync(root + "/robots.txt", "utf8")
      .includes(checkOrigin + "/sitemap.xml"),
  );
}
assert.deepEqual(
  files.filter((f) => f.endsWith(".pdf")).sort(),
  JSON.parse(fs.readFileSync("src/content/cv.json", "utf8"))
    .pdf.map((f) => f.slice(1))
    .sort(),
);
for (const f of files)
  assert(
    !/(?:^|\/)(?:\.env|\.git|node_modules|screenshots|output|src|scripts)(?:\/|$)|\.(?:zip|docx|ts|map)$/i.test(
      f,
    ),
    f,
  );
console.log(
  "PASS",
  pages.size,
  "pages including 404,",
  publicPages.length,
  "indexable routes,",
  links.size,
  "internal destinations,",
  external.size,
  "external HTTPS URLs (format only),",
  files.length,
  "files",
);
