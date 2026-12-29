(() => {
  const root = document.querySelector(".research");
  if (!root) return;
  const find = (selector) => root.querySelector(selector);
  const list = (selector) => [...root.querySelectorAll(selector)];
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const locale = document.documentElement.lang;
  const count = new Intl.NumberFormat(locale);
  const fraction = new Intl.NumberFormat(locale, {
    minimumFractionDigits: 3,
    maximumFractionDigits: 3,
  });

  function choice(selector, onChange) {
    const buttons = list(selector + " button");
    buttons.forEach((button, index) => {
      button.addEventListener("click", () => {
        buttons.forEach((item) =>
          item.setAttribute("aria-pressed", String(button === item)),
        );
        onChange(index, button);
      });
      button.addEventListener("keydown", (event) => {
        if (!["ArrowLeft", "ArrowRight"].includes(event.key)) return;
        event.preventDefault();
        const next =
          buttons[
            (index + (event.key === "ArrowRight" ? 1 : -1) + buttons.length) %
              buttons.length
          ];
        next.focus({ preventScroll: true });
        next.click();
      });
    });
  }

  const divider = find(".r-reveal input");
  function reveal() {
    divider.parentElement.style.setProperty("--position", divider.value + "%");
  }
  divider.oninput = reveal;
  reveal();

  const panels = list(".r-readout > div");
  choice(".r-picks", (index) => {
    panels.forEach((panel, i) => (panel.hidden = i !== index));
  });
  const source = find("#thermal-source");
  const canvas = find("#thermal-image");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const plot = find("#thermal-bins");
  const chart = plot.getContext("2d");
  const bin = find(".r-plot input");
  const output = list(".r-spectrum output b");
  const bins = new Uint32Array(256);
  const image = new Image();
  let stage = 2;

  function inspectBin() {
    const i = bin.valueAsNumber;
    output[0].textContent = i;
    output[1].textContent = fraction.format(i / 255);
    output[2].textContent = count.format(bins[i]);
    bin.parentElement.style.setProperty(
      "--position",
      ((i + 0.5) / 256) * 100 + "%",
    );
    bin.setAttribute("aria-valuetext", find(".r-spectrum output").innerText);
  }
  function drawBins() {
    const peak = Math.max(...bins);
    const scale = plot.height / Math.log1p(peak);
    chart.clearRect(0, 0, plot.width, plot.height);
    chart.fillStyle = getComputedStyle(root).getPropertyValue("--blue");
    bins.forEach((n, i) => {
      chart.fillRect(i * 4, plot.height, 3, -Math.log1p(n) * scale);
    });
    inspectBin();
  }
  function processImage() {
    if (!image.complete || !image.naturalWidth) return;
    const original = stage === 0;
    canvas.width = original ? image.naturalWidth : 585;
    canvas.height = original ? image.naturalHeight : 395;
    const ratio = Math.min(
      canvas.width / image.naturalWidth,
      canvas.height / image.naturalHeight,
    );
    const width = Math.round(image.naturalWidth * ratio);
    const height = Math.round(image.naturalHeight * ratio);
    ctx.fillStyle = "#000";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(
      image,
      Math.floor((canvas.width - width) / 2),
      Math.floor((canvas.height - height) / 2),
      width,
      height,
    );
    const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = frame.data;
    bins.fill(0);
    for (let i = 0; i < pixels.length; i += 4) {
      // Luma of the published raster is illustrative. No temperature calibration is inferred.
      const tone = Math.round(
        0.2126 * pixels[i] + 0.7152 * pixels[i + 1] + 0.0722 * pixels[i + 2],
      );
      // Dividing by 255 changes the intensity axis, not the bin counts.
      bins[tone]++;
      if (stage >= 2) pixels[i] = pixels[i + 1] = pixels[i + 2] = tone;
    }
    if (stage >= 2) ctx.putImageData(frame, 0, 0);
    canvas.setAttribute(
      "aria-label",
      source.selectedOptions[0].text +
        " · " +
        find(".r-stages [aria-pressed=true]").textContent,
    );
    find(".r-axis span:last-child").textContent = stage === 3 ? "1" : "255";
    bin.value = bins.indexOf(Math.max(...bins.slice(1)), 1);
    drawBins();
    if (!reduced.matches)
      canvas.animate([{ opacity: 0.55 }, { opacity: 1 }], { duration: 260 });
  }
  image.onload = processImage;
  source.onchange = () => (image.src = source.value);
  source.onchange();
  list("[data-process]").forEach((link) => {
    link.onclick = () => {
      source.value = link.dataset.process;
      source.onchange();
      find(".r-stages button").click();
    };
  });
  choice(".r-stages", (index, button) => {
    stage = index;
    find(".r-lab figcaption").textContent = button.dataset.note;
    processImage();
  });
  bin.oninput = inspectBin;
  bin.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || event.buttons) return;
    const bounds = bin.getBoundingClientRect();
    bin.value = Math.floor(
      ((event.clientX - bounds.left) / bounds.width) * 256,
    );
    inspectBin();
  });
  new MutationObserver(() => {
    if (image.naturalWidth) drawBins();
  }).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class"],
  });

  const metric = find("#research-metric");
  const dataset = find("#research-dataset");
  const rows = list(".r-row");
  const tables = list("#comparison table");
  const keys = list(".r-key span");
  const classical = rows.filter((row) => !row.hidden).length;
  let all = false;
  function updateChart() {
    const selected = dataset.selectedIndex;
    const metricName = metric.selectedOptions[0].text;
    find(".r-bars").setAttribute("aria-label", metricName);
    keys.forEach(
      (key, index) => (key.hidden = selected !== 0 && selected !== index + 1),
    );
    rows.forEach((row, i) => {
      row.hidden = !all && i >= classical;
      const scores = [];
      row.querySelectorAll(".r-series").forEach((series, j) => {
        const cell =
          tables[j].tBodies[0].rows[i].cells[metric.selectedIndex + 1];
        series.hidden = keys[j].hidden;
        series
          .querySelector("i")
          .style.setProperty("--value", Number(cell.dataset.mean) / 100);
        series.querySelector("b").textContent = cell.textContent;
        if (!series.hidden)
          scores.push(keys[j].textContent + " " + cell.textContent);
      });
      row.setAttribute(
        "aria-label",
        [row.querySelector("strong").textContent, metricName, ...scores].join(
          ", ",
        ),
      );
    });
  }
  choice(".r-groups", (index) => {
    all = index === 1;
    updateChart();
  });
  metric.onchange = dataset.onchange = updateChart;
  updateChart();
  const links = list(".r-index a");
  const chapters = links.map((a) => find(a.hash));
  const nav = find(".r-index");
  const header = document.querySelector("header");
  let queued = false;
  function track() {
    queued = false;
    const edge = header.offsetHeight + nav.offsetHeight + 40;
    const atEnd =
      scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
    const index = atEnd
      ? links.length - 1
      : Math.max(
          0,
          chapters.findLastIndex(
            (el) => el.getBoundingClientRect().top <= edge,
          ),
        );
    const active = links[index];
    if (active.hasAttribute("aria-current")) return;
    links.forEach((link) => link.removeAttribute("aria-current"));
    active.setAttribute("aria-current", "location");
    nav.scrollTo({
      left: active.offsetLeft + (active.offsetWidth - nav.clientWidth) / 2,
      behavior: reduced.matches ? "instant" : "smooth",
    });
  }
  function schedule() {
    if (!queued) {
      queued = true;
      requestAnimationFrame(track);
    }
  }
  addEventListener("scroll", schedule, { passive: true });
  new ResizeObserver(() => {
    nav.style.top = header.offsetHeight + "px";
    schedule();
  }).observe(root);
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        entry.target.classList.add("seen");
        observer.unobserve(entry.target);
      }
  });
  list(".r-picks, .r-bars, .r-energy, .r-lab").forEach((el) =>
    observer.observe(el),
  );
  track();
})();
