const el = (id) => document.getElementById(id);
// The head applies the saved theme before the first paint.
// Keep the reader in the same chapter when switching languages.
const chapters = [el("contact"), el("aspire")].filter(Boolean);
if (chapters.length && "IntersectionObserver" in window) {
  const language = document.querySelector("header aside a");
  const contactLink = document.querySelector('header nav a[href$="#contact"]');
  const pageLink = document.querySelector('header nav a[aria-current="page"]');
  const visible = new Set();
  const observer = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      language.hash =
        chapters.find((chapter) => visible.has(chapter))?.id || "";
      if (contactLink && pageLink && el("contact")) {
        if (visible.has(el("contact"))) {
          pageLink.removeAttribute("aria-current");
          contactLink.setAttribute("aria-current", "location");
        } else {
          contactLink.removeAttribute("aria-current");
          pageLink.setAttribute("aria-current", "page");
        }
      }
    },
    { rootMargin: "-90px 0px -110px 0px" },
  );
  chapters.forEach((chapter) => observer.observe(chapter));
}
const theme = el("theme");
if (theme) {
  theme.setAttribute("aria-pressed", String(document.documentElement.classList.contains("dark")));
  theme.onclick = () => {
    const dark = document.documentElement.classList.toggle("dark");
    theme.setAttribute("aria-pressed", String(dark));
    try {
      localStorage.theme = dark ? "dark" : "light";
    } catch {
      /* Storage is optional. */
    }
    window.dispatchEvent(new Event("themechange"));
  };
}
const menu = el("menu");
function toggleMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  document.querySelector("header").classList.toggle("open", open);
}
if (menu) {
  menu.onclick = () =>
    toggleMenu(menu.getAttribute("aria-expanded") !== "true");
  document.addEventListener("click", (e) => {
    if (
      !e.target.closest("#menu") &&
      menu.getAttribute("aria-expanded") === "true"
    )
      toggleMenu(false);
  });
  document.addEventListener("focusin", (e) => {
    if (!e.target.closest("header")) toggleMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      menu.getAttribute("aria-expanded") === "true"
    ) {
      toggleMenu(false);
      menu.focus();
    }
  });
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
if (el("phase"))
  import("/art.mjs").then(({ drawField }) => {
    const phase = el("phase"),
      toggle = el("drift"),
      plot = el("plot");
    const ctx = plot.querySelector("canvas").getContext("2d");
    let frame,
      visible = false,
      playing = !reduced.matches,
      last = 0,
      angle = 0;
    let color = getComputedStyle(plot).getPropertyValue("--blue");
    function draw() {
      drawField(ctx, angle, color);
    }
    function paint(time) {
      if (time - last >= 64) {
        angle += 0.008;
        draw();
        last = time;
      }
      frame = requestAnimationFrame(paint);
    }
    function update() {
      cancelAnimationFrame(frame);
      toggle.textContent = playing ? toggle.dataset.pause : toggle.dataset.play;
      if (visible && playing && !document.hidden)
        frame = requestAnimationFrame(paint);
    }
    phase.oninput = () => {
      playing = false;
      angle = (Number(phase.value) * Math.PI) / 180;
      phase.nextElementSibling.value = phase.value + "°";
      draw();
      update();
    };
    toggle.onclick = () => {
      playing = !playing;
      update();
    };
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    }).observe(plot);
    document.addEventListener("visibilitychange", update);
    window.addEventListener("themechange", () => {
      color = getComputedStyle(plot).getPropertyValue("--blue");
      draw();
    });
    reduced.addEventListener("change", () => {
      if (reduced.matches) {
        playing = false;
        update();
      }
    });
    draw();
    update();
  });
const mount = document.querySelector(".mount");
if (mount) {
  const terrain = mount.querySelector(".terrain");
  const stops = [...terrain.querySelectorAll(".milestone button")];
  let active;
  let timer;
  function showStop(button) {
    clearTimeout(timer);
    mount.classList.add("playing", "exploring");
    active = button;
    for (const stop of stops)
      stop.setAttribute("aria-expanded", String(stop === button));
  }
  for (const stop of stops) {
    stop.hidden = false;
    stop.setAttribute("aria-expanded", "true");
    stop.onpointerenter = (event) => {
      if (event.pointerType === "mouse" && mount.classList.contains("exploring"))
        showStop(stop);
    };
    stop.onpointerleave = (event) => {
      if (event.pointerType === "mouse" && active === stop && !stop.matches(":focus-visible"))
        showStop();
    };
    stop.onfocus = () => {
      if (stop.matches(":focus-visible")) showStop(stop);
    };
    stop.onblur = () => {
      if (active === stop) showStop();
    };
    stop.onclick = (event) => {
      const tap = event.pointerType === "touch";
      showStop(tap && active === stop ? undefined : stop);
    };
  }
  document.addEventListener("pointerdown", (event) => {
    if (active && !stops.includes(event.target)) showStop();
  });
  document.addEventListener("keydown", (event) => {
    if (active && event.key === "Escape") showStop();
  });
  mount.classList.add("awaiting-trail");
  const obs = new IntersectionObserver(
    (entries) => {
      if (entries[0].isIntersecting) {
        obs.disconnect();
        if (mount.classList.contains("playing")) return;
        mount.classList.add("playing");
        // Allow time to read the last label after the trail finishes drawing.
        timer = setTimeout(() => showStop(stops.find(stop => stop.matches(":hover"))),
          reduced.matches ? 5000 : 7000);
      }
    },
    { threshold: 0.4 },
  );
  obs.observe(terrain);
}
const reveal = new IntersectionObserver((entries) =>
  entries.forEach((entry) => {
    if (entry.isIntersecting) {
      entry.target.classList.add("visible");
      reveal.unobserve(entry.target);
    }
  }),
);
document
  .querySelectorAll(".row,.project:not(#work .project)")
  .forEach((item) => reveal.observe(item));
if (el("frame")) {
  const update = () =>
    Array.from(el("leds").children).forEach((led, i) =>
      led.classList.toggle("on", i === Number(el("frame").value)),
    );
  el("frame").oninput = update;
  update();
}
