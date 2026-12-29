(() => {
  const root = document.querySelector(".boost");
  if (!root) return;
  const one = (selector) => root.querySelector(selector);
  const many = (selector) => Array.from(root.querySelectorAll(selector));
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tr = document.documentElement.lang === "tr";
  const number = (value) => value.toFixed(2).replace(".", tr ? "," : ".");
  function choice(name, onChange) {
    const buttons = many('[data-choice="' + name + '"] button');
    const paint = (index) =>
      buttons.forEach((b, i) =>
        b.setAttribute("aria-pressed", String(i === index)),
      );
    buttons.forEach((b, i) => {
      b.onclick = () => {
        paint(i);
        onChange(i);
      };
      b.onkeydown = (e) => {
        const keys = {
          ArrowLeft: i - 1,
          ArrowUp: i - 1,
          ArrowDown: i + 1,
          ArrowRight: i + 1,
          Home: 0,
          End: buttons.length - 1,
        };
        if (!(e.key in keys)) return;
        e.preventDefault();
        const next = buttons[(keys[e.key] + buttons.length) % buttons.length];
        next.focus({ preventScroll: true });
        next.click();
      };
    });
    return paint;
  }
  for (const [name, selector] of [
    ["stages", ".b-stage"],
    ["target", ".b-result"],
  ]) {
    const panels = many(selector);
    choice(name, (index) =>
      panels.forEach((panel, i) => (panel.hidden = i !== index)),
    );
  }
  const flip = one("#flip-board");
  flip.onclick = () => {
    const reverse = one(".b-faces").classList.toggle("reverse");
    const caption = one("[data-front]");
    caption.textContent = reverse
      ? caption.dataset.reverse
      : caption.dataset.front;
    flip.setAttribute("aria-pressed", String(reverse));
    many(".b-faces .b-photo").forEach((a, i) => (a.inert = i !== Number(reverse)));
  };
  one(".b-faces .b-photo:last-child").inert = true;
  const lab = one("#switching"),
    slider = one("#duty"),
    limit = one("#duty-limit"),
    play = one("#b-play");
  let phase = 0,
    fraction,
    lastTime,
    frame = 0;
  const highlight = choice("state", (i) => {
    pause();
    phase = i ? (1 + fraction) / 2 : fraction / 2;
    render();
  });
  function render() {
    const on = phase % 1 < fraction;
    const mode = on ? "on" : "off";
    if (lab.dataset.mode !== mode) {
      lab.dataset.mode = mode;
      highlight(on ? 0 : 1);
    }
    if (reduced.matches) return;
    one(".b-cursor").setAttribute(
      "transform",
      "translate(" + 100 * phase + " 0)",
    );
  }
  function tick(time) {
    // One PWM period takes six seconds in the slow-motion view.
    phase = (phase + Math.max(0, time - lastTime) / 6000) % 4;
    lastTime = time;
    render();
    frame = requestAnimationFrame(tick);
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame = 0;
    lab.classList.remove("running");
    play.textContent = "▷ " + play.dataset.play;
  }
  play.onclick = () => {
    if (frame) {
      pause();
      return;
    }
    play.textContent = "Ⅱ " + play.dataset.pause;
    lab.classList.add("running");
    lastTime = performance.now();
    frame = requestAnimationFrame(tick);
  };
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) pause();
  }).observe(lab);
  reduced.addEventListener("change", () => {
    pause();
    render();
  });
  slider.oninput = () => {
    const d = slider.valueAsNumber;
    const beyondLimit = d > Number(limit.dataset.limit);
    limit.classList.toggle("b-exceeded", beyondLimit);
    limit.firstElementChild.textContent = beyondLimit
      ? limit.dataset.simulation + " >"
      : limit.dataset.label;
    fraction = d / 100;
    one("#duty-pct").value = tr ? "%" + d : d + "%";
    one("#ideal").value =
      number(Number(slider.dataset.vin) / (1 - fraction)) + " V";
    one("#on-time").value =
      number(fraction * Number(slider.dataset.period)) + " µs";
    one(".b-wave").setAttribute(
      "d",
      "M0 58" + (" V9 h" + d + " V58 h" + (100 - d)).repeat(4),
    );
    slider.setAttribute(
      "aria-valuetext",
      one("#duty-pct").value + " · " + one("#ideal").value +
        (beyondLimit ? " · " + limit.dataset.simulation : ""),
    );
    if (!frame)
      phase = lab.dataset.mode === "on" ? fraction / 2 : (1 + fraction) / 2;
    render();
  };
  slider.oninput();
})();
