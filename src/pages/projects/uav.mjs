export function uavCase(project, data, lang, back) {
  const local = (pair) => pair[lang];
  const label = (key) => local(data.labels[key]);
  const number = (value, digits = 0) =>
    value.toLocaleString(lang ? "tr-TR" : "en-US", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
    });
  const base = "/images/projects/" + project.slug + "/";
  const videoBase = "/videos/projects/" + project.slug + "/";
  const photo = (m, caption = local(m.caption)) => {
    const sizes = m === data.hero ? ' sizes="(max-width: 680px) 90px, 324px"' : "";
    return `<img src="${base}${m.file}" width="${m.width}" height="${m.height}" loading="lazy"${sizes} alt="${caption}">`;
  };
  const imageLink = (m) =>
    `<a aria-haspopup="dialog" data-photo href="${base}${m.file}" data-caption="${local(m.caption)}" aria-label="${label("enlarge")} · ${local(m.title || m.caption)}">${photo(m)}</a>`;
  const details = (name, body, attrs = "") =>
    `<details ${attrs}><summary>${name}</summary><div>${body}</div></details>`;
  const heading = (id) => local(data.chapters.find((c) => c[0] === id)[2]);
  const section = (id, content) =>
    `<section class="u-section" id="${id}" aria-labelledby="${id}-title"><h2 id="${id}-title">${heading(id)}</h2>${content}</section>`;
  const video = `<figure class="u-video"><div class="u-player">
    <video muted playsinline preload="none" width="1280" height="720" poster="${base + data.poster}" aria-describedby="flight-caption">
    <source src="${videoBase + data.video[0]}" type='video/mp4; codecs="av01.0.05M.08"'>
    <source src="${videoBase + data.video[1]}" type="video/mp4"></video>
    <button type="button" class="u-playback" data-play="${label("play")}" data-pause="${label("pause")}" hidden>
      <svg aria-hidden="true" width="48" height="48" viewBox="0 0 48 48" fill="currentColor"><circle cx="24" cy="24" r="24" fill="#fbfbf8"/><path d="M19 14v20l16-10z"/></svg>
    </button>
    <button type="button" class="u-fullscreen" data-enter="${label("fullscreen")}" data-exit="${label("exitFullscreen")}" hidden>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/></svg>
    </button>
    <button type="button" class="u-replay" hidden>
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 4v6h6M3.4 10a9 9 0 1 1 1 7"/></svg>
      ${label("replay")}
    </button></div>
    <noscript><a href="${videoBase + data.video[1]}">${label("play")}</a></noscript>
    <figcaption id="flight-caption">${local(data.videoCaption)}</figcaption></figure>`;
  const intro = `<section id="overview"><div class="u-back">${back}</div><div class="u-intro"><div>
    <small>${local(data.date)} · ${local(data.institution).split(" · ")[0]}</small>
    <h1>${project.title}</h1><p>${local(data.challenge)}</p><div class="u-meta">${label("thesis")} <a href="${project.repository}">GitHub ↗</a></div>
    </div>${video}</div>${details(label("contribution"), `<p>${local(data.contribution)}</p>`)}</section>`;
  const nav = `<div class="u-index"><div class="u-toc" role="navigation" aria-label="${label("contents")}">${data.chapters.map(([id, name]) => `<a href="#${id}">${local(name)}</a>`).join("")}<i aria-hidden="true"></i></div></div>`;
  const path = (key, id) =>
    `<div class="u-path"${id ? ` id="${id}" tabindex="-1"` : ""}><h3>${label(key)}</h3><ol data-animate>${data.paths[
      key
    ]
      .map(
        (node, i) => `<li style="--step:${i}"><span>${local(node)}</span></li>`,
      )
      .join("")}</ol></div>`;
  const hardware = details(
    `${label("hardware")} <small>${label("photos")}</small>`,
    `<div class="u-samples" data-gallery>${data.hardware
      .map(
        (m) =>
          `<figure>${imageLink(m)}<figcaption>${local(m.title)}</figcaption></figure>`,
      )
      .join("")}</div>`,
    'id="hardware"',
  );
  const specs = details(
    label("specs"),
    `<dl class="u-specs">${[
      [label("flight"), data.specs[0].join(" · ")],
      [label("vision"), data.specs[1].slice(0, 2).join(" · ")],
      [label("station"), data.specs[1][2]],
    ]
      .map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`)
      .join("")}</dl>`,
  );
  const system = section(
    "system",
    `<div class="u-system"><div><p>${local(data.perceptionExplanation)}</p>
    ${path("flight", "flight-control")}<div class="u-telemetry">Pixhawk 6C ↔ ${label("telemetry")} ↔ QGroundControl</div>
    ${path("vision", "onboard-vision")}</div><figure>${photo(data.hero)}<figcaption>${local(data.hero.caption)}</figcaption></figure></div>
    ${hardware}${specs}`,
  );
  const total = data.counts.reduce((sum, n) => sum + n, 0);
  const dataset = section(
    "dataset",
    `<p>${local(data.datasetText)}</p><div class="u-examples" data-animate style="grid-template-columns:${data.datasets.map((m) => (m.width / m.height).toFixed(5) + "fr").join(" ")}">
    ${data.datasets.map((m) => `<figure>${photo(m)}<figcaption>${local(m.caption)}</figcaption></figure>`).join("")}</div>
    <div class="u-split"><p>${local(data.preparation)}</p><div><strong>${number(total)}</strong> ${label("total")}</div>
    <div class="u-distribution" data-animate aria-hidden="true">${data.counts.map((n) => `<i style="flex:${n}"></i>`).join("")}</div>
    <ul>${data.counts.map((n, i) => `<li><i></i>${local(data.splitNames[i])} <b>${number(n)}</b></li>`).join("")}</ul></div>`,
  );
  const overlap = data.overlap;
  const shift = 4;
  function target(width) {
    const score = (width - shift) / (width + shift);
    return `<div class="u-target" data-width="${width}">
      <svg viewBox="-36 -80 72 84" aria-hidden="true">
        <g transform="scale(${width / 36})">
          <circle cx="0" cy="-62" r="7" fill="currentColor"/>
          <path d="M-12 -29V-46Q-12 -51 0 -51Q12 -51 12 -46V-29M-5 -4V-47H5V-4M0 -48V-32M-5 -33H5" stroke="currentColor" stroke-width="6" stroke-linecap="round" fill="none"/>
        </g>
        <rect class="u-reference" x="-${width / 2}" y="-${width * 2}" width="${width}" height="${width * 2}"/>
        <rect class="u-prediction" x="${shift - width / 2}" y="-${width * 2}" width="${width}" height="${width * 2}"/>
      </svg>
      <span>${width} ${local(overlap.width)}</span>
      <strong>IoU <b>${number(score, 2)}</b></strong>
    </div>`;
  }
  const illustration = `<div class="u-overlap">
    <div><p>${local(overlap.text)}</p><p>${local(overlap.definition)}</p></div>
    <figure aria-label="${local(overlap.example)}">
      <figcaption><span>${local(overlap.reference)}</span><span>${local(overlap.predicted)}</span></figcaption>
      <div class="u-targets">${target(12)}${target(36)}</div>
      <label hidden>${local(overlap.offset)}<input type="range" min="0" max="12" step="1" value="${shift}"><output>${shift} px</output></label><small>${local(overlap.example)}</small>
    </figure></div>`;
  const metrics = data.metricLabels.map(local);
  const table = `<table><thead><tr><th scope="col">${label("metric")}</th>${data.models.map((m) => `<th scope="col">${m.name}</th>`).join("")}</tr></thead><tbody>
    ${metrics.map((m, i) => `<tr><th scope="row">${m}</th>${data.models.map((s) => `<td>${number(s.values[i], 4)}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
  const chart = `<div class="u-chart" data-animate><div class="u-legend">${data.models.map((m) => `<span>${m.name}</span>`).join("")}</div>
    ${metrics
      .map(
        (m, i) =>
          `<div class="u-metric"><div>${m}</div><div>${data.models
            .map(
              (s, j) =>
                `<div class="u-bar series-${j}" aria-label="${s.name}"><span><i style="width:${s.values[i] * 100}%;--step:${i}"></i></span><b>${number(s.values[i], 4)}</b></div>`,
            )
            .join("")}</div></div>`,
      )
      .join("")}</div>`;
  const strictGain = data.models[1].values[3] - data.models[0].values[3];
  const gain = `<div class="u-gain"><strong>+${number(strictGain * 100, 2)}</strong> ${label("gain")} · ${metrics[3]}</div>`;
  const models = section(
    "models",
    `${illustration}<h3 class="u-choice">${local(overlap.metricTitle)}</h3>
    <div class="u-comparison"><div>${gain}<p>${local(data.comparison).replace("{count}", number(data.counts[1]))}</p></div>${chart}</div>
    ${details(label("definitions"), table + `<p>${local(data.metricDefinitions)}</p><p>${local(data.overlapInterpretation)}</p>`)}`,
  );
  const deployment = section(
    "deployment",
    `<div class="u-deploy">
    <div>${path("prepare")}<p>${local(data.deployText)}</p></div>
    <div class="u-transmit">${path("runtime")}<p>${local(data.runtimeText)}</p></div></div>`,
  );
  const field = section(
    "field",
    `<svg class="u-link-path" aria-hidden="true" fill="none"><path pathLength="1"/><circle r="3"/></svg>
    <p>${local(data.fieldText)}</p><div class="u-field"><div class="u-frames">
    ${data.field.map((m, i) => `<div ${i ? 'inert aria-hidden="true"' : 'class="current"'}>${photo(m)}</div>`).join("")}</div>
    <div class="u-selectors">${data.field.map((m, i) => `<button type="button" data-select aria-current="${i === 0}">${local(m.title)}</button>`).join("")}</div>
    <div class="u-captions" aria-live="polite">${data.field.map((m, i) => `<p ${i ? 'aria-hidden="true"' : 'class="current"'}>${local(m.caption)}</p>`).join("")}</div></div>`,
  );
  const resources = details(
    label("resources"),
    `<h3 lang="tr">${data.thesis}</h3><p>${local(data.department)} · ${local(data.institution)} · ${local(data.date)}</p>
    <div class="u-links">${[[label("docs"), data.documentation], ...data.resources].map(([name, url]) => `<a href="${url}">${name} ↗</a>`).join("")}</div>`,
  );
  const results = section(
    "results",
    `<div class="u-findings"><p>${local(data.outcome)}</p><blockquote><h3>${label("lesson")}</h3><p>${local(data.lesson)}</p></blockquote></div>
    <div class="u-reflections">${["limits", "future"].map((k) => `<div><h3>${label(k)}</h3><p>${local(data[k])}</p></div>`).join("")}</div>
    ${resources}`,
  );
  return `<article class="uav">${intro}${nav}${system}${dataset}${models}${deployment}${field}${results}
    <dialog aria-label="${label("hardware")}"><div class="u-dialog-tools"><a href="${base + data.hardware[0].file}" target="_blank" rel="noopener">${label("original")} ↗</a><button class="u-close" autofocus>${label("close")} ×</button></div><figure><img src="${base + data.hardware[0].file}" alt=""><figcaption aria-live="polite"></figcaption></figure><div class="u-view-controls">
    <button data-step="-1" aria-label="${label("prev")}">←</button><output></output><button data-step="1" aria-label="${label("next")}">→</button></div></dialog></article>`;
}
