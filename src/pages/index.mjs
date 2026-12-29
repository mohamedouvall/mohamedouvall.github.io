import { introduction } from "../components/introduction.mjs";
import { editorial } from "../components/editorial.mjs";
import { mountainArt } from "../components/illustrations.mjs";
import { viewControls } from "../components/view-controls.mjs";
import { study, dotTargets } from "../components/studies.mjs";

function projectFigure(p, tr, href, media) {
  const { study: kind, points, text } = p.home;
  const title = p.home.title?.[tr] ?? p.title;
  const heading = `<h3>${title} <span aria-hidden="true">↗</span></h3>`;
  if (!kind)
    return `<a class="project" href="${href}">${media(p)}<div class="caption">${heading}<p>${text[tr]}</p></div></a>`;
  if (
    points?.length !== 2 ||
    points.some(
      (point) => !point.label[tr] || !point.text[tr] || !point.section,
    )
  )
    throw Error(`Missing study points for ${p.slug}`);
  const id = `study-${p.id}`;
  const buttons = points
    .map(
      ({ label }, i) =>
        `<button hidden id="${id}-pin-${i + 1}" class="callout" type="button" data-pin="${i + 1}" aria-pressed="false" aria-controls="${id}" aria-label="${label[tr]} · ${title}"><span aria-hidden="true">+</span><b>${label[tr]}</b></button>`,
    )
    .join("");
  const destination = ({ section, scenario }) =>
    href + (scenario ? "?scenario=" + encodeURIComponent(scenario) : "") + "#" + section;
  const controls = viewControls(tr, id, title);
  return `<figure class="study-figure" data-mode="0" data-study="${kind}" aria-labelledby="${id}-title">
   ${study(p)}
   <div class="pin-map">${buttons}${dotTargets(kind, id)}</div>
   <figcaption class="caption">
    <div class="study-heading">
     <h3 id="${id}-title"><small class="frame-count" aria-hidden="true" hidden></small><a class="project" href="${href}">${title} <span aria-hidden="true">↗</span></a></h3>
     <div class="study-controls">${controls}</div>
    </div>
    <div class="views study-copy" id="${id}" aria-live="polite" aria-atomic="true">
      <div><p>${text[tr]}</p></div>
      ${points.map((point) => `<div hidden><p><a href="${destination(point)}">${point.label[tr]} ↗</a> ${point.text[tr]}</p></div>`).join("")}
    </div>
   </figcaption>
 </figure>`;
}

// One featured project opens the story. The remaining projects share the archive's media and links.
function homeStory({
  tr,
  url,
  featured,
  media,
  copy,
  research,
  publication,
  signal,
  skillRows,
  jobs,
  about,
  aspire,
}) {
  const text = (key) => copy[key][tr];
  const t = (en, turkish) => (tr ? turkish : en);
  const pair = (group) =>
    featured
      .filter((p) => p.home.group === group)
      .map((p) => {
        return `<article>
      ${projectFigure(p, tr, url("/projects/" + p.slug + "/"), media)}
      ${p.slug === research.project ? publication : ""}
    </article>`;
      })
      .join("");
  return `<div id="work">
    <section class="lab-story">
      <div class="sectionhead"><h2>${text("lab")}</h2></div>
      <div class="gallery">${pair("lab")}</div>
    </section>
    <section class="sale-story">
      <div><h2>${text("shop")}</h2><p>${text("shopIntro")}</p></div>
      <div class="gallery">${pair("shop")}</div>
    </section>
  </div>
  <section id="experience" class="section" aria-labelledby="experience-title">
    <div class="practice-copy">
      <h2 id="experience-title">${text("practice")}</h2>
      <p>${text("practiceIntro")}</p>
      ${signal}
    </div>
    <div class="placements">${jobs}</div>
    <details class="toolkit">
      <summary>${t("Technical skills", "Teknik beceriler")}</summary>
      <div>${skillRows}</div>
    </details>
  </section>
  <div class="personal">${about}${aspire}</div>`;
}

export function homePage({ data, tr, url, t, detail, opening, featured, media, jobs, about, aspire, contact }) {
  const { profile } = data;
  const { publication, skillRows } = editorial(data, tr);
  const hero = introduction(data, tr, url, url(detail(opening)));
  const signal = '<figure class="instrument"><figcaption><span aria-hidden="true">∿</span> ' +
    t("Signal explorer", "Sinyal gezgini") + '<span class="phase-hint">'+profile.home.signalHint[tr]+'</span>' +
    '</figcaption><div id="plot" aria-hidden="true"><canvas width="1040" height="600"></canvas><noscript><img src="/signal.svg" width="520" height="300" alt=""></noscript></div>' +
    '<div class="signal-tools"><label>φ <input id="phase" type="range" min="0" max="360" value="0" aria-label="' +
    t("Wave phase", "Dalga fazı") +
    '"><output>0°</output></label><button id="drift" type="button" data-play="'+t("Play","Oynat")+'" data-pause="'+t("Pause","Duraklat")+'"></button></div></figure>';
  return hero + homeStory({
    tr, url, featured, media, copy: profile.home, research: data.research,
    publication, signal, skillRows, jobs, about, aspire,
  }) + `<section class="section philosophy">${mountainArt({...data.philosophy, ...data.philosophy.home}, tr, true)}</section>` + contact;
}
