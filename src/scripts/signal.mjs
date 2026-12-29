import { analyze } from "./spectrum.mjs";
const el = (id) => document.getElementById(id);
const canvas = el("wave"),
  ctx = canvas.getContext("2d"),
  cursor = el("bin");
const fmt = (x, digits = 0) =>
  x
    .toFixed(digits)
    .replace(".", document.documentElement.lang === "tr" ? "," : ".");
const controls = ["freq", "amp", "angle"].map(el);
let record;
const readouts = [...document.querySelectorAll(".x-values dd")];
function plot() {
  const w = canvas.clientWidth,
    h = canvas.clientHeight;
  if (!w || !record) return;
  const ratio = devicePixelRatio || 1;
  canvas.width = w * ratio;
  canvas.height = h * ratio;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const css = getComputedStyle(canvas),
    color = (k) => css.getPropertyValue("--" + k);
  const left = 36,
    width = w - left - 16;
  const x = (t) => left + width * t;
  const freq = cursor.valueAsNumber;
  const { bins, samples } = record;
  function line(a, b, c, d, ink, weight = 1) {
    ctx.beginPath();
    ctx.strokeStyle = color(ink);
    ctx.lineWidth = weight;
    ctx.moveTo(a, b);
    ctx.lineTo(c, d);
    ctx.stroke();
  }
  function dot(a, b, r, ink) {
    ctx.fillStyle = color(ink);
    ctx.beginPath();
    ctx.arc(a, b, r, 0, 2 * Math.PI);
    ctx.fill();
  }
  const waveMax = Math.max(1, Number(el("amp").value));
  const spectrumMax = Math.max(
    1,
    Math.ceil(Math.max(...bins.map((b) => b.mag))),
  );
  ["time", "magnitude", "phase"].forEach((name, j) => {
    const top = (j * h) / 3 + 32,
      bottom = ((j + 1) * h) / 3 - 31,
      mid = (top + bottom) / 2;
    ctx.textAlign = "left";
    ctx.fillStyle = color("ink");
    ctx.font = "600 15px Segoe UI, sans-serif";
    ctx.fillText(canvas.dataset[name], 0, top - 13);
    ctx.font = "12px Segoe UI, sans-serif";
    ctx.textAlign = "right";
    ctx.fillStyle = color("muted");
    ctx.fillText(["s", "Hz", "rad · Hz"][j], x(1), top - 13);
    const max = [waveMax, spectrumMax, Math.PI][j],
      base = j === 1 ? bottom : mid;
    const y = (v) => base - ((base - top) * v) / max;
    for (let k = 0; k <= 2; k++) {
      const py = top + ((bottom - top) * k) / 2;
      line(left, py, x(1), py, "rule");
      ctx.fillStyle = color("muted");
      const label =
        j === 2
          ? ["π", "0", "−π"][k]
          : Number((max * (1 - k / (j === 1 ? 2 : 1))).toFixed(1));
      ctx.fillText(label, 30, py + 4);
    }
    ctx.textAlign = "center";
    const ticks = w < 540 ? 5 : 10;
    for (let k = 0; k <= ticks; k++) {
      const px = x(k / ticks);
      line(px, top, px, bottom, "soft");
      ctx.fillStyle = color("muted");
      ctx.fillText(j ? (k * 100) / ticks : fmt(k / ticks, 1), px, bottom + 18);
    }
    if (!j) {
      ctx.strokeStyle = color("blue");
      ctx.lineWidth = 1.65;
      ctx.beginPath();
      samples.forEach((v, i) => ctx.lineTo(x(i / samples.length), y(v)));
      ctx.stroke();
    } else {
      const ink = j === 1 ? "blue" : "detail";
      line(x(freq / 100), top, x(freq / 100), bottom, "muted", 1);
      bins.forEach((b, i) => {
        if (!b.mag) return;
        const px = x(i / 100),
          py = y(j === 1 ? b.mag : b.phase);
        line(px, base, px, py, ink, w < 500 ? 1.25 : 2);
        dot(px, py, w < 500 ? 2.2 : 3.4, ink);
      });
      const point = y(j === 1 ? bins[freq].mag : bins[freq].phase || 0);
      dot(x(freq / 100), point, 5.4, "ink");
      dot(x(freq / 100), point, 2.6, "bg");
    }
  });
  const { mag, phase } = bins[freq];
  const values = [
    freq + " Hz",
    fmt(mag, 3),
    phase === null ? "—" : fmt(phase, 3) + " rad",
  ];
  values.forEach((s, i) => {
    if (readouts[i].textContent !== s) readouts[i].textContent = s;
  });
  cursor.setAttribute("aria-valuetext", values.join(", "));
}
function refresh(selectPeak = true) {
  controls.forEach((c) => {
    const out = document.querySelector('output[for="' + c.id + '"]');
    out.value =
      fmt(c.valueAsNumber, c.id === "amp" ? 1 : 0) +
      (out.dataset.unit === "Hz" ? " " : "") +
      out.dataset.unit;
    c.setAttribute("aria-valuetext", out.value);
  });
  record = analyze(el("shape").value, ...controls.map((c) => c.valueAsNumber));
  el("limit").hidden = el("freq").valueAsNumber <= 100;
  if (selectPeak) {
    cursor.value = record.bins.reduce(
      (best, b, i, a) => (b.mag > a[best].mag ? i : best),
      0,
    );
  }
  plot();
}
[el("shape"), ...controls].forEach((control) => {
  control.oninput = () => refresh(control.id === "freq");
});
cursor.oninput = plot;
canvas.onpointerdown = (e) => {
  const r = canvas.getBoundingClientRect();
  if (e.clientY - r.top < r.height / 3) return;
  const target = Math.round(((e.clientX - r.left - 36) * 100) / (r.width - 52));
  const close = record.bins
    .map((b, i) =>
      b.mag && Math.abs(i - target) <= (r.width < 480 ? 3 : 1) ? i : -1,
    )
    .filter((i) => i >= 0)
    .sort((a, b) => Math.abs(a - target) - Math.abs(b - target));
  cursor.value = close[0] ?? target;
  cursor.focus({ preventScroll: true });
  plot();
};
el("reset").onclick = () => {
  controls.forEach((c) => (c.value = c.defaultValue));
  el("shape").selectedIndex = 0;
  refresh();
};
new ResizeObserver(plot).observe(canvas);
window.addEventListener("themechange", plot);
refresh();
