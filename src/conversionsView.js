// Conversions chart dimension config and view state (kept in the URL by
// viewState.js). Separate from the component file so React fast refresh
// keeps working there.
import { useUrlView } from "./viewState.js";
import { toDate } from "./chartTheme.js";

// Defined once; every control (stack options, filters, chips, URL) reads it.
export const CV_DIMS = [
  { id: "ep", label: "Section (EP)", long: "entry page section" },
  { id: "cp", label: "Section (CP)", long: "conversion page section" },
  { id: "ch", label: "Channel", long: "channel" },
  { id: "cv", label: "Conversion", long: "conversion type" },
  // Where on the page the button was clicked (nav, hero, plan card...); the
  // id stays "pl" so links shared before the rename still open.
  { id: "pl", label: "Conversion Location", long: "conversion location" },
];
export const DIM_IDS = CV_DIMS.map((d) => d.id);

// Both are clicks that hand off to another site, not completed sign-ups or
// installs, so the default view leaves them out. They stay selectable.
export const CLICK_ONLY = ["Sign-up click", "Self-host click"];

export const emptyFilters = () => Object.fromEntries(DIM_IDS.map((id) => [id, []]));

// cv starts null until the data says which conversion types exist; the
// default is "every type except the click-only ones", resolved against the
// live list so a type added later is included rather than silently dropped.
const SPEC = {
  x: "x", stack: "stack",
  dims: Object.fromEntries(DIM_IDS.map((id) => [id, id])),
  stackIds: DIM_IDS,
  defaults: { x: "week", stack: "ep" },
  defaultFilters: ["cv"],
};

export function useConversionView() {
  return useUrlView(SPEC);
}

// Older data files predate conversions.events. Rebuild rows from the
// per-section daily series so those weeks still chart; where the conversion
// happened was not recorded then, so cp and pl read "Not recorded".
export function eventsFromSeries(cv) {
  if (!cv || !cv.series) return null;
  const NR = "Not recorded";
  const label = (sec) => (sec.site === "docs.growthbook.io" ? "Docs" : sec.label);
  const convLabel = Object.fromEntries((cv.conversions || []).map((c) => [c.key, c.label]));
  const recs = [];
  for (const sec of cv.sections || []) {
    if (sec.key === "growthbook.io|total") continue;   // the sum of the others
    for (const p of ((cv.series[sec.key] || {}).day || [])) {
      for (const [ck, byCh] of Object.entries(p.cells || {})) {
        for (const [ch, n] of Object.entries(byCh)) {
          if (n) recs.push({ day: p.period.slice(0, 10), ep: label(sec), cp: NR, ch,
                             cv: convLabel[ck] || ck, pl: NR, n });
        }
      }
    }
  }
  if (!recs.length) return null;
  recs.sort((a, b) => (a.day < b.day ? -1 : 1));
  // Full fixed lists (plus anything unexpected), not just the values seen:
  // colours are keyed by position, and sections and channels must match the
  // Web Traffic tab.
  const full = (k, canon) => {
    const seen = new Set(recs.map((r) => r[k]));
    return [...canon, ...[...seen].filter((v) => !canon.includes(v))];
  };
  const dims = {
    ep: full("ep", (cv.sections || []).filter((x) => x.key !== "growthbook.io|total").map(label)),
    cp: [NR], ch: full("ch", cv.channels || []),
    cv: full("cv", (cv.conversions || []).map((c) => c.label)), pl: [NR],
  };
  const s = toDate(recs[0].day);
  return {
    start: recs[0].day, end: recs[recs.length - 1].day, dims,
    rows: recs.map((r) => [Math.round((toDate(r.day) - s) / 86400000),
      ...DIM_IDS.map((k) => dims[k].indexOf(r[k])), r.n]),
  };
}
