// Project the same sampled surface for the static illustration and live canvas.
// Precompute the sine and cosine terms so each frame needs only one phase angle.
const rows = Array.from({ length: 45 }, (_, i) => {
  const v = (i - 22) / 22;
  return Array.from({ length: 85 }, (_, j) => {
    const u = (j - 42) / 42;
    const a = 95 * 1.19 * Math.exp(-2.6 * (u * u + v * v)),
      phase = 5.7 * u + 3.8 * v;
    return {
      x: 260 + 190 * u + 55 * v,
      y: 149 + 13 * u + 70 * v,
      s: a * Math.sin(phase),
      c: a * Math.cos(phase),
    };
  });
});
export function field() {
  const lines = rows
    .map(
      (row) =>
        '<polyline points="' +
        row
          .map((p) => p.x.toFixed(1) + "," + (p.y - p.s).toFixed(1))
          .join(" ") +
        '"/>',
    )
    .join("");
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 300" stroke="#204ec7" stroke-width="1.4" fill="none">' +
    lines +
    "</svg>"
  );
}
export function drawField(ctx, angle, color) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle);
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  ctx.clearRect(0, 0, 520, 300);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (const row of rows) {
    for (let j = 0; j < row.length; j++) {
      const p = row[j],
        y = p.y - p.s * cos - p.c * sin;
      if (j === 0) ctx.moveTo(p.x, y);
      else ctx.lineTo(p.x, y);
    }
  }
  ctx.stroke();
}
