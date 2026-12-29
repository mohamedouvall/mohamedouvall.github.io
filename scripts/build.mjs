import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { prepareMedia } from "./media.mjs";
import { writeIndex } from "../src/layouts/metadata.mjs";
import { siteLayout } from "../src/layouts/site.mjs";
import { notFound } from "../src/pages/404.mjs";
import { homePage } from "../src/pages/index.mjs";
import { projectPages } from "../src/pages/projects/detail.mjs";
import { projectIndex } from "../src/pages/projects/index.mjs";
import { aboutViews } from "../src/pages/about.mjs";
import { aspireViews } from "../src/components/aspire.mjs";
import { careerViews } from "../src/pages/cv.mjs";
import { experienceViews } from "../src/pages/experience.mjs";
import { plate, mountainArt } from "../src/components/illustrations.mjs";
import { field } from "../src/scripts/art.mjs";

const read = (p) => {
  const raw = new TextDecoder("utf-8", { fatal: true }).decode(
    fs.readFileSync(p),
  );
  if (/(?:\u00e2[\u0080-\u00bf\u20ac]|\u00c3[\u0080-\u00bf]|\ufffd)/u.test(raw))
    throw Error("Invalidly decoded content in " + p);
  return JSON.parse(raw, (_key, value) =>
    typeof value === "string"
      ? value
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replaceAll('"', "&quot;")
      : value,
  );
};
const monogram = fs.readFileSync("public/mv.svg", "utf8").trim();
const data = Object.fromEntries(
  [
    "profile",
    "biography",
    "experience",
    "research",
    "leadership",
    "skills",
    "contact",
    "cv",
    "philosophy",
  ].map((k) => [k, read("src/content/" + k + ".json")]),
);
const { profile } = data;
const inventory = fs
  .readdirSync("src/content/projects")
  .map((f) => read("src/content/projects/" + f))
  .filter((p) => profile.showPlaceholders || p.contentStatus !== "placeholder")
  .sort((a, b) => a.id - b.id);
for (const p of inventory) {
  if (
    !["case", "compact", "interactive"].includes(p.template) ||
    !["draft", "placeholder", "ready"].includes(p.contentStatus)
  )
    throw Error("Invalid project record: " + p.slug);
}
fs.mkdirSync("dist", { recursive: true });
const sizeMedia = await prepareMedia("dist");
for (const folder of ["src/styles", "src/scripts"]) {
  fs.cpSync(folder, "dist", { recursive: true });
}

function projectVisual(p, priority = false) {
  const cover = p.cardCover || p.cover;
  return cover
    ? '<img class="cover" ' + (priority ? 'fetchpriority="high"' : 'loading="lazy"') + ' src="' + cover + '" alt="">'
    : plate(p.id);
}
for (const tr of [0, 1]) {
  const collection = inventory.map((p) =>
    tr ? { ...p, ...p.translations?.tr } : p,
  );
  const projects = collection.filter(p => !p.locked);
  const upcoming = collection.filter(p => p.locked);
  const layout = siteLayout({ tr, data, collection, sizeMedia, monogram });
  const { render, t, url, detail, researchPath, names, paths } = layout;
  function page(route, title, body, options) {
    const dir = "dist" + url(route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "index.html"), render(route, title, body, options), "utf8");
  }

  const internships = experienceViews(data, tr, {
    path: url(paths[2]),
    researchPath: url(researchPath), aspirePath: url(paths[3]) + "#aspire",
  });
  const { contact, resume } = careerViews(data, tr, internships.cv, projects, url);
  const aspire = aspireViews(data.leadership, tr, url);
  const story = aboutViews(data, tr, url, aspire.about);
  const mountain = mountainArt(data.philosophy, tr);
  const media = (p, priority=false) =>
    !profile.showPlaceholders && !p.cover
      ? ""
      : `<div class="media art-${p.id}" style="--focus:${p.focalPoint || "50% 50%"}">${projectVisual(p,priority)}</div>`;
  const lockLabel = `<span class="project-lock"><svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><rect x="3.5" y="8" width="13" height="10" rx="2"/><path d="M6 8V6a4 4 0 0 1 8 0v2M10 12v2"/></svg>${t("Coming soon", "Yakında")}</span>`;
  const featured = projects.filter(p=>p.featured);
  const openings = featured.filter(p => p.home?.group === "hero");
  if (openings.length !== 1 || featured.some(p =>
      !["hero", "lab", "shop"].includes(p.home?.group) ||
      (p.home.group !== "hero" && !p.home.text?.[tr])
    )) throw Error("Give each featured project a home group and bilingual copy, with one opening project.");
  const [opening] = openings;
  const philosophy =
    '<section class="section philosophy">' + mountain + "</section>";

  page("/", names[0], homePage({
    data, tr, url, t, detail, opening, featured, media,
    jobs: internships.home, about: story.home, aspire: aspire.home, contact,
  }));
  page(paths[1], names[1], projectIndex({
    projects, upcoming, inventory, opening, tr, media, lockLabel, url, detail,
    title: names[1], university: profile.universityWork,
    flight: read("src/content/cases/" + opening.slug + ".json"),
    materials: read("src/content/cases/" + data.research.project + ".json").materials,
  }));
  page(
    paths[2],
    names[2],
    internships.page,
  );
  page(paths[3], names[3], story.page + philosophy);
  page(paths[4], t("CV", "Özgeçmiş"), resume);
  projectPages({ projects, upcoming, research: data.research, tr, layout, page, media, lockLabel, read });
}
fs.writeFileSync("dist/404.html", notFound(profile, monogram), "utf8");
fs.writeFileSync("dist/signal.svg",field(),"utf8");
await sharp("dist/signal.svg",{density:192}).resize(1200,630,{fit:"contain",background:"#fbfbf8"}).flatten({background:"#fbfbf8"}).png().toFile("dist/signal.png");
writeIndex("dist");
