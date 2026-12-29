// Same intermediate units and temperature thresholds as MS5611.compensate.
export function compensate([c1, c2, c3, c4, c5, c6], d1, d2) {
  if ([c1, c2, c3, c4, c5, c6].some((c) => !c))
    throw Error("Invalid PROM coefficients");
  const dt = d2 - c5 * 256;
  const first = 2000 + (dt * c6) / 8388608;
  let temp = first,
    off = c2 * 65536 + (c4 * dt) / 128,
    sens = c1 * 32768 + (c3 * dt) / 256;
  if (first < 2000) {
    temp -= (dt * dt) / 2147483648;
    off -= (5 * (first - 2000) ** 2) / 2;
    sens -= (5 * (first - 2000) ** 2) / 4;
    if (first < -1500) {
      off -= 7 * (first + 1500) ** 2;
      sens -= (11 * (first + 1500) ** 2) / 2;
    }
  }
  return {
    pressure: ((d1 * sens) / 2097152 - off) / 32768 / 100,
    initialTemperature: first / 100,
    temperature: temp / 100,
    mode: first < -1500 ? "ice" : first < 2000 ? "cold" : "warm",
  };
}
