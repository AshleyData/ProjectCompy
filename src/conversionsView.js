// Conversions chart view state, kept in the URL, plus the dimension config
// every control reads. Separate from the component file so React fast
// refresh keeps working there.
import { useState, useCallback } from "react";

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
export const X_OPTS = [["day", "Day"], ["week", "Week"], ["month", "Month"]];

// Both are clicks that hand off to another site, not completed sign-ups or
// installs, so the default view leaves them out. They stay selectable.
export const CLICK_ONLY = ["Sign-up click", "Self-host click"];

export const emptyFilters = () => Object.fromEntries(DIM_IDS.map((id) => [id, []]));
export const toDate = (iso) => new Date(`${iso}T00:00:00Z`);

// ---------------------------------------------------------------- state + URL

// cv === null only until the data says which conversion types exist; the
// default is "every type except the click-only ones", resolved against the
// live list so a type added later is included rather than silently dropped.
function readUrl() {
  const p = new URLSearchParams(window.location.search);
  const x = X_OPTS.some(([v]) => v === p.get("x")) ? p.get("x") : "week";
  const stack = DIM_IDS.includes(p.get("stack")) ? p.get("stack") : "ep";
  const filters = emptyFilters();
  for (const id of DIM_IDS) {
    if (!p.has(id)) continue;
    filters[id] = p.get(id) ? p.get(id).split(",") : [];
  }
  if (!p.has("cv")) filters.cv = null;
  return { x, stack, filters };
}

function writeUrl(view) {
  const p = new URLSearchParams(window.location.search);
  p.set("x", view.x);
  p.set("stack", view.stack);
  for (const id of DIM_IDS) {
    const v = view.filters[id];
    // cv is written even when empty: absent means "the default", and the
    // default for cv is not empty.
    if (v && v.length) p.set(id, v.join(","));
    else if (id === "cv") p.set(id, "");
    else p.delete(id);
  }
  window.history.replaceState(null, "", `${window.location.pathname}?${p}${window.location.hash}`);
}

export function useConversionView() {
  const [view, setViewRaw] = useState(readUrl);
  const setView = useCallback((next) => {
    setViewRaw((cur) => {
      const v = typeof next === "function" ? next(cur) : next;
      writeUrl(v);
      return v;
    });
  }, []);
  return [view, setView];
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
  const uniq = (k, canon) => {
    const seen = new Set(recs.map((r) => r[k]));
    return [...canon.filter((v) => seen.has(v)), ...[...seen].filter((v) => !canon.includes(v))];
  };
  const dims = {
    ep: uniq("ep", (cv.sections || []).map(label)),
    cp: [NR], ch: uniq("ch", cv.channels || []),
    cv: uniq("cv", (cv.conversions || []).map((c) => c.label)), pl: [NR],
  };
  const s = toDate(recs[0].day);
  return {
    start: recs[0].day, end: recs[recs.length - 1].day, dims,
    rows: recs.map((r) => [Math.round((toDate(r.day) - s) / 86400000),
      ...DIM_IDS.map((k) => dims[k].indexOf(r[k])), r.n]),
  };
}
