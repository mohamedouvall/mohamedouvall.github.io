import { demonstration } from "../../components/demos.mjs";
import { uavCase } from "./uav.mjs";
import { signalCase } from "./signal.mjs";
import { jetsonCase } from "./jetson.mjs";
import { productCase } from "./product.mjs";
import { boostCase } from "./boost.mjs";
import { researchCase } from "./research.mjs";

function caseAssets(name, style = name, module = false) {
  const script = module
    ? `<script type="module" src="/${name}.mjs"></script>`
    : `<script defer src="/${name}.js"></script>`;
  return `<link rel="stylesheet" href="/${style}.css">` + script;
}

export function projectPages({ projects, upcoming, research, tr, layout, page, media, lockLabel, read }) {
  const { link, detail, paths, names, t } = layout;
  const back = link(paths[1], "← " + names[1]);
  const products = projects.filter(p => ["sellerlens", "orderlens"].includes(p.slug));
  const productLabels = read("src/content/cases/products.json");
  const jetsonLabels = read("src/content/cases/jetson.json");
  const jetson = {
    render: (p, study) => jetsonCase(p, study, jetsonLabels, tr, back),
    assets: caseAssets("jetson", "workbench", true),
  };
  const cases = new Map([
    ["search-rescue-uav", {
      render: (p, study) => uavCase(p, study, tr, back),
      assets: caseAssets("uav"),
    }],
    [research.project, {
      render: (p, study) => researchCase(p, study, research, tr, back),
      assets: caseAssets("research"),
    }],
    ["pid-boost-converter", {
      render: (p, study) => boostCase(p, study, tr, back),
      assets: caseAssets("boost"),
    }],
    ["fourier-transform-visualizer", {
      render: (p, study) => signalCase(p, study, tr, back),
      assets: caseAssets("signal", "workbench", true),
    }],
    ["ms5611-jetson-i2c", jetson],
    ["rc522-jetson-spi", jetson],
  ]);
  for (const p of upcoming) {
    page(
      detail(p),
      p.title,
      `<section class="upcoming-page">${lockLabel}<h1>${p.title}</h1>${back}</section>`,
      { noindex: true },
    );
  }
  for (const [i, p] of projects.entries()) {
    const prev = projects[(i + projects.length - 1) % projects.length];
    const next = projects[(i + 1) % projects.length];
    const previousLink = link(detail(prev), "← " + prev.title);
    const nextLink = link(detail(next), next.title + " →");
    const navigation = '<div class="sectionhead next">' + previousLink + nextLink + '</div>';
    const template = cases.get(p.slug);
    if (products.includes(p) || template) {
      const study = read("src/content/cases/" + p.slug + ".json");
      if (template) {
        page(detail(p), p.title, template.render(p, study) + navigation, { assets: template.assets });
      } else {
        const other = products.find(q => q !== p);
        const adjacent = p === products[0] ? previousLink : nextLink;
        const body = productCase(p, study, productLabels, tr, back, other, adjacent);
        page(detail(p), p.title, body, { assets: caseAssets("products", "products", true) });
      }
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
    const header = `<div class="projectintro">${back}<h1>${p.title}</h1><p>${p.summary}</p><small>${projectInfo.join("<br>")}</small>${resource}</div>`;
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
