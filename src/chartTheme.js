// Shared look and helpers for the Conversions and Web Traffic charts
// (GrowthBook design tokens). Plain values only, so the component files that
// import them keep React fast refresh.

export const T = {
  text: "#0c1225", muted: "#5f6477", violet: "#7c45ea", violetText: "#5b2fc4",
  tint: "#f8f4ff", chip: "#f1ebfd", chipText: "#3d2182", pageBg: "#faf8ff",
  border: "#e0e2eb", input: "#cacaca",
};
export const FONT = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";

// Lightness varies as well as hue, so neighbouring segments stay distinct.
export const PALETTE = ["#7c45ea", "#1d63ea", "#f5a300", "#12a594", "#e5484d", "#f76b15",
  "#d6409f", "#30a46c", "#05a2c2", "#a889f2", "#8b8d98", "#4a2aa8", "#b87400", "#2a7a6f"];

// A value's colour is its position in its dimension's FULL, fixed value list
// (sections and channels in config order), never in the filtered or present
// subset. That keeps a colour put when filters change, and makes Direct or
// Home page the same colour on every tab.
export const colorAt = (list, v) => PALETTE[Math.max(0, list.indexOf(v)) % PALETTE.length];

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const X_OPTS = [["day", "Day"], ["week", "Week"], ["month", "Month"]];
export const UNIT = { day: "days", week: "weeks", month: "months" };

export const toDate = (iso) => new Date(`${iso}T00:00:00Z`);
const two = (n) => String(n).padStart(2, "0");
export const md = (d) => `${two(d.getUTCMonth() + 1)}/${two(d.getUTCDate())}`;
// Period label from a period-start ISO date: MM/DD for days and weeks, Sep for months.
export const periodLabel = (isoDate, x) => {
  const d = toDate(isoDate.slice(0, 10));
  return x === "month" ? MONTHS[d.getUTCMonth()] : md(d);
};

// Y-axis ceiling: largest bucket plus ~8%, rounded up to a clean step, at
// most five steps.
export function niceMax(maxT) {
  const want = maxT * 1.08;
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000,
    10000, 20000, 25000, 50000, 100000];
  let step = steps[steps.length - 1];
  for (const s of steps) { if (Math.ceil(want / s) <= 5) { step = s; break; } }
  const top = Math.max(step, Math.ceil(want / step) * step);
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return { top, ticks };
}

export const fmtK = (v) => (v >= 10000 ? `${Math.round(v / 1000)}k`
  : v >= 1000 ? `${(v / 1000).toFixed(1).replace(/\.0$/, "")}k` : String(v));

export const sectionLabel = {
  fontSize: 12, lineHeight: "16px", fontWeight: 600, letterSpacing: "0.05em",
  textTransform: "uppercase", color: T.muted,
};
export const cardStyle = { background: "#fff", border: `1px solid ${T.border}`, borderRadius: 8 };
export const linkBtn = {
  height: 32, padding: "0 8px", border: 0, background: "transparent", borderRadius: 4,
  fontSize: 13, fontWeight: 500, color: T.violetText, cursor: "pointer", fontFamily: FONT,
};
