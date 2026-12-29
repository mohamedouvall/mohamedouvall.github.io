(() => {
  const album = document.querySelector(".album");
  const frames = [...album.querySelectorAll("figure")];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const stepIndex = (index, step, count) => (index + step + count) % count;
  let current = 0;

  function controls(root, move) {
    root
      .querySelectorAll("[data-step]")
      .forEach((b) =>
        b.addEventListener("click", () => move(Number(b.dataset.step))),
      );
    root.addEventListener("keydown", (e) => {
      if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
      e.preventDefault();
      move(e.key === "ArrowRight" ? 1 : -1);
    });
    let start;
    root.addEventListener(
      "touchstart",
      (e) => {
        start = e.touches.length === 1 ? e.touches[0] : null;
      },
      { passive: true },
    );
    root.addEventListener("touchcancel", () => {
      start = null;
    });
    root.addEventListener(
      "touchend",
      (e) => {
        if (!start) return;
        const dx = e.changedTouches[0].clientX - start.clientX,
          dy = e.changedTouches[0].clientY - start.clientY;
        if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5)
          move(dx < 0 ? 1 : -1);
        start = null;
      },
      { passive: true },
    );
  }
  function stack() {
    for (const [side, offset] of [
      ["left", -1],
      ["right", 1],
    ]) {
      const img =
        frames[stepIndex(current, offset, frames.length)].querySelector("img");
      album.style.setProperty("--" + side + "-print", 'url("' + (img.srcset.split(" ")[0] || img.src) + '")');
    }
  }
  if (frames.length > 1) {
    album.querySelector(".album-nav").hidden = false;
    stack();
    controls(album, (step) => {
      const previous = frames[current];
      previous.hidden = true;
      current = stepIndex(current, step, frames.length);
      const frame = frames[current];
      frame.hidden = false;
      stack();
      const print = frame.querySelector(".print");
      if (!reduced.matches) {
        print.animate(
          [
            {
              transform:
                "translateX(" +
                step * 4 +
                "%) rotate(" +
                step * 4 +
                "deg) scale(.96)",
            },
            { transform: "none" },
          ],
          { duration: 470, easing: "cubic-bezier(.2,.75,.25,1)" },
        );
      }
    });
  }
  const map = document.querySelector(".atlas-map");
  if ("IntersectionObserver" in window && !reduced.matches) {
    map.classList.add("waiting");
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0].isIntersecting) return;
        map.classList.replace("waiting", "traced");
        observer.disconnect();
      },
      { threshold: 0.38 },
    );
    observer.observe(map);
  }
})();
