// Conversions chart: X-axis / Stack by / five multi-select filters over one
// set of daily conversion rows. Everything the controls show (buckets, stack,
// facet counts, totals) is derived from the rows and the view state; nothing
// derived is stored.
import { useState, useEffect, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, LabelList,
} from "recharts";
import { CV_DIMS, DIM_IDS, X_OPTS, CLICK_ONLY, emptyFilters, toDate } from "./conversionsView.js";

// Lightness varies as well as hue, so neighbouring segments stay distinct.
const PALETTE = ["#7c45ea", "#1d63ea", "#f5a300", "#12a594", "#e5484d", "#f76b15",
  "#d6409f", "#30a46c", "#05a2c2", "#a889f2", "#8b8d98", "#4a2aa8", "#b87400", "#2a7a6f"];

const T = {
  text: "#0c1225", muted: "#5f6477", violet: "#7c45ea", violetText: "#5b2fc4",
  tint: "#f8f4ff", chip: "#f1ebfd", chipText: "#3d2182", pageBg: "#faf8ff",
  border: "#e0e2eb", input: "#cacaca",
};
const FONT = "Inter, system-ui, -apple-system, 'Segoe UI', sans-serif";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];


// ------------------------------------------------------------------ data

const iso = (d) => d.toISOString().slice(0, 10);
const two = (n) => String(n).padStart(2, "0");
const md = (d) => `${two(d.getUTCMonth() + 1)}/${two(d.getUTCDate())}`;

function bucketOf(d, x) {
  if (x === "day") return { key: iso(d), label: md(d) };
  if (x === "week") {
    const mon = new Date(d.getTime() - ((d.getUTCDay() + 6) % 7) * 86400000);
    return { key: iso(mon), label: md(mon) };
  }
  return { key: iso(d).slice(0, 7), label: MONTHS[d.getUTCMonth()] };
}

const matches = (r, filters, skip) => DIM_IDS.every((id) =>
  id === skip || !filters[id] || !filters[id].length || filters[id].includes(r[id]));

function niceMax(maxT) {
  const want = maxT * 1.08;
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 2500, 5000];
  let step = steps[steps.length - 1];
  for (const s of steps) { if (Math.ceil(want / s) <= 5) { step = s; break; } }
  const top = Math.max(step, Math.ceil(want / step) * step);
  const ticks = [];
  for (let v = 0; v <= top; v += step) ticks.push(v);
  return { top, ticks };
}

// ------------------------------------------------------------------ pieces

const sectionLabel = {
  fontSize: 12, lineHeight: "16px", fontWeight: 600, letterSpacing: "0.05em",
  textTransform: "uppercase", color: T.muted,
};
const cardStyle = {
  background: "#fff", border: `1px solid ${T.border}`, borderRadius: 8,
};
const linkBtn = {
  height: 32, padding: "0 8px", border: 0, background: "transparent", borderRadius: 4,
  fontSize: 13, fontWeight: 500, color: T.violetText, cursor: "pointer", fontFamily: FONT,
};

function FilterDropdown({ dim, options, selected, open, onToggle, onChange, onClose, alignRight }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (ref.current && !ref.current.contains(e.target)) onClose(); };
    const onKey = (e) => { if (e.key === "Escape") onClose(); };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, onClose]);

  const n = selected.length;
  const summary = n === 0 ? "All" : n === 1 ? selected[0] : `${n} selected`;
  const toggle = (v) => onChange(selected.includes(v)
    ? selected.filter((x) => x !== v) : [...selected, v]);

  return (
    <div ref={ref} style={{ position: "relative", flex: "1 1 190px", minWidth: 0, zIndex: open ? 20 : 1 }}>
      <button type="button" className="cvc-focus" aria-haspopup="listbox" aria-expanded={open}
              onClick={onToggle}
              style={{
                width: "100%", height: 56, boxSizing: "border-box", display: "flex",
                alignItems: "center", justifyContent: "space-between", gap: 8, padding: "0 12px",
                borderRadius: 6, cursor: "pointer", fontFamily: FONT,
                background: n ? T.tint : "#fff",
                border: `1px solid ${open || n ? T.violet : T.input}`,
              }}>
        <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-start",
                       gap: 1, minWidth: 0, textAlign: "left" }}>
          <span style={{ fontSize: 12, lineHeight: "16px", color: T.muted }}>{dim.label}</span>
          <span style={{ fontSize: 14, lineHeight: "20px", fontWeight: 500, color: T.text,
                         maxWidth: "100%", overflow: "hidden", textOverflow: "ellipsis",
                         whiteSpace: "nowrap" }}>{summary}</span>
        </span>
        <svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="#60646C" strokeWidth="2"
             strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ flex: "none" }}>
          <path d="M3 6l5 5 5-5" />
        </svg>
      </button>
      {open && (
        <div role="listbox" aria-multiselectable="true" aria-label={`${dim.label} filter`}
             style={{
               position: "absolute", top: "calc(100% + 6px)", width: 300,
               // The last trigger opens leftward so its panel stays inside the card.
               ...(alignRight ? { right: 0 } : { left: 0 }),
               maxWidth: "calc(100vw - 48px)", background: "#fff", border: `1px solid ${T.border}`,
               borderRadius: 8, boxShadow: "0 12px 24px rgba(12,18,37,.14)", zIndex: 20,
               overflow: "hidden",
             }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                        gap: 8, padding: "10px 14px", borderBottom: `1px solid ${T.border}`,
                        background: T.pageBg }}>
            <span style={{ fontSize: 12, lineHeight: "16px", color: T.muted }}>
              {n ? `${n} selected` : "None selected = all"}
            </span>
            <button type="button" className="cvc-focus" onClick={() => onChange([])}
                    style={{ ...linkBtn, height: 28, padding: "0 6px" }}>Clear</button>
          </div>
          {/* ~7 rows of 40px, then it scrolls */}
          <div style={{ maxHeight: 288, overflowY: "auto", padding: "6px 0" }}>
            {options.map(({ value, count }) => {
              const checked = selected.includes(value);
              return (
                <label key={value}
                       style={{ display: "flex", alignItems: "center", gap: 10, minHeight: 40,
                                padding: "0 14px", cursor: "pointer", fontSize: 14, color: T.text,
                                background: checked ? T.tint : "transparent" }}>
                  <input type="checkbox" className="cvc-focus" checked={checked}
                         onChange={() => toggle(value)}
                         style={{ width: 16, height: 16, margin: 0, accentColor: T.violet, flex: "none" }} />
                  <span style={{ flex: 1, minWidth: 0, overflow: "hidden", textOverflow: "ellipsis",
                                 whiteSpace: "nowrap" }} title={value}>{value}</span>
                  <span style={{ fontSize: 12, color: T.muted, fontVariantNumeric: "tabular-nums" }}>
                    {count.toLocaleString()}
                  </span>
                </label>);
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function ChartTooltip({ active, payload, label, partialKey }) {
  if (!active || !payload || !payload.length) return null;
  const row = payload[0].payload;
  const segs = payload.filter((p) => (p.value || 0) > 0)
    .sort((a, b) => (b.value || 0) - (a.value || 0));
  return (
    <div style={{ background: "#fff", border: `1px solid ${T.border}`, borderRadius: 8,
                  padding: "8px 10px", fontSize: 12, color: T.text, minWidth: 170,
                  maxHeight: 280, overflowY: "auto", fontFamily: FONT,
                  boxShadow: "0 12px 24px rgba(12,18,37,.14)" }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>
        {label}{row._key === partialKey ? " (in progress)" : ""}: {row._total.toLocaleString()}
      </div>
      {segs.map((p) => (
        <div key={p.name} style={{ display: "flex", justifyContent: "space-between", gap: 14,
                                   lineHeight: "18px" }}>
          <span style={{ whiteSpace: "nowrap" }}>
            <span style={{ display: "inline-block", width: 8, height: 8, borderRadius: 2,
                           background: p.color, marginRight: 6 }} />
            {p.name}
          </span>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>{(p.value || 0).toLocaleString()}</span>
        </div>))}
    </div>
  );
}

// ------------------------------------------------------------------ main

// `events` is conversions.events: {start, end, dims, rows: [[day, ep, cp, ch, cv, pl, n]]}.
export default function ConversionsChart({ events, view, setView }) {
  const [openDim, setOpenDim] = useState(null);
  const dims = events.dims;

  // Resolve the cv default once the list of types is known.
  useEffect(() => {
    if (view.filters.cv === null) {
      setViewDefaultCv(setView, dims.cv);
    }
  }, [view.filters.cv, dims.cv, setView]);

  const filters = { ...view.filters, cv: view.filters.cv ?? dims.cv.filter((v) => !CLICK_ONLY.includes(v)) };
  const start = toDate(events.start);
  const rows = events.rows.map(([day, ep, cp, ch, cv, pl, n]) => ({
    day, n, ep: dims.ep[ep], cp: dims.cp[cp], ch: dims.ch[ch], cv: dims.cv[cv], pl: dims.pl[pl],
  }));
  const setFilter = (id, vals) => setView((v) => ({ ...v, filters: { ...v.filters, [id]: vals } }));
  const clearAll = () => { setOpenDim(null); setView((v) => ({ ...v, filters: emptyFilters() })); };
  const stackDim = CV_DIMS.find((d) => d.id === view.stack);

  // Facet counts: every other active filter applies, this dimension's own does not.
  const options = Object.fromEntries(CV_DIMS.map((d) => {
    const counts = {};
    for (const r of rows) if (matches(r, filters, d.id)) counts[r[d.id]] = (counts[r[d.id]] || 0) + r.n;
    const values = [...dims[d.id], ...filters[d.id].filter((v) => !dims[d.id].includes(v))];
    return [d.id, values.map((value) => ({ value, count: counts[value] || 0 }))];
  }));

  // Buckets over the whole range, empty ones included, so gaps read as zero.
  const buckets = [];
  const byKey = {};
  const end = toDate(events.end);
  for (let d = new Date(start); d <= end; d = new Date(d.getTime() + 86400000)) {
    const b = bucketOf(d, view.x);
    if (!byKey[b.key]) { byKey[b.key] = { _key: b.key, label: b.label, _total: 0, counts: {} }; buckets.push(byKey[b.key]); }
  }
  const filtered = rows.filter((r) => matches(r, filters, null));
  const totals = {};
  for (const r of filtered) {
    const b = byKey[bucketOf(new Date(start.getTime() + r.day * 86400000), view.x).key];
    const v = r[view.stack];
    b.counts[v] = (b.counts[v] || 0) + r.n;
    b._total += r.n;
    totals[v] = (totals[v] || 0) + r.n;
  }
  const last = buckets[buckets.length - 1];
  const complete = buckets.slice(0, -1);
  const headline = complete.reduce((n, b) => n + b._total, 0);

  // Largest total first = bottom of the stack (Recharts stacks in render order).
  const order = dims[view.stack].filter((v) => totals[v])
    .sort((a, b) => totals[b] - totals[a]);
  const colorOf = (v) => PALETTE[Math.max(0, dims[view.stack].indexOf(v)) % PALETTE.length];
  const data = buckets.map((b) => {
    const row = { _key: b._key, label: b.label, _total: b._total };
    for (const v of order) row[v] = b.counts[v] || 0;
    // The total sits on whichever segment is topmost in this bar.
    row._top = [...order].reverse().find((v) => row[v] > 0) || null;
    return row;
  });
  const { top, ticks } = niceMax(Math.max(0, ...buckets.map((b) => b._total)));
  const unit = { day: "days", week: "weeks", month: "months" }[view.x];
  const partialLabel = view.x === "week" ? `Week of ${last.label}` : last.label;
  const showTotals = view.x !== "day";
  const hasChips = DIM_IDS.some((id) => filters[id].length);

  const totalLabel = (v) => (props) => {
    const { x, y, width, index } = props;
    // Recharts can hand back an index from the previous data while it swaps
    // in a new file with fewer buckets.
    const row = data[index];
    if (!showTotals || !row || row._top !== v) return null;
    return (
      <text x={x + width / 2} y={y - 6} textAnchor="middle" fontSize={12} fontWeight={500}
            fill="#3b3f52" style={{ fontVariantNumeric: "tabular-nums" }}>
        {row._total.toLocaleString()}
      </text>);
  };

  return (
    <div style={{ fontFamily: FONT, fontSize: 14, color: T.text, display: "flex",
                  flexDirection: "column", gap: 16, background: T.pageBg, padding: 16,
                  borderRadius: 8, textAlign: "left" }}>
      <style>{`.cvc-focus:focus-visible{outline:2px solid ${T.violet};outline-offset:1px}
.cvc-select{-webkit-appearance:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%2360646C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' d='M3 6l5 5 5-5'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:10px 10px}`}</style>

      {/* Controls */}
      <section aria-label="Chart controls"
               style={{ ...cardStyle, padding: "20px 24px", display: "flex", flexDirection: "column",
                        gap: 20, position: "relative", zIndex: 15 }}>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "20px 32px", alignItems: "flex-end" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={sectionLabel}>X-axis</span>
            <div role="group" aria-label="X-axis granularity"
                 style={{ display: "flex", gap: 2, padding: 3, border: `1px solid ${T.border}`,
                          borderRadius: 6, background: T.pageBg, height: 44, boxSizing: "border-box" }}>
              {X_OPTS.map(([v, lbl]) => {
                const on = view.x === v;
                return (
                  <button key={v} type="button" className="cvc-focus" aria-pressed={on}
                          onClick={() => setView((s) => ({ ...s, x: v }))}
                          style={{ height: 36, minWidth: 72, padding: "0 16px", border: 0,
                                   borderRadius: 4, cursor: "pointer", fontFamily: FONT,
                                   fontSize: 14, fontWeight: on ? 600 : 500,
                                   background: on ? T.text : "transparent",
                                   color: on ? "#fff" : "#3b3f52" }}>
                    {lbl}
                  </button>);
              })}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            <span style={sectionLabel}>Y-axis</span>
            <div aria-label="Y-axis: Conversions (count), fixed"
                 style={{ height: 44, boxSizing: "border-box", display: "flex", alignItems: "center",
                          gap: 8, padding: "0 14px", border: `1px solid ${T.border}`, borderRadius: 6,
                          background: "#f4f4f8", fontSize: 14, fontWeight: 500, color: "#3b3f52" }}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke={T.muted}
                   strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <rect x="3" y="7" width="10" height="7" rx="1.5" />
                <path d="M5 7V5a3 3 0 0 1 6 0v2" />
              </svg>
              Conversions (count)
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: "0 1 260px", minWidth: 200 }}>
            <label htmlFor="cvc-stack-by" style={sectionLabel}>Stack by</label>
            <select id="cvc-stack-by" className="cvc-focus cvc-select" value={view.stack}
                    onChange={(e) => setView((s) => ({ ...s, stack: e.target.value }))}
                    style={{ height: 44, boxSizing: "border-box", padding: "0 32px 0 12px",
                             border: `1px solid ${T.input}`, borderRadius: 6, backgroundColor: "#fff",
                             fontFamily: FONT, fontSize: 14, fontWeight: 500, color: T.text,
                             cursor: "pointer" }}>
              {CV_DIMS.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
            </select>
          </div>
        </div>

        <div style={{ height: 1, background: T.border }} />

        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                        gap: 12, minHeight: 32 }}>
            <span style={sectionLabel}>Filters</span>
            {hasChips && (
              <button type="button" className="cvc-focus" onClick={clearAll} style={linkBtn}>
                Clear all filters
              </button>)}
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
            {CV_DIMS.map((d, i) => (
              <FilterDropdown key={d.id} dim={d} alignRight={i === CV_DIMS.length - 1} options={options[d.id]} selected={filters[d.id]}
                              open={openDim === d.id}
                              onToggle={() => setOpenDim(openDim === d.id ? null : d.id)}
                              onClose={() => setOpenDim(null)}
                              onChange={(vals) => setFilter(d.id, vals)} />))}
          </div>
          {hasChips && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 2 }}>
              {CV_DIMS.filter((d) => filters[d.id].length).map((d) => {
                const s = filters[d.id];
                return (
                  <span key={d.id}
                        style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 28,
                                 boxSizing: "border-box", padding: "0 4px 0 10px", borderRadius: 9999,
                                 background: T.chip, fontSize: 13, color: T.chipText }}>
                    <span style={{ fontWeight: 600 }}>{d.label}:</span>
                    {s.length === 1 ? s[0] : `${s.length} selected`}
                    <button type="button" className="cvc-focus" aria-label={`Remove ${d.label} filter`}
                            onClick={() => setFilter(d.id, [])}
                            style={{ width: 20, height: 20, padding: 0, border: 0, borderRadius: 9999,
                                     background: "transparent", display: "inline-flex",
                                     alignItems: "center", justifyContent: "center", cursor: "pointer" }}>
                      <svg width="10" height="10" viewBox="0 0 16 16" fill="none" stroke={T.chipText}
                           strokeWidth="2.2" strokeLinecap="round" aria-hidden="true">
                        <path d="M3 3l10 10M13 3L3 13" />
                      </svg>
                    </button>
                  </span>);
              })}
            </div>)}
        </div>
      </section>

      {/* Chart */}
      <section aria-label="Conversions chart"
               style={{ ...cardStyle, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 12px" }}>
          <span style={{ fontSize: 36, lineHeight: "40px", fontWeight: 600, letterSpacing: "-0.02em",
                         fontVariantNumeric: "tabular-nums" }}>{headline.toLocaleString()}</span>
          <span style={{ fontSize: 14, lineHeight: "20px", color: T.muted }}>
            conversions across the {complete.length} complete {unit}, stacked by {stackDim.long}.
            Conversion types are added together, so one visitor doing two counts twice.
          </span>
        </div>
        {last && (
          <p style={{ margin: "-6px 0 0", fontSize: 13, lineHeight: "18px", color: T.muted }}>
            {partialLabel} in progress: <strong style={{ color: T.text, fontWeight: 600 }}>
              {last._total.toLocaleString()}</strong> so far. Shown faded and left out of the total.
          </p>)}

        {!filtered.length ? (
          <div style={{ height: 260, display: "flex", flexDirection: "column", alignItems: "center",
                        justifyContent: "center", gap: 12, border: `1px dashed ${T.input}`,
                        borderRadius: 8, background: T.pageBg, textAlign: "center", padding: 24 }}>
            <span style={{ fontSize: 15, fontWeight: 500 }}>No conversions match these filters</span>
            <button type="button" className="cvc-focus" onClick={clearAll}
                    style={{ height: 40, padding: "0 16px", border: 0, borderRadius: 6,
                             background: T.violet, color: "#fff", fontSize: 14, fontWeight: 500,
                             cursor: "pointer", fontFamily: FONT }}>Clear all filters</button>
          </div>
        ) : (<>
          <div>
            <span style={{ fontSize: 12, lineHeight: "16px", color: T.muted }}>Conversions</span>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={data} margin={{ top: 22, right: 8, bottom: 4, left: 0 }}
                        barCategoryGap={view.x === "day" ? 2 : view.x === "week" ? "18%" : "30%"}>
                <CartesianGrid stroke={T.border} strokeDasharray="4 4" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 12, fill: T.muted }} tickLine={false}
                       axisLine={{ stroke: T.input }} interval={view.x === "day" ? 6 : 0} />
                <YAxis domain={[0, top]} ticks={ticks} allowDecimals={false} width={40}
                       tick={{ fontSize: 12, fill: T.muted }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip partialKey={last._key} />}
                         cursor={{ fill: "rgba(12,18,37,0.04)" }} />
                {order.map((v) => (
                  <Bar key={v} dataKey={v} stackId="cv" fill={colorOf(v)} isAnimationActive={false}
                       shape={(p) => (
                         <rect x={p.x} y={p.y} width={p.width} height={Math.max(0, p.height)}
                               fill={p.fill} stroke="#fff" strokeWidth={p.height > 2 ? 1 : 0}
                               opacity={p.payload && p.payload._key === last._key ? 0.45 : 1} />)}>
                    <LabelList dataKey={v} content={totalLabel(v)} />
                  </Bar>))}
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 16, display: "flex",
                        flexDirection: "column", gap: 10 }}>
            <span style={sectionLabel}>{stackDim.label}</span>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 20px" }}>
              {order.map((v) => (
                <span key={v} style={{ display: "inline-flex", alignItems: "center", gap: 8,
                                       fontSize: 13, lineHeight: "18px" }}>
                  <span style={{ width: 10, height: 10, borderRadius: 2, flex: "none",
                                 background: colorOf(v) }} />
                  {v}
                  <span style={{ color: T.muted, fontVariantNumeric: "tabular-nums" }}>
                    {totals[v].toLocaleString()}
                  </span>
                </span>))}
            </div>
          </div>
        </>)}
      </section>
    </div>
  );
}

function setViewDefaultCv(setView, cvValues) {
  setView((v) => (v.filters.cv !== null ? v : {
    ...v, filters: { ...v.filters, cv: cvValues.filter((x) => !CLICK_ONLY.includes(x)) },
  }));
}

