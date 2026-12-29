import { universityWork } from "../../components/university-work.mjs";

// Use the same collection and destinations as the case studies. The full titles
// stay searchable even when a shorter title fits the index better.
export function projectIndex({ projects, upcoming, inventory, opening, tr, media, lockLabel, url, detail, flight, materials, title, university }) {
  const t = (en, turkish) => tr ? turkish : en;
  const heading = p => p.listing?.title[tr] || p.title;
  const summary = p => p.listing?.text?.[tr] || p.summary;
  const keywords = p => {
    const source = inventory.find(item => item.slug === p.slug);
    return [source, source.translations?.tr].filter(Boolean)
      .flatMap(item => [item.title, item.summary, ...(item.category || []), ...(item.technologies || [])])
      .concat(source.listing?.title || [], source.listing?.text || [])
      .filter(Boolean).join(" ");
  };
  const arrow = '<svg class="open-study" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M5 19 19 5M5 5h14v14"/></svg>';
  const search = t("Search projects or technologies", "Proje veya teknoloji ara");
  const header = `<div class="project-index">
    <h1>${title}</h1>
    <div class="project-search" role="search" hidden>
      <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
      <input id="project-query" type="search" autocomplete="off" aria-label="${search}" placeholder="${search}">
      <button type="button" aria-label="${t("Clear search","Aramayı temizle")}" hidden>×</button>
    </div>
  </div>
  <div class="filter-result" role="status" data-one="${t("project found","proje bulundu")}" data-count="${t("projects found","proje bulundu")}"></div>
  <p class="empty-projects" hidden>${t("No projects found. Try a different term or clear your search.","Proje bulunamadı. Başka bir terim deneyin ya da aramayı temizleyin.")}</p>`;

  function fieldStudy(p) {
    const base = "/videos/projects/" + p.slug + "/";
    const play = t("Watch flight","Uçuşu izle");
    return `<article class="project field-study" data-keywords="${keywords(p)}">
      <div class="flight-frame">
        ${media(p, true)}
        <video id="test-flight" hidden muted playsinline preload="none" width="1280" height="720" aria-label="${flight.videoCaption[tr]}">
          <source src="${base + flight.video[0]}" type='video/mp4; codecs="av01.0.05M.08"'>
          <source src="${base + flight.video[1]}" type="video/mp4">
        </video>
      </div>
      <div class="field-copy">
        <span>${t("Graduation project", "Bitirme projesi")}</span>
        <h2 id="flight-title">${heading(p)}</h2>
        <p>${summary(p)}</p>
        <div class="field-actions">
          <a href="${url(detail(p))}" aria-describedby="flight-title">${t("View case study","Projeyi incele")}${arrow}</a>
          <button type="button" hidden aria-controls="test-flight" data-play="${play}" data-stop="${t("Stop video","Videoyu durdur")}" data-replay="${t("Replay","Tekrar izle")}">
            <svg width="17" height="17" aria-hidden="true" viewBox="0 0 20 20" fill="currentColor"><path d="M5 2 18 10 5 18Z"/></svg>
            <span>${play}</span>
          </button>
        </div>
        <div class="flight-message" role="status" data-error="${t("Video unavailable. The case study includes field photos.","Video açılamadı. Proje sayfasında uçuş fotoğrafları var.")}"></div>
      </div>
    </article>`;
  }

  function card(p) {
    if (p.locked) return `<article class="project upcoming" data-keywords="${keywords(p)}">${lockLabel}<h3>${p.title}</h3></article>`;
    const visual = p.home?.study === "thermal"
      ? `<div class="media thermal-samples">${materials.map(m =>
          `<img class="cover" loading="lazy" src="/images/projects/${p.slug}/${m.file}" alt="${m.name[tr]}">`).join("")}</div>`
      : media(p);
    return `<a class="project" data-keywords="${keywords(p)}" href="${url(detail(p))}">
      ${visual}<div class="caption"><h3>${heading(p)}${arrow}</h3><p>${summary(p)}</p></div>
    </a>`;
  }
  function group(name, items, style = "") {
    if (!items.length) return "";
    return `<section class="collection ${style}"><h2>${name}</h2><div class="gallery">${items.map(card).join("")}</div></section>`;
  }
  const rest = projects.filter(p => p !== opening);
  return `${header}<div class="project-shelf">
    <div class="gallery spotlight">${fieldStudy(opening)}</div>
    ${group(t("Research & electronics", "Araştırma ve elektronik"), rest.filter(p => p.home?.group === "lab"))}
    ${group(t("Tools for online sellers", "E-ticaret araçları"), rest.filter(p => p.home?.group === "shop"))}
    ${group(t("Interactive experiments", "Etkileşimli deneyler"), rest.filter(p => !p.home?.group), "experiments")}
    ${universityWork(university, tr)}
    ${group(t("Up next", "Sıradaki projeler"), upcoming, "planned")}
  </div>`;
}
