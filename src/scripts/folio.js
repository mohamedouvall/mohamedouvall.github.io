// Progressive controls for the five portfolio views. The case studies load their own scripts.
for (const figure of document.querySelectorAll(".schematic, .study-figure, .home-album")) {
  const panels = [...figure.querySelectorAll(".views > div")];
  const pins = [...figure.querySelectorAll("[data-pin]")];
  const photos = [...figure.querySelectorAll("[data-photo]")];
  const counter = figure.querySelector(".frame-count");
  const format = n => String(n).padStart(2, "0");
  let current = 0;
  function select(index) {
    current = (index + panels.length) % panels.length;
    // Keep keyboard focus in the figure when the active caption link changes.
    const movingFocus = panels.some(panel => panel.contains(document.activeElement));
    figure.dataset.mode = current;
    panels.forEach((panel, i) => (panel.hidden = i !== current));
    photos.forEach((photo, i) => (photo.hidden = i !== current));
    if (counter) counter.textContent = format(current + 1) + " / " + format(panels.length);
    if (movingFocus) {
      const destination = panels[current].querySelector("a") || figure.querySelector("a.project");
      destination.focus({ preventScroll: true });
    }
    for (const pin of pins)
      pin.setAttribute(
        "aria-pressed",
        String(Number(pin.dataset.pin) === current),
      );
  }
  if (counter) {
    counter.hidden = false;
    select(0);
  }
  if (photos.length) {
    const print = figure.querySelector(".album-print");
    let start;
    print.addEventListener("pointerdown", (event) => {
      if (event.isPrimary && event.pointerType === "touch") start = event;
    });
    print.addEventListener("pointercancel", () => { start = null; });
    print.addEventListener("pointerup", (event) => {
      if (start?.pointerId !== event.pointerId) return;
      const dx = event.clientX - start.clientX;
      const dy = event.clientY - start.clientY;
      start = null;
      if (Math.abs(dx) > Math.max(44, Math.abs(dy) * 1.6)) select(current + (dx < 0 ? 1 : -1));
    });
  }
  for (const button of figure.querySelectorAll("button")) {
    button.hidden = false;
    button.addEventListener("click", () => {
      if (button.dataset.view) select(current + Number(button.dataset.view));
      else
        select(
          current === Number(button.dataset.pin)
            ? 0
            : Number(button.dataset.pin),
        );
    });
  }
  figure.addEventListener("keydown", (e) => {
    if (e.key === "Escape") select(0);
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      select(current + (e.key === "ArrowLeft" ? -1 : 1));
    }
  });
}
const query = document.getElementById("project-query");
if (query) {
  const search = query.closest(".project-search");
  const clear = search.querySelector("button");
  const status = document.querySelector(".filter-result");
  const collections = [...document.querySelectorAll(".project-shelf .collection, .spotlight")];
  const video = document.getElementById("test-flight");
  const field = video.closest(".field-study");
  const watch = field.querySelector("button");
  const message = field.querySelector(".flight-message");
  function playback(state) {
    watch.querySelector("span").textContent = watch.dataset[state];
    watch.querySelector("path").setAttribute("d", state === "stop"
      ? "M4 4h12v12H4Z" : "M5 2 18 10 5 18Z");
    video.hidden = state === "play";
  }
  function stopFlight() {
    video.pause();
    playback("play");
  }
  watch.hidden = false;
  watch.addEventListener("click", async () => {
    if (!video.hidden && !video.ended) {
      stopFlight();
      return;
    }
    message.textContent = "";
    video.currentTime = 0;
    playback("stop");
    if (video.getBoundingClientRect().top < 80)
      field.scrollIntoView({block: "start", behavior: "instant"});
    try {
      await video.play();
    } catch (error) {
      if (error.name === "AbortError") return;
      stopFlight();
      message.textContent = message.dataset.error;
    }
  });
  video.addEventListener("ended", () => playback("replay"));
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && !video.paused) stopFlight();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting && !video.paused) stopFlight();
  }).observe(video.parentElement);
  const empty = document.querySelector(".empty-projects");
  const normalize = (text) =>
    text
      .normalize("NFKD")
      .toLowerCase()
      .replace(/\p{M}/gu, "")
      .replaceAll("ı", "i")
      .replace(/[–—-]/g, " ");
  const cards = [...document.querySelectorAll(".gallery .project")].map(
    (card) => {
      const text = normalize(card.dataset.keywords + " " + (card.querySelector("p")?.textContent || ""));
      const aliases = [
        text.includes("digital signal processing") ? "dsp" : "",
        text.includes("machine learning") ? "ai ml" : "",
        text.includes("computer vision") ? "ai" : "",
      ];
      return { card, text: [text, ...aliases].join(" ") };
    },
  );
  function apply() {
    const terms = normalize(query.value).split(/\s+/).filter(Boolean);
    let count = 0;
    for (const { card, text } of cards) {
      card.hidden = !terms.every((term) =>
        term === "ai" || term === "ml"
          ? text.split(/[^a-z0-9]+/).includes(term)
          : text.includes(term),
      );
      if (!card.hidden) count++;
    }
    for (const section of collections)
      section.hidden = !section.querySelector(".project:not([hidden])");
    if (field.hidden) stopFlight();
    status.classList.toggle("active", terms.length > 0);
    clear.hidden = !query.value;
    empty.hidden = count !== 0;
    status.textContent =
      count + " " + (count === 1 ? status.dataset.one : status.dataset.count);
  }
  function update() {
    history.replaceState({ ...history.state, query: query.value }, "");
    apply();
  }
  query.value = history.state?.query || "";
  query.addEventListener("input", update);
  query.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && query.value) {
      event.preventDefault();
      clear.click();
    }
  });
  clear.onclick = () => {
    query.value = "";
    update();
    query.focus();
  };
  search.hidden = false;
  apply();
}
const copy = document.getElementById("copy-mail");
if (copy && navigator.clipboard?.writeText) {
  copy.hidden = false;
  const feedback = copy.nextElementSibling;
  let timer;
  copy.onclick = async () => {
    clearTimeout(timer);
    try {
      await navigator.clipboard.writeText(
        copy.previousElementSibling.textContent,
      );
      feedback.textContent = feedback.dataset.success;
    } catch {
      feedback.textContent = feedback.dataset.failed;
    }
    feedback.hidden = false;
    timer = setTimeout(() => (feedback.hidden = true), 2400);
  };
}

const chaptersBar = document.querySelector(".chapters");
if (chaptersBar) {
  const links = Array.from(chaptersBar.querySelectorAll("a"));
  const targets = links.map((link) => document.querySelector(link.hash));
  let active;
  function track() {
    const current = targets.findLastIndex(
      (target) =>
        target.getBoundingClientRect().top <= Math.max(155, innerHeight * 0.32),
    );
    if (active === current) return;
    active = current;
    links.forEach((link, i) => {
      if (i === active) link.setAttribute("aria-current", "location");
      else link.removeAttribute("aria-current");
    });
  }
  track();
  addEventListener("scroll", track, { passive: true });
  addEventListener("resize", track);
}
