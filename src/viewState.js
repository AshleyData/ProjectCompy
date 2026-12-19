// Chart view state ({x, stack, filters}) kept in the URL, so a filtered view
// can be shared and survives a refresh. Each chart names its own parameters,
// so two tabs never overwrite each other's view.
import { useState, useCallback } from "react";
import { X_OPTS } from "./chartTheme.js";

// spec: {
//   x: "x", stack: "stack"        URL parameter names
//   dims: { ep: "ep", ... }        filter id -> URL parameter name
//   stackIds: [...]                allowed stack values
//   defaults: { x, stack }
//   defaultFilters: [ids]          filters whose default is NOT empty: they
//                                  read null until the chart resolves the
//                                  default against the live value list, and
//                                  are written to the URL even when empty
//                                  (absent means "the default").
// }
function readUrl(spec) {
  const p = new URLSearchParams(window.location.search);
  const xv = p.get(spec.x);
  const sv = p.get(spec.stack);
  const filters = {};
  for (const [id, key] of Object.entries(spec.dims)) {
    if (p.has(key)) filters[id] = p.get(key) ? p.get(key).split(",") : [];
    else filters[id] = (spec.defaultFilters || []).includes(id) ? null : [];
  }
  return {
    x: X_OPTS.some(([v]) => v === xv) ? xv : spec.defaults.x,
    stack: spec.stackIds.includes(sv) ? sv : spec.defaults.stack,
    filters,
  };
}

function writeUrl(spec, view) {
  const p = new URLSearchParams(window.location.search);
  p.set(spec.x, view.x);
  p.set(spec.stack, view.stack);
  for (const [id, key] of Object.entries(spec.dims)) {
    const v = view.filters[id];
    if (v && v.length) p.set(key, v.join(","));
    else if (v && (spec.defaultFilters || []).includes(id)) p.set(key, "");
    else p.delete(key);
  }
  window.history.replaceState(null, "", `${window.location.pathname}?${p}${window.location.hash}`);
}

export function useUrlView(spec) {
  const [view, setRaw] = useState(() => readUrl(spec));
  const setView = useCallback((next) => {
    setRaw((cur) => {
      const v = typeof next === "function" ? next(cur) : next;
      writeUrl(spec, v);
      return v;
    });
  }, [spec]);
  return [view, setView];
}

// The dashboard tab, kept in the URL too, so a shared link opens on the
// right page rather than the default one.
export function readTabParam(validIds, fallback) {
  const t = new URLSearchParams(window.location.search).get("tab");
  return validIds.includes(t) ? t : fallback;
}
export function writeTabParam(tab) {
  const p = new URLSearchParams(window.location.search);
  if (p.get("tab") === tab) return;
  p.set("tab", tab);
  window.history.replaceState(null, "", `${window.location.pathname}?${p}${window.location.hash}`);
}
