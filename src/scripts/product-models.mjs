// Rates are entered in percentage points. One million ticks represents 100%.
const UNIT = 1000000n;
export function parseField(raw, rate) {
  const text = raw.trim().replace(",", ".");
  if (!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(text)) return null;
  const [whole, frac = ""] = text.split(".");
  const places = rate ? 4 : 2;
  if (frac.length > places || whole.replace(/^0+/, "").length > (rate ? 3 : 12))
    return null;
  const value = BigInt(whole + frac.padEnd(places, "0"));
  return rate && value > UNIT ? null : value;
}
// Monetary inputs are cents. Keep both percentage factors until display.
function display(n, d = UNIT * UNIT, ceil = false) {
  const a = n < 0n ? -n : n;
  const cents = ceil ? (a + d - 1n) / d : (2n * a + d) / (2n * d);
  return (
    (n < 0n ? "-" : "") +
    cents / 100n +
    "." +
    String(cents % 100n).padStart(2, "0")
  );
}
export function estimate(q) {
  const factor = UNIT - q.discount_rate;
  const fee = q.commission_rate + q.payment_processing_rate;
  const divisor = factor * (UNIT - fee);
  const revenue = q.selling_price * factor * UNIT;
  const fixed = [
    q.product_cost,
    q.fixed_transaction_fee,
    q.shipping_cost + q.packaging_cost,
    q.advertising_cost + q.return_cost + q.other_costs,
  ];
  const groups = fixed.map((c) => c * UNIT * UNIT);
  groups[1] += q.selling_price * factor * fee;
  const expenses = groups.reduce((a, b) => a + b);
  const profit = revenue - expenses;
  const available = profit > 0n ? profit : 0n;
  const total = expenses + available;
  const parts = [...groups, available];
  return {
    profit: display(profit),
    revenue: display(revenue),
    expenses: display(expenses),
    margin: revenue ? display(profit * 10000n, revenue) : null,
    break_even:
      divisor > 0n
        ? display(fixed.reduce((a, b) => a + b) * UNIT * UNIT, divisor, true)
        : null,
    outcome: profit < 0n ? "loss" : profit === 0n ? "even" : "result",
    amounts: parts.map((n) => display(n)),
    widths: parts.map((n) => (total ? (Number(n) / Number(total)) * 100 : 0)),
  };
}

// A guided path through LAB-CHAIN, including pre-shipment cancellation.
export const actions = {
  start: ["imported"],
  imported: ["reserved", "cancelled"],
  reserved: ["preparing", "cancelled"],
  preparing: ["ready", "cancelled"],
  ready: ["shipped", "cancelled"],
  shipped: ["requested"],
  requested: ["received"],
  received: ["inspected"],
  inspected: ["restocked", "unsellable"],
  restocked: ["closed"],
  unsellable: ["closed"],
  cancelled: [],
  closed: [],
};
export function startOrder(initial) {
  return { state: "start", onHand: initial, reserved: 0, available: initial };
}
export function moveOrder(current, next, quantity, returnQty) {
  if (!actions[current.state].includes(next)) return current;
  let { onHand, reserved } = current;
  if (next === "reserved") {
    if (quantity > current.available || quantity <= 0) return current;
    reserved += quantity;
  }
  if (next === "cancelled") reserved = 0;
  if (next === "shipped") {
    onHand -= quantity;
    reserved -= quantity;
  }
  if (next === "restocked") {
    if (returnQty <= 0 || returnQty > quantity) return current;
    onHand += returnQty;
  }
  return { state: next, onHand, reserved, available: onHand - reserved };
}
