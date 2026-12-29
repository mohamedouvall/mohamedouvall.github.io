(() => {
  const root = document.querySelector(".uav");
  if (!root) return;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const video = root.querySelector("video");
  let played = false;
  video.addEventListener("play", () => {
    played = true;
  });
  new IntersectionObserver(
    ([entry]) => {
      if (!entry.isIntersecting) video.pause();
      else if (
        entry.intersectionRatio >= 0.6 &&
        !played &&
        !motion.matches &&
        !document.hidden
      ) {
        played = true;
        startVideo();
      }
    },
    { threshold: [0, 0.6] },
  ).observe(video);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) video.pause();
  });
  motion.addEventListener("change", () => {
    if (motion.matches) video.pause();
  });

  const player = root.querySelector(".u-player");
  const playback = player.querySelector(".u-playback");
  const replay = player.querySelector(".u-replay");
  const fullscreen = player.querySelector(".u-fullscreen");
  const canExpand =
    (document.fullscreenEnabled && player.requestFullscreen) ||
    video.webkitEnterFullscreen;

  function updatePlayer() {
    const focused = document.activeElement;
    const paused = video.paused && !video.ended;
    playback.hidden = video.ended;
    playback.setAttribute(
      "aria-label",
      paused ? playback.dataset.play : playback.dataset.pause,
    );
    playback.querySelector("svg").style.display = paused ? "block" : "none";
    replay.hidden = !video.ended;
    fullscreen.hidden = !paused || !canExpand;
    fullscreen.setAttribute(
      "aria-label",
      document.fullscreenElement === player
        ? fullscreen.dataset.exit
        : fullscreen.dataset.enter,
    );
    if (player.contains(focused) && focused.hidden) {
      (video.ended ? replay : playback).focus({ preventScroll: true });
    }
  }
  function startVideo() {
    video.play().catch(updatePlayer);
  }
  playback.addEventListener("click", () => {
    if (video.paused) startVideo();
    else video.pause();
  });
  replay.addEventListener("click", () => {
    video.currentTime = 0;
    startVideo();
  });
  fullscreen.addEventListener("click", async () => {
    if (document.fullscreenElement === player) await document.exitFullscreen();
    else if (document.fullscreenEnabled && player.requestFullscreen)
      await player.requestFullscreen();
    else video.webkitEnterFullscreen();
  });
  for (const event of ["play", "pause", "ended", "seeking", "emptied"]) {
    video.addEventListener(event, updatePlayer);
  }
  document.addEventListener("fullscreenchange", updatePlayer);
  updatePlayer();

  const diagram = root.querySelector(".u-overlap");
  const slider = diagram.querySelector("input");
  const targets = [...diagram.querySelectorAll(".u-target")];
  const scoreFormat = new Intl.NumberFormat(document.documentElement.lang, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  function compareBoxes() {
    const shift = slider.valueAsNumber;
    slider.setAttribute("aria-valuetext", shift + " px");
    diagram.querySelector("output").value = shift + " px";
    for (const target of targets) {
      // Equal heights cancel in the intersection/union ratio.
      const width = Number(target.dataset.width);
      const ratio = Math.max(0, width - shift) / (width + shift);
      target
        .querySelector(".u-prediction")
        .setAttribute("x", shift - width / 2);
      target.querySelector("b").textContent = scoreFormat.format(ratio);
    }
  }
  diagram.querySelector("label").hidden = false;
  slider.addEventListener("input", compareBoxes);
  compareBoxes();

  const reveal = new IntersectionObserver(
    (entries) => {
      for (const entry of entries)
        if (entry.isIntersecting) {
          entry.target.classList.add("seen");
          reveal.unobserve(entry.target);
        }
    },
    { threshold: 0 },
  );
  root
    .querySelectorAll(
      "[data-animate], .u-system figure, .u-overlap figure, .u-frames, .u-findings",
    )
    .forEach((el) => reveal.observe(el));

  const nav = root.querySelector(".u-toc");
  const links = [...nav.querySelectorAll("a")];
  const chapters = links.map((a) => root.querySelector(a.hash));
  const marker = nav.querySelector("i");
  const header = document.querySelector("header");
  function showOverflow() {
    nav.classList.toggle("can-back", nav.scrollLeft > 1);
    nav.classList.toggle(
      "can-forward",
      nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 1,
    );
  }
  nav.addEventListener("scroll", showOverflow, { passive: true });
  let current;
  let scheduled = false;
  function track() {
    scheduled = false;
    const edge = Math.max(
      header.offsetHeight + nav.offsetHeight + 32,
      innerHeight * 0.32,
    );
    const index = chapters.reduce(
      (current, section, i) =>
        section.getBoundingClientRect().top <= edge ? i : current,
      0,
    );
    const atEnd =
      innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const active = atEnd ? links.at(-1) : links[index];
    if (current === active) return;
    current = active;
    marker.style.transform = `translateX(${active.offsetLeft}px) scaleX(${active.offsetWidth})`;
    links.forEach((a) => a.removeAttribute("aria-current"));
    active.setAttribute("aria-current", "location");
    if (
      active.offsetLeft < nav.scrollLeft + 22 ||
      active.offsetLeft + active.offsetWidth >
        nav.scrollLeft + nav.clientWidth - 22
    ) {
      nav.scrollTo({
        left: active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2,
        behavior: motion.matches ? "instant" : "smooth",
      });
    }
  }
  function schedule() {
    if (!scheduled) {
      scheduled = true;
      requestAnimationFrame(track);
    }
  }
  addEventListener("scroll", schedule, { passive: true });
  // Join the final RTSP node to the field view across both responsive layouts.
  const transmission = root.querySelector(".u-transmit");
  const stream = transmission.querySelector("li:last-child");
  const line = root.querySelector(".u-link-path");
  const fieldTitle = root.querySelector("#field-title");
  function connectStream() {
    const x = stream.offsetLeft + stream.offsetWidth / 2;
    const y =
      stream.offsetTop + stream.offsetHeight + 9 - transmission.offsetHeight;
    const end = fieldTitle.offsetLeft + 4;
    const height = fieldTitle.offsetTop - y - 16;
    const middle = height / 2;
    line.style.top = y + "px";
    line.style.height = height + "px";
    line
      .querySelector("path")
      .setAttribute(
        "d",
        `M${x} 0 V${middle - 14} q0 14 -14 14 H${end + 14} q-14 0 -14 14 V${height}`,
      );
    const dot = line.querySelector("circle");
    dot.setAttribute("cx", end);
    dot.setAttribute("cy", height);
  }
  const layout = new ResizeObserver(() => {
    connectStream();
    showOverflow();
    nav.parentElement.style.top = header.offsetHeight + "px";
    current = null;
    schedule();
  });
  layout.observe(header);
  layout.observe(root);
  layout.observe(nav);
  layout.observe(transmission);
  track();

  function swipe(surface, move) {
    let start,
      suppressClick = false;
    surface.addEventListener(
      "touchstart",
      (event) => {
        start = event.touches.length === 1 ? event.changedTouches[0] : null;
        suppressClick = false;
      },
      { passive: true },
    );
    surface.addEventListener("touchcancel", () => {
      start = null;
    });
    surface.addEventListener(
      "touchend",
      (event) => {
        if (!start) return;
        const end = event.changedTouches[0],
          dx = end.clientX - start.clientX;
        if (
          Math.abs(dx) > 48 &&
          Math.abs(end.clientY - start.clientY) < Math.abs(dx) * 0.55
        ) {
          move(dx < 0 ? 1 : -1);
          suppressClick = true;
        }
        start = null;
      },
      { passive: true },
    );
    surface.addEventListener(
      "click",
      (event) => {
        if (suppressClick && event.detail > 0) {
          event.preventDefault();
          event.stopImmediatePropagation();
          suppressClick = false;
        }
      },
      true,
    );
  }
  const field = root.querySelector(".u-field");
  const frames = [...field.querySelectorAll(".u-frames > div")];
  const selectors = [...field.querySelectorAll("[data-select]")];
  const captions = [...field.querySelectorAll(".u-captions p")];
  const wrap = (i, count) => (i + count) % count;
  let fieldIndex = 0;
  function selectField(index) {
    fieldIndex = wrap(index, frames.length);
    frames.forEach((frame, i) => {
      const active = i === fieldIndex;
      frame.inert = !active;
      frame.setAttribute("aria-hidden", String(!active));
      frame.classList.toggle("current", active);
      selectors[i].setAttribute("aria-current", String(active));
      captions[i].setAttribute("aria-hidden", String(!active));
      captions[i].classList.toggle("current", active);
    });
  }
  selectors.forEach((a, i) =>
    a.addEventListener("click", (event) => {
      event.preventDefault();
      selectField(i);
    }),
  );
  function arrow(event, move) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      move(event.key === "ArrowRight" ? 1 : -1);
    }
  }
  field.addEventListener("keydown", (event) =>
    arrow(event, (delta) => {
      selectField(fieldIndex + delta);
      selectors[fieldIndex].focus({ preventScroll: true });
    }),
  );
  swipe(field.querySelector(".u-frames"), (delta) =>
    selectField(fieldIndex + delta),
  );

  const dialog = root.querySelector("dialog");
  const viewer = dialog.querySelector("img");
  const group = [...root.querySelectorAll("#hardware [data-photo]")];
  let index = 0,
    opener;
  function showPhoto() {
    const link = group[index];
    viewer.src = link.href;
    dialog.querySelector(".u-dialog-tools a").href = link.href;
    viewer.alt = link.querySelector("img").alt;
    dialog.querySelector("figcaption").textContent = link.dataset.caption;
    dialog.querySelector("output").textContent =
      index + 1 + " / " + group.length;
    dialog.querySelector(".u-view-controls").hidden = group.length < 2;
  }
  group.forEach((link, i) => {
    link.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      index = i;
      opener = link;
      showPhoto();
      dialog.showModal();
    });
  });
  const step = (delta) => {
    index = wrap(index + delta, group.length);
    showPhoto();
  };
  dialog
    .querySelectorAll("[data-step]")
    .forEach((b) => (b.onclick = () => step(Number(b.dataset.step))));
  dialog.addEventListener("keydown", (event) => arrow(event, step));
  swipe(dialog.querySelector("figure"), step);
  function close() {
    if (dialog.classList.contains("closing")) return;
    if (motion.matches) dialog.close();
    else {
      dialog.classList.add("closing");
      Promise.allSettled(dialog.getAnimations().map((a) => a.finished)).then(
        () => dialog.close(),
      );
    }
  }
  dialog.querySelector(".u-close").onclick = close;
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    const r = dialog.getBoundingClientRect();
    if (
      event.target === dialog &&
      (event.clientX < r.left ||
        event.clientX > r.right ||
        event.clientY < r.top ||
        event.clientY > r.bottom)
    )
      close();
  });
  dialog.addEventListener("close", () => {
    dialog.classList.remove("closing");
    opener?.focus({
      preventScroll: true,
    });
  });
  function openHardwareAnchor() {
    if (location.hash === "#hardware")
      root.querySelector("#hardware").open = true;
  }
  addEventListener("hashchange", openHardwareAnchor);
  openHardwareAnchor();
})();
