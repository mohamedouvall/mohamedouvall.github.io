export function careerViews(data, lang, jobs, projects, url) {
  const {
    contact: c,
    cv,
    profile,
    leadership,
    biography: bio,
    research,
  } = data;
  const t = (en, tr) => (lang ? tr : en);
  const pdf = cv.pdf[lang];
  const email = `<a href="mailto:${c.email}">${c.email}</a>`;
  const social = (href, label) => {
    const address = new URL(href);
    const suffix = address.pathname.replace(/\/$/, "");
    return `<a href="${href}">${label}<span>.com${suffix}</span></a>`;
  };
  const socials = social(c.linkedin, "LinkedIn") + social(c.github, "GitHub");
  const download = (label) => `<a class="cv-download" download href="${pdf}"><svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.65" fill="none"><path d="M10 1v12m-5-5 5 5 5-5M2 13v5h16v-5"/></svg>${label}</a>`;
  const contact = `<section class="section reach" id="contact" aria-labelledby="reach-title">
    <div><h2 id="reach-title">${c.heading[lang]}</h2>
      <p>${c.intro[lang]}</p>
      <div class="reach-location">
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none"><path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.8"/></svg>
        <div><strong>${c.location}</strong>${c.availability[lang]}</div>
      </div>
    </div>
    <div class="reach-links">
      <div class="mail">${email}
<button type="button" id="copy-mail" hidden aria-label="${t("Copy email address","E-posta adresini kopyala")}"><svg width="19" height="19" viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.5" aria-hidden="true"><rect x="7" y="7" width="11" height="11" rx="2"/><path d="M4 13H2V2h11v2"/></svg></button><output hidden data-success="${t("Copied","Kopyalandı")}" data-failed="${t("Select and copy the address","Adresi seçip kopyalayın")}"></output></div>
      <div class="reach-social">${socials}</div>
      <div class="reach-cv"><a href="${url("/cv/")}">${t("View CV", "Özgeçmişi gör")} →</a>${download(t("Download PDF", "PDF indir"))}</div>
    </div>
  </section>`;
  const section = (title, body) =>
    `<section class="section"><h2>${title}</h2><div>${body}</div></section>`;
  const studies = cv.projects
    .map((item) => {
      if (!projects.some((p) => p.slug === item.slug))
        throw Error("Missing CV project " + item.slug);
      const doi =
        item.slug === research.project
          ? ` <a class="cv-doi" href="${research.url}">DOI ${research.doi} ↗</a>`
          : "";
      return `<p data-project="${item.slug}"><b><a href="${url("/projects/" + item.slug + "/")}">${item.title[lang]} ↗</a></b> · ${item.body[lang]}${doi}</p>`;
    })
    .join("");
  const skills = cv.skills
    .map((s) => `<p><b>${s.label[lang]}</b> · ${s.items[lang]}</p>`)
    .join("");
  const resume = `<article class="resume">
    <div class="cv-sidebar"><div class="cv-head">
      <div><h1>${profile.name}</h1><div class="cv-role">${profile.role[lang]}</div></div>
      <div class="cv-files">${download(t("Download CV", "Özgeçmişi indir") + " (PDF)")}<a href="${pdf}" target="_blank" rel="noopener">${t("View PDF", "PDF’yi görüntüle")} ↗</a></div>
    </div>
    <div class="cv-address"><span>${c.location}</span>${email}${socials}</div>
    <div class="cv-languages"><h2>${t("Languages", "Diller")}</h2> ${cv.languages[lang]}</div>
    </div><div class="cv-body">
    ${section(t("Profile", "Profil"), `<p class="cv-profile">${cv.summary[lang]}</p><p>${c.availability[lang]}</p>`)}
    ${section(t("Experience", "Deneyim"), jobs)}
    ${section(t("Selected projects and research", "Seçili projeler ve araştırma"), `<div class="cv-projects">${studies}</div>`)}
    ${section(t("Education", "Eğitim"), `<div class="cv-school"><h3>${bio.education[lang]}</h3><span>${cv.start[lang]} – ${bio.graduation[lang]}</span></div><p>${bio.degree[lang]}</p><p>${cv.gpa[lang]} · ${bio.rank[lang]} · ${bio.award[lang]}</p>`)}
    ${section(t("Skills", "Beceriler"), `<div class="cv-skills">${skills}</div>`)}
    ${section(t("Leadership", "Liderlik"), `<a href="${url("/about/")}#aspire" lang="en">${leadership.program} ↗</a> · ${leadership.completion[lang]}. ${cv.leadership[lang]}`)}
  </div></article>`;
  return { contact, resume };
}
