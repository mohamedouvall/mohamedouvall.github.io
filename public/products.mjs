import {
  parseField,
  estimate,
  actions,
  startOrder,
  moveOrder,
} from "./product-models.mjs";
const root = document.querySelector(".lens");
const one = (sel) => root.querySelector(sel);
const list = (sel) => [...root.querySelectorAll(sel)];
const reduce = matchMedia("(prefers-reduced-motion: reduce)");
const tr = document.documentElement.lang === "tr";
const buttons = list(".l-tabs button");
const panels = list(".l-shots figure");
let current = 0;
function select(index, focus = false) {
  current = (index + panels.length) % panels.length;
  buttons.forEach((b, i) => {
    b.setAttribute("aria-pressed", String(i === current));
    panels[i].hidden = i !== current;
  });
  if (focus) buttons[current].focus({ preventScroll: true });
}
buttons.forEach((b, i) => {
  b.onclick = () => select(i);
  b.onkeydown = (e) => {
    const pos = {
      ArrowRight: i + 1,
      ArrowLeft: i - 1,
      Home: 0,
      End: buttons.length - 1,
    }[e.key];
    if (pos !== undefined) {
      e.preventDefault();
      select(pos, true);
    }
  };
});
const step = (direction) => select(current + direction);
for (const [i, b] of list(
  ".l-arrows button",
).entries()) {
  b.onclick = () => step(i % 2 ? 1 : -1);
}
{
  const zone = one(".l-shots");
  let start;
  zone.addEventListener(
    "touchstart",
    (e) => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    },
    { passive: true },
  );
  zone.addEventListener("touchend", (e) => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX;
    const dy = e.changedTouches[0].clientY - start.clientY;
    start = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (e.cancelable) e.preventDefault();
      step(dx < 0 ? 1 : -1);
    }
  });
}
const requested = new URLSearchParams(location.search).get("scenario");
const prompts = list("#demo [data-scenario]");
const scenario = prompts.find((p) => p.dataset.scenario === requested)?.dataset.scenario;
const language = document.querySelector("header aside a");
function showScenario(name) {
  for (const prompt of prompts) prompt.hidden = prompt.dataset.scenario !== name;
  language.search = name ? "?scenario=" + name : "";
  language.hash = name ? "demo" : "";
}
if (scenario) showScenario(scenario);
function clearScenario() {
  if (!scenario) return;
  const url = new URL(location.href);
  url.searchParams.delete("scenario");
  history.replaceState(history.state, "", url);
  showScenario("");
}

function pricing() {
  const form = one("form");
  const fields = list("input[name]");
  const discount = form.elements.namedItem("discount_rate");
  const range = one("#discount");
  const output = one(".l-results");
  const money = (n) =>
    n === undefined
      ? "—"
      : (n.startsWith("-") ? "−" : "") + "₺" + decimal(n.replace("-", ""));
  function decimal(value) {
    const [main, frac] = value.split(".");
    return (
      main.replace(/\B(?=(\d{3})+(?!\d))/g, tr ? "." : ",") +
      (tr ? "," : ".") +
      frac
    );
  }
  const percent = (n) => (tr ? "%" + decimal(n) : decimal(n) + "%");
  function update(useMinimumPrice = false) {
    const q = {};
    let valid = true;
    for (const field of fields) {
      const val = parseField(field.value, field.name.endsWith("_rate"));
      field.setAttribute("aria-invalid", String(val === null));
      if (val === null) valid = false;
      else q[field.name] = val;
    }
    if (q.discount_rate != null) range.value = Number(q.discount_rate) / 10000;
    one("#price-error").hidden = valid;
    let result = valid ? estimate(q) : {};
    if (useMinimumPrice && result.break_even) {
      const price = form.elements.namedItem("selling_price");
      price.value = tr ? result.break_even.replace(".", ",") : result.break_even;
      q.selling_price = parseField(price.value, false);
      result = estimate(q);
    }
    output.dataset.outcome = result.outcome || "invalid";
    const label = one("#outcome");
    label.textContent = label.dataset[result.outcome || "result"];
    for (const id of ["profit", "expenses", "revenue"])
      one("#" + id).textContent = money(result[id]);
    one("#margin").textContent =
      result.margin === null
        ? one("#margin").dataset.empty
        : valid
          ? percent(result.margin)
          : "—";
    one("#break-even").textContent =
      result.break_even === null
        ? one("#break-even").dataset.empty
        : money(result.break_even);
    list(".l-bar i").forEach(
      (seg, i) => (seg.style.width = (result.widths?.[i] || 0) + "%"),
    );
    list(".l-lines dd").forEach((el, i) => {
      el.textContent = money(result.amounts?.[i]);
      el.parentElement.hidden = i === 4 && result.outcome !== "result";
    });
  }
  form.onsubmit = (e) => e.preventDefault();
  form.oninput = (e) => {
    if (e.target === range)
      discount.value = tr ? range.value.replace(".", ",") : range.value;
    update();
  };
  one("#reset").onclick = () => {
    clearScenario();
    form.reset();
    form.querySelector("details").open = false;
    update();
  };
  if (scenario) discount.value = "20";
  update(scenario === "break-even");
}
function operations() {
  const box = one(".l-warehouse");
  const initial = Number(box.dataset.stock);
  let order = startOrder(initial);
  function advance(to) {
    order = moveOrder(order, to, Number(box.dataset.units), Number(box.dataset.return));
  }
  if (scenario === "reserve" || scenario === "returns") {
    advance("imported");
    advance("reserved");
    if (scenario === "returns") {
      for (const stage of ["preparing", "ready", "shipped", "requested", "received", "inspected"])
        advance(stage);
    }
  }
  const moves = list("[data-move]");
  const resetButton = one("#reset");
  function render(focus = false) {
    const story = one('[data-state="' + order.state + '"]');
    list(".l-stories div").forEach((el) => (el.hidden = el !== story));
    list(".l-stages li").forEach((el, i) => {
      el.classList.toggle("passed", i < Number(story.dataset.stage));
      if (i === Number(story.dataset.stage))
        el.setAttribute("aria-current", "step");
      else el.removeAttribute("aria-current");
    });
    const options = actions[order.state];
    const next = options[0] || "start";
    resetButton.hidden = next === "start";
    moves.forEach((b) => {
      b.hidden = !options.includes(b.dataset.move) && b.dataset.move !== next;
      b.classList.toggle("l-primary", b.dataset.move === next);
    });
    if (focus) one(".l-primary").focus({ preventScroll: true });
    list(".l-shelf i").forEach(
      (el, i) =>
        (el.className =
          i < order.available ? "free" : i < order.onHand ? "held" : "gone"),
    );
    for (const key of ["onHand", "reserved", "available"]) {
      const el = one("#" + key);
      if (el.textContent !== String(order[key])) {
        if (el.textContent && !reduce.matches)
          el.animate(
            [
              { opacity: 0.35, transform: "translateY(5px)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 260 },
          );
        el.textContent = order[key];
      }
    }
  }
  function reset(focus = false) {
    clearScenario();
    order = startOrder(initial);
    render(focus);
  }
  resetButton.onclick = () => reset();
  moves.forEach(
    (b) =>
      (b.onclick = (e) => {
        const to = b.dataset.move;
        if (to === "closed") {
          const message = one('[data-state="closed"] p');
          message.textContent = message.dataset[order.state].replace("{available}", order.available);
        }
        if (to === "start") return reset(e.detail === 0);
        advance(to);
        render(e.detail === 0);
      }),
  );
  render();
}
if (one("form")) pricing();
else operations();
