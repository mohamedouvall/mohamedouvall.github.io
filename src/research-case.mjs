export function researchCase(project, study, paper, lang, back) {
  const local = (pair) => pair[lang];
  const t = (key) => local(study.copy[key]);
  const number = (n, digits = 0) =>
    n.toLocaleString(lang ? "tr-TR" : "en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  const base = `/images/projects/${project.slug}/`;
  const link = `<a class="r-paper-link" href="${paper.url}">${t("paper")} ↗</a>`;
  const details = (label, body) =>
    `<details><summary>${t(label)}</summary><div>${body}</div></details>`;
  const figure = (file, caption, w, h) => `<figure>
    <img src="${base + file}" alt="${caption}" loading="lazy" width="${w}" height="${h}">
    <figcaption>${caption}</figcaption></figure>`;
  const sections = Object.entries(study.sections);
  const navigation = `<div class="r-index" role="navigation" aria-label="${project.title}">
    ${sections.map(([id, name]) => `<a href="#${id}">${local(name)}</a>`).join("")}
  </div>`;
  const hero = `<section id="overview">
    <div class="r-back">${back}</div>
    <div class="r-hero">
      <div><small>${paper.programme} · ${paper.year}</small>
        <h1>${project.title}</h1><p>${t("question")}</p>
      </div>
      <figure><div class="r-reveal">
        <img src="${project.cover}" alt="${t("heroCaption")}" width="329" height="221">
        <img src="${project.cover}" alt="" width="329" height="221" aria-hidden="true">
        <span aria-hidden="true"><b>‹ ›</b></span>
        <input type="range" min="0" max="100" value="64" aria-label="${t("heroCaption")}">
      </div><figcaption>${t("heroCaption")}</figcaption></figure>
    </div>
    ${details("role", `<p>${project.contribution}</p>`)}
  </section>`;

  const materials = `<section id="materials">
    <h2>${t("problem")}</h2><p>${t("why")}</p>
    <div class="r-picks" role="group" aria-label="${local(study.sections.materials)}">
      ${study.materials
        .map(
          (
            m,
            i,
          ) => `<button aria-pressed="${i === 1}" aria-controls="material-${i}">
        <img src="${base + m.file}" alt="" width="329" height="221">${local(m.name)}</button>`,
        )
        .join("")}
    </div>
    <div class="r-readout" aria-live="polite">
    ${study.materials
      .map(
        (m, i) => `<div id="material-${i}" ${i === 1 ? "" : "hidden"}>
      <div><h3>${local(m.name)}</h3><p>${local(m.note)}</p>
        <a href="#preparation" data-process="${base + m.file}" aria-label="${t("process")} · ${local(m.name)}">${t("process")} ↓</a></div>
      <div><small>${t("property")}</small><dl>
        ${[
          ["conductivity", "W/(m·K)"],
          ["density", "kg/m³"],
          ["heat", "J/(kg·K)"],
        ]
          .map(
            ([key, unit]) =>
              `<div><dt>${t(key)}</dt><dd>${number(m[key], Number.isInteger(m[key]) ? 0 : 2)} <span>${unit}</span></dd></div>`,
          )
          .join("")}
      </dl></div></div>`,
      )
      .join("")}
    </div>
    <div class="r-source"><span>${t("scale")}</span>
    </div>
    <figure class="r-maps"><img src="${base}thermal-panels.png" alt="${t("maps")}" loading="lazy"><figcaption>${t("maps")} · ${study.materials.map(m => "(" + m.panel + ") " + local(m.name)).join(", ")}</figcaption></figure>
    ${details("simulation", `<p>${t("fem")}</p><div class="r-figures">${figure("mesh.jpg", t("mesh"), 961, 391)}${figure("steady.png", t("steady"), 1302, 530)}</div>`)}
  </section>`;

  const sources = [
    ["input.png", t("portrait")],
    ...study.materials.map((m) => [m.file, local(m.name) + " · 4" + m.panel]),
  ];
  const preparation = `<section id="preparation">
    <h2>${t("prepare")}</h2><p>${t("prepareText")}</p>
    <div class="r-tools">
      <div class="r-options r-stages" role="group" aria-label="${t("stage")}">
        ${study.stages.map((s, i) => `<button aria-pressed="${i === 2}" data-note="${local(s.note)}">${local(s.name)}</button>`).join("")}
      </div>
      <select id="thermal-source" aria-label="${t("source")}">${sources.map(([file, name]) => `<option value="${base + file}">${name}</option>`).join("")}</select>
    </div>
    <div class="r-lab">
      <figure><div class="r-sample">
        <canvas id="thermal-image" width="585" height="395" role="img" aria-label="${t("prepare")}"></canvas>
      </div><figcaption aria-live="polite">${local(study.stages[2].note)}</figcaption></figure>
      <div class="r-spectrum">
        <h3>${t("features")}</h3>
        <p>${t("featureText")}</p>
        <small>${t("hist")}</small>
        <div class="r-plot">
          <canvas id="thermal-bins" width="1024" height="260" aria-hidden="true"></canvas>
          <i aria-hidden="true"></i>
          <input type="range" aria-label="${t("inspect")}" min="0" max="255" value="0">
        </div>
        <div class="r-axis"><span>0</span><span>255</span></div>
        <output><span>${t("bin")} <b></b></span><span>${t("ratio")} <b></b></span><span><b></b> ${t("pixels")}</span></output>
      </div>
    </div>
    <p class="r-note">${t("demo")}</p>
    ${details("augment", `<p>${t("augmentText")}</p><div class="r-figures">${figure("augmentation.jpg", t("augFig"), 1253, 702)}${figure("standardization.png", t("padFig"), 1122, 611)}</div>`)}
  </section>`;

  const names = study.models.map((m) =>
    m.name === "Proposed Model" ? t("proposed") : m.name,
  );
  const score = ([mean, sd]) => `${number(mean, 2)} ± ${number(sd, 2)}%`;
  const sets = ["original", "augmented"];
  const metrics = study.metrics.map(local);
  const table = sets
    .map(
      (
        key,
      ) => `<div class="r-scroll" tabindex="0" role="region" aria-label="${t(key)}">
    <table><caption>${t(key)} · ${t("chartNote")}</caption>
    <thead><tr><th scope="col">${t("model")}</th>${metrics.map((m) => `<th scope="col">${m}</th>`).join("")}</tr></thead>
    <tbody>${study.models.map((m, i) => `<tr><th scope="row">${names[i]}</th>${m[key].map((value) => `<td data-mean="${value[0]}">${score(value)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`,
    )
    .join("");
  const selector = (id, labels) =>
    `<select id="research-${id}" aria-label="${t(id)}">${labels.map((label) => `<option>${label}</option>`).join("")}</select>`;
  const chart = `<div class="r-tools">
    <div class="r-options r-groups" role="group" aria-label="${t("group")}">
      <button aria-pressed="true">${t("five")}</button><button aria-pressed="false">${t("all")}</button>
    </div><div>${selector("metric", metrics)}${selector("dataset", ["both", ...sets].map(t))}</div>
    </div>
    <div class="r-key">${sets.map((key) => `<span>${t(key)}</span>`).join("")}</div>
    <div class="r-bars" role="list" aria-label="${metrics[0]}">
    ${study.models
      .map(
        (m, i) => `<div class="r-row" role="listitem" ${m.note ? "" : "hidden"}>
      <strong>${names[i]}</strong>
      <div>${sets.map((key) => `<div class="r-series"><span><i style="--value:${m[key][0][0] / 100}"></i></span><b>${score(m[key][0])}</b></div>`).join("")}</div>
    </div>`,
      )
      .join("")}</div>`;
  const hybrid = study.models.at(-1);
  const comparison = `<section id="comparison">
    <h2>${t("models")}</h2>
    <p>${t("protocol").replace("{total}", number(study.folds * study.test))}</p>
    <div class="r-fold"><span>${t("train")} <strong>${number(study.train)} → ${number(study.augmented)}</strong></span>
    <span>${t("test")} <strong>${number(study.test)}</strong></span></div>
    ${chart}
    <p class="r-note">${t("chartNote")}</p>
    <p>${t("finding")}</p>
    ${details(
      "methods",
      study.models
        .filter((m) => m.note)
        .map((m) => `<p>${local(m.note)}</p>`)
        .join(""),
    )}
    ${details("table", table)}
    <div class="r-hybrid">
     <div><h3>${t("hybrid")}</h3><p>${t("hybridText")}</p><p>${t("hybridInput")}</p></div>
     <dl>${sets.map((key) => `<div><dt>${t(key)} · ${metrics[0]}</dt><dd>${score(hybrid[key][0])}</dd></div>`).join("")}</dl>
    </div>
  </section>`;
  const power = study.fluence;
  const energy = `<section id="fluence">
    <h2>${t("energy")}</h2>
    <div class="r-energy">
      <div><p>${t("energyText")}</p><p>${t("caveat")}</p></div>
      <figure><h3>${t("potential")}</h3>
       ${[power.reference, ...power.means]
         .map(
           (v, i) => `<div><span>${i ? t(sets[i - 1]) : t("baseline")}</span>
        <b>${number(v, i ? 4 : 2)} J/cm²</b>${i ? `<strong>−${number(power.reductions[i - 1], 2)}%</strong>` : ""}
        <i style="--value:${v / power.reference}"></i></div>`,
         )
         .join("")}
      </figure>
    </div>
  </section>`;
  const publication = `<section id="publication">
    <div class="r-closing"><div>
      <small>${local(study.sections.publication)} · ${paper.year}</small>
      <h2 lang="en">${paper.title}</h2>
      <p>${paper.authors.join(", ")}</p>
      <p>${paper.journal}, ${paper.volume}(${paper.issue}), ${paper.pages}.</p>
      <p>${t("funding")} · ${paper.programme} · ${paper.number}</p>
      <div class="r-links">${link}</div>
    </div><div><h3>${t("lesson")}</h3><p>${t("reflection")}</p></div></div>
  </section>`;
  return `<article class="research">${hero}${navigation}${materials}${preparation}${comparison}${energy}${publication}</article>`;
}
