export function editorial(data, lang) {
  const { research, skills } = data;
  const publication = `<details class="paper"><summary>${lang ? "Yayın bilgileri" : "Publication details"} · ${research.programme}</summary><div><h4 lang="en">${research.title}</h4><p>${research.authors.join(", ")}</p><p>${research.journal}, ${research.volume}(${research.issue}), ${research.pages} (${research.year}).</p><a href="${research.url}">${lang ? "Makaleyi oku" : "Read the paper"} ↗</a></div></details>`;
  const skillRows = skills
    .map(
      (s) =>
        `<div class="skill"><b>${s.name[lang]}</b><span>${lang && s.valueTr ? s.valueTr : s.value}</span></div>`,
    )
    .join("");
  return { publication, skillRows };
}
