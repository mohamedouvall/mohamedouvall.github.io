// The MATLAB plot shows the first 101 DFT bins of a one-second record.
const N = 1000,
  tau = 2 * Math.PI;
const cos = Float64Array.from({ length: N }, (_, i) => Math.cos((tau * i) / N));
const sin = Float64Array.from({ length: N }, (_, i) => Math.sin((tau * i) / N));
export function analyze(shape, frequency, amplitude, degrees) {
  const samples = Float64Array.from({ length: N }, (_, i) => {
    // Integer sample ticks avoid rounding the exact edges of square and ramp waves.
    const cycle =
      ((((frequency * i * 360 + degrees * N) % (360 * N)) + 360 * N) %
        (360 * N)) /
      (360 * N);
    switch (shape) {
      case "Square":
        return cycle < 0.5 ? amplitude : -amplitude;
      case "Triangle":
        return amplitude * (1 - 4 * Math.abs(cycle - 0.5));
      case "Ramp":
        return amplitude * (2 * cycle - 1);
      default: {
        const value = shape.endsWith("Sin")
          ? Math.sin(tau * cycle)
          : Math.cos(tau * cycle);
        return (
          amplitude *
          (shape.startsWith("Full") ? Math.abs(value) : Math.max(value, 0))
        );
      }
    }
  });
  const bins = Array.from({ length: 101 }, (_, k) => {
    let re = 0,
      im = 0;
    for (let i = 0; i < N; i++) {
      const j = (k * i) % N;
      re += samples[i] * cos[j];
      im -= samples[i] * sin[j];
    }
    const mag = (Math.hypot(re, im) * (k ? 2 : 1)) / N;
    return mag < 1e-10
      ? { mag: 0, phase: null }
      : { mag, phase: Math.atan2(im, re) };
  });
  return { samples, bins };
}
