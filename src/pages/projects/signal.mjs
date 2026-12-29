export function signalCase(p, s, tr, back) {
  const t = (k) => s.copy[k][tr];
  return `<article class="workbench signal"><div class="x-back">${back}</div>
 <section class="x-pair x-hero">
 <div><small>${p.category[0]} · MATLAB</small><h1>${p.title}</h1><p>${t("intro")}</p>
 <div class="x-links"><a href="#spectrum">${t("start")} ↓</a><a href="${p.repository}">GitHub ↗</a></div></div>
 <figure><img src="${s.screen}" width="1500" height="812" alt="${t("caption")}">
 <figcaption>${t("caption")}</figcaption></figure>
 </section>
 <section id="spectrum"><h2>${t("lab")}</h2><p>${t("hint")}</p>
 <div class="x-analysis">
 <div class="x-controls"><label for="shape">${t("shape")}</label>
 <select id="shape">${s.shapes.map(([key, ...names]) => `<option value="${key}">${names[tr]}</option>`).join("")}</select>
 ${s.controls.map(([key, en, turkish, min, max, step, value, unit]) => `<label for="${key}">${tr ? turkish : en}<output for="${key}" data-unit="${unit}"></output></label><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" id="${key}">`).join("")}
 <button class="x-reset" id="reset">↺ ${t("reset")}</button>
 <p class="x-note" id="limit" hidden>${t("partial")}</p></div>
 <div class="x-plots">
 <canvas id="wave" data-time="${t("time")}" data-magnitude="${t("magnitude")}" data-phase="${t("phase")}" aria-label="${t("lab")}"></canvas>
 <div class="x-band"><input type="range" min="0" max="100" value="10" aria-label="${t("selected")}" id="bin"></div>
 <dl class="x-values" aria-live="polite">${["selected", "mag", "angle"].map((k) => `<div><dt>${t(k)}</dt><dd></dd></div>`).join("")}</dl>
 </div></div></section>
 <section class="x-pair x-story"><h2>${t("guide")}</h2><div><p>${t("take")}</p><p>${t("try")}</p><details><summary>${t("method")}</summary><p>${t("math")}</p><small>${p.technologies.join(" · ")}</small></details></div></section>
 </article>`;
}
