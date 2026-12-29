import fs from "node:fs";
import path from "node:path";
import { demonstration } from "../src/demos.mjs";
import { introduction } from "../src/introduction.mjs";
import { projectIndex } from "../src/project-index.mjs";
import { homeStory } from "../src/home.mjs";
import { aboutViews } from "../src/about.mjs";
import { aspireViews } from "../src/aspire.mjs";
import { careerViews } from "../src/career.mjs";
import { editorial } from "../src/editorial.mjs";
import { experienceViews } from "../src/experience.mjs";
import { plate, mountainArt } from "../src/illustrations.mjs";
import { uavCase } from "../src/uav-case.mjs";
import { signalCase } from "../src/signal-case.mjs";
import { jetsonCase } from "../src/jetson-case.mjs";
import { productCase } from "../src/product-case.mjs";
import { boostCase } from "../src/boost-case.mjs";
import { researchCase } from "../src/research-case.mjs";
import { field } from "../src/art.mjs";
import sharp from "sharp";
import { prepareMedia } from "./media.mjs";
import { metadata, writeIndex } from "./metadata.mjs";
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
const profile = read("src/content/profile.json");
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
function linkArrows(html) {
  const offsets = { "↗": [2, -2], "→": [3, 0], "↓": [0, 3], "↑": [0, -3] };
  return html
    .replace(/(<a [^>]+>)← /gu, '$1<i class="link-arrow back-arrow" aria-hidden="true">←</i>')
    .replace(/ ([↗→↓↑])<\/a>/gu, (_, arrow) => {
      const [x, y] = offsets[arrow];
      return `<i class="link-arrow" aria-hidden="true" style="--dx:${x}px;--dy:${y}px">${arrow}</i></a>`;
    });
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
  const t = (a, b) => (tr ? b : a),
    base = tr ? "/tr" : "",
    url = (p) => base + p;
  const names = [
      t("Home", "Ana sayfa"),
      t("Projects", "Projeler"),
      t("Experience", "Deneyim"),
      t("About", "Hakkımda"),
      "CV",
    ],
    paths = ["/", "/projects/", "/experience/", "/about/", "/cv/"];
  const link = (p, s) => '<a href="' + url(p) + '">' + s + "</a>";
  const detail = (p) => "/projects/" + p.slug + "/";
  const products = projects.filter(p => ["sellerlens","orderlens"].includes(p.slug));
  const productLabels = read("src/content/cases/products.json");
  const signalSlug = "fourier-transform-visualizer";
  const modules = projects.filter(p=>["ms5611-jetson-i2c","rc522-jetson-spi"].includes(p.slug));
  const jetsonLabels=read("src/content/cases/jetson.json");
  const boostSlug = "pid-boost-converter";
  const researchPath = detail({slug: data.research.project});
  function page(route, title, body, { noindex = false } = {}) {
    const language = (code, label) => {
      const short = code.toUpperCase();
      if (code === t("en", "tr"))
        return `<span lang="${code}" aria-current="true">${short}</span>`;
      const href = (tr ? "" : "/tr") + route;
      return `<a lang="${code}" hreflang="${code}" href="${href}" aria-label="${short} · ${label}" title="${label}">${short}</a>`;
    };
    const tools = `<aside>
      <div class="languages" role="group" aria-label="${t("Language", "Dil")}">
        ${language("en", "Switch to English")}${language("tr", "Türkçeye geç")}
      </div>
      <button type="button" id="theme" aria-label="${t("Dark mode", "Koyu tema")}" aria-pressed="false">
        <svg width="20" height="20" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" fill="none" aria-hidden="true">
          <path class="moon" d="M20.8 14A9 9 0 0 1 10 3.2 9 9 0 1 0 20.8 14Z"/>
          <g class="sun"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/></g>
        </svg>
      </button>
    </aside>`;
    const portfolio = paths.includes(route);
    const isAbout = route === paths[3];
    const withExperience = [paths[0], paths[2], paths[4]].includes(route);
    const labScript = route === detail({slug: signalSlug}) ? "signal" : modules.some(p=>route===detail(p)) ? "jetson" : "";
    const nav = paths
      .map(
        (p, i) =>
          "<a " +
          (route === p || (i === 1 && route.startsWith(p))
            ? 'aria-current="page"'
            : "") +
          ' href="' +
          url(p) +
          '">' +
          names[i] +
          "</a>",
      )
      .join("");
    const project = collection.find(p=>detail(p)===route);
    const description = project?.summary || profile.meta[route.split("/")[1]]?.[tr] ||
      (isAbout ? data.biography.story[tr] : profile.intro[tr]);
    const cover = project?.cover || "/signal.png";
    const poster = body.match(/<video [^>]*poster="([^"]+)"/)?.[1];
    const dir = "dist" + url(route);
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(
      path.join(dir, "index.html"),
      '<!doctype html><html lang="' +
        t("en", "tr") +
        '"><meta charset="utf-8"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        (poster ? '<link rel="preload" as="image" fetchpriority="high" href="' + poster + '">' : "") +
        metadata({route,tr,profile,title:route === "/" ? profile.role[tr] : title,description,noindex,cover}) +
        '<script>try{if(localStorage.theme==="dark")document.documentElement.classList.add("dark")}catch{}</script>' +
        '<noscript><style>#menu,#theme,.leaders,.signal-tools,#plot canvas{display:none!important}header .bar{height:auto;flex-wrap:wrap}header .bar nav{display:flex;order:4;flex-wrap:wrap;width:100%;gap:12px}header{position:static}</style></noscript>'+
        '<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/editorial.css">' +
        (withExperience ? '<link rel="stylesheet" href="/experience.css">' : "") +
        (route === paths[4] || route === "/" ? '<link rel="stylesheet" href="/career.css">' : "") +
        (isAbout || route === "/" ? '<link rel="stylesheet" href="/about.css">' : "") +
        (isAbout ? '<script defer src="/about.js"></script>' : "") +
        (route==="/projects/search-rescue-uav/" ? '<link rel="stylesheet" href="/uav.css"><script defer src="/uav.js"></script>' : "") +
        (labScript ? `<link rel="stylesheet" href="/workbench.css"><script type="module" src="/${labScript}.mjs"></script>` : "") +
        (products.some(p=>route===detail(p)) ? '<link rel="stylesheet" href="/products.css"><script type="module" src="/products.mjs"></script>' : "") +
        (route===detail({slug:boostSlug}) ? '<link rel="stylesheet" href="/boost.css"><script defer src="/boost.js"></script>' : "") +
        (route===researchPath ? '<link rel="stylesheet" href="/research.css"><script defer src="/research.js"></script>' : "") +
        '<link rel="preload" as="font" crossorigin href="/fonts/dm-sans-latin-wght-normal.woff2"><link rel="stylesheet" href="/navigation.css" media="screen">' +
        (portfolio ? '<link rel="stylesheet" href="/folio.css" media="screen"><script defer src="/folio.js"></script>' : "") +
        (route === paths[1] ? '<link rel="stylesheet" href="/project-index.css">' : "") +
        (route === "/" ? '<link rel="stylesheet" href="/home-motion.css" media="screen">' : "") +
        '<script defer src="/ui.js"></script><body id="top"><a class="skip" href="#main">'+t("Skip to content","İçeriğe geç")+'</a><header><div class="bar"><a class="logo" aria-label="MV. '+names[0]+'" href="' +
        url("/") +
        '">' + monogram + '</a><button id="menu" aria-controls="nav" aria-label="' +
        t("Navigation menu", "Gezinme menüsü") +
        '" aria-expanded="false"><i></i><i></i></button><nav id="nav">' +
        nav + link("/#contact",t("Contact","İletişim")) +
        '</nav>' + tools + '</div></header><main id="main" tabindex="-1">' +
        linkArrows(sizeMedia(body)) +
        "</main><footer>© " +
        profile.name +
        (route === "/" ? "" : link("/#contact", t("Contact","İletişim"))) +
        '<a href="#top">' +
        linkArrows(t("Back to top", "Başa dön") + " ↑</a>") +
        "</footer></body></html>", "utf8",
    );
  }
  const internships = experienceViews(data, tr, {
    path: url(paths[2]),
    researchPath: url(researchPath), aspirePath: url(paths[3]) + "#aspire",
  });
  const { publication, skillRows } = editorial(data, tr);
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
  const hero = introduction(data, tr, url, url(detail(opening)));
  const signal = '<figure class="instrument"><figcaption><span aria-hidden="true">∿</span> ' +
    t("Signal explorer", "Sinyal gezgini") + '<span class="phase-hint">'+profile.home.signalHint[tr]+'</span>' +
    '</figcaption><div id="plot" aria-hidden="true"><canvas width="1040" height="600"></canvas><noscript><img src="/signal.svg" width="520" height="300" alt=""></noscript></div>' +
    '<div class="signal-tools"><label>φ <input id="phase" type="range" min="0" max="360" value="0" aria-label="' +
    t("Wave phase", "Dalga fazı") +
    '"><output>0°</output></label><button id="drift" type="button" data-play="'+t("Play","Oynat")+'" data-pause="'+t("Pause","Duraklat")+'"></button></div></figure>';
  const philosophy =
    '<section class="section philosophy">' + mountain + "</section>";

  page(
    "/",
    names[0],
    hero + homeStory({
      tr, url, featured, media, copy: profile.home, research: data.research,
      publication, signal, skillRows, jobs: internships.home, about: story.home, aspire: aspire.home
    }) + `<section class="section philosophy">${mountainArt({...data.philosophy, ...data.philosophy.home}, tr, true)}</section>` + contact,
  );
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
  for (const p of upcoming) {
    page(
      detail(p),
      p.title,
      `<section class="upcoming-page">${lockLabel}<h1>${p.title}</h1>${link(paths[1], "← " + names[1])}</section>`,
      { noindex: true },
    );
  }
  for (const [i, p] of projects.entries()) {
    const prev = projects[(i + projects.length - 1) % projects.length];
    const next = projects[(i + 1) % projects.length];
    const previousLink = link(detail(prev), "← " + prev.title);
    const nextLink = link(detail(next), next.title + " →");
    const navigation = '<div class="sectionhead next">' + previousLink + nextLink + '</div>';
    if (products.includes(p)) {
      const study = read("src/content/cases/" + p.slug + ".json");
      const other = products.find(q => q !== p);
      const adjacent = p === products[0] ? previousLink : nextLink;
      const body = productCase(p, study, productLabels, tr, link(paths[1], "← " + names[1]), other, adjacent);
      page(detail(p),p.title,body);
      continue;
    }
    if(p.slug === signalSlug || modules.includes(p) || p.slug === boostSlug || p.slug === "search-rescue-uav" || p.slug === data.research.project){
      const study = read("src/content/cases/" + p.slug + ".json");
      const back = link(paths[1], "← " + names[1]);
      const body = p.slug === signalSlug
        ? signalCase(p,study,tr,back)
        : modules.includes(p)
        ? jetsonCase(p,study,jetsonLabels,tr,back)
        : p.slug === boostSlug
        ? boostCase(p, study, tr, back)
        : p.slug === data.research.project
        ? researchCase(p, study, data.research, tr, back)
        : uavCase(p, study, tr, back);
      page(detail(p), p.title, body + navigation);
      continue;
    }
    const demo = demonstration(p, t);
    const resource = p.repository ? `<a href="${p.repository}">GitHub ↗</a>` : "";
    const projectInfo = [
      p.category.join(" / "),
      p.team?.[tr],
      p.year,
      p.technologies?.join(" · "),
    ].filter(Boolean);
    const header = `<div class="projectintro">${link(paths[1], "← " + names[1])}<h1>${p.title}</h1><p>${p.summary}</p><small>${projectInfo.join("<br>")}</small>${resource}</div>`;
    const lead = p.heroVideo
      ? `<video controls src="${p.heroVideo}"></video>`
      : media(p);
    const sections = [
      ...(p.contribution
        ? [
            {
              title: t("Engineering overview", "Mühendislik özeti"),
              body: p.contribution,
            },
          ]
        : []),
      ...p.sections,
    ];
    const toc =
      sections.length > 2
        ? `<div class="toc">${sections.map((s, i) => `<a href="#part-${i}">${s.title}</a>`).join("")}</div>`
        : "";
    const narrative = sections
      .map(
        (s, i) =>
          `<section id="part-${i}" class="section split"><h2>${s.title}</h2><p>${s.body}</p></section>`,
      )
      .join("");
    const gallery = [...p.gallery, ...p.videos]
      .map(
        (m) =>
          `<figure>${p.videos.includes(m) ? `<video controls src="${m.src}"></video>` : `<img loading="lazy" src="${m.src}" alt="${m.alt}">`}<figcaption>${m.caption}</figcaption></figure>`,
      )
      .join("");
    page(
      detail(p),
      p.title,
      `<section class="projecthead ${p.mediaMode || p.template}">${header}${lead}</section>${toc}${narrative}${demo ? `<section class="demopanel">${demo}</section>` : ""}<div class="extra-media">${gallery}</div>${navigation}`,
    );
  }
}
fs.writeFileSync("dist/404.html", `<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>404 | ${profile.name}</title><link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/editorial.css">
<main class="lost"><a class="logo" aria-label="MV · Home" href="/">${monogram}</a><p>404</p>
<h1>Page not found</h1><a href="/">Home →</a><a href="/projects/">Projects →</a>
<section class="section" lang="tr"><h2>Sayfa bulunamadı</h2><a href="/tr/">Ana sayfa →</a><a href="/tr/projects/">Projeler →</a></section></main></html>`, "utf8");
fs.copyFileSync("src/art.mjs", "dist/art.mjs");
fs.writeFileSync("dist/signal.svg",field(),"utf8");
await sharp("dist/signal.svg",{density:192}).resize(1200,630,{fit:"contain",background:"#fbfbf8"}).flatten({background:"#fbfbf8"}).png().toFile("dist/signal.png");
writeIndex("dist");
