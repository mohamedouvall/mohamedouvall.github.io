import { airframe } from "./airframe.mjs";

export function introduction({ profile, contact }, lang, url, project) {
  const t = (en, tr) => (lang ? tr : en);
  const { aircraft, displayName } = profile;
  const pin = (id, label) =>
    `<button hidden class="callout" type="button" data-pin="${id}" aria-pressed="false" aria-label="${label} · ${aircraft[id].title[lang]}"><span aria-hidden="true">+</span>${label}</button>`;
  const jump = (step, label) =>
    `<button hidden class="step" type="button" data-view="${step}" aria-label="${label}"><svg width="18" height="18" viewBox="0 0 20 20" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M2 10H18m-6-6 6 6-6 6"/></svg></button>`;
  return `<section class="hero">
 <div class="hello">
 <a class="available" href="#contact">${profile.availability[lang]}<i></i>${contact.location}</a>
 <h1>${displayName.join(" ")}<span>.</span></h1>
 <strong>${profile.role[lang]}</strong>
 <p>${profile.intro[lang]}</p>
 <div class="actions"><a class="primary" href="${url("/projects/")}">${t("Explore my work", "Çalışmalarım")} <span aria-hidden="true">→</span></a>
 <a href="${url("/cv/")}">${t("View CV", "Özgeçmişim")} ↗</a></div>
 </div>
 <figure class="schematic" data-mode="0">
 <div class="drawing">${airframe()}
 <svg class="leaders" viewBox="0 0 724 468" aria-hidden="true">
 <g><path d="M350 160L250 60H157"/><circle cx="350" cy="160" r="5"/></g>
 <g><path d="M414 246L530 362V402H552"/><circle cx="414" cy="246" r="5"/></g></svg>
 ${pin(1, "Pixhawk 6C")}${pin(2, "Jetson Nano")}
 </div>
 <figcaption>
 <div aria-live="polite" aria-atomic="true" class="views">${aircraft.map(({ title, body, section }, i) => `<div ${i ? "hidden" : ""}><a href="${project}${section ? "#" + section : ""}"><small>0${i + 1} / 03</small>${title[lang]} ↗</a><p>${body[lang]}</p></div>`).join("")}</div>
 ${jump(-1, t("Previous view", "Önceki görünüm"))}${jump(1, t("Next view", "Sonraki görünüm"))}
 </figcaption>
 </figure></section>`;
}
