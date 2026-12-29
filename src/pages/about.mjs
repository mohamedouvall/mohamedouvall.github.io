import { viewControls } from "../components/view-controls.mjs";
export function aboutViews({ biography: bio, profile }, lang, url, aspire) {
  const t = (en, tr) => (lang ? tr : en);
  const heading = (chapter) => `<h2>${chapter.title[lang]}</h2>`;
  const prose = (chapter, start = 0) =>
    chapter.text.slice(start).map((p) => `<p>${p[lang]}</p>`).join("");
  const source = (key) => {
    const { project, file } = bio.photos[key];
    return `/images/${project ? "projects/" + project : "about"}/${file}.webp`;
  };
  const photo = (key, priority = false) =>
    `<img src="${source(key)}" alt="${bio.photos[key].alt[lang]}" ${priority ? 'fetchpriority="high"' : 'loading="lazy"'}>`;
  const figure = (key, i) => {
    const inAlbum = i !== undefined;
    const caption = bio.photos[key].caption[lang];
    return `<figure ${inAlbum && i !== 0 ? "hidden" : ""}>
    <div class="print">${photo(key, i === 0)}</div>
    <figcaption>${inAlbum ? `<span>${i + 1} / ${bio.album.length}</span> ` : ""}<span class="photo-caption">${caption}</span></figcaption>
   </figure>`;
  };
  const arrows = `<button type="button" aria-label="${t("Previous photograph", "Önceki fotoğraf")}" data-step="-1">←</button>
 <button type="button" aria-label="${t("Next photograph", "Sonraki fotoğraf")}" data-step="1">→</button>`;
  const album = `<div class="album" role="group" aria-label="${t("University photographs", "Üniversite fotoğrafları")}">
 <div class="album-pages" aria-live="polite" aria-atomic="true">${bio.album.map(figure).join("")}</div>
 <div class="album-nav" hidden>${arrows}</div></div>`;
  const route = `<figure class="atlas">
 <div class="atlas-map"><svg viewBox="0 0 600 360" aria-hidden="true">
 <path class="route-base" d="M118 281Q194 36 474 114"/>
 <path class="route-ink" pathLength="1" d="M118 281Q194 36 474 114"/>
 <g class="origin"><circle cx="118" cy="281" r="9"/><text x="118" y="326">${bio.journey[0][lang]}</text></g>
 <g class="destination"><circle cx="474" cy="114" r="9"/><text x="474" y="82">${bio.journey[1][lang]}</text></g>
 </svg></div>
 <figcaption>${bio.languages.map((l, i) => `<bdi lang="${["tr", "en", "ar", "fr"][i]}">${l}</bdi>`).join("")}</figcaption></figure>`;
  const start = `<section class="bio-intro">
 <div class="bio-greeting"><span class="identity">${profile.role[lang]}</span><h1>${bio.intro.title[lang]}</h1></div>
 <div class="bio-opening">${prose(bio.intro)}</div>${album}</section>`;
  const chapters = [
    ["journey", t("Mauritania to Türkiye", "Moritanya’dan Türkiye’ye")],
    ["pitch", t("Field test", "Saha testi")],
    ["practice", t("Internships", "Stajlar")],
    ["graduation", t("Graduation", "Mezuniyet")],
    ["aspire", "Aspire"],
  ];
  const contents = `<div class="chapters" role="navigation" aria-label="${t("Story chapters", "Hikâyemin bölümleri")}">${chapters.map(([id, name], i) => `<a href="#${id}"><small>0${i + 1}</small>${name}</a>`).join("")}</div>`;
  const journey = `<section class="section bio-move" id="journey">
 <div>${heading(bio.move)}${prose(bio.move)}
 <details><summary>${bio.scholarship.title[lang]}</summary><div class="scholarship-copy">
   <p>${bio.scholarship.text[0][lang]}</p>
   <p class="bac-note">${bio.scholarship.note[lang]}</p>
   ${prose(bio.scholarship, 1)}
 </div></details></div>${route}</section>`;
  const work = `<section class="bio-work" id="pitch">
 <div class="field-lead">${heading(bio.work)}<p>${bio.work.text[0][lang]}</p></div>
 <div class="bio-pair">${figure("field")}${figure("view")}</div>
 <div class="field-ending"><p>${bio.work.text[1][lang]}</p>
 <a href="${url("/projects/search-rescue-uav/")}">${t("Watch the field test", "Saha testini izle")} →</a></div></section>
 <section class="bio-practice" id="practice"><div>${heading(bio.practice)}${prose(bio.practice)}
 <a href="${url("/experience/")}">${t("View experience", "Deneyimlerimi incele")} →</a></div>${figure("aselsan")}</section>`;
  const homeAlbum = `<figure class="home-album" data-mode="0" aria-label="${profile.home.personalLabel[lang]}">
    <div class="album-print">${bio.homeAlbum.map((key, i) => `<div data-photo="${key}"${i ? " hidden" : ""}>${photo(key)}</div>`).join("")}</div>
    <figcaption>
      <small class="frame-count" hidden aria-hidden="true"></small>
      <div id="home-photos" class="views" aria-live="polite" aria-atomic="true">${bio.homeAlbum.map((key,i)=>`<div${i ? " hidden" : ""}>${bio.photos[key].caption[lang]}</div>`).join("")}</div>
      ${viewControls(lang,"home-photos",profile.home.personalLabel[lang])}
    </figcaption>
  </figure>`;
  const graduation = `<section class="bio-grad" id="graduation">
    ${heading(bio.graduationStory)}
    ${figure("flag")}
    <div class="grad-copy">${prose(bio.graduationStory)}</div>
  </section>`;
  return {
    page: `<div class="bio-story">${start}${contents}${journey}${work}${graduation}${aspire}</div>`,
    home: `<section class="section bio-preview">${homeAlbum}<div id="about"><span class="bio-kicker">${profile.home.personalLabel[lang]}</span><h2>${profile.home.people[lang]}</h2><p>${bio.home[lang]}</p><a href="${url("/about/")}">${t("Read my story", "Hikâyemi oku")} →</a></div></section>`,
  };
}
