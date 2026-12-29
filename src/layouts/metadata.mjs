import fs from "node:fs";
export const preview = (process.env.DEPLOY_ENV || process.env.VERCEL_ENV) === "preview";
const domain = process.env.VERCEL_PROJECT_PRODUCTION_URL;
const raw = process.env.SITE_URL || (domain ? "https://" + domain : "https://mohamedouvall.github.io");
export const site = new URL(raw);
if (
  site.protocol !== "https:" ||
  site.pathname !== "/" ||
  site.search ||
  site.hash ||
  site.username ||
  site.password
)
  throw Error("SITE_URL must be a bare HTTPS origin.");
const urls = [];
export function metadata({
  route,
  tr,
  profile,
  title,
  description,
  noindex,
  cover,
}) {
  const name = title + " | " + profile.name;
  const result = [
    `<title>${name}</title>`,
    `<meta name="description" content="${description}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:title" content="${name}">`,
    `<meta property="og:site_name" content="${profile.name}">`,
    `<meta property="og:description" content="${description}">`,
    `<meta property="og:locale" content="${tr ? "tr_TR" : "en_US"}">`,
    `<meta property="og:locale:alternate" content="${tr ? "en_US" : "tr_TR"}">`,
  ];
  if (noindex || preview) result.push('<meta name="robots" content="noindex">');
  if (!noindex) {
    const en = site.origin + route,
      turkish = site.origin + "/tr" + route;
    const canonical = tr ? turkish : en;
    urls.push(canonical);
    result.push(
      `<link rel="canonical" href="${canonical}">`,
      `<link rel="alternate" hreflang="en" href="${en}">`,
      `<link rel="alternate" hreflang="tr" href="${turkish}">`,
      `<link rel="alternate" hreflang="x-default" href="${en}">`,
      `<meta property="og:url" content="${canonical}">`,
      `<meta property="og:image" content="${site.origin + (cover.endsWith(".svg") ? cover + ".png" : cover)}">`,
      `<meta name="twitter:card" content="summary_large_image">`,
    );
  }
  return result.join("");
}
export function writeIndex(out) {
  const sitemap = !preview;
  fs.writeFileSync(
    out + "/robots.txt",
    "User-agent: *\nAllow: /\n" +
      (sitemap ? "Sitemap: " + site.origin + "/sitemap.xml\n" : ""),
    "utf8",
  );
  if (sitemap)
    fs.writeFileSync(
      out + "/sitemap.xml",
      '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
        urls.map((href) => "<url><loc>" + href + "</loc></url>").join("\n") +
        "\n</urlset>\n",
      "utf8",
    );
  else if (
    fs.existsSync(out + "/sitemap.xml") &&
    fs
      .readFileSync(out + "/sitemap.xml", "utf8")
      .includes('xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"')
  )
    fs.unlinkSync(out + "/sitemap.xml");
}
