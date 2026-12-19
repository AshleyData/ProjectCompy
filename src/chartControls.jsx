// Controls and chart pieces shared by the Conversions and Web Traffic tabs,
// so the two look and behave the same. Each chart owns its data and state;
// these only draw.
import { useEffect, useRef } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  ResponsiveContainer, LabelList,
} from "recharts";
import { T, FONT, X_OPTS, sectionLabel, cardStyle, linkBtn, niceMax, fmtK } from "./chartTheme.js";

// Focus ring and the native-select chevron need selectors, so they live in
// one style tag rather than inline styles.
export function ControlStyles() {
  return (
    <style>{`.cvc-focus:focus-visible{outline:2px solid ${T.violet};outline-offset:1px}
.cvc-select{-webkit-appearance:none;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='10' viewBox='0 0 16 16'%3E%3Cpath fill='none' stroke='%2360646C' stroke-width='2' stroke-linecap='round' stroke-linejoin='round' d='M3 6l5 5 5-5'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;background-size:10px 10px}`}</style>
  );
}

// Page-coloured wrapper holding the controls card and the chart card.
export function ChartShell({ children }) {
  return (
    <div style={{ fontFamily: FONT, fontSize: 14, color: T.text, display: "flex",
                  flexDirection: "column", gap: 16, background: T.pageBg, padding: 16,
                  borderRadius: 8, textAlign: "left" }}>
      <ControlStyles />
      {children}
    </div>
  );
}

export function ControlsCard({ children }) {
  return (
    <section aria-label="Chart controls"
             style={{ ...cardStyle, padding: "20px 24px", display: "flex", flexDirection: "column",
                      gap: 20, position: "relative", zIndex: 15 }}>
      {children}
    </section>
  );
}

export function ControlRow({ children }) {
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "20px 32px", alignItems: "flex-end" }}>
      {children}
    </div>
  );
}

export const Divider = () => <div style={{ height: 1, background: T.border }} />;

export function XAxisControl({ value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={sectionLabel}>X-axis</span>
      <div role="group" aria-label="X-axis granularity"
           style={{ display: "flex", gap: 2, padding: 3, border: `1px solid ${T.border}`,
                    borderRadius: 6, background: T.pageBg, height: 44, boxSizing: "border-box" }}>
        {X_OPTS.map(([v, lbl]) => {
          const on = value === v;
          return (
            <button key={v} type="button" className="cvc-focus" aria-pressed={on}
                    onClick={() => onChange(v)}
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
  );
}

export function YAxisPill({ label }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <span style={sectionLabel}>Y-axis</span>
      <div aria-label={`Y-axis: ${label}, fixed`}
           style={{ height: 44, boxSizing: "border-box", display: "flex", alignItems: "center",
                    gap: 8, padding: "0 14px", border: `1px solid ${T.border}`, borderRadius: 6,
                    background: "#f4f4f8", fontSize: 14, fontWeight: 500, color: "#3b3f52" }}>
        <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke={T.muted}
             strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="7" width="10" height="7" rx="1.5" />
          <path d="M5 7V5a3 3 0 0 1 6 0v2" />
        </svg>
        {label}
      </div>
    </div>
  );
}

export function StackBySelect({ id, dims, value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: "0 1 260px", minWidth: 200 }}>
      <label htmlFor={id} style={sectionLabel}>Stack by</label>
      <select id={id} className="cvc-focus cvc-select" value={value}
              onChange={(e) => onChange(e.target.value)}
              style={{ height: 44, boxSizing: "border-box", padding: "0 32px 0 12px",
                       border: `1px solid ${T.input}`, borderRadius: 6, backgroundColor: "#fff",
                       fontFamily: FONT, fontSize: 14, fontWeight: 500, color: T.text,
                       cursor: "pointer" }}>
        {dims.map((d) => <option key={d.id} value={d.id}>{d.label}</option>)}
      </select>
    </div>
  );
}

function FilterDropdown({ dim, options, selected, open, onToggle, onChange, onClose, alignRight, countNote }) {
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
          {countNote && (
            <div style={{ padding: "8px 14px 0", fontSize: 12, lineHeight: "16px", color: T.muted }}>
              {countNote}
            </div>)}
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

// The Filters row: one dropdown per dimension, chips for active ones, and
// Clear all. openDim / setOpenDim keep a single panel open at a time.
export function FiltersBlock({ dims, options, filters, openDim, setOpenDim, onChange, onClearAll, countNote }) {
  const active = dims.filter((d) => filters[d.id].length);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between",
                    gap: 12, minHeight: 32 }}>
        <span style={sectionLabel}>Filters</span>
        {active.length > 0 && (
          <button type="button" className="cvc-focus" onClick={onClearAll} style={linkBtn}>
            Clear all filters
          </button>)}
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {dims.map((d, i) => (
          <FilterDropdown key={d.id} dim={d} alignRight={i === dims.length - 1 && dims.length > 2}
                          options={options[d.id]} selected={filters[d.id]}
                          open={openDim === d.id} countNote={countNote}
                          onToggle={() => setOpenDim(openDim === d.id ? null : d.id)}
                          onClose={() => setOpenDim(null)}
                          onChange={(vals) => onChange(d.id, vals)} />))}
      </div>
      {active.length > 0 && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, paddingTop: 2 }}>
          {active.map((d) => {
            const s = filters[d.id];
            return (
              <span key={d.id}
                    style={{ display: "inline-flex", alignItems: "center", gap: 4, height: 28,
                             boxSizing: "border-box", padding: "0 4px 0 10px", borderRadius: 9999,
                             background: T.chip, fontSize: 13, color: T.chipText }}>
                <span style={{ fontWeight: 600 }}>{d.label}:</span>
                {s.length === 1 ? s[0] : `${s.length} selected`}
                <button type="button" className="cvc-focus" aria-label={`Remove ${d.label} filter`}
                        onClick={() => onChange(d.id, [])}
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
  );
}

export function ChartCard({ label, children }) {
  return (
    <section aria-label={label}
             style={{ ...cardStyle, padding: 24, display: "flex", flexDirection: "column", gap: 16 }}>
      {children}
    </section>
  );
}

// Big number with its sentence beside it, and an optional line under it.
export function Headline({ value, text, note }) {
  return (<>
    <div style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", gap: "4px 12px" }}>
      <span style={{ fontSize: 36, lineHeight: "40px", fontWeight: 600, letterSpacing: "-0.02em",
                     fontVariantNumeric: "tabular-nums" }}>{value}</span>
      <span style={{ fontSize: 14, lineHeight: "20px", color: T.muted }}>{text}</span>
    </div>
    {note && (
      <p style={{ margin: "-6px 0 0", fontSize: 13, lineHeight: "18px", color: T.muted }}>{note}</p>)}
  </>);
}

export function EmptyState({ message, onClearAll }) {
  return (
    <div style={{ height: 260, display: "flex", flexDirection: "column", alignItems: "center",
                  justifyContent: "center", gap: 12, border: `1px dashed ${T.input}`,
                  borderRadius: 8, background: T.pageBg, textAlign: "center", padding: 24 }}>
      <span style={{ fontSize: 15, fontWeight: 500 }}>{message}</span>
      <button type="button" className="cvc-focus" onClick={onClearAll}
              style={{ height: 40, padding: "0 16px", border: 0, borderRadius: 6,
                       background: T.violet, color: "#fff", fontSize: 14, fontWeight: 500,
                       cursor: "pointer", fontFamily: FONT }}>Clear all filters</button>
    </div>
  );
}

function ChartTooltip({ active, payload, label, unit }) {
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
        {label}{row._partial ? " (in progress)" : ""}: {row._total.toLocaleString()} {unit}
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

// Stacked bars. `data` rows: {label, _total, _partial, [series]: n}.
// `order` is the series list, largest first = bottom of the stack.
// `yTop`, when given, raises the axis ceiling (never lowers it below the data).
export function StackedBars({ data, order, colorOf, x, yLabel, unit, yTop }) {
  const { top, ticks } = niceMax(Math.max(yTop || 0, ...data.map((r) => r._total)));
  const showTotals = x !== "day";
  // The total sits on whichever segment is topmost in each bar.
  const topOf = data.map((r) => [...order].reverse().find((v) => r[v] > 0) || null);
  const totalLabel = (v) => (props) => {
    const { x: lx, y, width, index } = props;
    // Recharts can hand back an index from the previous data while it swaps
    // in new data with fewer buckets.
    const row = data[index];
    if (!showTotals || !row || topOf[index] !== v) return null;
    return (
      <text x={lx + width / 2} y={y - 6} textAnchor="middle" fontSize={12} fontWeight={500}
            fill="#3b3f52" style={{ fontVariantNumeric: "tabular-nums" }}>
        {fmtK(row._total)}
      </text>);
  };
  return (
    <div>
      <span style={{ fontSize: 12, lineHeight: "16px", color: T.muted }}>{yLabel}</span>
      <ResponsiveContainer width="100%" height={320}>
        <BarChart data={data} margin={{ top: 22, right: 8, bottom: 4, left: 0 }}
                  barCategoryGap={x === "day" ? 2 : x === "week" ? "18%" : "30%"}>
          <CartesianGrid stroke={T.border} strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 12, fill: T.muted }} tickLine={false}
                 axisLine={{ stroke: T.input }} interval={x === "day" ? 6 : 0} />
          <YAxis domain={[0, top]} ticks={ticks} allowDecimals={false} width={44}
                 tick={{ fontSize: 12, fill: T.muted }} axisLine={false} tickLine={false}
                 tickFormatter={fmtK} />
          <Tooltip content={<ChartTooltip unit={unit} />} cursor={{ fill: "rgba(12,18,37,0.04)" }} />
          {order.map((v) => (
            <Bar key={v} dataKey={v} stackId="s" fill={colorOf(v)} isAnimationActive={false}
                 shape={(p) => (
                   <rect x={p.x} y={p.y} width={p.width} height={Math.max(0, p.height)}
                         fill={p.fill} stroke="#fff" strokeWidth={p.height > 2 ? 1 : 0}
                         opacity={p.payload && p.payload._partial ? 0.45 : 1} />)}>
              <LabelList dataKey={v} content={totalLabel(v)} />
            </Bar>))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function ChartLegend({ title, note, items }) {
  return (
    <div style={{ borderTop: `1px solid ${T.border}`, paddingTop: 16, display: "flex",
                  flexDirection: "column", gap: 10 }}>
      <span style={sectionLabel}>
        {title}
        {note && <span style={{ textTransform: "none", letterSpacing: 0, fontWeight: 400 }}> · {note}</span>}
      </span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 20px" }}>
        {items.map(({ name, color, count }) => (
          <span key={name} style={{ display: "inline-flex", alignItems: "center", gap: 8,
                                    fontSize: 13, lineHeight: "18px" }}>
            <span style={{ width: 10, height: 10, borderRadius: 2, flex: "none", background: color }} />
            {name}
            <span style={{ color: T.muted, fontVariantNumeric: "tabular-nums" }}>
              {count.toLocaleString()}
            </span>
          </span>))}
      </div>
    </div>
  );
}
