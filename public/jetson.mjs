import { compensate } from "./sensor.mjs";
const el = (id) => document.getElementById(id);
const list = (selector) => [...document.querySelectorAll(selector)];
const wires = list(".x-wires button");
wires.forEach((b, i) => {
  b.onclick = () => {
    wires.forEach((item) =>
      item.setAttribute("aria-pressed", String(item === b)),
    );
    document.querySelector(".x-hint").textContent = b.dataset.hint;
  };
  b.onkeydown = (e) => {
    const n = {
      ArrowUp: i - 1,
      ArrowDown: i + 1,
      Home: 0,
      End: wires.length - 1,
    }[e.key];
    if (n === undefined) return;
    e.preventDefault();
    const target = wires[(n + wires.length) % wires.length];
    target.focus();
    target.click();
  };
});
function sensor() {
  const meter = document.querySelector(".x-meter");
  const coeff = meter.dataset.coeff.split(",").map(Number);
  const locale = document.documentElement.lang;
  const fmt = (x) => x.toFixed(2).replace(".", locale === "tr" ? "," : ".");
  const ranges = [el("d1"), el("d2")];
  function update() {
    const { initialTemperature, temperature, pressure, mode } = compensate(
      coeff,
      ...ranges.map((c) => c.valueAsNumber),
    );
    el("pressure").textContent = fmt(pressure) + " mbar";
    el("initial-temperature").value = fmt(initialTemperature) + " °C";
    el("temperature").textContent = fmt(temperature) + " °C";
    el("correction").textContent = el("correction").dataset[mode];
    meter.style.setProperty("--mark", (100 * (initialTemperature + 30)) / 75 + "%");
    ranges.forEach(
      (c) =>
        (document.querySelector('.x-controls output[for="' + c.id + '"]').value =
          c.valueAsNumber.toLocaleString(locale)),
    );
  }
  ranges.forEach((c) => (c.oninput = update));
  el("reset").onclick = () => {
    ranges.forEach((c) => (c.value = c.defaultValue));
    update();
  };
  update();
}
function reader() {
  const field = document.querySelector(".x-field"),
    tag = el("virtual-tag"),
    target = document.querySelector(".x-reader-board");
  const state = el("tag-state"),
    input = el("message"),
    feedback = el("tag-feedback"),
    blocks = list(".x-blocks code");
  const capacity = 16 * blocks.length;
  let present = false,
    memory = "",
    drag = null;
  function display() {
    blocks.forEach(
      (code, i) =>
        (code.textContent = present
          ? memory.slice(i * 16, i * 16 + 16).replaceAll(" ", "·")
          : "—"),
    );
  }
  function validate() {
    const valid =
      /^[\x20-\x7e]*$/.test(input.value) && input.value.length <= capacity;
    input.setAttribute("aria-invalid", String(!valid));
    el("count").value = input.value.length + " / " + capacity;
    el("write").disabled = !present || !valid;
    feedback.textContent = valid ? "" : feedback.dataset.invalid;
  }
  function position() {
    field.style.setProperty(
      "--reach",
      target.offsetLeft +
        target.offsetWidth / 2 -
        tag.offsetLeft -
        tag.offsetWidth / 2 +
        "px",
    );
  }
  function setPresent(next) {
    present = next;
    position();
    field.classList.toggle("present", present);
    tag.setAttribute("aria-pressed", String(present));
    tag.querySelector("span").textContent = present
      ? tag.dataset.away
      : tag.dataset.tap;
    state.textContent = present
      ? state.dataset.found + " · UID " + state.dataset.uid
      : state.dataset.wait;
    el("read").disabled = el("clear").disabled = !present;
    display();
    validate();
  }
  tag.onclick = () => setPresent(!present);
  tag.onpointerdown = (e) => {
    if (e.button !== 0 || present || !e.isPrimary) return;
    tag.setPointerCapture(e.pointerId);
    drag = { x: e.clientX, id: e.pointerId, delta: 0 };
  };
  tag.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const reach = parseFloat(field.style.getPropertyValue("--reach"));
    drag.delta = Math.min(reach, Math.max(0, e.clientX - drag.x));
    field.classList.add("dragging");
    tag.style.transform = "translateX(" + drag.delta + "px)";
  };
  function release(e) {
    if (drag?.id !== e.pointerId) return;
    const moved = drag.delta;
    drag = null;
    field.classList.remove("dragging");
    tag.style.transform = "";
    if (e.type === "pointercancel" || moved < 6) return;
    if (moved >= parseFloat(field.style.getPropertyValue("--reach")) * 0.55)
      setPresent(true);
    // A pointer-generated click after a drag must not toggle the tag back.
    const suppress = (event) => {
      if (event.detail) {
        event.stopImmediatePropagation();
        event.preventDefault();
      }
    };
    tag.addEventListener("click", suppress, { capture: true, once: true });
    setTimeout(() => tag.removeEventListener("click", suppress, true), 300);
  }
  tag.onpointerup = tag.onpointercancel = release;
  new ResizeObserver(position).observe(field);
  input.oninput = validate;
  el("write").onclick = () => {
    memory = input.value.padEnd(capacity, " ");
    display();
    feedback.textContent = feedback.dataset.saved;
  };
  el("read").onclick = () => {
    input.value = memory.trimEnd();
    validate();
    feedback.textContent = input.value || feedback.dataset.empty;
  };
  el("clear").onclick = () => {
    memory = " ".repeat(capacity);
    display();
    input.value = "";
    validate();
    feedback.textContent = feedback.dataset.cleared;
  };
  function reset() {
    memory = " ".repeat(capacity);
    input.value = input.defaultValue;
    setPresent(false);
  }
  el("reset").onclick = reset;
  reset();
}
if (el("d1")) sensor();
else reader();
const steps = list(".x-seq button"),
  play = el("sequence");
let current = 0,
  loop;
function selectStep(index) {
  current = index;
  steps.forEach((b, i) => b.setAttribute("aria-pressed", String(index === i)));
  el("step-note").textContent = steps[index].dataset.step;
}
function stop() {
  clearInterval(loop);
  loop = undefined;
  play.textContent =
    current === steps.length - 1
      ? "↺ " + play.dataset.replay
      : "▷ " + play.dataset.play;
}
steps.forEach(
  (b, i) =>
    (b.onclick = () => {
      selectStep(i);
      stop();
    }),
);
play.onclick = () => {
  if (loop) {
    stop();
    return;
  }
  if (current === steps.length - 1) selectStep(0);
  play.textContent = "Ⅱ " + play.dataset.pause;
  loop = setInterval(() => {
    selectStep(current + 1);
    if (current === steps.length - 1) stop();
  }, 2600);
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) stop();
});
