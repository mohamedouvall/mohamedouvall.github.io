import { sketch } from "../components/experience-art.mjs";

export function experienceViews(data, lang, { path, researchPath, aspirePath }) {
  const { experience: entries, profile, research, leadership } = data;
  const beyond = profile.experienceBeyond;
  const t = (en, tr) => (lang ? tr : en);
  const locale = t("en-US", "tr-TR");
  const month = new Intl.DateTimeFormat(locale, {
    month: "long",
    timeZone: "UTC",
  });
  const score = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });
  const dates = ({ start, end }) => {
    const time = (value, year) =>
      `<time datetime="${value}">${month.format(new Date(value + "-01T00:00:00Z"))}${year ? " " + value.slice(0, 4) : ""}</time>`;
    return `<span class="tenure">${time(start, start.slice(0, 4) !== end.slice(0, 4))} – ${time(end, true)}</span>`;
  };
  const evidence = (r) => `<div class="baseline">
    <div><strong>${r.label[lang]} · ${r.metric}</strong>
      <span>${score.format(r.before)} → <b>${score.format(r.after)}</b></span></div>
    <small>${t("Before and after class balancing and data augmentation", "Sınıf dengeleme ve veri artırma öncesi ve sonrası")}</small>
  </div>`;
  const full = (e) => `<article class="placement" id="${e.id}" aria-labelledby="${e.id}-name" tabindex="-1">
    <div class="employer">
      ${dates(e)}
      <h2 id="${e.id}-name">${e.name}</h2>
      <p class="position">${e.role[lang]}</p>
      ${e.department ? `<p class="division">${e.department[lang]}</p>` : ""}
    </div>
    <div class="assignment">
      <p>${e.summary[lang]}</p>
      ${e.practice ? `<p>${e.practice[lang]}</p>` : ""}
      ${(e.notes ?? []).map(n => n.result ? evidence(n.result) : "").join("")}
      ${e.post ? `<a class="internship-post" href="${e.post}">${t("My internship on LinkedIn", "LinkedIn staj paylaşımım")} ↗</a>` : ""}
    </div>
    ${sketch(e.art)}
  </article>`;
  const compact = (e) =>
    `<a class="job-link" href="${path}#${e.id}"><div class="job-title"><h3>${e.name}</h3>${dates(e)}<span aria-hidden="true">↗</span></div>
      <span class="job-role">${e.role[lang]}</span><p>${e.lesson[lang]}</p></a>`;
  const cv = (e) => {
    const result = e.notes?.find(note => note.result)?.result;
    const text = e.cv[lang].replace(/\{(before|after)\}/g, (_, key) => score.format(result[key]));
    return `<article class="cv-job"><div><h3><a href="${path}#${e.id}">${e.name} ↗</a> · ${e.role[lang]}${e.department ? " (HBT)" : ""}</h3>${dates(e)}</div><p>${text}</p></article>`;
  };
  return {
    home: entries.map(compact).join(""),
    page: `<h1 class="career-head">${t("Experience", "Deneyim")}</h1>
      <p class="career-lead">${profile.experienceIntro[lang]}</p>
      <div class="timeline">${entries.map(full).join("")}</div>
      <section class="career-beyond">
        <h2>${beyond.title[lang]}</h2>
        <div><h3><a href="${researchPath}">${research.programme} ↗</a></h3><p>${beyond.research[lang]}</p></div>
        <div><h3><a href="${aspirePath}">${leadership.program} ↗</a></h3><p>${beyond.leadership[lang]}</p></div>
      </section>`,
    cv: `<div class="cv-jobs">${entries.map(cv).join("")}</div>`,
  };
}
