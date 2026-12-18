import { useState, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import {
  BarChart, Bar as RBar, XAxis, YAxis, Tooltip as RTooltip, Legend,
  ScatterChart, Scatter, ZAxis, LineChart, Line, PieChart, Pie, AreaChart, Area,
  CartesianGrid, ResponsiveContainer, Cell, ReferenceLine, LabelList,
} from "recharts";


const C = {
  primary: "#1B4F72", accent: "#2E86C1", success: "#1E8449",
  warning: "#D4AC0D", danger: "#C0392B", muted: "#6C757D",
  white: "#FFFFFF", border: "#DEE2E6", bg: "#F0F2F5",
};
const COMP_COLORS = {
  Optimizely: "#6C3483", "Amplitude Exp": "#2874A6", Statsig: "#1ABC9C",
  Harness: "#D35400", LaunchDarkly: "#2C3E50", Eppo: "#E74C3C", Datadog: "#632CA6",
  PostHog: "#F39C12", Unleash: "#16A085", Flagsmith: "#8E44AD", GrowthBook: "#1E8449",
  Kameleoon: "#C0392B",
};

function card(extra = {}) {
  return { background: C.white, borderRadius: 8, border: `1px solid ${C.border}`, ...extra };
}

// External-data URLs (competitor sitemaps, GSC pages, DataForSEO) may lack a
// scheme or, in the hostile case, carry a javascript: scheme — only ever link
// to http(s). Scheme-less values get https:// prepended.
function safeHref(url) {
  const u = (url || "").trim();
  if (/^https?:\/\//i.test(u)) return u;
  if (/^[a-z][a-z0-9+.-]*:/i.test(u)) return "#"; // javascript:, data:, etc.
  return u ? `https://${u}` : "#";
}

function MetricCard({ label, value, change, sub, periodLabel, hint }) {
  const color = change > 0 ? C.success : change < 0 ? C.danger : C.muted;
  const arrow = change > 0 ? "↑" : change < 0 ? "↓" : "";
  return (
    <div style={{ ...card({ padding: "16px 20px", flex: 1, minWidth: 150 }) }} title={hint || undefined}>
      <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 700, color: C.primary, margin: "4px 0 2px" }}>{value}</div>
      {change !== undefined && <div style={{ fontSize: 13, color }}>{arrow} {Math.abs(change)}% {periodLabel || "WoW"}</div>}
      {sub && <div style={{ fontSize: 12, color: C.muted, marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

function Bar({ label, value, max, color }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 5 }}>
      <div style={{ width: 130, fontSize: 13, textAlign: "right", color: C.muted, flexShrink: 0, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{label}</div>
      <div style={{ flex: 1, background: "#EBF5FB", borderRadius: 4, height: 22 }}>
        <div style={{ width: `${(value / max) * 100}%`, height: "100%", borderRadius: 4, background: color || C.accent, minWidth: 3 }} />
      </div>
      <div style={{ width: 75, fontSize: 13, fontWeight: 600, color: C.primary }}>{value.toLocaleString()}</div>
    </div>
  );
}

// `totalRow` is optional — rendered in a <tfoot> so it stays put and is not
// mistaken for data. Every existing caller omits it and is unaffected.
function Table({ headers, rows, compact, totalRow }) {
  const p = compact ? "5px 8px" : "8px 12px";
  return (
    <div style={{ overflowX: "auto" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: compact ? 12 : 13 }}>
        <thead>
          <tr>{headers.map((h, i) => <th key={i} style={{ padding: p, textAlign: "left", background: C.primary, color: C.white, fontSize: 11, textTransform: "uppercase", letterSpacing: 0.3, whiteSpace: "nowrap" }}>{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i} style={{ background: i % 2 === 0 ? C.white : "#F8F9FA" }}>
              {row.map((cell, j) => <td key={j} style={{ padding: p, borderBottom: `1px solid ${C.border}` }}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
        {totalRow && (
          <tfoot>
            <tr style={{ background: "#EEF3F7" }}>
              {totalRow.map((cell, j) => (
                <td key={j} style={{ padding: p, borderTop: `2px solid ${C.primary}`,
                                     fontVariantNumeric: "tabular-nums" }}>{cell}</td>
              ))}
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  );
}
const DataTable = Table;

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <h2 style={{ fontSize: 16, fontWeight: 700, color: C.primary, borderBottom: `2px solid ${C.accent}`, paddingBottom: 6, marginBottom: 14 }}>{title}</h2>
      {children}
    </div>
  );
}

function BubbleChart({ competitors }) {
  const [tooltip, setTooltip] = useState(null);
  const W = 700, H = 360;
  const ml = 55, mr = 24, mt = 20, mb = 52;
  const plotW = W - ml - mr, plotH = H - mt - mb;
  const maxPages = 430, minDA = 25, maxDA = 90;
  const maxETV = Math.max(...competitors.map(c => c.etv));
  const toX = p => ml + (p / maxPages) * plotW;
  const toY = da => mt + plotH - ((da - minDA) / (maxDA - minDA)) * plotH;
  const toR = etv => 6 + Math.sqrt(etv / maxETV) * 38;
  const xTicks = [0, 100, 200, 300, 400];
  const yTicks = [30, 40, 50, 60, 70, 80, 90];
  return (
    <Section title="Content Volume vs. Domain Authority">
      <p style={{ fontSize: 12, color: C.muted, marginBottom: 8, textAlign: "left" }}>
        X-axis: pages of content &nbsp;|&nbsp; Y-axis: Moz Domain Authority &nbsp;|&nbsp; Bubble size: estimated organic traffic (ETV)
      </p>
      <div style={{ overflowX: 'auto' }}>
        <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet" style={{ display: 'block', margin: '0 auto', minWidth: 320 }}>
          {yTicks.map(v => (
            <line key={"y"+v} x1={ml} x2={ml+plotW} y1={toY(v)} y2={toY(v)} stroke="#DEE2E6" strokeWidth={1} strokeDasharray="4 3" />
          ))}
          {xTicks.map(v => (
            <line key={"x"+v} x1={toX(v)} x2={toX(v)} y1={mt} y2={mt+plotH} stroke="#DEE2E6" strokeWidth={1} strokeDasharray="4 3" />
          ))}
          <line x1={ml} x2={ml+plotW} y1={mt+plotH} y2={mt+plotH} stroke="#999" strokeWidth={1.5} />
          <line x1={ml} x2={ml} y1={mt} y2={mt+plotH} stroke="#999" strokeWidth={1.5} />
          {xTicks.map(v => (
            <g key={"xt"+v}>
              <line x1={toX(v)} x2={toX(v)} y1={mt+plotH} y2={mt+plotH+5} stroke="#999" />
              <text x={toX(v)} y={mt+plotH+18} textAnchor="middle" fontSize={11} fill="#6C757D">{v}</text>
            </g>
          ))}
          {yTicks.map(v => (
            <g key={"yt"+v}>
              <line x1={ml-5} x2={ml} y1={toY(v)} y2={toY(v)} stroke="#999" />
              <text x={ml-9} y={toY(v)+4} textAnchor="end" fontSize={11} fill="#6C757D">{v}</text>
            </g>
          ))}
          <text x={ml+plotW/2} y={H-8} textAnchor="middle" fontSize={12} fill="#6C757D">Pages of Content</text>
          <text x={14} y={mt+plotH/2} textAnchor="middle" fontSize={12} fill="#6C757D"
            transform={`rotate(-90,14,${mt+plotH/2})`}>Domain Authority</text>
          {[...competitors].sort((a,b) => b.etv - a.etv).map(c => {
            const cx = toX(c.pages), cy = toY(c.da || 0), r = toR(c.etv);
            const color = COMP_COLORS[c.name] || C.accent;
            const isGB = c.name === 'GrowthBook';
            return (
              <g key={c.name} onMouseEnter={() => setTooltip({c,cx,cy})} onMouseLeave={() => setTooltip(null)} style={{cursor:'pointer'}}>
                <circle cx={cx} cy={cy} r={r} fill={color} fillOpacity={0.72}
                  stroke={color} strokeWidth={1} />
                <text x={cx} y={cy - r - 4} textAnchor="middle" fontSize={10} fill={color}
                  fontWeight={isGB ? 700 : 500}>{c.name}</text>
              </g>
            );
          })}
          {tooltip && (()=>{
            const {c, cx, cy} = tooltip;
            const bx = Math.min(cx+14, W-185), by = Math.max(Math.min(cy-15, H-80), mt);
            return (
              <g>
                <rect x={bx} y={by} width={172} height={86} rx={6} fill="white" stroke="#DEE2E6" strokeWidth={1} />
                <text x={bx+10} y={by+19} fontSize={12} fontWeight={700} fill={COMP_COLORS[c.name]||C.primary}>{c.name}</text>
                <text x={bx+10} y={by+36} fontSize={11} fill="#333">{"DA: "}{c.da||0}{"   Pages: "}{c.pages}</text>
                <text x={bx+10} y={by+53} fontSize={11} fill="#333">{"ETV: "}{c.etv.toLocaleString()}</text>
                {/* DA is a monthly reading, so name the month it came from —
                    otherwise an older dashboard silently looks current. */}
                <text x={bx+10} y={by+69} fontSize={10} fill="#6C757D">
                  {c.da_as_of ? `DA as of ${c.da_as_of.slice(0, 7)}` : "DA: no monthly reading yet"}
                </text>
              </g>
            );
          })()}
        </svg>
        {(() => {
          const stamps = [...new Set(competitors.map(c => c.da_as_of).filter(Boolean))].sort();
          if (!stamps.length) return null;
          const label = stamps.length === 1
            ? stamps[0].slice(0, 7)
            : `${stamps[0].slice(0, 7)}–${stamps[stamps.length - 1].slice(0, 7)}`;
          return <div data-testid="da-asof-caption" style={{ fontSize: 11, color: C.muted, marginTop: 4 }}>
            Domain Authority as of {label} · refreshed monthly
          </div>;
        })()}
      </div>
      <div style={{ display:'flex', flexWrap:'wrap', gap:'6px 14px', marginTop:10, justifyContent:'center' }}>
        {competitors.map(c => (
          <div key={c.name} style={{ display:'flex', alignItems:'center', gap:5, fontSize:12 }}>
            <span style={{ display:'inline-block', width:10, height:10, borderRadius:'50%', background: COMP_COLORS[c.name]||C.accent }} />
            <span style={{ color: C.muted }}>{c.name}</span>
          </div>
        ))}
      </div>
      <p style={{ fontSize:11, color:C.muted, textAlign:'left', marginTop:8 }}>
        DA scores from Moz (fetched 2026-04-03). GrowthBook ETV undercounts branded traffic (~55% of clicks).
      </p>
    </Section>
  );
}

function BucketBadge({ bucket }) {
  const bg = bucket === "Quick Win" ? C.success : bucket === "Content Gap" ? C.warning : C.danger;
  return <span style={{ background: bg, color: C.white, padding: "2px 8px", borderRadius: 10, fontSize: 11, fontWeight: 600 }}>{bucket}</span>;
}

function OpportunityBadge({ opp }) {
  const bg = opp === "High" ? C.danger : opp === "Medium" ? C.warning : C.muted;
  return <span style={{ background: bg, color: C.white, padding: "2px 6px", borderRadius: 8, fontSize: 11 }}>{opp}</span>;
}

// ── Our Videos tab ──────────────────────────────────────────────────────────
// Own-channel performance from the YouTube Analytics API. Separate from the
// "YouTube" tab, which is competitor data from the public Data API: that one is
// raw cumulative views across 10 channels, this one is engaged views and watch
// time for GrowthBook only. Mixing them would invite comparing our watch time
// against competitors' view counts.

const VIDEO_STACK_ORDER = [
  "Product long-form", "Podcast episode", "Podcast clip",
  "Kohavi webinar", "Other webinar", "Other short",
];

const VIDEO_CAT_COLORS = {
  // Pink, not the brand navy: navy sat outside the lightness band and read
  // as low-chroma. #E87BA4 holds the stack's adjacent separation (CVD dE 12.8 /
  // normal 19.7) and lifts the pies' all-pairs CVD floor from 3.0 to 6.1.
  "Podcast episode": "#E87BA4",
  "Podcast clip": C.warning,
  "Kohavi webinar": "#6C3483",
  "Other webinar": "#D35400",
  "Product long-form": C.success,
  "Other short": C.muted,
};

function fmtMinutes(m) {
  if (m == null) return "—";
  const t = Math.round(m);
  return t >= 60 ? `${(t / 60).toFixed(1)}h` : `${t}m`;
}

function fmtClock(seconds) {
  if (!seconds) return "—";
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h) return `${h}h ${String(m).padStart(2, "0")}m`;
  if (m) return `${m}m ${String(s).padStart(2, "0")}s`;
  return `${s}s`;
}

// Hook rate is the retention at 30 seconds. YouTube demotes videos with a weak
// opening, so this is graded, not just displayed. Thresholds come from this
// channel's own spread, not published creator benchmarks — those sit far above
// anything B2B technical content reaches and would mark everything red.
function hookColor(v) {
  if (v == null) return C.muted;
  if (v >= 0.55) return C.success;
  if (v >= 0.35) return C.warning;
  return C.danger;
}

function VideoRetentionCurve({ video, peerMedian }) {
  if (!video || !video.curve || !video.curve.length) {
    return <div style={{ fontSize: 13, color: C.muted, padding: 20 }}>No retention curve captured for this video.</div>;
  }
  const data = video.curve.map(([ratio, watch], i) => ({
    pct: Math.round(ratio * 100),
    watch,
    elapsed: video.length_s ? ratio * video.length_s : null,
    peer: peerMedian && peerMedian[i] != null ? peerMedian[i] : null,
  }));
  return (
    <ResponsiveContainer width="100%" height={220}>
      <LineChart data={data} margin={{ top: 8, right: 16, bottom: 4, left: 0 }}>
        <CartesianGrid stroke={C.border} vertical={false} />
        <XAxis dataKey="pct" tick={{ fontSize: 11 }} stroke={C.muted}
               tickFormatter={(p) => `${p}%`} />
        <YAxis tick={{ fontSize: 11 }} stroke={C.muted} domain={[0, "auto"]} />
        <RTooltip
          formatter={(val, name) => [typeof val === "number" ? val.toFixed(2) : val,
                                     name === "watch" ? "This video" : "Category median"]}
          labelFormatter={(p) => {
            const row = data.find((d) => d.pct === p);
            return row && row.elapsed ? `${p}% elapsed · ${fmtClock(row.elapsed)}` : `${p}% elapsed`;
          }}
        />
        {peerMedian && <Line type="monotone" dataKey="peer" stroke={C.muted} strokeWidth={1.5}
                             strokeDasharray="4 3" dot={false} name="Category median" />}
        <Line type="monotone" dataKey="watch" stroke={C.accent} strokeWidth={2} dot={false}
              name="This video" />
      </LineChart>
    </ResponsiveContainer>
  );
}


// One trend chart with its own Week/Month toggle. The two charts toggle
// independently on purpose: comparing weekly watch time against monthly views is
// a legitimate thing to want, and forcing a shared control would prevent it.
import { Component } from "react";

// A thrown error anywhere in the tree unmounts the WHOLE dashboard and leaves a
// blank page — which is exactly what one bad reference in the video tab did.
// Wrapping a tab keeps the failure local: the rest of the dashboard stays usable
// and the error is visible instead of silent.
class TabErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }
  static getDerivedStateFromError(error) {
    return { error };
  }
  componentDidCatch(error, info) {
    console.error(`[${this.props.name || "tab"}] render failed`, error, info);
  }
  render() {
    if (this.state.error) {
      return (
        <div style={{ ...card({ padding: 20 }), borderLeft: `4px solid ${C.danger}` }}>
          <div style={{ fontSize: 14, fontWeight: 700, color: C.danger, marginBottom: 6 }}>
            This tab failed to render
          </div>
          <div style={{ fontSize: 13, color: C.muted, marginBottom: 8 }}>
            The rest of the dashboard is unaffected. Details are in the browser console.
          </div>
          <code style={{ fontSize: 12, color: C.primary, wordBreak: "break-word" }}>
            {String(this.state.error && this.state.error.message)}
          </code>
        </div>
      );
    }
    return this.props.children;
  }
}

// Stacked area by category. Stacking is why this can carry six colours where the
// pies cannot: a stack is read on ADJACENT bands, and this order validates at
// CVD ΔE 12.8 / normal-vision 19.7 on its worst neighbouring pair, where the
// all-pairs view a pie demands tops out around 13.8.
//
// With a category filter active the chart shows that band alone rather than a
// stack of one — the Y scale stays pinned to the channel maximum, so a small
// category still reads as small.
function TrendChart({ title, metricKey, allWeekly, allMonthly, byCategory, cat,
                     yMaxWeek, yMaxMonth, format }) {
  // Monthly by default: twelve months of trend reads more clearly than 52 weeks,
  // and the weekly view is a drill-down.
  const [grain, setGrain] = useState("month");
  const isAll = cat === "All";
  const isWeek = grain === "week";

  const spine = isWeek ? allWeekly : allMonthly;
  const keyOf = (r) => (isWeek ? r.week_end : r.month);
  // The final month is still filling. It is included because "how are we doing
  // this month" is a real question, but it must never read as a collapse — hence
  // the asterisk on the axis, the note under the chart, and the tooltip caveat.
  // A dagger marks a period where paid promotion supplied a material share of
  // the views. The numbers are real but bought, and an ad campaign read as
  // organic growth is the single most misleading thing this chart could do.
  const labelOf = (r) => (isWeek ? (r.week_end || "").slice(5) : (r.month || "") + (r.partial ? "*" : ""))
    + (r.paid_material ? "†" : "");
  const fullOf = (r) => (isWeek
    ? `week ending ${r.week_end}`
    : r.partial ? `${r.month} — in progress, ${r.days_covered} day(s)` : r.month);

  // Index each category by period so the stack assembles against the channel
  // spine: a category with no activity in a period contributes 0 rather than
  // breaking the band.
  const idx = {};
  Object.entries(byCategory).forEach(([name, series]) => {
    idx[name] = {};
    (isWeek ? series.weekly : series.monthly).forEach((r) => {
      idx[name][keyOf(r)] = r[metricKey] || 0;
    });
  });

  // Categories are summed from PER-VIDEO rows; the spine is the CHANNEL total.
  // For views and watch time those nearly agree, but subscribers are mostly not
  // attributable to a video: July gained 2,619 subscribers channel-wide while
  // only ~56 traced to specific videos. Stacking only the attributable part
  // against an axis scaled to the channel total drew a 2% sliver that read as an
  // empty chart. The remainder is shown as its own band instead of vanishing.
  const UNATTRIBUTED = "Unattributed";
  const catBands = isAll ? VIDEO_STACK_ORDER.filter((n) => byCategory[n]) : [cat];
  const rows = spine.map((r) => {
    const k = keyOf(r);
    const row = { label: labelOf(r), full: fullOf(r), __partial: !!r.partial,
                  __paidPct: r.paid_pct || 0, __paidMaterial: !!r.paid_material };
    let total = 0;
    catBands.forEach((name) => {
      const v = (idx[name] && idx[name][k]) || 0;
      row[name] = v;
      total += v;
    });
    // Organic only. The ad campaign of 2026-07-26..08-07 put one video at 21.6%
    // of a year's watch time and added 8,326 subscribers against a 5-16/week
    // baseline — a spike that flattened every organic series beneath it. The
    // campaign video is already excluded from the category bands server-side,
    // so the channel total has to be the organic one or Unattributed would
    // absorb the whole campaign instead.
    const ORGANIC_OF = { engaged_views: "organic_engaged",
                         watch_minutes: "organic_minutes",
                         subs_gained: "organic_subs" };
    const organicKey = ORGANIC_OF[metricKey];
    const channelTotal = (organicKey && r[organicKey] != null)
      ? r[organicKey] : (r[metricKey] || 0);
    row[UNATTRIBUTED] = isAll ? Math.max(0, channelTotal - total) : 0;
    row.__attributed = total;
    row.__total = isAll ? Math.max(channelTotal, total) : total;
    // Weekly subscribers in the campaign weeks are left blank. Campaign
    // subscribers can only be inferred from the country the ads ran in, and
    // the first week's "organic" estimate (100) is still campaign spill-over
    // against a 2-16/week baseline; drawn, it flattened every other week.
    if (isWeek && metricKey === "subs_gained" && r.paid_material) {
      [...catBands, UNATTRIBUTED].forEach((name) => { row[name] = null; });
      row.__total = null;
      row.__hidden = true;
    }
    return row;
  });
  const hasUnattributed = isAll && rows.some((r) => r[UNATTRIBUTED] > 0);
  const bands = hasUnattributed ? [...catBands, UNATTRIBUTED] : catBands;

  const fixedMax = isWeek ? yMaxWeek : yMaxMonth;
  const dataMax = rows.reduce((m, r) => Math.max(m, r.__total || 0), 0);
  const yMax = fixedMax ? Math.max(fixedMax, dataMax) : undefined;
  const partialMonth = !isWeek && allMonthly.length ? allMonthly[allMonthly.length - 1] : null;
  const hasPartial = !!(partialMonth && partialMonth.partial);
  const span = isWeek ? `${allWeekly.length} weeks` : `${allMonthly.length} months`;
  const fmt = (v) => (format ? format(v) : Number(v).toLocaleString());

  return (
    <div style={{ ...card({ padding: 14 }), flex: "1 1 300px", minWidth: 290 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
                    gap: 10, marginBottom: 8, flexWrap: "wrap" }}>
        <div>
          <div style={{ fontSize: 13.5, fontWeight: 700, color: C.primary }}>{title}</div>
          <div style={{ fontSize: 11, color: C.muted }}>
            last {span}{isAll ? " · stacked by category" : ` · ${cat} only`}
          </div>
        </div>
        <div style={{ display: "flex", border: `1px solid ${C.border}`, borderRadius: 6,
                      overflow: "hidden" }}>
          {["week", "month"].map((g) => (
            <button
              key={g}
              onClick={() => setGrain(g)}
              aria-pressed={grain === g}
              style={{ border: 0, cursor: "pointer", fontSize: 11.5, padding: "5px 11px",
                       background: grain === g ? C.accent : C.white,
                       color: grain === g ? C.white : C.muted,
                       fontWeight: grain === g ? 700 : 400 }}
            >
              {g === "week" ? "Weekly" : "Monthly"}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={210}>
        <AreaChart data={rows} margin={{ top: 6, right: 14, bottom: 0, left: 0 }}>
          <CartesianGrid stroke={C.border} vertical={false} />
          <XAxis dataKey="label" tick={{ fontSize: 10 }} stroke={C.muted}
                 interval={isWeek ? "preserveStartEnd" : 0}
                 angle={isWeek ? 0 : -35}
                 textAnchor={isWeek ? "middle" : "end"}
                 height={isWeek ? 24 : 46} />
          <YAxis tick={{ fontSize: 10 }} stroke={C.muted}
                 domain={yMax ? [0, yMax] : [0, "auto"]} allowDecimals={false}
                 tickFormatter={(v) => (v >= 1000 ? `${Math.round(v / 1000)}k` : v)} />
          <RTooltip
            content={({ active, payload, label }) => {
              if (!active || !payload || !payload.length) return null;
              const row = rows.find((r) => r.label === label) || {};
              if (row.__hidden) {
                return (
                  <div style={{ ...card({ padding: 8 }), fontSize: 12, minWidth: 180 }}>
                    <div style={{ fontWeight: 600, marginBottom: 3 }}>{row.full || label}</div>
                    <div style={{ color: C.muted }}>Paid campaign week, left blank</div>
                  </div>
                );
              }
              // Reversed so the tooltip order matches the visual stack, top band first.
              const parts = [...payload].reverse().filter((pt) => (pt.value || 0) > 0);
              return (
                <div style={{ ...card({ padding: 8 }), fontSize: 12, minWidth: 180 }}>
                  <div style={{ fontWeight: 600, marginBottom: 3 }}>{row.full || label}</div>
                  {parts.map((pt) => (
                    <div key={pt.name} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <span style={{ width: 8, height: 8, borderRadius: 2, background: pt.color,
                                     flex: "none" }} />
                      <span style={{ flex: 1, color: C.muted }}>{pt.name}</span>
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>{fmt(pt.value)}</span>
                    </div>
                  ))}
                  {isAll && (
                    <div style={{ borderTop: `1px solid ${C.border}`, marginTop: 4, paddingTop: 3,
                                  display: "flex", gap: 6, fontWeight: 700 }}>
                      <span style={{ flex: 1 }}>Total</span>
                      <span style={{ fontVariantNumeric: "tabular-nums" }}>{fmt(row.__total || 0)}</span>
                    </div>
                  )}
                  {row.__paidMaterial && (
                    <div style={{ marginTop: 4, color: C.danger, fontWeight: 600 }}>
                      † {row.__paidPct}% of views in this period were paid ads
                    </div>
                  )}
                </div>
              );
            }}
          />
          {bands.map((name) => (
            <Area
              key={name}
              type="monotone"
              dataKey={name}
              stackId="1"
              /* A surface-coloured edge gives the 2px gap between adjacent bands
                 without drawing a border around each mark. Dropped when a single
                 category is shown, since there is nothing to separate. */
              stroke={C.white}
              strokeWidth={isAll ? 1.5 : 0}
              fill={name === UNATTRIBUTED ? "#BFC5CB" : (VIDEO_CAT_COLORS[name] || C.muted)}
              fillOpacity={name === UNATTRIBUTED ? 0.55 : 0.9}
              isAnimationActive={false}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
      {hasUnattributed && (
        <div style={{ fontSize: 10.5, color: C.muted, marginTop: 4 }}>
          "Unattributed" is the channel total minus what YouTube ties to a specific
          video — largest for subscribers, which often come from the channel page or
          search rather than a video.
        </div>
      )}
      {rows.some((r) => r.__hidden) && (
        <div style={{ fontSize: 10.5, color: C.muted, marginTop: 4 }}>
          Weeks of the paid campaign ({rows.filter((r) => r.__hidden).map((r) => r.label.replace("†", "")).join(", ")})
          are left blank: their subscribers can't be reliably split into organic and paid.
        </div>
      )}
      {rows.some((r) => r.__paidMaterial) && (
        <div style={{ fontSize: 10.5, color: C.danger, marginTop: 4 }}>
          † These series show ORGANIC only. A paid campaign dominated{" "}
          {rows.filter((r) => r.__paidMaterial).map((r) => `${r.label.replace("†", "")} (${r.__paidPct}% of views)`).join(", ")}
          {" "}and has been removed, along with the video it promoted. Subscribers
          cannot be attributed to a traffic source by the API, so campaign
          subscribers are inferred from the country the campaign ran in.
        </div>
      )}
      {hasPartial && (
        <div style={{ fontSize: 10.5, color: C.muted, marginTop: 4 }}>
          * {partialMonth.month} is still in progress — {partialMonth.days_covered} of{" "}
          {new Date(
            Number(partialMonth.month.slice(0, 4)),
            Number(partialMonth.month.slice(5, 7)), 0
          ).getDate()} days
        </div>
      )}
      {isAll && (
        <div style={{ display: "flex", flexWrap: "wrap", gap: "3px 10px", marginTop: 6 }}>
          {[...bands].reverse().map((name) => (
            <span key={name} style={{ display: "flex", alignItems: "center", gap: 4,
                                      fontSize: 10.5, color: C.muted }}>
              <span style={{ width: 8, height: 8, borderRadius: 2,
                             background: name === UNATTRIBUTED ? "#BFC5CB" : VIDEO_CAT_COLORS[name] }} />
              {name}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

// Part-to-whole by category. A pie earns its place here only because the split is
// the question and the shares are far apart; for anything closer a bar would read
// better. Six categories is the practical ceiling, so slices below 8% rely on the
// legend and tooltip rather than a label that would collide with its neighbour.
// The exact numbers live in the format scorecard, which is this chart's table twin.
function CategoryPie({ title, rows, total, format, highlight }) {
  const shown = rows.filter((r) => r.value > 0);
  if (!shown.length) {
    return (
      <div style={{ ...card({ padding: 14 }), flex: "1 1 260px", minWidth: 240 }}>
        <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>{title}</div>
        <div style={{ fontSize: 12.5, color: C.muted, padding: "24px 0" }}>No data in this window.</div>
      </div>
    );
  }
  return (
    <div style={{ ...card({ padding: 14 }), flex: "1 1 260px", minWidth: 240 }}>
      <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>{title}</div>
      <div style={{ fontSize: 11, color: C.muted, marginBottom: 2 }}>
        {format ? format(total) : total.toLocaleString()} total
      </div>
      <ResponsiveContainer width="100%" height={196}>
        <PieChart margin={{ top: 4, right: 4, bottom: 4, left: 4 }}>
          <Pie
            data={shown}
            dataKey="value"
            nameKey="name"
            innerRadius={38}
            outerRadius={70}
            paddingAngle={2}
            stroke={C.white}
            strokeWidth={2}
            isAnimationActive={false}
            label={({ percent, x, y, textAnchor }) =>
              percent >= 0.08
                ? <text x={x} y={y} textAnchor={textAnchor} dominantBaseline="central"
                        fontSize={11} fill={C.muted}>{Math.round(percent * 100)}%</text>
                : null}
            labelLine={false}
          >
            {shown.map((r) => (
              <Cell key={r.name} fill={r.color}
                    opacity={!highlight || highlight === "All" || highlight === r.name ? 1 : 0.28} />
            ))}
          </Pie>
          <RTooltip
            content={({ active, payload }) => {
              if (!active || !payload || !payload.length) return null;
              const d = payload[0].payload;
              const pct = total ? ((d.value / total) * 100).toFixed(1) : "0";
              return (
                <div style={{ ...card({ padding: 8 }), fontSize: 12 }}>
                  <div style={{ fontWeight: 600 }}>{d.name}</div>
                  <div>{format ? format(d.value) : d.value.toLocaleString()} · {pct}% of total</div>
                </div>
              );
            }}
          />
        </PieChart>
      </ResponsiveContainer>
      {/* Six hues cannot be told apart reliably at once — validated worst pair sits
          below the readable floor no matter which colours are chosen. So identity
          is carried by this ranked list (position + text), and colour is only a
          convenience for matching slices back to it. */}
      <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 4 }}>
        {[...shown].sort((a, b) => b.value - a.value).map((r) => (
          <div key={r.name}
               style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11.5,
                        opacity: !highlight || highlight === "All" || highlight === r.name ? 1 : 0.45 }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: r.color, flex: "none" }} />
            <span style={{ flex: 1, color: C.muted, overflow: "hidden",
                           textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.name}</span>
            <span style={{ fontVariantNumeric: "tabular-nums", color: C.primary, fontWeight: 600 }}>
              {total ? Math.round((r.value / total) * 100) : 0}%
            </span>
            <span style={{ fontVariantNumeric: "tabular-nums", color: C.muted, minWidth: 62,
                           textAlign: "right" }}>
              {format ? format(r.value) : r.value.toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VideoTab({ video }) {
  const [selected, setSelected] = useState(null);
  const [showBench, setShowBench] = useState(true);
  const [outlierMetric, setOutlierMetric] = useState("All");
  // Defaults to the rolling window: "what is working now" is the question
  // people arrive with; the age cohort is the follow-up.
  const [scatterWindow, setScatterWindow] = useState("recent");
  const [retView, setRetView] = useState("watch30");
  // null = the view's own ranking (watch minutes). Otherwise a retention column.
  const [retSort, setRetSort] = useState(null);   // {key, dir}
  const [cat, setCat] = useState("All");
  // Defaults to the 30-day view so it agrees with the KPI cards above it.
  const [formatWindow, setFormatWindow] = useState("recent");

  if (!video || !video.kpi) {
    return (
      <div style={{ ...card({ padding: 20 }) }}>
        <div style={{ fontSize: 14, color: C.muted }}>
          No own-channel video data in this payload. It appears once
          <code style={{ margin: "0 4px" }}>video_performance.py</code>
          has captured its first age checkpoints.
        </div>
      </div>
    );
  }

  const { kpi, formats = [], cohort = [], retention = [], benchmarks = [],
          trend = [], trend_monthly = [], outliers = [], trend_by_category = {},
          recent_totals = {}, formats_recent = [], paid_totals = {}, meta = {} } = video;
  // One filter, applied to everything below it. The format scorecard is the
  // exception: it exists to compare categories, so filtering it to a single row
  // would destroy its purpose — the selected row is highlighted instead.
  const catList = ["All", ...Object.keys(trend_by_category)];
  const isAll = cat === "All";
  const catSeries = trend_by_category[cat] || { weekly: [], monthly: [] };
  const weeklySeries = isAll ? trend : catSeries.weekly;
  const monthlySeries = isAll ? trend_monthly : catSeries.monthly;
  const retentionRows = isAll ? retention : retention.filter((r) => r.category === cat);
  const catOutliers = isAll ? outliers : outliers.filter((o) => o.category === cat);

  // The KPI cards report the trailing 30 DAYS, compared against the previous 30 —
  // like for like. They used to show a single week beside 12-month charts, which
  // made the whole header read on a different timescale from everything under it.
  const pctDelta = (a, b) => (b ? Math.round(((a - b) / b) * 1000) / 10 : null);
  // Unfiltered reads the CHANNEL totals; a category filter necessarily falls back
  // to video-attributed sums, since YouTube cannot assign a channel-level
  // subscriber to a category. Views differ by <1% between the two, subscribers by
  // ~38x — so the card says which basis it is on rather than leaving it implied.
  const rtChan = recent_totals.channel || {};
  const rtAll = recent_totals.all || {};
  const rtCat = (recent_totals.by_category || {})[cat] || {};
  const cur30 = (isAll ? (rtChan.current || rtAll.current) : rtCat.current) || {};
  const prior30 = (isAll ? (rtChan.prior || rtAll.prior) : rtCat.prior) || {};
  const subsAreAttributed = !isAll;
  const rWin = recent_totals.window;
  const hookVals = retentionRows.map((r) => r.hook_30s).filter((v) => v != null).sort((a, b) => a - b);
  const catKpi = {
    window_label: rWin ? `${rWin.start} to ${rWin.end}` : "last 30 days",
    watch_hours: Math.round(((cur30.watch_minutes || 0) / 60) * 10) / 10,
    watch_hours_wow: pctDelta(cur30.watch_minutes || 0, prior30.watch_minutes || 0),
    engaged_views: cur30.engaged_views || 0,
    engaged_views_wow: pctDelta(cur30.engaged_views || 0, prior30.engaged_views || 0),
    raw_views: isAll ? cur30.raw_views : null,
    subs_gained: cur30.subs_gained || 0,
    subs_wow: pctDelta(cur30.subs_gained || 0, prior30.subs_gained || 0),
    median_hook_30s: hookVals.length ? hookVals[Math.floor(hookVals.length / 2)] : null,
    videos_active: (isAll ? rtAll.current : rtCat.current)?.videos || 0,
  };

  // Computed from the unfiltered series, so every category is drawn on the same
  // axis as "All".
  const seriesMax = (rows, key) => rows.reduce((m, r) => Math.max(m, r[key] || 0), 0);
  const yMax = {
    // Scale to the ORGANIC series — using the raw totals left the axis set by
    // the campaign spike, so every organic week rendered as a flat line.
    engaged_views: [seriesMax(trend, "organic_engaged"), seriesMax(trend_monthly, "organic_engaged")],
    watch_minutes: [seriesMax(trend, "organic_minutes"), seriesMax(trend_monthly, "organic_minutes")],
    // Campaign weeks are left out of the subscriber chart (see TrendChart), so
    // they must not set its scale either.
    subs_gained: [seriesMax(trend.filter((r) => !r.paid_material), "organic_subs"),
                  seriesMax(trend_monthly, "organic_subs")],
  };

  const shownFormats = formatWindow === "recent" ? formats_recent : formats;
  // Paid share of the KPI window. Per-video paid attribution is not available
  // from the API, so this is channel-wide and shown as context on the total.
  const paid30 = (paid_totals.recent_30d || {}).engaged_views || 0;
  const paidPct30 = catKpi.engaged_views ? Math.round((paid30 / catKpi.engaged_views) * 100) : 0;
  const paidSub = (isAll && paidPct30 >= 5)
    ? `${paidPct30}% of these were paid ads`
    : (catKpi.raw_views != null
        ? `${catKpi.raw_views.toLocaleString()} raw incl. Shorts swipes`
        : "video-attributed");

  const scatterKey = scatterWindow === "cohort" ? "day28"
                   : scatterWindow === "week" ? "week" : "recent";
  // One video's paid promotion swamps both long windows: "How Fin does 1,000,000
  // A/B Tests in 24 Hours" is 42.9% of all first-28-day watch minutes and 72.8%
  // of the last 30 days -- 19x the next video. Channel-wide paid watch time over
  // that period (24,176 min) is almost exactly this video's total (24,847 min),
  // and the campaign days ran 90-95% paid, so the spike is advertising rather
  // than audience. It stays in the 7-day view, where the window post-dates the
  // campaign and the video is not even the top performer.
  const PAID_OUTLIER_ID = "c7_SmvRDjI8";
  const hidePaidOutlier = scatterWindow !== "week";
  const scatterSource = hidePaidOutlier
    ? cohort.filter((v) => v.video_id !== PAID_OUTLIER_ID)
    : cohort;
  const paidOutlier = cohort.find((v) => v.video_id === PAID_OUTLIER_ID);
  const weekWin = (recent_totals.week_window || {});
  const weekWindow = weekWin.start ? `${weekWin.start} to ${weekWin.end}` : "the last 7 days";
  // Label for the window currently selected, used in the axis and the caption.
  const scatterWindowLabel = scatterWindow === "cohort" ? "first 28 days"
                           : scatterWindow === "week" ? "last 7 days" : "last 30 days";

  // Pies always use the FULL category set, never the filtered slice: a
  // part-to-whole chart of one part is meaningless. The active filter dims the
  // other slices instead, so the selected category stays findable in context.
  const pieRows = (metricKey) => Object.keys(VIDEO_CAT_COLORS).map((name) => ({
    name,
    color: VIDEO_CAT_COLORS[name],
    value: scatterSource
      .filter((v) => v.category === name && v[scatterKey])
      .reduce((t, v) => t + (v[scatterKey][metricKey] || 0), 0),
  }));
  const pieEngaged = pieRows("engaged_views");
  const pieWatch = pieRows("watch_min");
  const pieSubs = pieRows("subs");
  const sumOf = (rows) => rows.reduce((t, r) => t + r.value, 0);
  const rw = meta.recent_window;
  const recentWindow = rw ? `${rw.start} to ${rw.end}` : "the last 30 days";
  // Ordered by week, newest first, so spikes landing in the same month sit
  // together — the payload ranks by value, which scattered a single busy week
  // across the table. Value still breaks ties within a week.
  // Weeks where paid promotion dominated, so an outlier row can say whether the
  // spike was bought.
  const paidWeeks = {};
  trend.forEach((w) => { if (w.paid_material) paidWeeks[w.week_end] = w.paid_pct; });

  const shownOutliers = (outlierMetric === "All"
    ? catOutliers
    : catOutliers.filter((o) => o.metric === outlierMetric))
    .slice()
    .sort((a, b) => (a.week_end === b.week_end
      ? (b.share_of_week || 0) - (a.share_of_week || 0)
      : (a.week_end < b.week_end ? 1 : -1)));

  // Category median curve, resampled onto the same normalized grid, so a single
  // video can be read against its peers rather than in isolation.
  const peerMedianFor = (cat) => {
    const peers = retention.filter((r) => r.category === cat && r.curve && r.curve.length);
    if (peers.length < 3) return null;
    const len = Math.min(...peers.map((p) => p.curve.length));
    const out = [];
    for (let i = 0; i < len; i++) {
      const vals = peers.map((p) => p.curve[i][1]).sort((a, b) => a - b);
      out.push(vals[Math.floor(vals.length / 2)]);
    }
    return out;
  };

  // A video selected before the filter changed may no longer be in scope; fall
  // back to the first in the filtered list rather than rendering a curve for a
  // video the rest of the page is hiding.
  const selInScope = selected && retentionRows.some((r) => r.video_id === selected.video_id);
  const sel = (selInScope ? selected : retentionRows[0]) || null;
  const trendData = trend.map((t) => ({
    week: (t.week_end || "").slice(5),
    hours: Math.round((t.watch_minutes || 0) / 60),
    engaged: t.engaged_views || 0,
  }));

  // Four views. "Most watched" ranks by attention and answers which videos are
  // carrying the channel; "recently published" ignores watch time entirely and
  // answers whether the newest work is holding people — a new video can never
  // out-rank the back catalogue on watch minutes, so it would otherwise never
  // appear here at all.
  const RET_VIEWS = [
    ["watch30", "Most watched · 30d"],
    ["watch7", "Most watched · 7d"],
    ["pub14", "Published · last 2 weeks"],
    ["pub7", "Published · last week"],
  ];
  const cohortById = {};
  cohort.forEach((v) => { cohortById[v.video_id] = v; });
  const minsFor = (id, key) => ((cohortById[id] || {})[key] || {}).watch_min || 0;
  // Anchored to the data's own window end, not the browser clock — a dashboard
  // opened weeks later must still describe the run it belongs to.
  const windowEnd = (recent_totals.window || {}).end || (meta.recent_window || {}).end || null;
  const daysBefore = (n) => {
    if (!windowEnd) return null;
    const d = new Date(windowEnd + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - n);
    return d.toISOString().slice(0, 10);
  };
  const pubCutoff = retView === "pub14" ? daysBefore(14) : retView === "pub7" ? daysBefore(7) : null;
  const watchKey = retView === "watch7" ? "week" : "recent";

  let retPool = retentionRows;
  if (pubCutoff) {
    retPool = retentionRows.filter((r) => {
      const pub = (cohortById[r.video_id] || {}).published;
      return pub && pub.slice(0, 10) >= pubCutoff;
    });
  }
  // Select the twelve by watch time FIRST, then re-order them. Sorting all 114
  // by retention instead would surface videos with excellent curves and almost
  // no viewers — a 100% hook on nine views is noise, not a finding. The set
  // stays the videos that matter; only the order changes.
  const retTop = [...retPool]
    .sort((a, b) => minsFor(b.video_id, watchKey) - minsFor(a.video_id, watchKey))
    .slice(0, 12)
    .map((r) => ({ ...r,
      recent_watch_min: minsFor(r.video_id, watchKey),
      published: (cohortById[r.video_id] || {}).published || null }));

  const worstHooks = retSort
    ? [...retTop].sort((a, b) => {
        const av = a[retSort.key], bv = b[retSort.key];
        // Missing curves sort last in both directions rather than pretending to
        // be zero, which would read as "lost everyone".
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        return retSort.dir === "asc" ? av - bv : bv - av;
      })
    : retTop;

  const sortHeader = (key, label) => {
    const active = retSort && retSort.key === key;
    return (
      <button
        onClick={() => setRetSort(
          !active ? { key, dir: "desc" }
          : retSort.dir === "desc" ? { key, dir: "asc" }
          : null)}
        title={active
          ? (retSort.dir === "desc" ? "Highest first — click for lowest first"
                                    : "Lowest first — click to clear")
          : "Sort by this column"}
        style={{ background: "none", border: 0, padding: 0, cursor: "pointer",
                 font: "inherit", color: "inherit", letterSpacing: "inherit",
                 textTransform: "inherit", opacity: active ? 1 : 0.75 }}
      >
        {label}{active ? (retSort.dir === "desc" ? " ▼" : " ▲") : " ⇅"}
      </button>
    );
  };

  return (
    <>
      <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap",
                    marginBottom: 14 }}>
        <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: 0.5, color: C.muted,
                       textTransform: "uppercase" }}>Category</span>
        {catList.map((c) => (
          <button
            key={c}
            onClick={() => setCat(c)}
            aria-pressed={cat === c}
            style={{ border: `1px solid ${cat === c ? C.accent : C.border}`, borderRadius: 6,
                     padding: "5px 11px", cursor: "pointer", fontSize: 11.5,
                     background: cat === c ? C.accent : C.white,
                     color: cat === c ? C.white : C.muted,
                     fontWeight: cat === c ? 700 : 400,
                     display: "flex", alignItems: "center", gap: 6 }}
          >
            {c !== "All" && <span style={{ width: 8, height: 8, borderRadius: 2,
                                           background: VIDEO_CAT_COLORS[c] || C.muted }} />}
            {c}
          </button>
        ))}
        {!isAll && (
          <span style={{ fontSize: 11.5, color: C.muted }}>
            everything below is scoped to {cat}
          </span>
        )}
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
        <TrendChart title="Engaged views" metricKey="engaged_views"
                    allWeekly={trend} allMonthly={trend_monthly}
                    byCategory={trend_by_category} cat={cat}
                    yMaxWeek={yMax.engaged_views[0]} yMaxMonth={yMax.engaged_views[1]} />
        <TrendChart title="Minutes watched" metricKey="watch_minutes"
                    allWeekly={trend} allMonthly={trend_monthly}
                    byCategory={trend_by_category} cat={cat}
                    yMaxWeek={yMax.watch_minutes[0]} yMaxMonth={yMax.watch_minutes[1]}
                    format={(v) => `${Math.round(v).toLocaleString()} min`} />
        <TrendChart title="New subscribers" metricKey="subs_gained"
                    allWeekly={trend} allMonthly={trend_monthly}
                    byCategory={trend_by_category} cat={cat}
                    yMaxWeek={yMax.subs_gained[0]} yMaxMonth={yMax.subs_gained[1]}
                    format={(v) => `+${v.toLocaleString()}`} />
      </div>

      <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 18 }}>
        <MetricCard periodLabel="vs prior 30d" label="Watch time · 30 days" value={`${catKpi.watch_hours}h`}
                    change={catKpi.watch_hours_wow ?? undefined}
                    sub={catKpi.window_label} />
        <MetricCard periodLabel="vs prior 30d" label="Engaged views · 30 days" value={(catKpi.engaged_views || 0).toLocaleString()}
                    change={catKpi.engaged_views_wow ?? undefined}
                    sub={paidSub} />
        <MetricCard periodLabel="vs prior 30d"
                    label={`Subscribers · 30 days${subsAreAttributed ? " (attributed)" : ""}`}
                    hint={subsAreAttributed
                      ? "Only subscribers YouTube ties to a video in this category. The channel gained more than the categories add up to."
                      : "Channel total, including subscribers not tied to any video."}
                    value={`+${(catKpi.subs_gained || 0).toLocaleString()}`}
                    change={catKpi.subs_wow ?? undefined} sub="vs prior 30 days" />
        <MetricCard label="Median hook rate"
                    value={catKpi.median_hook_30s != null ? catKpi.median_hook_30s.toFixed(2) : "—"}
                    sub="retention at 0:30" />
        <MetricCard label="Videos active · 30 days" value={catKpi.videos_active || 0}
                    sub={isAll ? "earned a view in the window" : "in this category"} />
      </div>

      <div style={{ ...card({ padding: "10px 14px", marginBottom: 22, background: "#FFF9E6" }),
                    fontSize: 12, color: C.muted, lineHeight: 1.5 }}>
        All figures use <strong>engaged views</strong>, not raw views — YouTube counts a Shorts-feed
        swipe-past as a view but measures watch percentage only over engaged playbacks, so raw views
        overstate attention on Shorts roughly threefold.
        {meta.ctr_available === false && <> <strong>CTR is not shown</strong>: the Analytics API has no
        impressions metric, so click-through rate exists only in YouTube Studio.</>}
        {meta.categories_inferred && <> Podcast clips are <strong>inferred</strong> from episode titles
        because the Shorts playlist is incompletely maintained — keeping that playlist current would
        make this exact.</>}
      </div>

      <Section title={formatWindow === "recent"
        ? "What to produce — last 30 days"
        : "What to produce — each video's first 28 days"}>
        <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap",
                      marginBottom: 10 }}>
          <div style={{ display: "flex", border: `1px solid ${C.border}`, borderRadius: 6,
                        overflow: "hidden" }}>
            {[["recent", "Last 30 days"], ["cohort", "First 28 days"]].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setFormatWindow(k)}
                aria-pressed={formatWindow === k}
                style={{ border: 0, cursor: "pointer", fontSize: 11.5, padding: "5px 11px",
                         background: formatWindow === k ? C.accent : C.white,
                         color: formatWindow === k ? C.white : C.muted,
                         fontWeight: formatWindow === k ? 700 : 400 }}
              >
                {label}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, flex: "1 1 320px" }}>
            {formatWindow === "recent"
              ? <>One 30-day window ({catKpi.window_label}), so these hours add up to the
                  Watch time card above.</>
              : <>Each video measured over its <strong>first 28 days after publish</strong>,
                  summed across every video ever published. That is a launch-quality view, not
                  a time window — the hours total far more than any 30-day figure because they
                  accumulate years of output.</>}
          </div>
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>
          Subs per 1k engaged views is the clearest signal of business value.
          <strong> Total watch / video</strong> is the median video's watch time summed across
          all its viewers; <strong>Watched per viewer</strong> is how long one person stayed,
          which is what "% of video watched" derives from.
          This table always shows every category — comparing them is its whole purpose — so the
          category filter highlights a row here rather than hiding the others.
        </div>
        <Table
          headers={["Category", "Videos", "Engaged views", "Total watch time",
                    "Total watch / video", "Watched per viewer", "% of video watched",
                    "Subs", "Subs / 1k", "Saves"]}
          rows={shownFormats.map((f) => [
            <span style={{ display: "flex", alignItems: "center", gap: 6,
                           fontWeight: f.category === cat ? 700 : 400,
                           color: f.category === cat ? C.accent : "inherit" }}>
              <span style={{ width: 9, height: 9, borderRadius: 2, background: VIDEO_CAT_COLORS[f.category] || C.muted }} />
              {f.category}
              {f.category === cat && <span style={{ fontSize: 10, color: C.muted }}>(filtered)</span>}
            </span>,
            f.videos,
            (f.engaged_views || 0).toLocaleString(),
            `${f.watch_hours}h`,
            fmtMinutes(f.median_total_watch_min),
            fmtClock(f.median_avg_duration_s),
            `${f.median_pct}%`,
            f.subs,
            <strong style={{ color: f.subs_per_1k >= 8 ? C.success : f.subs_per_1k < 2 ? C.danger : C.primary }}>
              {f.subs_per_1k}
            </strong>,
            f.saves == null ? <span style={{ color: C.muted }}>—</span> : f.saves,
          ])}
        />
      </Section>

      <Section title={`Where the attention goes — ${scatterWindowLabel}`}>
        <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap",
                      marginBottom: 10 }}>
          <div style={{ display: "flex", border: `1px solid ${C.border}`, borderRadius: 6,
                        overflow: "hidden" }}>
            {[["cohort", "First 28 days"], ["recent", "Last 30 days"],
              ["week", "Last 7 days"]].map(([k, label]) => (
              <button
                key={k}
                onClick={() => setScatterWindow(k)}
                aria-pressed={scatterWindow === k}
                style={{ border: 0, cursor: "pointer", fontSize: 11.5, padding: "5px 11px",
                         background: scatterWindow === k ? C.accent : C.white,
                         color: scatterWindow === k ? C.white : C.muted,
                         fontWeight: scatterWindow === k ? 700 : 400 }}
              >
                {label}
              </button>
            ))}
          </div>
          <div style={{ fontSize: 12.5, color: C.muted, flex: "1 1 300px" }}>
            {scatterWindow === "cohort"
              ? "Each dot is one video measured at 28 days old — fair for comparing launches regardless of publish date."
              : scatterWindow === "week"
              ? `Each dot is one video's activity in the week ${weekWindow}. A single week is a small
                 sample — most videos earn only a few minutes, so read the shape, not any one dot.`
              : `Each dot is one video's activity in ${recentWindow}, whatever its age — what is drawing attention right now.`}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={320}>
          <ScatterChart margin={{ top: 4, right: 20, bottom: 30, left: 4 }}>
            <CartesianGrid stroke={C.border} />
            <XAxis type="number" dataKey="mins" name="Length" tick={{ fontSize: 11 }} stroke={C.muted}
                   height={44}
                   label={{ value: "video length (minutes)", position: "insideBottom",
                            offset: -18, fontSize: 11, fill: C.muted }} />
            <YAxis type="number" dataKey="watch" name="Watch min" tick={{ fontSize: 11 }} stroke={C.muted}
                   width={78}
                   label={{ value: `watch minutes (${scatterWindowLabel})`,
                            angle: -90, position: "insideLeft", offset: 4,
                            style: { fontSize: 11, fill: C.muted, textAnchor: "middle" } }} />
            <ZAxis range={[45, 45]} />
            <RTooltip
              content={({ active, payload }) => {
                if (!active || !payload || !payload.length) return null;
                const d = payload[0].payload;
                return (
                  <div style={{ ...card({ padding: 8 }), fontSize: 12, maxWidth: 260 }}>
                    <div style={{ fontWeight: 600, marginBottom: 3 }}>{d.title}</div>
                    <div style={{ color: C.muted }}>{d.category} · {fmtClock(d.length_s)} long</div>
                    <div>{Math.round(d.watch)} watch-min · {d.engaged.toLocaleString()} engaged · {d.pct}% watched</div>
                  </div>
                );
              }}
            />
            <Legend verticalAlign="top" align="left" height={30}
                    wrapperStyle={{ fontSize: 12, paddingBottom: 8 }} />
            {Object.keys(VIDEO_CAT_COLORS).map((cat2) => {
              const pts = (isAll ? scatterSource
                                 : scatterSource.filter((v) => v.category === cat))
                .filter((v) => v.category === cat2 && v[scatterKey] && v.length_s)
                .map((v) => ({
                  mins: +(v.length_s / 60).toFixed(1), watch: v[scatterKey].watch_min,
                  engaged: v[scatterKey].engaged_views, pct: v[scatterKey].avg_pct,
                  title: v.title, category: v.category, length_s: v.length_s,
                }));
              if (!pts.length) return null;
              return <Scatter key={cat2} name={cat2} data={pts} fill={VIDEO_CAT_COLORS[cat2]} />;
            })}
          </ScatterChart>
        </ResponsiveContainer>

        {hidePaidOutlier && paidOutlier && (
          <div style={{ fontSize: 12, color: C.muted, marginTop: 8, paddingLeft: 2,
                        borderLeft: `2px solid ${C.border}`, paddingTop: 2, paddingBottom: 2 }}>
            <strong>Excluded:</strong> “{paidOutlier.title}”. Its watch time came from a paid
            campaign, not organic reach — it accounts for{" "}
            {paidOutlier.day28 ? "42.9% of first-28-day" : ""}
            {paidOutlier.day28 && paidOutlier.recent ? " and " : ""}
            {paidOutlier.recent ? "72.8% of last-30-day" : ""} watch minutes, roughly 19× the
            next video, and the campaign days ran 90–95% paid. Leaving it in compressed every
            other video onto the axis. It is <em>included</em> in the Last 7 days view, which
            post-dates the campaign. The pie charts below apply the same exclusion.
          </div>
        )}

        <div style={{ fontSize: 12.5, color: C.muted, margin: "18px 0 8px" }}>
          The same window split by category. Note how differently the three metrics
          distribute — the format that wins reach is not the one that wins attention.
          Each slice is listed with its share and value beneath the chart, because six
          colours cannot be told apart reliably at a glance.
        </div>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
          <CategoryPie title="Engaged views" rows={pieEngaged} total={sumOf(pieEngaged)}
                       highlight={cat} />
          <CategoryPie title="Minutes watched" rows={pieWatch} total={sumOf(pieWatch)}
                       highlight={cat} format={(v) => `${Math.round(v).toLocaleString()} min`} />
          <CategoryPie title="New subscribers" rows={pieSubs} total={sumOf(pieSubs)}
                       highlight={cat} format={(v) => `+${v.toLocaleString()}`} />
        </div>
      </Section>

      <Section title="Retention — fix the opening, not the length">
        <div style={{ display: "flex", border: `1px solid ${C.border}`, borderRadius: 6,
                      overflow: "hidden", width: "fit-content", marginBottom: 10,
                      flexWrap: "wrap" }}>
          {RET_VIEWS.map(([k, label]) => (
            <button
              key={k}
              onClick={() => setRetView(k)}
              aria-pressed={retView === k}
              style={{ border: 0, cursor: "pointer", fontSize: 11.5, padding: "5px 11px",
                       background: retView === k ? C.accent : C.white,
                       color: retView === k ? C.white : C.muted,
                       fontWeight: retView === k ? 700 : 400 }}
            >
              {label}
            </button>
          ))}
        </div>
        <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>
          {pubCutoff
            ? <>Everything published since <strong>{pubCutoff}</strong>
                {worstHooks.length ? <>, ordered by watch time in the last 30 days</> : null}.
                This view does <em>not</em> rank by attention — a new video cannot out-watch the
                back catalogue, so it would never surface in the lists above. Small windows mean
                small samples: read the curve shape, not the exact numbers.</>
            : <>The twelve videos with the most watch time in the {retView === "watch7"
                ? "last 7 days" : "last 30 days"}, most-watched first.</>}
          {" "}A low hook with a flat curve afterwards means the opening is losing people who would
          otherwise have stayed — shortening the video would not help.
          {" "}Click <strong>@25%</strong>, <strong>@50%</strong> or <strong>@75%</strong> to
          re-order these twelve by how many viewers are still watching at that point — once for
          highest first, again for lowest first, a third time to clear. Sorting re-orders this
          set rather than picking a new one, so a video with a perfect curve and nine viewers
          cannot displace one that is actually being watched.
          {retSort && (
            <> Currently sorted by <strong>{retSort.key.replace("ret_", "")}%</strong>,
              {retSort.dir === "desc" ? " highest retention first" : " lowest retention first"}.</>
          )}
        </div>
        {pubCutoff && worstHooks.length === 0 && (
          <div style={{ ...card({ padding: 14 }), fontSize: 12.5, color: C.muted }}>
            No videos published since {pubCutoff} have a retention curve yet. Curves are captured
            once a video has enough watch data, so the newest uploads appear here after a few days.
          </div>
        )}
        <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "flex-start" }}>
          <div style={{ flex: "1 1 420px", minWidth: 320 }}>
            <Table
              compact
              headers={["Video",
                        retView === "watch7" ? "Watch min (7d)" : "Watch min (30d)",
                        ...(pubCutoff ? ["Published"] : []),
                        "Length", "Hook 0:30",
                        sortHeader("ret_25", "@25%"),
                        sortHeader("ret_50", "@50%"),
                        sortHeader("ret_75", "@75%")]}
              rows={worstHooks.map((r) => [
                <button
                  onClick={() => setSelected(r)}
                  style={{ background: "none", border: 0, padding: 0, textAlign: "left", cursor: "pointer",
                           color: sel && sel.video_id === r.video_id ? C.accent : C.primary,
                           fontWeight: sel && sel.video_id === r.video_id ? 700 : 400, fontSize: 12 }}
                >
                  {(r.title || r.video_id).slice(0, 46)}
                </button>,
                <span style={{ fontVariantNumeric: "tabular-nums", fontWeight: 600 }}>
                  {Math.round(r.recent_watch_min).toLocaleString()}
                </span>,
                ...(pubCutoff
                  ? [<span style={{ fontVariantNumeric: "tabular-nums", fontSize: 11.5 }}>
                       {r.published ? r.published.slice(0, 10) : "—"}
                     </span>]
                  : []),
                fmtClock(r.length_s),
                <strong style={{ color: hookColor(r.hook_30s) }}>
                  {r.hook_30s != null ? r.hook_30s.toFixed(2) : "—"}
                </strong>,
                r.ret_25 != null ? r.ret_25.toFixed(2) : "—",
                r.ret_50 != null ? r.ret_50.toFixed(2) : "—",
                r.ret_75 != null ? r.ret_75.toFixed(2) : "—",
              ])}
            />
          </div>
          <div style={{ flex: "1 1 380px", minWidth: 320, ...card({ padding: 12 }) }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: C.primary, marginBottom: 2 }}>
              {sel ? (sel.title || sel.video_id).slice(0, 52) : "Select a video"}
            </div>
            {sel && (
              <div style={{ fontSize: 11.5, color: C.muted, marginBottom: 6 }}>
                {sel.category} · {fmtClock(sel.length_s)} · dashed line is the category median
              </div>
            )}
            <VideoRetentionCurve video={sel} peerMedian={sel ? peerMedianFor(sel.category) : null} />
          </div>
        </div>
      </Section>

      <Section title="Outliers — what produced the spikes">
        <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>
          Video-weeks that stand out on any of the three metrics above, newest week first so
          spikes in the same month group together — the first week of each month is bolded.
          <strong> % of week</strong> is
          this video's share of the channel total for that week, which is what actually explains a
          spike in the charts. <strong>vs its own typical week</strong> separates a real spike from a
          large evergreen video that is always big.
        </div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 10 }}>
          {["All", "Engaged views", "Minutes watched", "New subscribers"].map((m) => (
            <button
              key={m}
              onClick={() => setOutlierMetric(m)}
              aria-pressed={outlierMetric === m}
              style={{ border: `1px solid ${outlierMetric === m ? C.accent : C.border}`,
                       borderRadius: 6, padding: "5px 11px", cursor: "pointer", fontSize: 11.5,
                       background: outlierMetric === m ? C.accent : C.white,
                       color: outlierMetric === m ? C.white : C.muted,
                       fontWeight: outlierMetric === m ? 700 : 400 }}
            >
              {m}
            </button>
          ))}
        </div>
        {shownOutliers.length === 0 ? (
          <div style={{ fontSize: 13, color: C.muted, padding: 12 }}>
            No outliers on this metric — no single video dominated a week.
          </div>
        ) : (
          <Table
            compact
            headers={["Metric", "Video", "Category", "Length", "Week ending", "Value",
                      "% of week", "vs its own typical week", "Traffic"]}
            rows={shownOutliers.map((o, i) => [
              <span style={{ fontSize: 11.5, color: C.muted }}>{o.metric}</span>,
              <a href={safeHref(`https://www.youtube.com/watch?v=${o.video_id}`)}
                 target="_blank" rel="noopener noreferrer"
                 style={{ color: C.primary, textDecoration: "none" }}>
                {(o.title || o.video_id).slice(0, 42)}
              </a>,
              <span style={{ display: "flex", alignItems: "center", gap: 5, fontSize: 11.5 }}>
                <span style={{ width: 8, height: 8, borderRadius: 2,
                               background: VIDEO_CAT_COLORS[o.category] || C.muted }} />
                {o.category}
              </span>,
              fmtClock(o.length_s),
              (() => {
                const prev = shownOutliers[i - 1];
                const newMonth = !prev || prev.week_end.slice(0, 7) !== o.week_end.slice(0, 7);
                return (
                  <span style={{ fontVariantNumeric: "tabular-nums",
                                 fontWeight: newMonth ? 700 : 400,
                                 color: newMonth ? C.primary : C.muted }}>
                    {o.week_end}
                  </span>
                );
              })(),
              <strong>{o.value.toLocaleString()}</strong>,
              <span style={{ color: o.share_of_week >= 30 ? C.danger : C.primary, fontWeight: 600 }}>
                {o.share_of_week}%
              </span>,
              o.weeks_live <= 1
                ? <span style={{ color: C.muted }}>debut week</span>
                : (o.vs_own_typical ? `${o.vs_own_typical}x` : "—"),
              paidWeeks[o.week_end]
                ? <span style={{ color: C.danger, fontWeight: 600 }}>{paidWeeks[o.week_end]}% paid</span>
                : <span style={{ color: C.muted }}>organic</span>,
            ])}
          />
        )}
      </Section>

      <Section title="Reference — what good looks like at each length">
        <div style={{ fontSize: 12.5, color: C.muted, marginBottom: 10 }}>
          Our own day-28 medians. Judge a video against its band, never against a flat number:
          % watched falls mechanically as length rises, so 50% is unremarkable for a Short and
          exceptional for anything over three minutes.
        </div>
        <button
          onClick={() => setShowBench((s) => !s)}
          style={{ background: "none", border: `1px solid ${C.border}`, borderRadius: 6,
                   padding: "6px 10px", cursor: "pointer", fontSize: 12, color: C.primary, marginBottom: 10 }}
        >
          {showBench ? "Hide" : "Show"} benchmark table
        </button>
        {showBench && (
          <Table
            headers={["Length band", "Videos", "Median % watched", "Top quartile", "Top 10%",
                      "Watched per viewer", "Total watch / video"]}
            rows={benchmarks.map((b) => [
              b.band, b.videos, `${b.median_pct}%`, `${b.p75_pct}%`, `${b.p90_pct}%`,
              fmtClock(b.median_avg_duration_s), fmtMinutes(b.median_total_watch_min),
            ])}
          />
        )}
      </Section>
    </>
  );
}

// Primary tabs carry the decision-layer story (Strategy first). Everything else is
// reference material reachable from the "More ▾" drawer. The Opportunities tab was
// retired into Strategy, so it no longer appears here.
// Compact tooltip for the stacked charts.
//
// Recharts' default lists EVERY series including the zeros, which on a 13-
// section stack produced a box taller than the chart, drifting over the legend
// and semi-transparent enough to read through. This one drops zero rows, sorts
// by size, tightens the leading, is fully opaque, and totals at the foot.
function StackTooltip({ active, payload, label }) {
  if (!active || !payload || !payload.length) return null;
  const rows = payload
    .filter((p) => (p.value || 0) > 0)
    .sort((a, b) => (b.value || 0) - (a.value || 0));
  const total = payload.reduce((n, p) => n + (p.value || 0), 0);
  if (!total) return null;
  const line = { display: "flex", justifyContent: "space-between", gap: 14,
                 lineHeight: 1.3 };
  return (
    <div style={{
      background: C.white, border: `1px solid ${C.border}`, borderRadius: 6,
      padding: "7px 9px", fontSize: 11, color: C.primary, minWidth: 150,
      maxHeight: 260, overflowY: "auto",
      boxShadow: "0 3px 12px rgba(0,0,0,0.16)",
    }}>
      <div style={{ fontWeight: 700, marginBottom: 4 }}>{label}</div>
      {rows.map((p) => (
        <div key={p.name} style={line}>
          <span style={{ color: p.color, whiteSpace: "nowrap" }}>
            <span style={{ display: "inline-block", width: 7, height: 7, borderRadius: 1,
                           background: p.color, marginRight: 5 }} />
            {p.name}
          </span>
          <span style={{ fontVariantNumeric: "tabular-nums" }}>
            {(p.value || 0).toLocaleString()}
          </span>
        </div>
      ))}
      <div style={{ ...line, borderTop: `1px solid ${C.border}`, marginTop: 4,
                    paddingTop: 3, fontWeight: 700 }}>
        <span>Total</span>
        <span style={{ fontVariantNumeric: "tabular-nums" }}>{total.toLocaleString()}</span>
      </div>
    </div>
  );
}


// ── Plausible vs Google Search Console ─────────────────────────────────────
// Both sources on the SAME Mon-Sun weeks (config.report_week). The like-for-
// like pair is GSC clicks to the hosts Plausible runs on vs Plausible visits
// in the Organic Search channel from Google. Plausible's "Google" source alone
// also carries Google Ads clicks, and its headline total carries every channel,
// which is why "Plausible up, GSC down" usually is not a contradiction.
const SA_SITE_LABELS = { all: "Both sites", "growthbook.io": "growthbook.io", "docs.growthbook.io": "Docs" };
const SA_VERDICTS = {
  agree:        { bg: "#E9F7EF", fg: "#1E8449", label: "Sources agree" },
  mixed:        { bg: "#FEF9E7", fg: "#9A7D0A", label: "Mixed signal" },
  disagree:     { bg: "#FDEDEC", fg: "#C0392B", label: "Sources disagree" },
  incomplete:   { bg: "#F0F2F5", fg: "#6C757D", label: "Incomplete" },
  insufficient: { bg: "#F0F2F5", fg: "#6C757D", label: "Not enough history" },
};
const SA_MONTHS = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const saDay = (iso) => { const [, m, d] = (iso || "").split("-"); return iso ? `${SA_MONTHS[+m - 1]} ${+d}` : ""; };
const saPct = (cur, prev) => (cur == null || !prev) ? null : Math.round((cur - prev) / prev * 1000) / 10;

function SaPct({ p }) {
  if (p == null) return <span style={{ color: C.muted }}>–</span>;
  const col = p > 0 ? C.success : p < 0 ? C.danger : C.muted;
  return <span style={{ color: col, fontVariantNumeric: "tabular-nums" }}>{p > 0 ? "+" : ""}{p}%</span>;
}

function SearchAlignmentPanel({ sa }) {
  const [site, setSite] = useState("all");
  const [showTotal, setShowTotal] = useState(false);
  // Last 4 weeks by default: one week is noisy, four is the comparison worth
  // reading first. Reports without 4-week data fall back to the week (is4w).
  const [span, setSpan] = useState("4w");   // week | 4w
  if (!sa || !sa.series || !(sa.series.all || []).length) return null;

  // 4-week view: the same comparison over consecutive 28-day periods of whole
  // Mon-Sun weeks (search_alignment._blocks). Older payloads lack it.
  const has4w = !!(sa.series_4w && (sa.series_4w.all || []).length);
  const is4w = span === "4w" && has4w;
  const per = is4w ? "vs prior 4 wks" : "WoW";
  const weeklyRows = sa.series[site] || [];
  const rows = is4w ? (sa.series_4w[site] || []) : weeklyRows;
  const diag = ((is4w ? sa.latest_4w : sa.latest) || {})[site] || {};
  const v = SA_VERDICTS[diag.verdict] || SA_VERDICTS.incomplete;
  const wow = diag.wow_pct || {};
  const cur = diag.current || {};
  const flat = sa.flat_pct || 2;
  const dir = (p) => p == null ? null : Math.abs(p) < flat ? "flat" : p > 0 ? "up" : "down";
  const fmtN = (n) => n == null ? "–" : n.toLocaleString();

  const chart = weeklyRows.map(r => ({
    week: saDay(r.week_start), gsc: r.gsc_clicks, plg: r.pl_google_organic, plt: r.pl_total,
  }));
  const table = rows.map((r, i) => {
    const p = rows[i - 1] || {};
    const wg = saPct(r.gsc_clicks, p.gsc_clicks), wp = saPct(r.pl_google_organic, p.pl_google_organic);
    const wt = saPct(r.pl_total, p.pl_total);
    // Same rule as search_alignment._diagnose: opposite directions AND more
    // than 5 points apart. Smaller gaps are noise, not disagreement.
    const split = dir(wg) && dir(wp) && dir(wg) !== "flat" && dir(wp) !== "flat"
      && dir(wg) !== dir(wp) && Math.abs(wg - wp) > 5;
    const totalOpp = dir(wt) && dir(wg) && dir(wt) !== "flat" && dir(wt) !== dir(wg);
    return { r, wg, wp, wt, split, totalOpp };
  }).reverse();

  const drivers = (diag.drivers || []).filter(x => x.delta).slice(0, 6);
  const dMax = Math.max(1, ...drivers.map(x => Math.abs(x.delta)));
  const btn = (active) => ({
    padding: "4px 12px", fontSize: 12, borderRadius: 14, cursor: "pointer",
    border: `1px solid ${active ? C.accent : C.border}`, background: active ? C.accent : C.white,
    color: active ? C.white : C.primary, fontWeight: active ? 700 : 400,
  });

  return (
    <Section title="Plausible vs Google Search Console">
     <div style={{ textAlign: "left" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8, marginBottom: 12 }}>
        {(sa.sites || []).map(s => (
          <button key={s} style={btn(site === s)} onClick={() => setSite(s)}>{SA_SITE_LABELS[s] || s}</button>
        ))}
        {has4w && <span style={{ width: 1, height: 20, background: C.border, margin: "0 4px" }} />}
        {has4w && <button style={btn(span === "week")} onClick={() => setSpan("week")}>Week</button>}
        {has4w && <button style={btn(span === "4w")} onClick={() => setSpan("4w")}>Last 4 weeks</button>}
        <span style={{ fontSize: 12, color: C.muted, marginLeft: "auto" }}>
          Both sources: {is4w ? "" : "week of "}<b>{saDay(diag.week_start)} – {saDay(diag.week_end)}</b>
          {is4w ? " (28 days, Mon–Sun weeks), vs the 28 days before" : " (Mon–Sun), vs the week before"}
        </span>
      </div>

      <div style={{ ...card({ padding: "14px 18px", marginBottom: 14, background: v.bg, borderColor: v.fg }) }}>
        <div style={{ fontSize: 12, fontWeight: 700, color: v.fg, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6 }}>
          {v.label}{diag.tracking_flag ? " · possible tracking change" : ""}
        </div>
        <ul style={{ margin: 0, paddingLeft: 18, fontSize: 13, color: C.primary, lineHeight: 1.55 }}>
          {(diag.sentences || []).map((s, i) => <li key={i}>{s}</li>)}
        </ul>
        {(sa.errors || []).length > 0 && (
          <div style={{ fontSize: 12, color: C.danger, marginTop: 6 }}>
            Partial data this run: {sa.errors.join("; ")}
          </div>
        )}
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginBottom: 16 }}>
        <MetricCard label="GSC clicks" value={fmtN(cur.gsc_clicks)} change={wow.gsc_clicks ?? undefined} periodLabel={per}
          sub="Google organic, hosts Plausible measures"
          hint="Search Console clicks to www.growthbook.io / docs.growthbook.io pages. Other subdomains (app, linen, status) are excluded because Plausible cannot see them." />
        <MetricCard label="Plausible · Google organic" value={fmtN(cur.pl_google_organic)} change={wow.pl_google_organic ?? undefined} periodLabel={per}
          sub="The like-for-like number"
          hint="Plausible visits in the Organic Search channel whose source is Google. Excludes Google Ads, which Plausible's plain 'Google' source includes." />
        <MetricCard label="Plausible · all search" value={fmtN(cur.pl_organic_search)} change={wow.pl_organic_search ?? undefined} periodLabel={per}
          sub="Adds Bing, DuckDuckGo, Ecosia…" />
        <MetricCard label="Plausible · all traffic" value={fmtN(cur.pl_total)} change={wow.pl_total ?? undefined} periodLabel={per}
          sub="Every channel: direct, referral, AI, paid…" />
        <MetricCard label="Capture rate" value={diag.capture_pct != null ? `${diag.capture_pct}%` : "–"}
          sub={diag.capture_baseline_pct != null ? `usual ${diag.capture_baseline_pct}%` : "Plausible Google ÷ GSC"}
          hint="Plausible Google-organic visits as a share of GSC clicks. Ad blockers and repeat clicks keep it below 100%. It should be steady; a sudden move means tracking changed, not traffic." />
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 2fr) minmax(0, 1fr)", gap: 16, marginBottom: 16 }}>
        <div style={{ ...card({ padding: "12px 12px 4px" }) }}>
          <div style={{ display: "flex", alignItems: "center", marginBottom: 6 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>Weekly: GSC clicks vs Plausible Google organic</div>
            <label style={{ marginLeft: "auto", fontSize: 12, color: C.muted, cursor: "pointer" }}>
              <input type="checkbox" checked={showTotal} onChange={e => setShowTotal(e.target.checked)} style={{ marginRight: 4 }} />
              Plausible all traffic (right axis)
            </label>
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={chart} margin={{ top: 6, right: showTotal ? 8 : 16, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEE" />
              <XAxis dataKey="week" tick={{ fontSize: 11 }} />
              <YAxis yAxisId="l" tick={{ fontSize: 11 }} width={48} />
              {showTotal && <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11 }} width={52} />}
              <RTooltip formatter={(val, name) => [val == null ? "–" : val.toLocaleString(), name]} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line yAxisId="l" type="monotone" dataKey="gsc" name="GSC clicks" stroke="#4285F4" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
              <Line yAxisId="l" type="monotone" dataKey="plg" name="Plausible Google organic" stroke="#F5A15C" strokeWidth={2} dot={{ r: 2 }} isAnimationActive={false} />
              {showTotal && <Line yAxisId="r" type="monotone" dataKey="plt" name="Plausible all traffic" stroke="#8E9BAA" strokeDasharray="4 3" strokeWidth={1.5} dot={false} isAnimationActive={false} />}
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div style={{ ...card({ padding: "12px 14px" }) }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.primary, marginBottom: 2 }}>What moved Plausible's total</div>
          <div style={{ fontSize: 11, color: C.muted, marginBottom: 10 }}>Visits by channel, change vs {is4w ? "the prior 4 weeks" : "the week before"}</div>
          {drivers.length === 0 && <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>No prior week to compare.</div>}
          {drivers.map(x => {
            const w = Math.abs(x.delta) / dMax * 50;
            const pos = x.delta > 0;
            return (
              <div key={x.channel} style={{ display: "flex", alignItems: "center", gap: 6, marginBottom: 6, fontSize: 12 }}>
                <div style={{ width: 96, textAlign: "right", color: x.channel === "Organic Search" ? C.primary : C.muted,
                              fontWeight: x.channel === "Organic Search" ? 700 : 400, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{x.channel}</div>
                <div style={{ flex: 1, position: "relative", height: 16 }}>
                  <div style={{ position: "absolute", left: "50%", top: 0, bottom: 0, width: 1, background: C.border }} />
                  <div style={{ position: "absolute", top: 2, height: 12, borderRadius: 3,
                                left: pos ? "50%" : `${50 - w}%`, width: `${w}%`,
                                background: pos ? C.success : C.danger, opacity: 0.8 }} />
                </div>
                <div style={{ width: 52, textAlign: "right", fontVariantNumeric: "tabular-nums", color: pos ? C.success : C.danger }}>
                  {pos ? "+" : ""}{x.delta.toLocaleString()}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <DataTable compact
        headers={is4w
          ? ["4 weeks (Mon–Sun)", "GSC clicks", "Change", "Plausible Google organic", "Change", "Capture", "Plausible all traffic", "Change"]
          : ["Week (Mon–Sun)", "GSC clicks", "WoW", "Plausible Google organic", "WoW", "Capture", "Plausible all traffic", "WoW"]}
        rows={table.map(({ r, wg, wp, wt, split, totalOpp }) => [
          <span style={{ whiteSpace: "nowrap", fontWeight: split ? 700 : 400, color: split ? C.danger : C.primary }}
                title={split ? "GSC and Plausible Google organic moved in opposite directions in this period" : undefined}>
            {saDay(r.week_start)} – {saDay(r.week_end)}{split ? " ⚠" : ""}
          </span>,
          fmtN(r.gsc_clicks), <SaPct p={wg} />,
          fmtN(r.pl_google_organic), <SaPct p={wp} />,
          r.capture_pct != null ? `${r.capture_pct}%` : "–",
          fmtN(r.pl_total),
          <span title={totalOpp ? "Plausible's total moved differently from GSC: driven by non-search channels" : undefined}>
            <SaPct p={wt} />{totalOpp ? " ↔" : ""}
          </span>,
        ])} />
      <p style={{ fontSize: 11, color: C.muted, marginTop: 8, lineHeight: 1.5 }}>
        ⚠ = GSC and Plausible Google organic moved in opposite directions by more than 5 points.
        ↔ = Plausible's all-traffic total moved while GSC held flat or moved the other way (a non-search channel drove it).
        Changes under ±{flat}% count as flat. Plausible normally lands below GSC because ad blockers stop
        its script and one visit can follow several clicks; the capture rate should hold steady week to week.
        GSC clicks to subdomains Plausible does not run on (app, linen, status) are left out.
      </p>
     </div>
    </Section>
  );
}

// ── Last week's funnel on the shared Mon-Sun reporting week ────────────────
// Every tile here covers the SAME seven days (config.report_week): Google
// search clicks, site visits, sign-ups, demo requests, pipeline created. The
// quarterly charts below keep their fiscal-quarter weeks, which is right for a
// target ramp but not for reading one week top to bottom.
function WeekFunnelStrip({ rw, sa, signups }) {
  if (!rw || !rw.metrics) return null;
  const m = rw.metrics;
  const sameWeek = (a, b) => a === rw.week_start && b === rw.week_end;
  const saAll = sa && sa.latest && sa.latest.all;
  const saOk = saAll && sameWeek(saAll.week_start, saAll.week_end);
  const usd = (v) => v == null ? "—" : (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v).toLocaleString()}`);
  const n = (v) => v == null ? "—" : Math.round(v).toLocaleString();
  const pct = (cur, prev) => (cur == null || !prev) ? undefined : Math.round((cur - prev) / prev * 1000) / 10;
  const suOk = signups && sameWeek(signups.window_start, signups.window_end);
  const prevSu = signups && (signups.trend || []).filter(t => !t.overlap);
  const suPrior = prevSu && prevSu.length > 1 ? prevSu[prevSu.length - 2].total : null;
  return (
    <Section title="Last week, top to bottom">
      <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 12, textAlign: "left" }}>
        Week of <b>{saDay(rw.week_start)} – {saDay(rw.week_end)}</b> (Mon–Sun) vs the week before.
        Every tile covers the same seven days as the GSC vs Plausible tab.
      </p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>
        {saOk && <MetricCard label="Google search clicks" value={n(saAll.current.gsc_clicks)}
          change={saAll.wow_pct.gsc_clicks ?? undefined} sub="GSC, www + docs" />}
        {saOk && <MetricCard label="Site visits" value={n(saAll.current.pl_total)}
          change={saAll.wow_pct.pl_total ?? undefined} sub="Plausible, all channels" />}
        {signups && <MetricCard label="Sign-ups" value={n(signups.total)}
          change={suOk ? pct(signups.total, suPrior) : undefined}
          sub={suOk ? "New organizations" : `${saDay(signups.window_start)} – ${saDay(signups.window_end)} (not yet Mon–Sun)`}
          hint={suOk ? undefined : "The sign-ups sheet still uses Sunday-Saturday weeks. It switches when the Hex query is updated."} />}
        <MetricCard label="Demo requests" value={n(m.demo_requests.current)}
          change={m.demo_requests.wow_pct ?? undefined} sub={`${n(m.demo_requests.prior)} the week before`} />
        <MetricCard label="Pipeline created" value={usd(m.pipeline_created.current)}
          change={m.pipeline_created.wow_pct ?? undefined}
          sub={`${m.pipeline_created.count_current} SAO deals (${m.pipeline_created.count_prior} the week before)`} />
        {m.mqls && m.mqls.has_data && <MetricCard label="MQLs" value={n(m.mqls.current)}
          change={m.mqls.wow_pct ?? undefined} />}
      </div>
    </Section>
  );
}

// ── Summary (content-first) ──────────────────────────────────────────
// Answers "which content is growing traffic, which isn't, and where are we
// losing share" over the last 4 whole Mon-Sun weeks vs the 4 before. Data:
// content_summary.py. Homepage, pricing, product, landing pages and docs sit
// at the bottom as context because their traffic mostly follows things
// content does not control.
const CS_FLAG = {
  new: { label: "New", bg: "#E8F6EF", fg: C.success },
  declining: { label: "Declining 8 wks", bg: "#FDEDEC", fg: C.danger },
};
const csN = (n) => n == null ? "–" : n.toLocaleString();
const csDelta = (a, b) => {
  if (a == null || b == null) return <span style={{ color: C.muted }}>–</span>;
  const d = a - b, col = d > 0 ? C.success : d < 0 ? C.danger : C.muted;
  return <span style={{ color: col, fontVariantNumeric: "tabular-nums" }}>{d > 0 ? "+" : d < 0 ? "−" : ""}{Math.abs(d).toLocaleString()}</span>;
};
const csPts = (p) => p == null ? "–" : `${p > 0 ? "+" : p < 0 ? "−" : ""}${Math.abs(p)} pts`;

function CsNote({ children }) {
  return <div style={{ fontSize: 12, color: C.muted, margin: "8px 0 0", lineHeight: 1.5 }}>{children}</div>;
}

function CsPage({ r }) {
  const f = CS_FLAG[r.flag];
  return (
    <span>
      <a href={safeHref("www.growthbook.io" + r.path)} target="_blank" rel="noreferrer"
         style={{ color: C.primary, textDecoration: "none", wordBreak: "break-all" }}>{r.path}</a>
      {f && <span style={{ marginLeft: 6, fontSize: 10, fontWeight: 700, padding: "1px 6px", borderRadius: 8, background: f.bg, color: f.fg, whiteSpace: "nowrap" }}>{f.label}</span>}
    </span>
  );
}

// Conversion Details: which blog / Insights articles bring in visitors who
// convert, and whether one TYPE of article converts better than the others.
// Data: conversion_pages.py. Attribution is by entry page.
const CD_SALES = ["demo_request", "contact_sales", "live_demo"];
const cdDay = (s) => s ? new Date(s + "T00:00:00").toLocaleDateString("en-US",
  { month: "short", day: "numeric", year: "numeric" }) : "";
const cdRate = (v) => v == null ? "–" : v.toFixed(1);

const CD_PERIODS = [["1w", "Last week", 1], ["4w", "Last 4 weeks", 4], ["all", "Since sign-up tracking began", Infinity]];
const cdSum = (o) => o ? Object.values(o).reduce((a, b) => a + b, 0) : 0;
const cdAddDays = (iso, n) => { const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };

// How the self-host conversion works, shown where its numbers are: it is
// new, counted in every total, and a click rather than an install.
function SelfHostNote() {
  return (
    <div style={{ ...card({ padding: "9px 12px", background: "#F3F8F9" }), fontSize: 11,
                  lineHeight: 1.55, textAlign: "left", color: C.primary, marginBottom: 8 }}>
      <b>Self-host clicks</b> are clicks on a "self-host" button (most are on the pricing page) that
      send people to the instructions for installing open-source GrowthBook on their own servers.
      Plausible records them as the <b>Self-host Click</b> goal, tracked since <b>Dec 4, 2026</b>.
      They count as a conversion in every total and rate here and on the Conversions tab, credited to
      the page the visitor <b>landed on</b> (a click on /pricing by someone who came in on the home page
      counts for the home page). Like a sign-up click, it is a click, not a finished install: Plausible
      can't see what happens after it. Totals from the week of Nov 30 onward include about 20 self-host
      clicks a week that earlier weeks had no way to record, so a small rise from that week is partly
      the new tracking.
    </div>);
}

function ConversionDetailsPanel({ cp, cv, tc }) {
  const [per, setPer] = useState("4w");
  const [sec, setSec] = useState("all");
  const [typ, setTyp] = useState("all");
  const [showZero, setShowZero] = useState(false);
  if (!cp || !cp.groups) return null;
  const P = cp.period || {};
  const T = cp.totals || {};
  const groups = cp.groups;
  const typeLabel = Object.fromEntries(groups.map(g => [g.key, g.label]));
  const short = (u) => u.replace(/^\/(blog|insights)\//, "");
  // Reports before every page was fetched have no sections: their pages are
  // all articles, labelled by the URL's first segment.
  const sections = cp.sections || [];
  const secLabel = Object.fromEntries(sections.map(s => [s.key, s.label]));
  const isArticle = (p) => p.article ?? true;
  const pageName = (u) => u === "" ? "(entry page unknown)" : short(u);
  const AT = cp.all_totals;

  // Section figures for the chosen period come from the weekly entry-page
  // series the Conversions and Web Traffic tabs use, so they match those tabs
  // and can follow any run of complete weeks. Per-page data (below) is fetched
  // for the whole span since sign-up tracking began only.
  const cvS = (cv && cv.series) || {};
  const tcS = (tc && tc.series) || {};
  // Sign-up click tracking started on 2026-10-21; demo and sales forms go
  // back to 2026-09-02. Weeks before the first FULL week of sign-up data
  // would add visitors with no sign-up clicks to count and understate every
  // rate, so they are not offered.
  const totW = (cvS["growthbook.io|total"] || {}).week || [];
  const firstSu = totW.findIndex(p => cdSum((p.cells || {}).signup_click) > 0);
  const allWeeks = totW
    .filter((p, i) => firstSu >= 0 && i > firstSu && !p.partial && cdAddDays(p.period, 6) <= P.end)
    .map(p => p.period);
  const nW = (CD_PERIODS.find(x => x[0] === per) || CD_PERIODS[1])[2];
  const weeks = allWeeks.slice(-Math.min(nW, allWeeks.length));
  const wset = new Set(weeks);
  const secSum = (key) => {
    let signup = 0, selfhost = 0, sales = 0, visitors = 0;
    for (const p of (cvS[key] || {}).week || []) if (wset.has(p.period)) {
      const c = p.cells || {};
      signup += cdSum(c.signup_click);
      selfhost += cdSum(c.self_host_click);
      sales += CD_SALES.reduce((n, k) => n + cdSum(c[k]), 0);
    }
    for (const p of (tcS[key] || {}).week || []) if (wset.has(p.period)) visitors += p.total || 0;
    const conv = signup + selfhost + sales;
    return { signup, selfhost, sales, conv, visitors,
             per_1k: visitors ? conv / visitors * 1000 : null };
  };
  const perSecs = weeks.length ? (cv.sections || [])
    .filter(x => x.site === "growthbook.io" && x.section !== "total")
    .map(x => ({ key: x.section, label: x.label, ...secSum(x.key) }))
    .filter(x => x.visitors || x.conv) : [];
  const perTot = weeks.length ? secSum("growthbook.io|total") : null;
  const perStart = weeks.length ? (weeks[0] < P.start ? P.start : weeks[0]) : null;
  const perEnd = weeks.length ? cdAddDays(weeks[weeks.length - 1], 6) : null;
  const byConv = [...perSecs].sort((a, b) => b.conv - a.conv);
  const share = (n) => perTot && perTot.conv ? Math.round(n / perTot.conv * 100) : 0;
  const bestRate = perSecs.filter(x => x.conv >= cp.min_conversions && !["conversion_pages", "unknown"].includes(x.key))
    .sort((a, b) => b.per_1k - a.per_1k)[0];

  // The verdict is computed, not written, so it stays true as data changes.
  // A type "leads" only if it is still ahead once its single biggest page is
  // taken out; otherwise the lead is one article, not a pattern.
  const ranked = [...groups].filter(g => g.per_1k != null).sort((a, b) => b.per_1k - a.per_1k);
  const lead = ranked[0];
  const rest = groups.filter(g => g !== lead);
  const restVis = rest.reduce((n, g) => n + g.visitors, 0);
  const restConv = rest.reduce((n, g) => n + g.high_intent, 0);
  const restRate = restVis ? restConv / restVis * 1000 : null;
  const holds = lead && lead.per_1k_ex_top != null
    && rest.every(g => (g.per_1k_ex_top ?? 0) <= lead.per_1k_ex_top);
  const alt = groups.find(g => g.key === "alternatives");
  const others = groups.filter(g => g.key !== "alternatives");
  const othVis = others.reduce((n, g) => n + g.visitors, 0);
  const othRate = othVis ? others.reduce((n, g) => n + g.high_intent, 0) / othVis * 1000 : null;

  const btn = (on) => ({ padding: "4px 10px", borderRadius: 4, cursor: "pointer", fontSize: 11,
    border: `1px solid ${on ? C.accent : C.border}`, background: on ? C.accent : C.white,
    color: on ? C.white : C.primary, marginRight: 6, display: "inline-block", marginBottom: 4 });
  const th = (left) => ({ textAlign: left ? "left" : "right", padding: "6px 8px", color: C.muted,
    fontWeight: 600, borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap" });
  const td = (left, strong) => ({ textAlign: left ? "left" : "right", padding: "5px 8px",
    borderBottom: `1px solid ${C.border}`, fontVariantNumeric: "tabular-nums",
    fontWeight: strong ? 700 : 400, color: C.primary });
  const num = (v) => v ? v.toLocaleString() : <span style={{ color: C.border }}>·</span>;
  const maxRate = Math.max(...groups.map(g => g.per_1k || 0), 1);

  // Type filters only mean something for blog and Insights articles, so they
  // are offered only when the section filter can include articles.
  const typesApply = ["all", "blog", "insights"].includes(sec);
  const secOpts = sections.length
    ? sections.filter(s => (cp.pages || []).some(p => p.section === s.key)).map(s => [s.key, s.label])
    : [["insights", "Insights"], ["blog", "Blog"]];
  const inScope = (p) => (sec === "all" || p.section === sec)
    && (!typesApply || typ === "all" || p.type === typ);
  const pages = (cp.pages || []).filter(p => inScope(p)
    && (showZero || p.high_intent > 0 || p.other_forms > 0));
  const zeroCount = (cp.pages || []).filter(p => inScope(p) && !p.high_intent && !p.other_forms).length;
  const maxSecRate = Math.max(...perSecs.filter(x => x.key !== "conversion_pages").map(x => x.per_1k || 0), 1);

  return (<>
    <Section title="Which pages drive conversions?">
      <div style={{ marginBottom: 10, textAlign: "left" }}>
        {CD_PERIODS.map(([k, l]) =>
          <span key={k} style={btn(per === k)} onClick={() => setPer(k)}>{l}</span>)}
        {perStart && <span style={{ fontSize: 12, color: C.muted, marginLeft: 6 }}>
          {cdDay(perStart)} – {cdDay(perEnd)} ({weeks.length} Mon–Sun week{weeks.length === 1 ? "" : "s"})</span>}
      </div>
      <p style={{ fontSize: 12, color: C.primary, marginTop: 0, textAlign: "left", lineHeight: 1.6 }}>
        Every visit to growthbook.io, credited to the page it <b>landed on</b>. A <b>conversion</b> is a
        sign-up click, self-host click, demo request, Contact Sales or live demo registration, the same
        definitions as the Conversions tab. Sign-up clicks have been tracked since Oct 21, 2026, so periods start no earlier
        than the first full week after that.
      </p>
      {perTot ? <>
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <MetricCard label="Visitors" value={perTot.visitors.toLocaleString()} />
          <MetricCard label="Sign-up clicks" value={perTot.signup.toLocaleString()} />
          <MetricCard label="Self-host clicks" value={perTot.selfhost.toLocaleString()} />
          <MetricCard label="Demo / sales requests" value={perTot.sales.toLocaleString()} />
          <MetricCard label="Conversions per 1,000" value={cdRate(perTot.per_1k)}
            sub={`${perTot.conv.toLocaleString()} conversions`} />
        </div>
        <SelfHostNote />
        {byConv.length > 0 && perTot.conv > 0 && (
          <div style={{ ...card({ padding: "12px 14px" }), fontSize: 12, lineHeight: 1.6,
                        textAlign: "left", color: C.primary, marginBottom: 6 }}>
            <b>{byConv[0].label}</b> landings brought in <b>{share(byConv[0].conv)}%</b> of conversions
            ({byConv[0].conv.toLocaleString()}){byConv[1] && byConv[1].conv ? <>, then {byConv[1].label}{" "}
            {share(byConv[1].conv)}%</> : null}{byConv[2] && byConv[2].conv ? <> and {byConv[2].label}{" "}
            {share(byConv[2].conv)}%</> : null}.
            {bestRate && <> The highest rate among sections with at least {cp.min_conversions} conversions is{" "}
              <b>{bestRate.label}</b> at {cdRate(bestRate.per_1k)} per 1,000 visitors (not counting the demo and
              contact pages, where visitors arrive ready to fill in the form, or visits with no recorded landing page).</>}
          </div>
        )}
      </> : AT && (
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <MetricCard label="Visitors" value={AT.visitors.toLocaleString()} />
          <MetricCard label="Sign-up clicks" value={AT.signup_click.toLocaleString()} />
          <MetricCard label="Self-host clicks" value={(AT.self_host_click || 0).toLocaleString()} />
          <MetricCard label="Demo / sales requests" value={AT.sales.toLocaleString()} />
          <MetricCard label="Conversions per 1,000" value={cdRate(AT.per_1k)} />
        </div>
      )}
    </Section>

    {perSecs.length > 0 && (
    <Section title="All landing pages, by section">
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr>
            <th style={th(true)}>Section</th><th style={th()}>Visitors</th>
            <th style={th()}>Sign-up clicks</th><th style={th()}>Self-host clicks</th>
            <th style={th()}>Demo / sales</th>
            <th style={th()}>Conversions</th><th style={th()}>Share</th>
            <th style={th(true)}>Per 1,000 visitors</th>
          </tr></thead>
          <tbody>{[...perSecs, { key: "_all", label: "All pages", ...perTot }].map(x => {
            const tot = x.key === "_all";
            const clickable = !tot && (cp.pages || []).some(p => p.section === x.key);
            return (
            <tr key={x.key} style={{ cursor: clickable ? "pointer" : "default" }}
                onClick={() => { if (clickable) { setSec(x.key); setTyp("all"); } }}>
              <td style={td(true, true)}>{x.label}</td>
              <td style={td(false, tot)}>{num(x.visitors)}</td>
              <td style={td(false, tot)}>{num(x.signup)}</td>
              <td style={td(false, tot)}>{num(x.selfhost)}</td>
              <td style={td(false, tot)}>{num(x.sales)}</td>
              <td style={td(false, true)}>{num(x.conv)}</td>
              <td style={td()}>{tot ? "100%" : x.conv ? `${share(x.conv)}%` : "·"}</td>
              <td style={td(true)}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 90, height: 8, background: C.bg, borderRadius: 2 }}>
                    <div style={{ width: `${Math.min((x.per_1k || 0) / maxSecRate, 1) * 100}%`, height: 8,
                                  background: x.conv < cp.min_conversions ? C.muted : C.accent, borderRadius: 2 }} />
                  </div>
                  <b>{cdRate(x.per_1k)}</b>
                </div>
              </td>
            </tr>); })}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 10, color: C.muted, marginTop: 7, textAlign: "left", lineHeight: 1.5 }}>
        By <b>entry page</b>, the same sections and figures as the Conversions and Web Traffic tabs, for the
        period chosen above. Visitors and conversions are counted per week and added up, so someone who came
        back in a later week counts again. Grey bars: fewer than {cp.min_conversions} conversions. Click a
        section to list its pages below. <b>Demo & contact pages</b> are visits that started on the form page
        itself (mostly Direct: email links and bookmarks), so their rate is high by construction and runs
        off the bar scale. <b>Entry page unknown</b> is visits Plausible recorded without a landing page.{" "}
        <b>Product</b> combines /products, /platform and every page under it, and /product-updates
        (/platform-walkthrough is not under /platform/, so it is in All other).
      </div>
    </Section>
    )}

    <Section title="By article type">
      <p style={{ fontSize: 12, color: C.primary, marginTop: 0, textAlign: "left", lineHeight: 1.6 }}>
        Blog and Insights articles only, {cdDay(P.start)} – {cdDay(P.end)}: everything since sign-up tracking began,
        because a single week gives most articles 0 or 1 conversions. {(T.pages || 0).toLocaleString()}{" "}
        articles, {(T.visitors || 0).toLocaleString()} visitors who landed on one,{" "}
        {(T.high_intent || 0).toLocaleString()} conversions ({cdRate(T.per_1k)} per 1,000).
      </p>
      {lead && (
        <div style={{ ...card({ padding: "12px 14px" }), fontSize: 12, lineHeight: 1.6,
                      textAlign: "left", color: C.primary, marginBottom: 6 }}>
          <div><b>{lead.label}</b> convert at <b>{cdRate(lead.per_1k)}</b> per 1,000 visitors
            {restRate ? <>, {(lead.per_1k / restRate).toFixed(1)}× the {cdRate(restRate)} of all other articles</> : null}.
            {lead.top_page && <> Without their biggest page (<i>{short(lead.top_page)}</i>,{" "}
              {lead.top_page_share}% of the type's conversions) the rate is {cdRate(lead.per_1k_ex_top)},{" "}
              {holds ? "still the highest of any type" : "no longer ahead of every other type, so the lead rests mostly on that one article"}.</>}
          </div>
          {alt && othRate != null && (
            <div style={{ marginTop: 6 }}><b>{alt.label}</b> convert at {cdRate(alt.per_1k)} per 1,000
              {alt.per_1k > othRate * 1.2 ? " — above" : alt.per_1k < othRate * 0.8 ? " — below" : " — about the same as"}
              {" "}the {cdRate(othRate)} of every other article, from {alt.high_intent} conversions
              across {alt.converting_pages} of {alt.pages} articles.
              {alt.small && " Too few conversions to call it either way yet."}</div>
          )}
        </div>
      )}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr>
            <th style={th(true)}>Type</th><th style={th()}>Articles</th><th style={th()}>Converting</th>
            <th style={th()}>Visitors</th><th style={th()}>Sign-up clicks</th>
            <th style={th()}>Self-host clicks</th>
            <th style={th()}>Demo / sales</th><th style={th(true)}>Per 1,000 visitors</th>
            <th style={th()}>Without top page</th><th style={th(true)}>Top page</th>
          </tr></thead>
          <tbody>{groups.map(g => (
            <tr key={g.key}>
              <td style={td(true, true)}>{g.label}</td>
              <td style={td()}>{num(g.pages)}</td>
              <td style={td()}>{num(g.converting_pages)}</td>
              <td style={td()}>{num(g.visitors)}</td>
              <td style={td()}>{num(g.signup_click)}</td>
              <td style={td()}>{num(g.self_host_click)}</td>
              <td style={td()}>{num(g.sales)}</td>
              <td style={td(true)}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <div style={{ width: 90, height: 8, background: C.bg, borderRadius: 2 }}>
                    <div style={{ width: `${(g.per_1k || 0) / maxRate * 100}%`, height: 8,
                                  background: g.small ? C.muted : C.accent, borderRadius: 2 }} />
                  </div>
                  <b>{cdRate(g.per_1k)}</b>
                  {g.small && <span title={`Fewer than ${cp.min_conversions} conversions`}
                                    style={{ color: C.warning }}>⚠</span>}
                </div>
              </td>
              <td style={td()}>{cdRate(g.per_1k_ex_top)}</td>
              <td style={{ ...td(true), fontSize: 11 }}>
                {g.top_page ? <>{short(g.top_page)} <span style={{ color: C.muted }}>({g.top_page_share}%)</span></> : "–"}
              </td>
            </tr>))}
          </tbody>
        </table>
      </div>
      <div style={{ fontSize: 10, color: C.muted, marginTop: 7, textAlign: "left", lineHeight: 1.5 }}>
        Types come from the article's URL. <b>Lists</b>: "best", "top", "free" or "tools" in the
        slug. <b>Alternatives & vendor comparisons</b>: "alternatives", "migrate from", or "vs" with a
        vendor name (so "t-test vs z-test" stays an explainer). A slug that is both counts as a
        comparison. "Without top page" removes the type's single biggest converting article, to show
        whether the rate is a pattern or one page. ⚠ = fewer than {cp.min_conversions} conversions,
        too few to compare.
      </div>
    </Section>

    <Section title={sections.length ? "Page by page" : "Article by article"}>
      <div style={{ marginBottom: 8, textAlign: "left" }}>
        {[["all", "All"], ...secOpts].map(([k, l]) =>
          <span key={k} style={btn(sec === k)} onClick={() => setSec(k)}>{l}</span>)}
      </div>
      {typesApply && <div style={{ marginBottom: 8, textAlign: "left" }}>
        <span style={{ fontSize: 11, color: C.muted, marginRight: 6 }}>Article type:</span>
        {[["all", sections.length ? "Any page" : "All types"], ...groups.map(g => [g.key, g.label])].map(([k, l]) =>
          <span key={k} style={btn(typ === k)} onClick={() => setTyp(k)}>{l}</span>)}
      </div>}
      <div style={{ overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
          <thead><tr>
            <th style={th(true)}>{sections.length ? "Page" : "Article"}</th><th style={th(true)}>Type</th>
            <th style={th()}>Visitors</th><th style={th()}>Sign-up clicks</th>
            <th style={th()}>Self-host clicks</th>
            <th style={th()}>Demo / sales</th><th style={th()}>Per 1,000</th>
            <th style={th()}>Newsletter & other forms</th>
          </tr></thead>
          <tbody>{pages.map(p => (
            <tr key={p.url}>
              <td style={{ ...td(true), maxWidth: 380 }}>
                {p.url === "" ? <span style={{ color: C.muted }}>{pageName(p.url)}</span>
                  : <a href={`https://growthbook.io${p.url}`} target="_blank" rel="noreferrer"
                       style={{ color: C.accent, textDecoration: "none" }}>{pageName(p.url)}</a>}
                <span style={{ color: C.muted, fontSize: 10 }}> {secLabel[p.section] || p.section}</span>
              </td>
              <td style={{ ...td(true), fontSize: 11, color: C.muted }}>
                {isArticle(p) ? (typeLabel[p.type] || p.type) : "–"}</td>
              <td style={td()}>{num(p.visitors)}</td>
              <td style={td()}>{num(p.signup_click)}</td>
              <td style={td()}>{num(p.self_host_click)}</td>
              <td style={td()}>{num(CD_SALES.reduce((n, k) => n + (p[k] || 0), 0))}</td>
              <td style={td(false, true)}>{p.high_intent ? cdRate(p.per_1k) : "·"}</td>
              <td style={td()}>{num(p.other_forms)}</td>
            </tr>))}
            {!pages.length && <tr><td colSpan={8} style={{ ...td(true), color: C.muted }}>
              No pages match these filters.</td></tr>}
          </tbody>
        </table>
      </div>
      <div style={{ marginTop: 8, textAlign: "left" }}>
        {zeroCount > 0 && <span style={btn(showZero)} onClick={() => setShowZero(!showZero)}>
          {showZero ? "Hide" : "Show"} {zeroCount} high-traffic {sections.length ? "pages" : "articles"} with no conversions
        </span>}
      </div>
      <div style={{ fontSize: 10, color: C.muted, marginTop: 7, textAlign: "left", lineHeight: 1.5 }}>
        <b>{cdDay(P.start)} – {cdDay(P.end)}</b>, everything since sign-up tracking began, whatever period is chosen
        at the top: per-page figures are not split by week. A conversion is credited to the page the
        visitor <b>entered</b> on, even if they read other pages first. Type applies only to blog and Insights articles. A sign-up click is a click on the sign-up button, not a finished sign-up: the
        sign-up itself happens on app.growthbook.io, where Plausible can't follow. A per-1,000 rate on
        a page with 1 or 2 conversions mostly reflects how few visitors it had; read the counts
        alongside it. Pages with no conversions are listed only with at least{" "}
        {cp.zero_conv_min_visitors} visitors. Field-event registrations (dinners, conferences) are not
        counted{T.excluded_forms ? ` (${T.excluded_forms} left out)` : ""}.
      </div>
    </Section>
  </>);
}

function ContentSummaryPanel({ cs }) {
  if (!cs || !cs.areas) return null;
  const P = cs.period || {};
  const tot = cs.content_total || {};
  const areaRow = (a, bold) => [
    bold ? <b>{a.label}</b> : a.label,
    csN(a.visits), <SaPct p={a.visits_pct} />,
    csN(a.gsc_clicks), <SaPct p={a.gsc_clicks_pct} />,
    <SaPct p={a.impressions_pct} />,
    csN(a.ai), csDelta(a.ai, a.ai_prior),
    csN(a.sales_conv), csDelta(a.sales_conv, a.sales_conv_prior),
    csN(a.signup_clicks),
    a.share_pct == null ? "" : `${a.share_pct}%`,
  ];
  const pg = cs.pages || {};
  const pageRows = (rows) => rows.map(r => [<CsPage r={r} />, csN(r.clicks), csDelta(r.clicks, r.prior), r.position ?? "–"]);
  const sh = cs.shipped || {};
  const ai = (cs.share || {}).ai || {};
  const rk = (cs.share || {}).rankings || {};
  const pub = (cs.share || {}).publishing || {};
  const ctx = cs.context || {};
  const br = ctx.branded || {};
  const VC = { "Winner": C.success, "Stranded": C.warning, "Surprise": C.accent, "Let it ride": C.muted };
  const trackName = { "AI Insights": "AI-written (Insights)", "Editorial (human)": "Human-written (editorial)" };

  return (
    <div style={{ textAlign: "left" }}>
      <div style={{ ...card({ padding: "10px 14px" }), fontSize: 12, color: C.muted, marginBottom: 16 }}>
        Period: <b>{saDay(P.start)} – {saDay(P.end)}</b> (last 4 Mon–Sun weeks) vs {saDay(P.prior_start)} – {saDay(P.prior_end)}.
      </div>

      <Section title="1 · The answer">
        <div style={{ ...card({ padding: "14px 20px" }) }}>
          <ul style={{ margin: 0, paddingLeft: 18, fontSize: 14, lineHeight: 1.7, color: "#2C3E50" }}>
            {(cs.headline || []).map((h, i) => <li key={i}>{h}</li>)}
          </ul>
        </div>
      </Section>

      <Section title="2 · Content areas: what's growing and what isn't">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <MetricCard label="Content visits" value={csN(tot.visits)} change={tot.visits_pct ?? undefined} periodLabel="vs prior 4 wks" sub="Plausible, landing on content" />
          <MetricCard label="Google clicks to content" value={csN(tot.gsc_clicks)} change={tot.gsc_clicks_pct ?? undefined} periodLabel="vs prior 4 wks" sub="GSC, same pages" />
          <MetricCard label="AI-assistant visitors" value={csN(tot.ai)} change={tot.ai_pct ?? undefined} periodLabel="vs prior 4 wks" sub="ChatGPT, Perplexity, Claude…" />
          <MetricCard label="Demo & sales requests" value={csN(tot.sales_conv)} sub={`${csN(tot.sales_conv_prior)} in the prior 4 wks`} />
        </div>
        <DataTable compact
          headers={["Area", "Visits", "Change", "Google clicks", "Change", "Impr. change", "AI visitors", "Change", "Demo/sales req.", "Change", "Sign-up clicks", "Share"]}
          rows={[...cs.areas.map(a => areaRow(a)), areaRow(tot, true)]} />
        <CsNote>
          Visits = Plausible visits that landed on the area. Google clicks = GSC clicks to the same pages, bucketed by the same path rules.
          Demo/sales requests = demo, contact-sales and live-demo forms from visits that landed there. Sign-up clicks are clicks on the sign-up button, not completed sign-ups.
          Small areas swing a lot in percentage terms: read the counts.
        </CsNote>
      </Section>

      <Section title="3 · Pages gaining and losing Google clicks">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.success, marginBottom: 6 }}>Gaining</div>
            <DataTable compact headers={["Page", "Clicks", "Change", "Pos."]} rows={pageRows(pg.gains || [])} />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.danger, marginBottom: 6 }}>Losing</div>
            <DataTable compact headers={["Page", "Clicks", "Change", "Pos."]} rows={pageRows(pg.declines || [])} />
          </div>
        </div>
        <CsNote>
          Content pages only, last 4 weeks vs the 4 before. <b>New</b> = shipped in the last 90 days, or no Google clicks before this period.
          <b> Declining 8 wks</b> = fewer clicks in each of the last two periods.
          {pg.decaying_count ? <> In all, <b>{pg.decaying_count} content pages</b> are declining two periods running, together {csN(pg.decaying_lost_clicks)} clicks a month below 8 weeks ago.</> : null}
        </CsNote>
      </Section>

      <Section title="4 · Did what we shipped work?">
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
          {(sh.tracks || []).map(t => {
            const coh = (sh.cohorts || []).find(c => (t.track === "AI Insights") === c.track.startsWith("AI")) || {};
            return (
              <div key={t.track} style={{ ...card({ padding: "14px 18px" }) }}>
                <div style={{ fontSize: 14, fontWeight: 700, color: C.primary, marginBottom: 8 }}>{trackName[t.track] || t.track}</div>
                <div style={{ fontSize: 13, lineHeight: 1.8, color: "#2C3E50" }}>
                  <b>{csN(t.pages_with_traffic)}</b> of {csN(t.pages)} pages got any traffic in the last 28 days<br />
                  <b>{csN(t.clicks)}</b> Google clicks from {csN(t.impressions)} impressions<br />
                  <b>{csN(t.entry_visits)}</b> visits landed on them · {t.bounce_rate_pct}% left after one page · {t.went_deeper_pct}% went deeper
                </div>
                {coh.verdicts && (
                  <div style={{ marginTop: 10, display: "flex", gap: 6, flexWrap: "wrap" }}>
                    {Object.entries(coh.verdicts).map(([k, v]) => (
                      <span key={k} style={{ fontSize: 11, padding: "2px 8px", borderRadius: 10, border: `1px solid ${VC[k] || C.border}`, color: VC[k] || C.muted }}>{k}: <b>{v}</b></span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <CsNote>
          Traffic: last 28 days, from the content-quality view. Verdicts: every page shipped since {saDay(sh.since)}, scored on the Strategy tab
          (Winner = on-strategy and getting traction · Stranded = on-strategy, little traction · Surprise = traction on a lower-priority topic · Let it ride = neither).
        </CsNote>
      </Section>

      <Section title="5 · Where we're gaining or losing share">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <MetricCard label="AI share of voice" value={ai.share_of_voice == null ? "–" : `${ai.share_of_voice}%`} sub={`${csPts(ai.share_of_voice_mom)} vs prior month`} />
          <MetricCard label="AI mention rate" value={ai.mention_rate == null ? "–" : `${ai.mention_rate}%`} sub={`${csPts(ai.mention_rate_mom)} vs prior month`} />
          <MetricCard label="Tracked keywords in Google top 10" value={csN(rk.top10_count)} sub={`of ${csN(rk.total_tracked)} · ${rk.top10_mom == null ? "" : (rk.top10_mom > 0 ? "+" : "") + rk.top10_mom + "% since " + saDay(rk.prev_snapshot_date)}`} />
          <MetricCard label="Tracked keywords in top 3" value={csN(rk.top3_count)} sub={`as of ${saDay(rk.snapshot_date)}`} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "3fr 2fr", gap: 16 }}>
          <div style={{ ...card({ padding: "12px 14px" }) }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.primary, marginBottom: 6 }}>AI answers: share of voice and mention rate (Athena)</div>
            <ResponsiveContainer width="100%" height={220}>
              <LineChart data={ai.history || []} margin={{ top: 8, right: 16, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#eee" />
                <XAxis dataKey="month" tickFormatter={saDay} tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} unit="%" />
                <RTooltip labelFormatter={saDay} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line isAnimationActive={false} dataKey="share_of_voice" name="Share of voice" stroke={C.primary} strokeWidth={2} dot={false} />
                <Line isAnimationActive={false} dataKey="mention_rate" name="Mention rate" stroke={C.accent} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: C.primary, marginBottom: 6 }}>New pages published, last 4 weeks</div>
            <DataTable compact headers={["Site", "Articles", "Articles, prior 4 wks", "Product pages", "Other pages", "Left out"]}
              rows={[pub.ours, ...(pub.competitors || [])].filter(Boolean).map(r => {
                const ours = r === pub.ours;
                const name = ours ? <b>GrowthBook</b> : r.competitor;
                return [name, ours ? <b>{csN(r.articles)}</b> : csN(r.articles), csN(r.articles_prior),
                        csN(r.product), csN(r.other), r.excluded ? csN(r.excluded) : "–"];
              })} />
            <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>
              Each new URL counts once, in the 4 weeks its site first listed it, and only if it is still in that site's sitemap.
              Articles are blog, Insights-style, learning and comparison pages. Product pages are product, feature and release-note pages.
              Other pages are resources, case studies, webinars and the like. Left out: pages since removed, author bios, tag and
              category pages, puzzle pages, translated copies and test copies.
            </div>
          </div>
        </div>
        <CsNote>
          Share of voice and mention rate come from Athena's tracked prompts (Google AI Overviews, ChatGPT, Perplexity, Claude). Keyword rankings are
          DataForSEO's 2,000 tracked keywords. Published pages are new URLs in each site's sitemap, cleaned as described under the table. Competitor traffic estimates (ETV) are left out:
          they swing too much week to week to show share (Statsig's halved in four weeks).
        </CsNote>
      </Section>

      <Section title="6 · Brand and demand (context, mostly not driven by content)">
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
          <MetricCard label="Branded Google clicks" value={csN(br.clicks)} change={br.clicks_pct ?? undefined} periodLabel="vs prior 4 wks" sub="searches containing “growthbook”" />
          <MetricCard label="Branded impressions" value={csN(br.impressions)} change={br.impressions_pct ?? undefined} periodLabel="vs prior 4 wks" sub="how often people search for us" />
          <MetricCard label="Direct visits (site-wide)" value={csN((ctx.direct || {}).direct)} change={(ctx.direct || {}).direct_pct ?? undefined} periodLabel="vs prior 4 wks" sub="visitors" />
        </div>
        <DataTable compact
          headers={["Area", "Visits", "Change", "Google clicks", "Change", "AI visitors", "Demo/sales req.", "Sign-up clicks"]}
          rows={(ctx.areas || []).map(a => [a.label, csN(a.visits), <SaPct p={a.visits_pct} />, csN(a.gsc_clicks), <SaPct p={a.gsc_clicks_pct} />, csN(a.ai), csN(a.sales_conv), csN(a.signup_clicks)])} />
        <CsNote>
          Landing, demo &amp; campaign pages = everything outside the named areas: /demo, /contact, /get-started, paid landing pages (/a/…), event promos like /reinvent-giveaway, /roles and /industry pages.
        </CsNote>
      </Section>
    </div>
  );
}

const PRIMARY_TABS = [
  // id stays `traffic_channels` — it is referenced by the tab body and any
  // bookmarked ?tab= link; only the label changed.
  { id: "conversions", label: "🎯 Conversions" },
  { id: "conversion_details", label: "🔬 Conversion Details" },
  { id: "traffic_channels", label: "📈 Web Traffic" },
  { id: "search_alignment", label: "🔍 GSC vs Plausible" },
  { id: "seo_scorecard", label: "🏆 SEO Scorecard" },
  { id: "kpi", label: "🎯 KPIs" },
  { id: "summary", label: "📊 Summary" },
  { id: "gb_youtube", label: "🎬 GrowthBook YouTube" },
];
const MORE_TABS = [
  { id: "strategy", label: "🧭 Strategy" },
  { id: "ai_visibility", label: "🔎 AI Visibility" },
  { id: "backlinks", label: "🔗 Backlinks" },
  { id: "competitors", label: "🏁 Competitors" },
  { id: "gsc", label: "📈 GSC Detail" },
  { id: "youtube", label: "▶️ YouTube" },
  { id: "content", label: "🆕 New Content" },
  { id: "etv_kd", label: "📉 ETV vs KD" },
  { id: "growthbook", label: "📗 GrowthBook" },
];
const TABS = [...PRIMARY_TABS, ...MORE_TABS];

// Live, on-click page-aware advice. Calls the /api/generate-advice serverless
// function, which fetches the page's real content + the row's ACP/NCV context and
// asks Claude for specific edits. Each cell owns its request state.
function AdviceCell({ item, context, fallback }) {
  const [state, setState] = useState("idle"); // idle | loading | done | error
  const [advice, setAdvice] = useState("");
  const [err, setErr] = useState("");

  async function generate() {
    setState("loading");
    setErr("");
    try {
      const r = await fetch("/api/generate-advice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ item, context }),
      });
      const data = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(data.error || `HTTP ${r.status}`);
      setAdvice(data.advice || "(no advice returned)");
      setState("done");
    } catch (e) {
      setErr(String(e.message || e));
      setState("error");
    }
  }

  if (state === "done") {
    return (
      <div style={{ fontSize: 11, textAlign: "left", lineHeight: 1.5, whiteSpace: "pre-wrap", color: "#2C3E50" }}>
        {advice}
        <div style={{ fontSize: 9, color: C.muted, marginTop: 4 }}>✨ generated by Claude from this page</div>
      </div>
    );
  }
  if (state === "loading") {
    return <span style={{ fontSize: 11, color: C.muted }}>Analyzing the page…</span>;
  }
  return (
    <div style={{ textAlign: "left" }}>
      <button onClick={generate} style={{
        fontSize: 11, fontWeight: 600, color: C.white, background: C.accent, border: "none",
        borderRadius: 5, padding: "5px 10px", cursor: "pointer", whiteSpace: "nowrap",
      }}>✨ Generate advice</button>
      {state === "error" && (
        <div style={{ fontSize: 10, color: C.danger, marginTop: 4 }}>
          {err}{" "}
          <button onClick={generate} style={{ border: "none", background: "none", color: C.accent, cursor: "pointer", fontSize: 10, padding: 0, textDecoration: "underline" }}>retry</button>
          {fallback ? <div style={{ color: C.muted, marginTop: 3 }}>Playbook: {fallback}</div> : null}
        </div>
      )}
    </div>
  );
}

export default function CompyDashboard() {
  const [tab, setTab] = useState("conversions");
  // Traffic Channels tab controls. Week is the default grain because it is the
  // grain the weekly brief and the rest of the dashboard speak in.
  const [tcGrain, setTcGrain] = useState("week");
  const [tcSection, setTcSection] = useState("growthbook.io|total");
  // Lock the Y axis to the All-Pages maximum so section charts are read at the
  // same scale — otherwise every section auto-scales to fill the panel and
  // Pricing (hundreds) looks the same height as Home (thousands).
  const [tcLockY, setTcLockY] = useState(false);
  // Channels hidden from the Web Traffic chart. Hidden rather than "shown" so
  // a channel that only appears in later data is visible by default.
  const [tcHidden, setTcHidden] = useState([]);
  const [tcStackBy, setTcStackBy] = useState("channel");   // channel | section
  const [tcHiddenSec, setTcHiddenSec] = useState([]);
  const [cvGrain, setCvGrain] = useState("week");
  const [cvSection, setCvSection] = useState("growthbook.io|total");
  // "__nosignup__" is a PRESET, not a key list: resolved against the live
  // taxonomy at render, so a conversion added later is handled without a
  // stale default silently excluding it.
  const [cvPick, setCvPick] = useState("__nosignup__");
  const [cvHiddenSec, setCvHiddenSec] = useState([]);
  const [cvStackBy, setCvStackBy] = useState("section");   // section | channel | conversion
  const [cvHiddenCh, setCvHiddenCh] = useState([]);
  const [moreOpen, setMoreOpen] = useState(false);
  // Recently-Shipped track filter: null = show all; else "AI (Insights)" | "Editorial".
  const [ncvTrack, setNcvTrack] = useState(null);
  // Recently-Shipped column sort: {col, dir}. Clicking a header cycles desc → asc → none.
  const [shipSort, setShipSort] = useState({ col: null, dir: null });
  // Recently Shipped now spans the whole content era (hundreds of pages), so the
  // table shows a readable slice by default and says how many it is hiding.
  // A silent slice(0, 25) over 386 rows looks like the full set.
  const [shipLimit, setShipLimit] = useState(25);
  // Views span ~2,000x between the largest and smallest vendor, so a linear
  // axis collapses every line but the leader onto the floor. Log by default,
  // with a toggle because log axes mislead anyone not expecting them.
  const [logScale, setLogScale] = useState(true);
  const [cqTrack, setCqTrack] = useState(null);     // null = all tracks
  const [cqSort, setCqSort] = useState({ col: "clicks", dir: "desc" });
  const [cqLimit, setCqLimit] = useState(25);
  const [cqHideThin, setCqHideThin] = useState(true);
  const [etvScale, setEtvScale] = useState("log");
  const cycleShipSort = (key) => setShipSort(s =>
    s.col !== key ? { col: key, dir: "desc" }
      : s.dir === "desc" ? { col: key, dir: "asc" }
      : { col: null, dir: null });
  const [d, setD] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [availableDates, setAvailableDates] = useState([]);
  const [selectedDate, setSelectedDate] = useState(null);

  // On mount: load the newest snapshot immediately, then populate the dropdown.
  //
  // The archive is listed by /data/index.json, written at publish time. This
  // used to probe the last 60 calendar days one fetch at a time, which silently
  // truncated the history — on 2026-09-12 it could not see past 2026-07-15,
  // hiding 19 of 28 snapshots — and the cutoff slid forward daily, so older
  // weeks kept dropping off. Probing remains as a fallback so a deploy made
  // before the index existed still works.
  useEffect(() => {
    const loadFirstOf = async (dates) => {
      for (const date of dates) {
        try {
          const r = await fetch(`/data/${date}.json`);
          if (!r.ok) continue;
          const data = await r.json();
          if (data && data.week) {
            setD(data);
            setSelectedDate(date);
            return date;
          }
        } catch (_) { /* try the next one */ }
      }
      return null;
    };

    // Fallback only. 200 days rather than 60 so that if the index is ever
    // missing this still reaches the March 2026 snapshots instead of silently
    // truncating — but it costs one request per day scanned, which is why the
    // index exists.
    const probeRecentDays = async () => {
      const candidates = [];
      const d0 = new Date();
      for (let i = 0; i < 200; i++) {
        const dt = new Date(d0);
        dt.setDate(d0.getDate() - i);
        candidates.push(dt.toISOString().slice(0, 10));
      }
      const found = [];
      let loaded = false;
      for (const date of candidates) {
        try {
          const r = await fetch(`/data/${date}.json`);
          if (!r.ok) continue;
          const data = await r.json();
          if (!(data && data.week)) continue;
          if (!loaded) { loaded = true; setD(data); setSelectedDate(date); }
          found.push(date);
        } catch (_) { /* skip */ }
      }
      return found;
    };

    (async () => {
      let dates = null;
      try {
        const r = await fetch("/data/index.json");
        if (r.ok) {
          const idx = await r.json();
          // Newest first, and defensive about order so the dropdown and the
          // initial load agree even if the file is ever written unsorted.
          if (Array.isArray(idx?.dates) && idx.dates.length) {
            dates = [...idx.dates].sort().reverse();
          }
        }
      } catch (_) { /* fall through to probing */ }

      if (dates) {
        const opened = await loadFirstOf(dates);
        if (opened) { setAvailableDates(dates); return; }
        // Index exists but nothing in it loaded — treat as no index.
      }

      const found = await probeRecentDays();
      if (found.length === 0) setLoadError("No data file found.");
      else setAvailableDates(found);
    })();
  }, []);

  const loadDate = (date) => {
    fetch(`/data/${date}.json`)
      .then(r => { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(data => { setD(data); setSelectedDate(date); })
      .catch(() => setLoadError(`Failed to load data for ${date}.`));
  };

  if (!d) {
    return (
      <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", display: "flex", alignItems: "center", justifyContent: "center", height: "100vh", background: "#F0F2F5" }}>
        {loadError
          ? <div style={{ color: "#C0392B", fontSize: 16 }}>⚠️ {loadError}</div>
          : <div style={{ color: "#6C757D", fontSize: 16 }}>Loading Compy data…</div>}
      </div>
    );
  }

  // The generator emits {data_missing: true, clicks: null, ...} (without ctr,
  // clicks_last, branded, …) when GSC data was unavailable for the run. Every
  // GSC render below must go through this guard or null-safe accessors —
  // unguarded .toLocaleString()/.toFixed() white-screened the whole dashboard.
  const gscMissing = !!d.gsc?.data_missing;


  return (
    <div style={{ fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif", background: C.bg, minHeight: "100vh" }}>

      {/* Header */}
      <div style={{ background: C.primary, padding: "14px 24px", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div>
          <div style={{ color: C.white, fontSize: 18, fontWeight: 700 }}>🔍 Compy Weekly Brief</div>
          <div style={{ color: "#AED6F1", fontSize: 12 }}>GrowthBook Competitive Intelligence · Week of {d.week || "—"}</div>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          {availableDates.length > 1 && (
            <select
              value={selectedDate || ""}
              onChange={e => loadDate(e.target.value)}
              style={{
                background: "rgba(255,255,255,0.12)", color: C.white, border: "1px solid rgba(255,255,255,0.3)",
                borderRadius: 6, padding: "5px 10px", fontSize: 12, cursor: "pointer", outline: "none",
              }}
            >
              {availableDates.map(date => (
                <option key={date} value={date} style={{ background: C.primary, color: C.white }}>
                  {date}
                </option>
              ))}
            </select>
          )}
          <div style={{ color: "#AED6F1", fontSize: 12, textAlign: "right" }}>
            {gscMissing
              ? <>GSC data unavailable for this run</>
              : <>
                  GSC: {(d.gsc.clicks||0).toLocaleString()} clicks · {(d.gsc.wow_clicks ?? 0) > 0 ? "+" : ""}{d.gsc.wow_clicks ?? 0}% WoW<br />
                  {Math.round((d.gsc.impressions||0)/1000)}K impressions · {(d.gsc.wow_impressions ?? 0) > 0 ? "+" : ""}{d.gsc.wow_impressions ?? 0}% WoW
                </>}
          </div>
        </div>
      </div>

      {/* Tabs — three primary tabs always visible; the rest live behind "More ▾".
          The outer bar must NOT set overflow (an overflow on either axis computes
          the other axis to "auto" too, which clips the absolutely-positioned
          dropdown). The primary tabs scroll inside their own inner container; the
          More button + dropdown sit in the non-clipping outer bar. */}
      <div style={{ background: C.white, borderBottom: `1px solid ${C.border}`, display: "flex", position: "relative" }}>
        <div style={{ display: "flex", overflowX: "auto", flex: 1, minWidth: 0 }}>
          {PRIMARY_TABS.map(t => (
            <button key={t.id} onClick={() => { setTab(t.id); setMoreOpen(false); }} style={{
              padding: "11px 18px", border: "none", background: "none", cursor: "pointer", fontSize: 13,
              fontWeight: tab === t.id ? 700 : 400, color: tab === t.id ? C.accent : C.muted, whiteSpace: "nowrap",
              borderBottom: tab === t.id ? `3px solid ${C.accent}` : "3px solid transparent",
            }}>{t.label}</button>
          ))}
        </div>
        {/* More drawer: holds reference tabs. Highlights when one of its tabs is active. */}
        <div style={{ position: "relative", flexShrink: 0 }}>
          {(() => {
            const activeInMore = MORE_TABS.find(t => t.id === tab);
            return (
              <button onClick={() => setMoreOpen(o => !o)} style={{
                padding: "11px 18px", border: "none", background: "none", cursor: "pointer", fontSize: 13,
                fontWeight: activeInMore ? 700 : 400, color: activeInMore || moreOpen ? C.accent : C.muted, whiteSpace: "nowrap",
                borderBottom: activeInMore ? `3px solid ${C.accent}` : "3px solid transparent",
              }}>{activeInMore ? activeInMore.label : "More"} ▾</button>
            );
          })()}
          {moreOpen && (
            <div style={{
              position: "absolute", right: 0, top: "100%", background: C.white, border: `1px solid ${C.border}`,
              borderRadius: 6, boxShadow: "0 4px 16px rgba(0,0,0,0.12)", zIndex: 30, minWidth: 180, padding: "4px 0",
            }}>
              {MORE_TABS.map(t => (
                <button key={t.id} onClick={() => { setTab(t.id); setMoreOpen(false); }} style={{
                  display: "block", width: "100%", textAlign: "left", padding: "9px 16px", border: "none",
                  background: tab === t.id ? C.bg : "none", cursor: "pointer", fontSize: 13,
                  fontWeight: tab === t.id ? 700 : 400, color: tab === t.id ? C.accent : C.muted, whiteSpace: "nowrap",
                }}>{t.label}</button>
              ))}
            </div>
          )}
        </div>
        {/* Click-outside overlay: closes the drawer when clicking anywhere else.
            Sits below the dropdown (zIndex 30) but above page content. */}
        {moreOpen && (
          <div onClick={() => setMoreOpen(false)} style={{
            position: "fixed", inset: 0, zIndex: 20, background: "transparent",
          }} />
        )}
      </div>

      {/* Content */}
      <div style={{ maxWidth: 1100, margin: "0 auto", padding: "24px 20px" }}>

        {/* ── SUMMARY ── */}
        {/* Weeks generated before 2026-12-12 have no content_summary, so they
            keep the old Summary (exec summary, GSC, click breakdown). */}
        {tab === "summary" && d.content_summary && <ContentSummaryPanel cs={d.content_summary} />}
        {tab === "conversion_details" && (d.conversion_pages
          ? <ConversionDetailsPanel cp={d.conversion_pages} cv={d.conversions} tc={d.traffic_channels} />
          : <Section title="Conversion Details"><p style={{ fontSize: 12, color: C.muted }}>
              Per-article conversions start with the Dec 12, 2026 report; pick a newer week.</p></Section>)}
        {tab === "summary" && !d.content_summary && (<>

          {/* Executive Summary — rendered as markdown so the new bulleted format
              (headers, **bold**, lists) displays correctly. Falls back to plain
              text for the legacy 3-paragraph format. */}
          <Section title="Executive Summary">
            <div style={{ ...card({ padding: 20 }), lineHeight: 1.65, color: "#2C3E50", fontSize: 14, textAlign: "left" }}>
              <ReactMarkdown
                components={{
                  h1: ({ children }) => <h2 style={{ margin: "16px 0 8px", fontSize: 18, color: C.primary }}>{children}</h2>,
                  h2: ({ children }) => <h3 style={{ margin: "16px 0 8px", fontSize: 16, color: C.primary }}>{children}</h3>,
                  h3: ({ children }) => <h4 style={{ margin: "14px 0 6px", fontSize: 14, color: C.primary }}>{children}</h4>,
                  p:  ({ children }) => <p style={{ margin: "8px 0" }}>{children}</p>,
                  ul: ({ children }) => <ul style={{ margin: "6px 0 10px 20px", paddingLeft: 0 }}>{children}</ul>,
                  li: ({ children }) => <li style={{ margin: "4px 0" }}>{children}</li>,
                  strong: ({ children }) => <strong style={{ color: "#1B2631" }}>{children}</strong>,
                  code: ({ children }) => <code style={{ background: "#F4F6F7", padding: "1px 4px", borderRadius: 3, fontSize: 13 }}>{children}</code>,
                }}
              >
                {Array.isArray(d.exec_summary) ? d.exec_summary.join("\n\n") : (d.exec_summary || "")}
              </ReactMarkdown>
            </div>
          </Section>

          {/* GA4 Traffic */}
          {d.ga4?.main_site && (
            <Section title="Site Traffic (GA4)">
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                <MetricCard
                  label="Sessions (main site)"
                  value={(d.ga4?.main_site?.sessions ?? 0).toLocaleString()}
                  change={d.ga4?.main_site?.wow_sessions_pct}
                  sub="vs prior week"
                />
                <MetricCard
                  label="Users (main site)"
                  value={(d.ga4?.main_site?.users ?? 0).toLocaleString()}
                  change={d.ga4?.main_site?.wow_users_pct}
                  sub="vs prior week"
                />
                <MetricCard
                  label="Sessions (docs)"
                  value={(d.ga4?.docs?.sessions ?? 0).toLocaleString()}
                  change={d.ga4?.docs?.wow_sessions_pct}
                  sub="vs prior week"
                />
                <MetricCard
                  label="Pageviews (main)"
                  value={(d.ga4?.main_site?.pageviews ?? 0).toLocaleString()}
                  sub={`${d.ga4.main_site.week_start} – ${d.ga4.main_site.week_end}`}
                />
              </div>
              <div style={{ ...card({ padding: "12px 14px" }) }}>
                {(d.ga4?.main_site?.channels || []).slice(0, 6).map((ch, i, arr) => (
                  <Bar
                    key={ch.channel || i}
                    label={ch.channel || "Unknown"}
                    value={ch.sessions ?? 0}
                    max={arr?.[0]?.sessions || 1}
                    color={C.accent}
                  />
                ))}
              </div>
            </Section>
          )}

          {/* GSC Scorecard row */}
          <Section title="Search Performance (GSC)">
            {gscMissing ? (
              <div style={{ ...card({ padding: "16px 20px" }), color: C.danger, fontSize: 13 }}>
                ⚠️ GSC data unavailable for this run{d.gsc.error ? ` — ${d.gsc.error}` : ""}.
              </div>
            ) : (
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                <MetricCard label="Clicks" value={(d.gsc.clicks ?? 0).toLocaleString()} change={d.gsc.wow_clicks} sub={`${(d.gsc.clicks_last ?? 0).toLocaleString()} prior week`} />
                <MetricCard label="Impressions" value={`${Math.round((d.gsc.impressions ?? 0)/1000)}K`} change={d.gsc.wow_impressions} sub="prior week" />
                <MetricCard label="CTR" value={`${(d.gsc.ctr ?? 0).toFixed(2)}%`} sub="WoW" />
                <MetricCard label="Avg Position" value={d.gsc.avg_position ?? "—"} sub="WoW" />
                <MetricCard label="28-Day Clicks" value={(d.gsc.trailing_28d_clicks ?? 0).toLocaleString()} sub={`${(d.gsc.mom_clicks ?? 0) > 0 ? "+" : ""}${d.gsc.mom_clicks ?? 0}% MoM`} />
              </div>
            )}
          </Section>

          {/* Click breakdown */}
          {!gscMissing && (
          <Section title="Click Breakdown (This Week)">
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {[
                { label: "Branded", value: (d.gsc.branded ?? 0).toLocaleString(), note: "queries containing 'growthbook'" },
                { label: "Non-Branded", value: (d.gsc.nonbranded ?? 0).toLocaleString(), note: "organic discovery traffic" },
                { label: "Anonymized", value: (d.gsc.anonymized ?? 0).toLocaleString(), note: "low-volume queries (GSC privacy)" },
              ].map((b, i) => (
                <div key={i} style={{ ...card({ padding: "14px 18px", flex: 1, minWidth: 160 }) }}>
                  <div style={{ fontSize: 11, color: C.muted, textTransform: "uppercase" }}>{b.label}</div>
                  <div style={{ fontSize: 24, fontWeight: 700, color: C.primary, margin: "4px 0 2px" }}>{b.value}</div>
                  <div style={{ fontSize: 12, color: C.muted }}>{b.note}</div>
                </div>
              ))}
            </div>
          </Section>
          )}

          {/* Content Recommendations — LLM-generated action items */}
          {(() => { const _recs = Array.isArray(d.content_recommendations) ? d.content_recommendations : (d.content_recommendations || "").split("\n").filter(l => /^\d+\./.test(l.trim())); return _recs.length > 0 && (
            <Section title="Content Recommendations">
              <div style={{ ...card({ padding: "16px 20px" }) }}>
                {_recs.map((rec, i) => (
                  <div key={i} style={{ display: "flex", gap: 12, alignItems: "flex-start", padding: "8px 0", borderBottom: i < _recs.length - 1 ? `1px solid ${C.border}` : "none" }}>
                    <div style={{ fontSize: 18, fontWeight: 800, color: C.accent, width: 24, flexShrink: 0, lineHeight: 1.4 }}>{i + 1}</div>
                    <div style={{ fontSize: 13, color: "#2C3E50", lineHeight: 1.6 }}>{rec}</div>
                  </div>
                ))}
              </div>
            </Section>
          ); })()}

          {/* Competitor content opportunities moved to the Strategy tab (ACP +
              Content Opportunities) to keep Summary a high-level recap. */}

          <p style={{ fontSize: 11, color: '#888', marginTop: 16, paddingTop: 8, borderTop: '1px solid #333', textAlign: 'left' }}>
            📅 GSC: {d.gsc?.week_start || '—'} to {d.gsc?.week_end || '—'} · GA4: {d.ga4?.main_site?.week_start || '—'} to {d.ga4?.main_site?.week_end || '—'} · Run: {d.week || '—'}
          </p>

        </>)}

        {/* Opportunities tab retired — its Content Opportunities + Striking
            Distance sections now live inside the Strategy tab below. */}

        {/* ── STRATEGY (🧭 ACP decision layer) ── */}
        {/* ── KPIs ── */}
        {tab === "search_alignment" && (
          d.search_alignment
            ? <SearchAlignmentPanel sa={d.search_alignment} />
            : <Section title="Plausible vs Google Search Console">
                <div style={{ fontSize: 13, color: C.muted, fontStyle: "italic", textAlign: "left" }}>
                  No comparison for this week. It is produced from the 2026-12-19 run onward;
                  earlier weeks were reported on different calendars for each source.
                </div>
              </Section>
        )}
        {tab === "traffic_channels" && (() => {
          const tc = d.traffic_channels;
          if (!tc || !(tc.sections || []).length) {
            return <Section title="Web Traffic">
              <div style={{ fontSize: 13, color: C.muted, fontStyle: "italic" }}>
                No Plausible channel history yet — run plausible_channels.py --backfill.
              </div></Section>;
          }
          const CH_COLORS = {
            "Direct": "#4285F4", "Organic Search": "#F5A15C", "Referral": "#A77BE3",
            "Paid Search": "#A3C759", "Organic Social": "#1FBFC4", "AI Assistants": "#F2C230",
            "Email": "#EE7BA8", "Paid Social": "#E8705A", "Organic Video": "#8E9BAA",
          };
          const SEC_COLORS = {
            "growthbook.io|home": "#4285F4", "growthbook.io|product": "#7E57C2",
            "growthbook.io|pricing": "#E8705A", "growthbook.io|insights": "#F5A15C",
            "growthbook.io|blog": "#A77BE3", "growthbook.io|compare": "#1FBFC4",
            "growthbook.io|events": "#D9739B", "growthbook.io|podcast": "#5B8DEF",
            "growthbook.io|company": "#6B8E6B", "growthbook.io|unknown": "#B0B7BF",
            "growthbook.io|conversion_pages": "#C0392B", "growthbook.io|campaign": "#E0B43A",
            "growthbook.io|other": "#8E9BAA", "docs.growthbook.io|total": "#2E9E83",
          };
          const series = tc.series[tcSection] || {};
          const pts = series[tcGrain] || [];
          // Only draw channels this section actually has — otherwise every
          // chart carries nine legend entries, most of them flat zero.
          const present = (tc.channels || []).filter(c =>
            pts.some(p => (p.by_channel || {})[c]));
          const fmtPeriod = (iso) => {
            const [y, m, dd] = iso.split("-");
            if (tcGrain === "month") return `${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m-1]} ${y}`;
            return `${m}/${dd}`;
          };
          const isHidden = (c) => tcHidden.includes(c);
          const visible = present.filter(c => !isHidden(c));
          const bySection = tcStackBy === "section";

          // "All pages" is the aggregate of the rest, so stacking it beside
          // them would double every bar. Docs is a separate site and belongs.
          const stackSections = (tc.sections || [])
            .filter(x => x.key !== "growthbook.io|total");
          const secOn = (k) => !tcHiddenSec.includes(k);
          const visibleSections = stackSections.filter(x => secOn(x.key));
          const secLabel = (k) => {
            const x = (tc.sections || []).find(y => y.key === k);
            return !x ? k : (x.site === "docs.growthbook.io" ? "Docs" : x.label);
          };
          // Channel filter applies in BOTH modes: a hidden channel must drop
          // out of a section stack exactly as it does from a channel stack.
          const sumChans = (p) => visible.reduce(
            (n, c) => n + ((p.by_channel || {})[c] || 0), 0);

          const secSeries = Object.fromEntries(visibleSections.map(x =>
            [x.key, (tc.series[x.key] || {})[tcGrain] || []]));
          // Union of periods — a sparse section may lack a period another has.
          const sectionPeriods = [...new Set(
            Object.values(secSeries).flat().map(p => p.period))].sort();

          const seriesKeys = bySection
            ? visibleSections.map(x => x.key)
                .filter(k => (secSeries[k] || []).some(p => sumChans(p) > 0))
            : visible;
          const labelFor = (k) => bySection ? secLabel(k) : k;
          const colorFor = (k) => bySection
            ? (SEC_COLORS[k] || C.muted) : (CH_COLORS[k] || C.muted);

          const rows = (bySection ? sectionPeriods : pts.map(p => p.period)).map(pd => {
            const vals = Object.fromEntries(seriesKeys.map(k => {
              if (bySection) {
                const q = (secSeries[k] || []).find(x => x.period === pd);
                return [labelFor(k), q ? sumChans(q) : 0];
              }
              const q = pts.find(x => x.period === pd);
              return [labelFor(k), q ? ((q.by_channel || {})[k] || 0) : 0];
            }));
            const src = bySection
              ? Object.values(secSeries).flat().find(x => x.period === pd)
              : pts.find(x => x.period === pd);
            return {
              label: fmtPeriod(pd) + (src && src.partial ? "*" : ""),
              period: pd, _total: (!bySection && src) ? src._total ?? src.total : null,
              _partial: !!(src && src.partial),
              // Sum of the DRAWN segments, so the label always matches the bar.
              _stack: Object.values(vals).reduce((n, v) => n + v, 0),
              ...vals,
            };
          });

          // Reference scale: the All-Pages series at the same grain. Bars are
          // stacked, so the ceiling is the largest stack, not the largest
          // single channel.
          const refPts = (tc.series["growthbook.io|total"] || {})[tcGrain] || [];
          const stackMax = (arr) => arr.reduce((mx, p) => Math.max(mx,
            Object.values(p.by_channel || {}).reduce((n, v) => n + v, 0)), 0);
          const refMax = stackMax(refPts);
          // Never below this section's own peak. Every main-site section is a
          // subset of All pages so the ceiling is normally the All-pages max,
          // but docs is a SEPARATE site and is not bounded by it — clamping to
          // a smaller ceiling would silently cut the tops off its bars.
          const lockMax = Math.max(refMax, stackMax(pts));
          const yDomain = (tcLockY && lockMax) ? [0, Math.ceil(lockMax * 1.08)] : [0, "auto"];

          // Daily is 90 bars; a number above each one is unreadable, so the
          // labels appear on the grains where they fit.
          const showBarTotals = rows.length <= 26;

          // The stack total is drawn by one segment's LabelList, and a segment
          // with no value in a given week renders no label. Anchoring it to the
          // last CONFIGURED channel meant Organic Video — zero most weeks — so
          // totals vanished on those bars and sat mid-stack on others.
          // Anchor instead to whichever present channel is non-zero in the most
          // bars, and render it last so "top" really is the top of the stack.
          const anchorCh = [...seriesKeys].sort((a, b) =>
            rows.filter(r => r[labelFor(b)] > 0).length
            - rows.filter(r => r[labelFor(a)] > 0).length)[0];
          const stackOrder = seriesKeys.length
            ? [...seriesKeys.filter(k => k !== anchorCh), anchorCh] : [];
          // Compare like with like: the newest period is still accruing, so a
          // part-week against a full week reads as a crash (-27.4% for a month
          // that was 21 days in). Headline uses the last COMPLETE period and
          // the in-progress one is reported separately.
          // In section mode the headline must describe the whole stack, not
          // whichever single section the picker happens to hold. Built from
          // `rows`, which already honours both filters.
          const headlineRows = rows.map(r => ({
            period: r.period, partial: r._partial,
            total: bySection ? r._stack : r._total,
            pageviews: null, visits: null,
          }));
          const srcPts = bySection ? headlineRows : pts;
          const inProgress = srcPts.length && srcPts[srcPts.length - 1].partial
            ? srcPts[srcPts.length - 1] : null;
          const done = srcPts.filter(p => !p.partial);
          const latest = done.length ? done[done.length - 1] : null;
          const prior  = done.length > 1 ? done[done.length - 2] : null;
          const pct = (latest?.total != null && prior?.total)
            ? ((latest.total - prior.total) / prior.total * 100) : null;
          const btn = (active) => ({
            ...card({ padding: "5px 11px", marginRight: 6, cursor: "pointer",
                      display: "inline-block", fontSize: 12,
                      background: active ? C.primary : "transparent",
                      color: active ? "#fff" : C.muted,
                      fontWeight: active ? 700 : 400 }),
          });
          return (<>
            <Section title="Web Traffic">
              <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 12, textAlign: "left" }}>
                Plausible visitors by acquisition channel, refreshed daily. Sections are
                measured by <b>entry page</b> — the page the visit landed on — so the channel
                beside it describes how that visitor actually arrived. A visitor who lands on
                the blog and then clicks to Pricing counts under Blog, not Pricing.
                Each grain is fetched from Plausible at that grain rather than summed up from
                days, because visitors are deduplicated per period: a week is not the sum of
                its days. For the same reason the stacked bars total slightly more than the
                headline figure, and the sections total slightly more than All pages — one
                person can arrive twice, by different routes.
                {tc.updated_at && <> Last updated <b>{tc.updated_at.slice(0, 16).replace("T", " ")} UTC</b>.</>}
              </p>
              <div style={{ marginBottom: 12 }}>
                <div style={{ marginBottom: 7 }}>
                  {(tc.grains || []).map(g =>
                    <span key={g} style={btn(g === tcGrain)} onClick={() => setTcGrain(g)}>
                      {({ day: "Daily", week: "Weekly", month: "Monthly" })[g] || g}
                    </span>)}
                </div>
                <div>
                  <span style={{ fontSize: 10, color: C.muted, textTransform: "uppercase",
                                 letterSpacing: 0.5, marginRight: 6 }}>Stack</span>
                  {[["channel", "By Channel"], ["section", "By Section"]].map(([v, lbl]) =>
                    <span key={v} style={btn(tcStackBy === v)} onClick={() => setTcStackBy(v)}>
                      {lbl}
                    </span>)}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
                  <span style={{ fontSize: 10, color: C.muted, textTransform: "uppercase",
                                 letterSpacing: 0.5, marginRight: 1 }}>
                    {bySection ? "Sections stacked" : "Entry page"}
                  </span>
                  {bySection
                    ? <>
                        <span style={btn(false)} onClick={() => setTcHiddenSec(
                                visibleSections.length ? stackSections.map(x => x.key) : [])}>
                          {visibleSections.length ? "None" : "All"}
                        </span>
                        {stackSections.map(sec => {
                          const on = secOn(sec.key);
                          return (
                            <span key={sec.key}
                                  onClick={() => setTcHiddenSec(on
                                    ? [...tcHiddenSec, sec.key]
                                    : tcHiddenSec.filter(x => x !== sec.key))}
                                  style={{ ...card({ padding: "4px 9px", cursor: "pointer",
                                                     display: "inline-flex", alignItems: "center",
                                                     gap: 5, fontSize: 11, opacity: on ? 1 : 0.4,
                                                     fontWeight: on ? 600 : 400,
                                                     color: on ? C.primary : C.muted }) }}>
                              <span style={{ width: 9, height: 9, borderRadius: 2, flexShrink: 0,
                                             background: on ? (SEC_COLORS[sec.key] || C.muted) : "transparent",
                                             border: `1px solid ${SEC_COLORS[sec.key] || C.muted}` }} />
                              {secLabel(sec.key)}
                            </span>);
                        })}
                      </>
                    : (tc.sections || []).map(sec =>
                        <span key={sec.key} style={btn(sec.key === tcSection)}
                              onClick={() => setTcSection(sec.key)}>
                          {secLabel(sec.key)}
                        </span>)}
                </div>
                <label style={{ display: "inline-flex", alignItems: "center", gap: 6,
                                marginTop: 9, fontSize: 11, color: C.muted, cursor: "pointer" }}>
                  <input type="checkbox" checked={tcLockY}
                         onChange={e => setTcLockY(e.target.checked)} />
                  Fixed Y axis (scaled to All pages) — compare sections at the same scale
                </label>
                <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap",
                              gap: 5, alignItems: "center" }}>
                  <span style={{ fontSize: 10, color: C.muted, textTransform: "uppercase",
                                 letterSpacing: 0.5, marginRight: 4 }}>Channels</span>
                  <span style={btn(false)} onClick={() => setTcHidden(
                          visible.length ? (tc.channels || []) : [])}>
                    {visible.length ? "None" : "All"}
                  </span>
                  {present.map(c => {
                    const on = !isHidden(c);
                    return (
                      <span key={c}
                            onClick={() => setTcHidden(on ? [...tcHidden, c]
                                                          : tcHidden.filter(x => x !== c))}
                            style={{ ...card({ padding: "4px 9px", cursor: "pointer",
                                               display: "inline-flex", alignItems: "center",
                                               gap: 5, fontSize: 11,
                                               opacity: on ? 1 : 0.4,
                                               fontWeight: on ? 600 : 400,
                                               color: on ? C.primary : C.muted }) }}>
                        <span style={{ width: 9, height: 9, borderRadius: 2, flexShrink: 0,
                                       background: on ? (CH_COLORS[c] || C.muted) : "transparent",
                                       border: `1px solid ${CH_COLORS[c] || C.muted}` }} />
                        {c}
                      </span>
                    );
                  })}
                </div>
                {rows.some(r => r._partial) && (
                  <div style={{ fontSize: 10, color: C.muted, marginTop: 5 }}>
                    * {fmtPeriod(rows[rows.length - 1].period)} is still in progress — shown
                    faded and excluded from the comparison above.
                  </div>
                )}
                {!showBarTotals && (
                  <div style={{ fontSize: 10, color: C.muted, marginTop: 5 }}>
                    Bar totals are hidden on the daily view — {rows.length} bars is too many to label.
                    Switch to Weekly or Monthly to see them.
                  </div>
                )}
              </div>
              {latest && (
                <div style={{ display: "flex", gap: 22, alignItems: "baseline", marginBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 0.5 }}>
                      Last complete {tcGrain} — {fmtPeriod(latest.period)}
                      {bySection ? " · all sections" : ""}
                    </div>
                    <div style={{ fontSize: 23, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                      {latest.total != null ? latest.total.toLocaleString() : "\u2014"}
                      <span style={{ fontSize: 11, color: C.muted, fontWeight: 400 }}> visitors</span>
                    </div>
                  </div>
                  {pct != null && (
                    <div style={{ fontSize: 13, fontWeight: 700, color: pct >= 0 ? C.success : C.danger }}>
                      {pct >= 0 ? "\u25b2 " : "\u25bc "}{Math.abs(pct).toFixed(1)}%
                      <span style={{ color: C.muted, fontWeight: 400 }}> vs prior {tcGrain}</span>
                    </div>
                  )}
                  {latest.pageviews != null && (
                    <div style={{ fontSize: 12, color: C.muted }}>
                      {latest.pageviews.toLocaleString()} pageviews · {(latest.visits || 0).toLocaleString()} visits
                    </div>
                  )}
                  {inProgress && (
                    <div style={{ fontSize: 12, color: C.muted }}>
                      {fmtPeriod(inProgress.period)} in progress:{" "}
                      <b>{(inProgress.total ?? 0).toLocaleString()}</b> so far
                    </div>
                  )}
                </div>
              )}
              {!seriesKeys.length ? (
                <div style={{ height: 380, display: "flex", alignItems: "center",
                              justifyContent: "center", fontSize: 12, color: C.muted,
                              fontStyle: "italic" }}>
                  All channels hidden — turn one back on above.
                </div>
              ) : (
              <ResponsiveContainer width="100%" height={380}>
                <BarChart data={rows} margin={{ top: 8, right: 14, bottom: 4, left: 4 }}>
                  <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: C.muted }}
                         axisLine={{ stroke: C.border }} tickLine={false}
                         interval={tcGrain === "day" ? 6 : 0} />
                  <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={{ stroke: C.border }}
                         tickLine={false} domain={yDomain} allowDataOverflow={tcLockY}
                         tickFormatter={v => v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v} />
                  <RTooltip content={<StackTooltip />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                  {/* in-progress period drawn translucent so a short bar reads
                      as "not finished", not "fell off a cliff" */}
                  {stackOrder.map(c =>
                    <RBar key={c} dataKey={labelFor(c)} stackId="ch" fill={colorFor(c)}
                          shape={(props) => (
                            <rect x={props.x} y={props.y} width={props.width}
                                  height={props.height} fill={props.fill}
                                  opacity={props.payload && props.payload._partial ? 0.45 : 1} />
                          )}>
                      {/* Only the anchor segment carries the label, so it sits
                          above the whole stack rather than inside it. */}
                      {showBarTotals && c === anchorCh && (
                        <LabelList dataKey="_stack" position="top" offset={6}
                                   style={{ fontSize: 9, fill: C.muted, fontWeight: 600 }}
                                   formatter={v => v >= 10000 ? `${(v / 1000).toFixed(1)}k`
                                                              : v.toLocaleString()} />
                      )}
                    </RBar>)}
                </BarChart>
              </ResponsiveContainer>
              )}
            </Section>
          </>);
        })()}


        {tab === "conversions" && (() => {
          const cv = d.conversions;
          if (!cv || !(cv.conversions || []).length) {
            return <Section title="Conversions">
              <div style={{ fontSize: 13, color: C.muted, fontStyle: "italic" }}>
                No conversion history yet — run plausible_channels.py --backfill.
              </div></Section>;
          }
          const CH_COLORS = {
            "Direct": "#4285F4", "Organic Search": "#F5A15C", "Referral": "#A77BE3",
            "Paid Search": "#A3C759", "Organic Social": "#1FBFC4", "AI Assistants": "#F2C230",
            "Email": "#EE7BA8", "Paid Social": "#E8705A", "Organic Video": "#8E9BAA",
          };
          // Distinct from the channel palette — the two stack dimensions must
          // not share colours or a stack looks like the same series re-cut.
          // One colour per section. Every section needs an entry — an unmapped
          // key falls back to grey, and in a stacked chart several grey bands
          // are indistinguishable.
          const SEC_COLORS = {
            "growthbook.io|home": "#4285F4", "growthbook.io|product": "#7E57C2",
            "growthbook.io|pricing": "#E8705A",
            "growthbook.io|insights": "#F5A15C", "growthbook.io|blog": "#A77BE3",
            "growthbook.io|compare": "#1FBFC4",
            "growthbook.io|events": "#D9739B", "growthbook.io|podcast": "#5B8DEF",
            "growthbook.io|company": "#6B8E6B", "growthbook.io|unknown": "#B0B7BF",
            "growthbook.io|conversion_pages": "#C0392B", "growthbook.io|campaign": "#E0B43A",
            "growthbook.io|other": "#8E9BAA", "docs.growthbook.io|total": "#2E9E83",
          };
          const CV_COLORS = {
            demo_request: "#2E6FD6", contact_sales: "#C2553D", live_demo: "#7E57C2",
            asset_download: "#2E9E83", newsletter: "#D99A1E", other_form: "#8E9BAA",
            signup_click: "#B0457B", self_host_click: "#3E8E9E",
          };
          const btn = (active, disabled) => ({
            ...card({ padding: "5px 11px", marginRight: 6, marginBottom: 5,
                      cursor: disabled ? "default" : "pointer",
                      display: "inline-block", fontSize: 12,
                      opacity: disabled ? 0.35 : 1,
                      background: active && !disabled ? C.primary : "transparent",
                      color: active && !disabled ? "#fff" : C.muted,
                      fontWeight: active && !disabled ? 700 : 400 }),
          });
          const fmtPeriod = (iso) => {
            const [y, m, dd] = iso.split("-");
            if (cvGrain === "month") return `${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][+m-1]} ${y.slice(2)}`;
            return `${m}/${dd}`;
          };
          const pts = (cv.series[cvSection] || {})[cvGrain] || [];
          const byConversion = cvStackBy === "conversion";
          const convKeys = cv.conversions.map(c => c.key);

          // The picker is a FILTER over conversions, not a stack selector, so
          // it stays live in both modes: By Channel sums the selection into
          // each channel, By Conversion shows the selection as the series.
          // null means "everything", so a conversion added later is included
          // by default rather than silently missing from a stored list.
          const NO_SIGNUP = "__nosignup__";
          const noSignupSet = convKeys.filter(k => k !== "signup_click");
          const wanted = cvPick === null ? convKeys
            : cvPick === NO_SIGNUP ? noSignupSet
            : cvPick.filter(k => convKeys.includes(k));
          const isAll = cvPick === null || wanted.length === convKeys.length;
          const isNoSignup = !isAll && wanted.length === noSignupSet.length
            && noSignupSet.every(k => wanted.includes(k));
          const label = isAll ? "All"
            : isNoSignup ? "All except sign-ups"
            : wanted.length === 1
              ? (cv.conversions.find(c => c.key === wanted[0])?.label || wanted[0])
              : `${wanted.length} conversions`;
          const picked = { label };
          // Caveats for whatever is selected — several can apply at once.
          const activeCaveats = wanted
            .map(k => cv.conversions.find(c => c.key === k))
            .filter(c => c?.caveat);
          const toggleConv = (k) => {
            const next = wanted.includes(k) ? wanted.filter(x => x !== k) : [...wanted, k];
            setCvPick(next.length === convKeys.length ? null : next);   // presets collapse to a list
          };

          const chanOn = (c) => !cvHiddenCh.includes(c);
          const visibleChans = (cv.channels || []).filter(chanOn);
          const bySection = cvStackBy === "section";

          // Sections that partition the traffic. "All pages" is the aggregate
          // of the others, so stacking it alongside them would double every
          // bar; docs is a separate site and belongs in the stack.
          const stackSections = (cv.sections || [])
            .filter(x => x.key !== "growthbook.io|total");
          const secOn = (k) => !cvHiddenSec.includes(k);
          const visibleSections = stackSections.filter(x => secOn(x.key));
          const secLabel = (k) => {
            const x = (cv.sections || []).find(y => y.key === k);
            return !x ? k : (x.site === "docs.growthbook.io" ? "Docs" : x.label);
          };

          // One accessor for both stack dimensions, with the channel filter
          // applied in each — a hidden channel must drop out of a conversion
          // stack just as it does from a channel stack.
          // Sum the selected conversions x visible channels out of one period
          // blob. Used directly in section mode (one blob per section) and as
          // the inner sum for the other two.
          const sumCells = (cells, onlyConv) => wanted.reduce((n, ck) => {
            if (onlyConv && ck !== onlyConv) return n;
            return n + Object.entries((cells || {})[ck] || {})
              .reduce((m, [ch, v]) => m + (chanOn(ch) ? v : 0), 0);
          }, 0);

          const valueFor = (p, seriesKey) => {
            const cells = p.cells || {};
            if (byConversion) return sumCells(cells, seriesKey);
            return wanted.reduce((n, ck) => n + ((cells[ck] || {})[seriesKey] || 0), 0);
          };

          const candidates = byConversion ? wanted : visibleChans;
          // Section mode reads across sections, so periods come from the union
          // of their series — a sparse section may be missing a period that
          // another one has, and indexing off a single section would drop it.
          const secSeries = Object.fromEntries(visibleSections.map(x =>
            [x.key, (cv.series[x.key] || {})[cvGrain] || []]));
          const sectionPeriods = [...new Set(
            Object.values(secSeries).flat().map(p => p.period))].sort();

          const seriesKeys = bySection
            ? visibleSections.map(x => x.key)
                .filter(k => (secSeries[k] || []).some(p => sumCells(p.cells) > 0))
            : candidates.filter(k => pts.some(p => valueFor(p, k) > 0));
          const labelFor = (k) => bySection ? secLabel(k)
            : byConversion ? (cv.conversions.find(c => c.key === k)?.label || k) : k;
          const colorFor = (k) => bySection ? (SEC_COLORS[k] || C.muted)
            : byConversion ? (CV_COLORS[k] || C.muted) : (CH_COLORS[k] || C.muted);

          const rows = (bySection ? sectionPeriods : pts.map(p => p.period)).map(pd => {
            const vals = Object.fromEntries(seriesKeys.map(k => {
              if (bySection) {
                const p = (secSeries[k] || []).find(x => x.period === pd);
                return [labelFor(k), p ? sumCells(p.cells) : 0];
              }
              const p = pts.find(x => x.period === pd);
              return [labelFor(k), p ? valueFor(p, k) : 0];
            }));
            // A period is in progress if ANY contributing series says so —
            // they all share one calendar, so one flag is enough.
            const isPartial = bySection
              ? Object.values(secSeries).some(arr =>
                  arr.some(x => x.period === pd && x.partial))
              : !!(pts.find(x => x.period === pd) || {}).partial;
            return { label: fmtPeriod(pd) + (isPartial ? "*" : ""), _partial: isPartial,
                     _stack: Object.values(vals).reduce((n, v) => n + v, 0), ...vals };
          });
          const anchorKey = [...seriesKeys].sort((a, b) =>
            rows.filter(r => r[labelFor(b)] > 0).length
            - rows.filter(r => r[labelFor(a)] > 0).length)[0];
          const stackOrder = seriesKeys.length
            ? [...seriesKeys.filter(k => k !== anchorKey), anchorKey] : [];
          const doneRows = rows.filter(r => !r._partial);
          const grand = doneRows.reduce((n, r) => n + r._stack, 0);
          const openRow = rows.find(r => r._partial);

          // Matrix: every conversion x every section, summed over the periods
          // shown. The per-period chart is too sparse to read at these volumes,
          // so the table is where the cross-tab actually lives.
          // By Channel turns the rows into channels so the table reads the same
          // way as the chart above it. Channel rows sum only the conversions the
          // picker selects, again to match the chart; conversion rows show every
          // conversion, as before. Hidden channels drop out of both.
          const tableByChannel = cvStackBy === "channel";
          const sumSec = (sec, pick) => ((cv.series[sec.key] || {})[cvGrain] || [])
            .reduce((n, p) => n + pick(p.cells || {}), 0);
          const matrix = tableByChannel
            ? visibleChans.map(ch => ({
                c: { key: ch, label: ch },
                cells: (cv.sections || []).map(sec => sumSec(sec, cells =>
                  wanted.reduce((m, ck) => m + ((cells[ck] || {})[ch] || 0), 0))),
              })).filter(r => r.cells.some(v => v))
            : cv.conversions.map(c => ({
                c,
                cells: (cv.sections || []).map(sec => sumSec(sec, cells =>
                  Object.values(cells[c.key] || {}).reduce((m, v) => m + v, 0))),
              }));

          return (<>
            <Section title="Conversions">
              <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 12, textAlign: "left" }}>
                Plausible conversions by <b>entry page</b> and channel — where the visit
                started, not where it converted. Plausible has a single generic form goal, so
                these are split apart by the form's path. Volumes are small (single digits per
                week for most), so the table below carries the cross-tab and the chart is
                indicative. Two kinds of form are excluded as not web-driven: giveaway and contest
                entries, and field-marketing registrations under /events/ — exec dinners,
                conferences and meetups, which merely use a web sign-up page. The live group
                demo is the one /events/ form kept, since that one is inbound.
              </p>
              <div style={{ marginBottom: 10 }}>
                <div>{(cv.grains || []).map(g =>
                  <span key={g} style={btn(g === cvGrain)} onClick={() => setCvGrain(g)}>
                    {({ day: "Daily", week: "Weekly", month: "Monthly" })[g] || g}
                  </span>)}</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5, alignItems: "center" }}>
                  <span style={{ fontSize: 10, color: C.muted, textTransform: "uppercase",
                                 letterSpacing: 0.5, marginRight: 1 }}>
                    {bySection ? "Sections stacked" : "Entry page"}
                  </span>
                  {bySection
                    ? <>
                        <span style={btn(false)} onClick={() => setCvHiddenSec(
                                visibleSections.length ? stackSections.map(x => x.key) : [])}>
                          {visibleSections.length ? "None" : "All"}
                        </span>
                        {stackSections.map(sec => {
                          const on = secOn(sec.key);
                          return (
                            <span key={sec.key}
                                  onClick={() => setCvHiddenSec(on
                                    ? [...cvHiddenSec, sec.key]
                                    : cvHiddenSec.filter(x => x !== sec.key))}
                                  style={{ ...card({ padding: "4px 9px", cursor: "pointer",
                                                     display: "inline-flex", alignItems: "center",
                                                     gap: 5, fontSize: 11, opacity: on ? 1 : 0.4,
                                                     fontWeight: on ? 600 : 400,
                                                     color: on ? C.primary : C.muted }) }}>
                              <span style={{ width: 9, height: 9, borderRadius: 2, flexShrink: 0,
                                             background: on ? (SEC_COLORS[sec.key] || C.muted) : "transparent",
                                             border: `1px solid ${SEC_COLORS[sec.key] || C.muted}` }} />
                              {secLabel(sec.key)}
                            </span>);
                        })}
                      </>
                    : (cv.sections || []).map(sec =>
                        <span key={sec.key} style={btn(sec.key === cvSection)}
                              onClick={() => setCvSection(sec.key)}>
                          {secLabel(sec.key)}
                        </span>)}
                </div>
                <div>
                  <span style={{ fontSize: 10, color: C.muted, textTransform: "uppercase",
                                 letterSpacing: 0.5, marginRight: 6 }}>Stack</span>
                  {[["section", "By Section"], ["channel", "By Channel"],
                    ["conversion", "By Conversion"]].map(([v, lbl]) =>
                    <span key={v} style={btn(cvStackBy === v)} onClick={() => setCvStackBy(v)}>
                      {lbl}
                    </span>)}
                </div>
                <div>
                  <span style={{ fontSize: 10, color: C.muted, textTransform: "uppercase",
                                 letterSpacing: 0.5, marginRight: 6 }}>Conversion</span>
                  <span style={btn(isAll)} onClick={() => setCvPick(null)}>All</span>
                  <span style={btn(isNoSignup)} onClick={() => setCvPick(noSignupSet)}>
                    No Sign-ups
                  </span>
                  <span style={{ color: C.border, margin: "0 4px" }}>|</span>
                  {cv.conversions.map(c => {
                    const on = wanted.includes(c.key);
                    return (
                      <span key={c.key} onClick={() => toggleConv(c.key)}
                            style={{ ...card({ padding: "4px 9px", marginRight: 5,
                                               marginBottom: 5, cursor: "pointer",
                                               display: "inline-flex", alignItems: "center",
                                               gap: 5, fontSize: 11, opacity: on ? 1 : 0.4,
                                               fontWeight: on ? 600 : 400,
                                               color: on ? C.primary : C.muted }) }}>
                        <span style={{ width: 9, height: 9, borderRadius: 2, flexShrink: 0,
                                       background: on ? (CV_COLORS[c.key] || C.muted) : "transparent",
                                       border: `1px solid ${CV_COLORS[c.key] || C.muted}` }} />
                        {c.label}{c.caveat ? " ⚠" : ""}
                      </span>);
                  })}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5,
                              alignItems: "center", marginTop: 3 }}>
                  <span style={{ fontSize: 10, color: C.muted, textTransform: "uppercase",
                                 letterSpacing: 0.5, marginRight: 1 }}>Channels</span>
                  <span style={btn(false)} onClick={() => setCvHiddenCh(
                          visibleChans.length ? (cv.channels || []) : [])}>
                    {visibleChans.length ? "None" : "All"}
                  </span>
                  {(cv.channels || []).map(ch => {
                    const on = chanOn(ch);
                    return (
                      <span key={ch}
                            onClick={() => setCvHiddenCh(on ? [...cvHiddenCh, ch]
                                                            : cvHiddenCh.filter(x => x !== ch))}
                            style={{ ...card({ padding: "4px 9px", cursor: "pointer",
                                               display: "inline-flex", alignItems: "center",
                                               gap: 5, fontSize: 11, opacity: on ? 1 : 0.4,
                                               fontWeight: on ? 600 : 400,
                                               color: on ? C.primary : C.muted }) }}>
                        <span style={{ width: 9, height: 9, borderRadius: 2, flexShrink: 0,
                                       background: on ? (CH_COLORS[ch] || C.muted) : "transparent",
                                       border: `1px solid ${CH_COLORS[ch] || C.muted}` }} />
                        {ch}
                      </span>);
                  })}
                </div>
              </div>
              {activeCaveats.length > 0 && (
                <div style={{ ...card({ padding: "7px 11px", marginBottom: 10,
                                        background: "#FFF8E1" }),
                              fontSize: 11, color: "#7A6000" }}>
                  {activeCaveats.map(c =>
                    <div key={c.key}><b>{c.label}:</b> {c.caveat}</div>)}
                </div>
              )}
              <div style={{ fontSize: 20, fontWeight: 700, marginBottom: 2 }}>
                {grand.toLocaleString()}
                <span style={{ fontSize: 11, color: C.muted, fontWeight: 400 }}>
                  {" "}{picked?.label}{bySection ? " across all sections" : ""} over the {doneRows.length} complete {cvGrain}s
                  {wanted.length > 1
                    ? " — conversion types added together, so one visitor doing two counts twice"
                    : ""}
                  {cvHiddenCh.length ? ` · ${cvHiddenCh.length} channel(s) hidden` : ""}
                </span>
                {openRow && (
                  <div style={{ fontSize: 11, color: C.muted, fontWeight: 400, marginTop: 2 }}>
                    {openRow.label.replace("*", "")} in progress: <b>{openRow._stack}</b> so far
                    — shown faded, excluded from the total above.
                  </div>
                )}
              </div>
              {!wanted.length ? (
                <div style={{ height: 200, display: "flex", alignItems: "center",
                              justifyContent: "center", fontSize: 12, color: C.muted,
                              fontStyle: "italic" }}>
                  No conversions selected — pick one above.
                </div>
              ) : !seriesKeys.length ? (
                <div style={{ height: 200, display: "flex", alignItems: "center",
                              justifyContent: "center", fontSize: 12, color: C.muted,
                              fontStyle: "italic" }}>
                  No {picked?.label} recorded{bySection ? "" : " for this entry page"} with the current filters.
                </div>
              ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={rows} margin={{ top: 14, right: 14, bottom: 4, left: 4 }}>
                  <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 10, fill: C.muted }}
                         axisLine={{ stroke: C.border }} tickLine={false}
                         interval={cvGrain === "day" ? 6 : 0} />
                  <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={{ stroke: C.border }}
                         tickLine={false} allowDecimals={false} />
                  <RTooltip content={<StackTooltip />} cursor={{ fill: "rgba(0,0,0,0.04)" }} />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  {stackOrder.map(k =>
                    <RBar key={k} dataKey={labelFor(k)} stackId="cv" fill={colorFor(k)}
                          shape={(props) => (
                            <rect x={props.x} y={props.y} width={props.width}
                                  height={props.height} fill={props.fill}
                                  opacity={props.payload && props.payload._partial ? 0.45 : 1} />
                          )}>
                      {k === anchorKey && (
                        <LabelList dataKey="_stack" position="top" offset={6}
                                   style={{ fontSize: 9, fill: C.muted, fontWeight: 600 }}
                                   formatter={v => v || ""} />
                      )}
                    </RBar>)}
                </BarChart>
              </ResponsiveContainer>
              )}
            </Section>

            <Section title="Conversions by entry page">
              <div style={{ overflowX: "auto" }}>
                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                  <thead><tr>
                    <th style={{ textAlign: "left", padding: "6px 8px", color: C.muted,
                                 borderBottom: `1px solid ${C.border}` }}>
                      {tableByChannel ? "Channel" : "Conversion"}
                    </th>
                    {(cv.sections || []).map(sec =>
                      <th key={sec.key} style={{ textAlign: "right", padding: "6px 8px",
                                                 color: C.muted, fontWeight: 600,
                                                 borderBottom: `1px solid ${C.border}` }}>
                        {sec.site === "docs.growthbook.io" ? "Docs" : sec.label}
                      </th>)}
                  </tr></thead>
                  <tbody>
                    {matrix.map(({ c, cells }) =>
                      <tr key={c.key}>
                        <td style={{ padding: "5px 8px", borderBottom: `1px solid ${C.border}` }}>
                          {c.label}
                          {c.caveat && <span title={c.caveat} style={{ color: "#C9A227" }}> ⚠</span>}
                        </td>
                        {cells.map((v, i) =>
                          <td key={i} style={{ textAlign: "right", padding: "5px 8px",
                                               fontVariantNumeric: "tabular-nums",
                                               color: v ? C.primary : C.border,
                                               fontWeight: i === 0 ? 700 : 400,
                                               borderBottom: `1px solid ${C.border}` }}>
                            {v || "·"}
                          </td>)}
                      </tr>)}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td style={{ padding: "7px 8px", fontWeight: 700,
                                   borderTop: `2px solid ${C.border}` }}>
                        Total conversions
                      </td>
                      {(cv.sections || []).map((sec, i) => {
                        const t = matrix.reduce((n, m) => n + (m.cells[i] || 0), 0);
                        return (
                          <td key={sec.key} style={{ textAlign: "right", padding: "7px 8px",
                                                     fontWeight: 700,
                                                     fontVariantNumeric: "tabular-nums",
                                                     color: t ? C.primary : C.border,
                                                     borderTop: `2px solid ${C.border}` }}>
                            {t || "·"}
                          </td>);
                      })}
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div style={{ fontSize: 10, color: C.muted, marginTop: 7, textAlign: "left" }}>
                {tableByChannel
                  ? <>Rows are channels, counting {isAll ? "every conversion" : <>only the
                    conversions picked above ({label})</>}. </>
                  : null}
                The total row adds the conversion types together, so one visitor who both
                requested a demo and subscribed counts twice. "All pages" is Plausible's own
                figure for the whole site, so it is not the sum of the columns beside it — one
                visitor can start two visits on different pages in the same period. ⚠ marks a
                conversion whose definition carries a caveat; hover it.
              </div>
              <div style={{ marginTop: 10 }}><SelfHostNote /></div>
            </Section>
          </>);
        })()}


        {tab === "kpi" && (() => {
          const k = d.kpi;
          if (!k || !(k.metrics || []).length) {
            return <Section title="Quarterly Pipeline Generate KPIs">
              <div style={{ fontSize: 13, color: C.muted, fontStyle: "italic" }}>
                No KPI snapshot for this week yet.
              </div></Section>;
          }
          const fmt = (v, unit) => v == null ? "\u2014"
            : unit === "usd"
              ? (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : `$${Math.round(v).toLocaleString()}`)
              : Math.round(v).toLocaleString();

          const metricCard = (m) => {
            const rows = m.points.map(p => ({
              label: p.week === 0 ? "Start" : `W${p.week}`, week: p.week,
              actual: p.value, target: p.target, partial: p.partial,
            }));
            const l = m.latest;
            const pct = l && m.target ? (l.value / m.target) * 100 : null;
            const ahead = m.gap != null && m.gap >= 0;
            return (
              <div key={m.key} style={{ ...card({ padding: 16, marginBottom: 18 }) }}>
                <div style={{ display: "flex", justifyContent: "space-between",
                              alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.primary }}>
                    {m.label}
                    <span style={{ fontSize: 10, color: C.muted, fontWeight: 400,
                                   textTransform: "uppercase", letterSpacing: 0.4, marginLeft: 8 }}>
                      {m.kind === "stock" ? "balance" : "cumulative"}
                    </span>
                  </div>
                  {m.has_data && (
                    <div style={{ display: "flex", gap: 14, alignItems: "baseline" }}>
                      <span style={{ fontSize: 20, fontWeight: 700, fontVariantNumeric: "tabular-nums" }}>
                        {fmt(l.value, m.unit)}
                      </span>
                      <span style={{ fontSize: 12, color: C.muted }}>
                        of {fmt(m.target, m.unit)}
                        {pct != null && <strong style={{ marginLeft: 6, color: C.primary }}>{pct.toFixed(0)}%</strong>}
                      </span>
                      {m.gap != null && (
                        <span style={{ fontSize: 12, fontWeight: 700,
                                       color: ahead ? C.success : C.danger }}>
                          {ahead ? "\u25b2 " : "\u25bc "}{fmt(Math.abs(m.gap), m.unit)} vs pace
                        </span>
                      )}
                      {m.required_per_week != null && (
                        <span style={{ fontSize: 11, color: C.muted }}>
                          needs {fmt(m.required_per_week, m.unit)}/wk
                        </span>
                      )}
                    </div>
                  )}
                </div>
                {!m.has_data ? (
                  <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic", marginTop: 10, textAlign: "left" }}>
                    Not yet tracked — {m.source}
                  </div>
                ) : (
                  <>
                  <ResponsiveContainer width="100%" height={210}>
                    <LineChart data={rows} margin={{ top: 10, right: 12, bottom: 2, left: 4 }}>
                      <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fill: C.muted }}
                             axisLine={{ stroke: C.border }} tickLine={false} />
                      <YAxis tick={{ fontSize: 10, fill: C.muted }} axisLine={{ stroke: C.border }}
                             tickLine={false}
                             tickFormatter={(v) => m.unit === "usd"
                               ? (v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : `${Math.round(v / 1000)}k`)
                               : v} />
                      <RTooltip contentStyle={{ fontSize: 12, borderRadius: 6, border: `1px solid ${C.border}` }}
                        formatter={(v, n) => [v == null ? "not measured" : fmt(v, m.unit), n]} />
                      <Legend wrapperStyle={{ fontSize: 11 }} iconType="plainline" />
                      <Line type="monotone" dataKey="target" name="Target pace"
                            stroke={C.muted} strokeWidth={1.6} strokeDasharray="5 4"
                            dot={false} connectNulls />
                      <Line type="monotone" dataKey="actual" name="Actual"
                            stroke={ahead ? C.success : C.accent} strokeWidth={2.6}
                            dot={{ r: 3 }} connectNulls={false} />
                    </LineChart>
                  </ResponsiveContainer>
                  <div style={{ fontSize: 10, color: C.muted, marginTop: 4, textAlign: "left" }}>
                    {m.kind === "stock"
                      ? `A balance, not a running total \u2014 each point is the pipeline standing at that week, so it is not accumulated.${
                          m.baseline != null
                            ? ` The target ramps from the ${fmt(m.baseline, m.unit)} the quarter opened with to ${fmt(m.target, m.unit)}, so it measures the ${fmt(m.target - m.baseline, m.unit)} of growth required \u2014 not the balance itself.`
                            : ""}`
                      : "Cumulative through the quarter against a straight-line target."}
                    {l && l.partial && " The last point is a week still in progress."}
                  </div>
                  </>
                )}
              </div>
            );
          };

          return (<>
            <WeekFunnelStrip rw={k.report_week} sa={d.search_alignment} signups={d.signups} />
            <Section title="Quarterly Pipeline Generate KPIs">
              <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 14, textAlign: "left" }}>
                Quarter <b>{k.quarter_start}</b> to <b>{k.quarter_end}</b> — {k.weeks} weeks
                counted from the quarter's first day (fiscal weeks, not the Mon–Sun week above). The dashed line is the target spread evenly across the quarter —
                from zero for metrics that accumulate, and from the balance the quarter opened
                with for those that do not. The solid line is what actually happened, captured
                weekly so later edits in HubSpot cannot rewrite what an earlier week looked like.
              </p>
              {k.metrics.map(metricCard)}
            </Section>
          </>);
        })()}


        {tab === "strategy" && (() => {
          const strat = d.strategy;
          if (!strat || !(strat.opportunities || []).length) {
            return <Section title="🧭 Strategy"><div style={{ ...card({ padding: "16px 20px" }), color: C.muted, fontSize: 13 }}>Strategy scoring will appear after the next pipeline run.</div></Section>;
          }
          const ns = strat.northStar || {};
          const opps = strat.opportunities || [];
          const HZ = [
            { key: "Harvest", emoji: "🌾", desc: "Fix & instrument what exists", color: C.success, ns: "AI Citation Rate" },
            { key: "Own the Category", emoji: "🚩", desc: "Plant the flag", color: C.accent, ns: "AI Share of Voice" },
            { key: "Build the Moat", emoji: "🏰", desc: "Compounding assets", color: "#6A5ACD", ns: "Brand Search + Topical Authority" },
          ];
          const isActNow = o => (o.persistence || "").includes("gate");

          // ── Competitor Heat inputs ──────────────────────────────────────────
          // Demand signal only (never a trigger). Three quick reads kept from the
          // old tactical tabs, per user request: (1) top competitor moves this week,
          // (2) per-competitor ETV WoW arrows, (3) the loudest competitor YouTube
          // outlier. GrowthBook is excluded from all three — this is competitor heat.
          const heatMoves = (d.new_content || [])
            .filter(n => n.competitor && !n.competitor.startsWith("GrowthBook"))
            .sort((a, b) => (b.threat ?? 0) - (a.threat ?? 0))
            .slice(0, 5);
          // WoW from the two most-recent weekly ETV points (already ≥7 days apart).
          // Include GrowthBook so the reader can see where it stands vs competitors.
          // Its row is highlighted as "us" and carries a caveat: GB's ETV
          // UNDERREPORTS because DataForSEO doesn't count branded search (~55% of
          // GB clicks) — so its true footprint is higher than the number shown.
          // 4-week (~monthly) ETV delta, not WoW: DataForSEO's ETV index refreshes
          // ~monthly, so 7-day deltas are near-zero noise. Baseline = the earlier
          // point closest to 28 days before the latest; null if no usable baseline.
          const heatEtv = Object.entries(d.etv_trend || {})
            .map(([comp, pts]) => {
              const clean = (pts || []).filter(p => p.etv != null);
              const last = clean[clean.length - 1];
              const target = last ? new Date(last.date).getTime() - 28 * 864e5 : 0;
              let base = null;
              for (const p of clean) {
                if (p === last) continue;
                if (!base || Math.abs(new Date(p.date).getTime() - target) < Math.abs(new Date(base.date).getTime() - target)) base = p;
              }
              const delta = last && base && base.etv ? Math.round(((last.etv - base.etv) / base.etv) * 100) : null;
              const meta = (d.competitors || []).find(c => c.name === comp) || {};
              return { comp, etv: last?.etv ?? null, delta, isGB: comp === "GrowthBook",
                       unfiltered: meta.etv_unfiltered ?? null,
                       brandedPct: meta.branded_pct ?? null };
            })
            .filter(r => r.etv != null)
            .sort((a, b) => (b.etv ?? 0) - (a.etv ?? 0));
          const heatVideo = ((d.youtube?.channels) || [])
            .filter(c => c.name !== "GrowthBook")
            .flatMap(c => (c.videos || []).filter(v => v.is_outlier).map(v => ({ ...v, competitor: c.name })))
            .sort((a, b) => (b.mult ?? 0) - (a.mult ?? 0))[0] || null;
          const hasHeat = heatMoves.length || heatEtv.length || heatVideo;

          return (<>
            {/* Competitor Heat — demand signal snapshot (competitor activity only) */}
            {hasHeat && (
              <Section title="🔥 Competitor Heat">
                <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 12, textAlign: "left" }}>
                  A demand signal, not a to-do list. Competitor activity informs the Demand and Strategic-Fit
                  scores above — it never triggers an action on its own.
                </p>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
                  {/* Top competitor moves */}
                  <div style={{ ...card({ padding: "12px 14px" }), flex: 1, minWidth: 280 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.primary, marginBottom: 8 }}>Top moves this week</div>
                    {heatMoves.length === 0
                      ? <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>No high-threat competitor pages this week.</div>
                      : heatMoves.map((n, i) => (
                          <div key={i} style={{ display: "flex", gap: 8, alignItems: "baseline", marginBottom: 6 }}>
                            {n.threat != null && (
                              <span style={{ fontSize: 10, fontWeight: 700, color: n.threat >= 8 ? C.danger : C.warning, whiteSpace: "nowrap" }}>{n.threat}/10</span>
                            )}
                            <span style={{ fontSize: 12, lineHeight: 1.35, textAlign: "left" }}>
                              <span style={{ fontWeight: 600, color: COMP_COLORS[n.competitor] || C.primary }}>{n.competitor}</span>
                              {" — "}
                              {n.url
                                ? <a href={safeHref(n.url)} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{n.slug}</a>
                                : <span style={{ color: "#2C3E50" }}>{n.slug}</span>}
                            </span>
                          </div>
                        ))}
                  </div>
                  {/* Per-competitor ETV WoW */}
                  <div style={{ ...card({ padding: "12px 14px" }), flex: 1, minWidth: 240 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.primary, marginBottom: 2 }}>Non-brand content ETV · 4-wk Δ</div>
                    <div style={{ fontSize: 10, color: C.muted, marginBottom: 8, lineHeight: 1.4, textAlign: "left" }}>
                      How much search demand each competitor earns that GrowthBook could realistically
                      compete for. Brand searches are excluded — nobody wins "launchdarkly" but
                      LaunchDarkly — along with homepages (93–99% brand search), pricing, login and
                      careers pages. Keyword variants that return the same page are collapsed so one
                      visitor is not counted several times.
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
                                  gap: 8, padding: "0 0 4px", marginBottom: 4,
                                  borderBottom: `1px solid ${C.border}` }}>
                      <span style={{ fontSize: 9.5, fontWeight: 700, color: C.muted,
                                     textTransform: "uppercase", letterSpacing: 0.4 }}>Competitor</span>
                      <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                        <span style={{ fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase",
                                       letterSpacing: 0.4, minWidth: 54, textAlign: "right" }}
                              title="Search demand excluding brand terms — what is actually contestable">
                          Contestable</span>
                        <span style={{ fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase",
                                       letterSpacing: 0.4, minWidth: 52, textAlign: "right" }}
                              title="Total search visibility including brand terms. Hover a figure for its branded share.">
                          Total</span>
                        <span style={{ fontSize: 9.5, fontWeight: 700, color: C.muted, textTransform: "uppercase",
                                       letterSpacing: 0.4, minWidth: 56, textAlign: "right" }}
                              title="Change in contestable demand over the last 4 weeks">
                          4-wk Δ</span>
                      </span>
                    </div>
                    {heatEtv.length === 0
                      ? <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>No ETV trend yet.</div>
                      : heatEtv.map((r, i) => {
                          // null = no 4-week baseline ("—"); 0 = genuinely flat ("≈0%").
                          const noBase = r.delta == null, zero = r.delta === 0, up = r.delta > 0;
                          return (
                            <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline",
                              marginBottom: 5, fontSize: 12,
                              // Highlight GrowthBook ("us") so it stands out against the competition.
                              ...(r.isGB ? { background: "#EAF7EF", borderLeft: `3px solid ${C.success}`, padding: "3px 6px", margin: "2px -6px 5px", borderRadius: 4 } : {}) }}>
                              <span style={{ fontWeight: r.isGB ? 800 : 600, color: r.isGB ? C.success : (COMP_COLORS[r.comp] || C.primary) }}>
                                {r.comp}{r.isGB ? " ★" : ""}
                              </span>
                              <span style={{ display: "flex", gap: 8, alignItems: "baseline" }}>
                                <span style={{ color: "#2C3E50", fontWeight: r.isGB ? 700 : 400,
                                               minWidth: 54, textAlign: "right",
                                               fontVariantNumeric: "tabular-nums" }}>
                                  {r.etv.toLocaleString()}{r.isGB ? "*" : ""}
                                </span>
                                {r.unfiltered != null && (
                                  <span style={{ color: C.muted, fontSize: 11, minWidth: 52,
                                                 textAlign: "right", fontVariantNumeric: "tabular-nums" }}
                                        title={`Total unfiltered ETV ${r.unfiltered.toLocaleString()}`
                                               + (r.brandedPct != null ? ` · ${r.brandedPct}% branded` : "")}>
                                    {r.unfiltered.toLocaleString()}
                                  </span>
                                )}
                                <span style={{ fontWeight: 700, minWidth: 56, textAlign: "right", color: (noBase || zero) ? C.muted : (up ? C.success : C.danger) }}>
                                  {noBase ? "—" : zero ? "≈0%" : `${up ? "▲" : "▼"} ${Math.abs(r.delta)}%`}
                                </span>
                              </span>
                            </div>
                          );
                        })}
                    {heatEtv.some(r => r.isGB) && (
                      <div style={{ fontSize: 10, color: C.muted, marginTop: 6, lineHeight: 1.4 }}>
                        ★ GrowthBook. *Brand search is excluded here by design, and ~55% of GrowthBook's
                        search clicks are branded — so this measures contested demand, not total footprint.
                        Grey = unfiltered total. Hover a grey figure for its branded share.
                      </div>
                    )}
                  </div>
                  {/* Loudest competitor YouTube outlier */}
                  <div style={{ ...card({ padding: "12px 14px" }), flex: 1, minWidth: 240 }}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: C.primary, marginBottom: 8 }}>Video outlier</div>
                    {!heatVideo
                      ? <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>No competitor video exceeded 2× channel average.</div>
                      : <div style={{ fontSize: 12, lineHeight: 1.4, textAlign: "left" }}>
                          <span style={{ fontWeight: 600, color: COMP_COLORS[heatVideo.competitor] || C.primary }}>{heatVideo.competitor}</span>
                          {" — "}
                          {heatVideo.url
                            ? <a href={heatVideo.url} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{heatVideo.title}</a>
                            : <span style={{ color: "#2C3E50" }}>{heatVideo.title}</span>}
                          <div style={{ marginTop: 6, color: C.success, fontWeight: 700 }}>
                            🔥 {heatVideo.mult != null ? heatVideo.mult.toFixed(1) : "?"}× channel avg · {(heatVideo.views || 0).toLocaleString()} views
                          </div>
                        </div>}
                  </div>
                </div>
              </Section>
            )}

            {/* North-star strip */}
            <Section title="🧭 North-Star Metrics">
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <MetricCard label="AI Share of Voice" value={ns.aiShareOfVoice?.value != null ? `${ns.aiShareOfVoice.value}%` : "—"} change={ns.aiShareOfVoice?.trend4wk} sub={`target ${ns.aiShareOfVoice?.target || "15-25"}%`} />
                <MetricCard label="AI Citation Rate" value={ns.aiCitationRate?.value != null ? `${ns.aiCitationRate.value}%` : "—"} change={ns.aiCitationRate?.trend4wk} sub="vs 4-wk" />
                <MetricCard label="AI Mention Rate" value={ns.aiMentionRate?.value != null ? `${ns.aiMentionRate.value}%` : "—"} change={ns.aiMentionRate?.trend4wk} sub="vs 4-wk" />
                <MetricCard label="AI-Sourced Pipeline" value="—" sub="instrumentation pending" />
              </div>
            </Section>

            {/* Footprint trajectory — GrowthBook's organic ranking footprint over
                time (DataForSEO historical_rank_overview). A portfolio-level
                "are we persistently growing?" signal, distinct from the per-keyword
                gate. Only renders when the payload carries strategy.portfolio. */}
            {strat.portfolio && (strat.portfolio.series || []).length > 0 && (() => {
              const pf = strat.portfolio;
              const dirColor = pf.direction === "growing" ? C.success
                : pf.direction === "declining" ? C.danger : C.muted;
              const dirArrow = pf.direction === "growing" ? "▲"
                : pf.direction === "declining" ? "▼" : "▬";
              return (
                <Section title="📈 Search Footprint Trajectory">
                  <div style={{ display: "flex", gap: 16, flexWrap: "wrap", alignItems: "stretch" }}>
                    <div style={{ ...card({ padding: "14px 18px", minWidth: 220 }), display: "flex", flexDirection: "column", justifyContent: "center" }}>
                      <div style={{ fontSize: 12, color: C.muted }}>Keywords in Top 10</div>
                      <div style={{ fontSize: 34, fontWeight: 800, color: C.primary, lineHeight: 1.1 }}>
                        {(pf.top10 ?? 0).toLocaleString()}
                      </div>
                      <div style={{ fontSize: 13, fontWeight: 700, color: dirColor, marginTop: 2 }}>
                        {dirArrow} {pf.top10Delta3mo > 0 ? "+" : ""}{pf.top10Delta3mo} vs 3 mo ago · {pf.direction}
                      </div>
                      <div style={{ fontSize: 11, color: C.muted, marginTop: 6 }}>
                        {(pf.striking ?? 0).toLocaleString()} in striking distance (11–20) · ETV {(pf.etv ?? 0).toLocaleString()}
                        {pf.etvAsOf && <span title="keyword_rankings has no ETV, and this week's page-rollup ETV is a different basis from the monthly series — so ETV is carried from the last completed month rather than mixed."> (ETV as of {pf.etvAsOf})</span>}
                      </div>
                    </div>
                    <div style={{ ...card({ padding: "12px 14px" }), flex: 1, minWidth: 320 }}>
                      <ResponsiveContainer width="100%" height={180}>
                        <LineChart data={pf.series} margin={{ left: 0, right: 12, top: 8, bottom: 4 }}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                          <YAxis tick={{ fontSize: 11 }} width={36} />
                          <RTooltip />
                          <Legend />
                          <Line type="monotone" dataKey="top10" name="Top 10" stroke={C.success} strokeWidth={2.5} dot={{ r: 2 }} />
                          <Line type="monotone" dataKey="striking" name="Striking (11–20)" stroke={C.accent} strokeWidth={2} strokeDasharray="5 3" dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                  <p style={{ fontSize: 11, color: C.muted, marginTop: 8, textAlign: "left" }}>
                    GrowthBook's monthly organic keyword footprint (DataForSEO). Top-10 growth = a persistently expanding presence, not single-week noise.
                  </p>
                </Section>
              );
            })()}

            {/* Click Quality — GSC clicks joined to Plausible engagement */}
            {d.content_quality && (d.content_quality.tracks || []).length > 0 && (() => {
              const cq = d.content_quality;
              const w = cq.window || {};
              const fmtS = v => (v == null ? "—" : `${v}s`);
              const fmtP = v => (v == null ? "—" : `${v}%`);
              const tracks = cq.tracks || [];
              const anyReliable = tracks.some(t => t.conv_reliable);

              const COLS = [
                { key: "path",            label: "Page",       align: "left",  get: p => p.path },
                { key: "clicks",          label: "Clicks",     align: "right", get: p => p.clicks },
                { key: "ctr_pct",         label: "CTR",        align: "right", get: p => p.ctr_pct },
                { key: "avg_position",    label: "Pos",        align: "right", get: p => p.avg_position },
                { key: "pageviews",       label: "Pageviews",  align: "right", get: p => p.pageviews },
                { key: "time_on_page_s",  label: "Time/page",  align: "right", get: p => p.time_on_page_s },
                { key: "pages_per_session", label: "Pg/session", align: "right", get: p => p.pages_per_session },
                { key: "went_deeper_pct", label: "Went deeper", align: "right", get: p => p.went_deeper_pct },
                { key: "bounce_rate_pct", label: "Bounce",     align: "right", get: p => p.bounce_rate_pct },
                { key: "app_clicks",      label: "App visits", align: "right", get: p => p.app_clicks },
                { key: "form_fills",      label: "Form fills", align: "right", get: p => p.form_fills },
                { key: "dev_clicks",      label: "Docs/GitHub", align: "right", get: p => p.dev_clicks },
                { key: "external_clicks", label: "External",   align: "right", get: p => p.external_clicks },
              ];

              let rows = (cq.pages || []).filter(p => !cqTrack || p.track === cqTrack);
              // Thin pages carry real clicks but their RATES are noise — one
              // visitor swings bounce by double digits — so they are hidden by
              // default rather than allowed to top a "worst pages" sort.
              const thinCount = rows.filter(p => p.thin).length;
              if (cqHideThin) rows = rows.filter(p => !p.thin);
              const col = COLS.find(c => c.key === cqSort.col) || COLS[1];
              rows = [...rows].sort((a, b) => {
                const av = col.get(a), bv = col.get(b);
                if (av == null && bv == null) return 0;
                if (av == null) return 1;           // missing sorts last, always
                if (bv == null) return -1;
                const cmp = (typeof av === "number" && typeof bv === "number")
                  ? av - bv : String(av).localeCompare(String(bv));
                return cqSort.dir === "asc" ? cmp : -cmp;
              });
              const total = rows.length;
              rows = rows.slice(0, cqLimit);

              return (
                <Section title="🔍 Click Quality — Editorial vs AI Insights">
                  <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 10, textAlign: "left" }}>
                    What happens <em>after</em> the click. Search columns (clicks, CTR, position) come from
                    Google Search Console; engagement and conversion come from Plausible, {w.start} to {w.end}.
                    {" "}<b>Time/page</b> belongs to that page. <b>Bounce</b> and <b>Visit len</b> describe the
                    session a page <em>started</em> (entry-page attributed), which credits the page that won
                    the visitor rather than every page the session touched.
                    {" "}<b>Pg/session</b> is pageviews ÷ sessions for visits that began here — 1.00 means every
                    visitor read this page and left. <b>Went deeper</b> is the share that viewed at least a
                    second page. The onward sections below are where those sessions <em>ended</em>, which for a
                    two-page visit is the second page; longer visits show only their last page, since Plausible
                    has no full path report.
                    {" "}Per-article click columns are credited to the page that <em>won</em> the visitor.
                    <b> App visits</b> go to app.growthbook.io, <b>Docs/GitHub</b> to the documentation or
                    GrowthBook's own repos (evaluation, not signup), and <b>External</b> genuinely off-site.
                    That split matters: 88% of all "outbound" clicks go to the app and ~99% to a
                    GrowthBook-owned property — they only register as outbound because the app and docs sit
                    on separate subdomains. External is a negated filter over every owned destination, not a
                    subtraction, since one visitor can click both the app and LinkedIn.
                  </p>

                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                    {tracks.map(t => (
                      <div key={t.track} style={{ ...card({ padding: 14, flex: 1, minWidth: 260,
                           borderLeft: `4px solid ${t.track === "Editorial" ? C.accent : "#9B59B6"}` }) }}>
                        <div style={{ fontSize: 12, fontWeight: 700, color: C.primary, marginBottom: 8 }}>
                          {t.track}
                          <span style={{ fontWeight: 400, color: C.muted }}>
                            {" "}· {t.pages_with_traffic} of {t.pages} pages with traffic
                          </span>
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, fontSize: 12 }}>
                          <div><div style={{ color: C.muted, fontSize: 10 }}>CLICKS</div>
                               <b style={{ fontVariantNumeric: "tabular-nums" }}>{t.clicks.toLocaleString()}</b></div>
                          <div><div style={{ color: C.muted, fontSize: 10 }}>CTR</div>
                               <b>{fmtP(t.ctr_pct)}</b></div>
                          <div><div style={{ color: C.muted, fontSize: 10 }}>PAGEVIEWS</div>
                               <b style={{ fontVariantNumeric: "tabular-nums" }}>{t.pageviews.toLocaleString()}</b></div>
                          <div><div style={{ color: C.muted, fontSize: 10 }}>TIME/PAGE</div>
                               <b>{fmtS(t.avg_time_on_page_s)}</b></div>
                          <div><div style={{ color: C.muted, fontSize: 10 }}>PAGES/SESSION</div>
                               <b>{t.pages_per_session ?? "—"}</b></div>
                          <div><div style={{ color: C.muted, fontSize: 10 }}>WENT DEEPER</div>
                               <b>{fmtP(t.went_deeper_pct)}</b>
                               <span style={{ color: C.muted, fontSize: 10 }}> of sessions</span></div>
                          <div><div style={{ color: C.muted, fontSize: 10 }}>BOUNCE</div>
                               <b>{fmtP(t.bounce_rate_pct)}</b></div>
                          {(t.conversions || []).map(cv => (
                            <div key={cv.key}>
                              <div style={{ color: C.muted, fontSize: 10, whiteSpace: "nowrap" }}>
                                {cv.label.toUpperCase()}{cv.high_intent ? " ★" : ""}
                              </div>
                              <b>{cv.visitors}</b>
                              <span style={{ color: C.muted }}>
                                {cv.reliable ? ` (${fmtP(cv.rate_pct)})` : ""}
                              </span>
                            </div>
                          ))}
                        </div>
                        {(t.onward_sections || []).length > 0 && (
                          <div style={{ fontSize: 11, color: C.muted, marginTop: 10,
                                        borderTop: `1px solid ${C.border}`, paddingTop: 8, textAlign: "left" }}>
                            Of those that went deeper, they ended up in:{" "}
                            {t.onward_sections.map((o, i) => (
                              <span key={o.section}>
                                {i > 0 && " · "}
                                <b>{o.section}</b> {o.visitors.toLocaleString()}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {cq.app_visit_caveat && (
                    <div style={{ fontSize: 11, marginBottom: 10, textAlign: "left",
                                  background: "#FFF8E1", border: "1px solid #FFE082",
                                  borderRadius: 6, padding: "8px 10px", color: "#5D4037" }}>
                      <b>App visits are not signups.</b> An app visit is a click on the Log in or Sign up
                      button (Plausible's Log In Click and Sign Up Click goals, recorded since Oct 21, 2026;
                      before that, any outbound click to app.growthbook.io, which those buttons stopped
                      sending when the goals were added). A sign-up click is still only a click: the
                      sign-up itself happens on app.growthbook.io, and no new-vs-returning dimension is
                      available. Measured against real signup counts, at most <b>~7%</b> of app visits
                      became a signup — the large majority are existing users logging in. Product and
                      feature pages sit on the path existing users take to reach the app, which inflates
                      their rate relative to blog content that draws first-time visitors from search.
                    </div>
                  )}
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 10, textAlign: "left" }}>
                    ★ = high-intent. Conversions are defined by filter, not by raw Plausible goal:
                    Plausible's broad goals, "any outbound click" and "any form submit", would
                    unfiltered count clicks to the careers page and Steam Deck giveaway entries
                    as conversions. <b>App visit</b> is a click on the Log in or Sign up button;
                    <b> Demo request</b> and <b>Contact form</b> are form submits on those specific
                    pages. Giveaway and event-registration forms are excluded deliberately.
                    {!anyReliable && (
                      <span style={{ color: C.warning }}>
                        {" "}⚠️ Every conversion type is currently under {cq.conv_reliable_min} per
                        track, so the <em>rates</em> are not comparable — one or two events would
                        reverse them. Counts are shown; percentages are withheld until there are
                        enough. Engagement metrics above run to thousands of pageviews and are
                        solid now.
                      </span>
                    )}
                  </div>

                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", marginBottom: 8 }}>
                    {[null, ...tracks.map(t => t.track)].map(tk => (
                      <button key={tk || "all"} onClick={() => { setCqTrack(tk); setCqLimit(25); }}
                        style={{ padding: "4px 10px", fontSize: 11, borderRadius: 4, cursor: "pointer",
                          border: `1px solid ${cqTrack === tk ? C.primary : C.border}`,
                          background: cqTrack === tk ? C.primary : C.white,
                          color: cqTrack === tk ? C.white : C.primary }}>
                        {tk || "All pages"}
                      </button>
                    ))}
                    <label style={{ fontSize: 11, color: C.muted, display: "flex", alignItems: "center", gap: 5, cursor: "pointer" }}>
                      <input type="checkbox" checked={cqHideThin}
                             onChange={e => { setCqHideThin(e.target.checked); setCqLimit(25); }} />
                      Hide pages under {cq.thin_pageviews} pageviews ({thinCount} hidden)
                    </label>
                  </div>

                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 6, textAlign: "left" }}>
                    Showing <b>{Math.min(cqLimit, total)}</b> of <b>{total}</b> pages
                    {total > cqLimit && (
                      <> · <button onClick={() => setCqLimit(total)}
                           style={{ background: "none", border: 0, padding: 0, cursor: "pointer",
                                    font: "inherit", color: C.accent, textDecoration: "underline" }}>
                        show all {total}</button></>
                    )}
                    {cqLimit > 25 && (
                      <> · <button onClick={() => setCqLimit(25)}
                           style={{ background: "none", border: 0, padding: 0, cursor: "pointer",
                                    font: "inherit", color: C.accent, textDecoration: "underline" }}>
                        show top 25</button></>
                    )}
                  </div>

                  <div style={{ overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ background: C.primary }}>
                          {COLS.map(c => {
                            const active = cqSort.col === c.key;
                            return (
                              <th key={c.key} style={{ padding: "6px 8px", color: "#fff", textAlign: c.align,
                                   whiteSpace: "nowrap", fontSize: 11 }}>
                                <button onClick={() => setCqSort({ col: c.key,
                                          dir: active && cqSort.dir === "desc" ? "asc" : "desc" })}
                                  style={{ background: "none", border: 0, padding: 0, cursor: "pointer",
                                           font: "inherit", color: "inherit", opacity: active ? 1 : 0.8 }}>
                                  {c.label}{active ? (cqSort.dir === "desc" ? " ▼" : " ▲") : " ⇅"}
                                </button>
                              </th>
                            );
                          })}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((p, i) => (
                          <tr key={p.path} style={{ background: i % 2 === 0 ? C.white : "#F8F9FA" }}>
                            <td style={{ padding: "5px 8px", borderBottom: `1px solid ${C.border}`, textAlign: "left" }}>
                              <a href={safeHref("https://www.growthbook.io" + p.path)} target="_blank"
                                 rel="noopener noreferrer"
                                 style={{ color: C.accent, textDecoration: "none" }}>{p.path}</a>
                              <span style={{ color: C.muted, fontSize: 10 }}>
                                {" "}· {p.track === "Editorial" ? "Ed" : "AI"}
                              </span>
                            </td>
                            {COLS.slice(1).map(c => {
                              const v = c.get(p);
                              const isConv = c.key === "app_clicks" || c.key === "form_fills"
                                          || c.key === "dev_clicks" || c.key === "external_clicks";
                              const txt = v == null ? "—"
                                : isConv ? v.toLocaleString()
                                : c.key === "ctr_pct" || c.key === "bounce_rate_pct"
                                  || c.key === "went_deeper_pct" ? `${v}%`
                                : c.key === "time_on_page_s" || c.key === "visit_duration_s" ? `${v}s`
                                : typeof v === "number" ? v.toLocaleString() : v;
                              return (
                                <td key={c.key} style={{ padding: "5px 8px", textAlign: "right",
                                     borderBottom: `1px solid ${C.border}`, whiteSpace: "nowrap",
                                     fontVariantNumeric: "tabular-nums",
                                     fontWeight: isConv && v > 0 ? 700 : 400,
                                     color: v == null ? C.muted
                                          : isConv && v === 0 ? C.muted : "inherit" }}>{txt}</td>
                              );
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </Section>
              );
            })()}

            {/* Recently Shipped — New Content Value (AI vs Editorial) */}
            {strat.recentlyShipped && (strat.recentlyShipped.items || []).length > 0 && (() => {
              const rs = strat.recentlyShipped;
              const VC = { "Winner": C.success, "Stranded": C.warning, "Surprise": C.accent, "Let it ride": C.muted };
              return (
                <Section title="🌱 Recently Shipped — Is It Working?">
                  <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 8 }}>
                    All GrowthBook pages shipped since {rs.windowStart ? new Date(rs.windowStart + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "long", day: "numeric", year: "numeric" }) : `the last ${rs.windowWeeks} weeks`} — {(rs.items || []).length} pages — scored on strategic value × realized GSC traction (age-adjusted). AI-generated <code>/insights/</code> is tracked separately from editorial. Winner = promote · Stranded = refresh · Surprise = harvest intent · Let it ride = deprioritize.
                    {rs.dataStartsAt && rs.dataStartsAt > rs.windowStart && (
                      <> Sitemap detection begins {new Date(rs.dataStartsAt + "T00:00:00Z").toLocaleDateString("en-US", { timeZone: "UTC", month: "short", day: "numeric" })}, so anything published before that is part of the baseline crawl and not counted as shipped.</>
                    )}
                  </p>
                  <details style={{ marginBottom: 12 }}>
                    <summary style={{ cursor: "pointer", fontSize: 12, color: C.accent }}>What do NCV, Strat, Perf, and the verdicts mean?</summary>
                    <div style={{ fontSize: 12, color: "#2C3E50", marginTop: 8, lineHeight: 1.6, textAlign: "left" }}>
                      <p style={{ margin: "0 0 8px" }}>Each page is scored on two independent 0–5 axes, then bucketed into a verdict. The question this answers: <em>of what we recently published, what's worth more investment vs. what to leave alone?</em></p>
                      <ul style={{ margin: "0 0 8px 18px", padding: 0 }}>
                        <li style={{ margin: "3px 0" }}><strong>Strat (Strategic Value, 0–5)</strong> — how valuable the topic is <em>regardless of traffic</em>: funnel proximity (bottom-funnel comparison/pricing pages score highest) × 0.4 + AI-citation potential (comparison and definitional formats get cited most) × 0.4 + strategic fit (categories GrowthBook should own — feature flags, experimentation, A/B testing) × 0.2.</li>
                        <li style={{ margin: "3px 0" }}><strong>Performance (0–5)</strong> — realized GSC traction, <em>age-adjusted</em>. Ranks each page's velocity (impressions ÷ weeks live) against the rest of the cohort, then +1 if it's already averaging a top-10 position. A 2-week-old page isn't penalized for not yet matching an 8-week-old one. <em>(Shown in the table as the concrete Impr / Clicks / Pos columns rather than a raw score.)</em></li>
                        <li style={{ margin: "3px 0" }}><strong>NCV (New Content Value, 0–100)</strong> — the headline score: an equal 50/50 blend of Strat and Perf. High NCV = a strategically valuable page that's also earning traction.</li>
                      </ul>
                      <p style={{ margin: "0 0 4px" }}>The four <strong>verdicts</strong> come from crossing the two axes (high = ≥3):</p>
                      <ul style={{ margin: "0 0 0 18px", padding: 0 }}>
                        <li style={{ margin: "3px 0" }}><strong style={{ color: C.success }}>Winner</strong> — high Strat <em>and</em> high Perf. On-strategy and working. <em>Promote: add internal links + a signup CTA and amplify.</em></li>
                        <li style={{ margin: "3px 0" }}><strong style={{ color: C.warning }}>Stranded</strong> — high Strat, low Perf. Right topic, weak traction. <em>Refresh: rewrite the title, add an answer capsule + internal links to unstick it.</em></li>
                        <li style={{ margin: "3px 0" }}><strong style={{ color: C.accent }}>Surprise</strong> — low Strat, high Perf. Unexpected traction on a lower-priority topic. <em>Harvest the intent: add a bottom-funnel follow-up or CTA to convert it.</em></li>
                        <li style={{ margin: "3px 0" }}><strong style={{ color: C.muted }}>Let it ride</strong> — low Strat <em>and</em> low Perf. <em>Don't reinvest — leave it.</em></li>
                      </ul>
                    </div>
                  </details>
                  <div style={{ fontSize: 11, color: C.muted, marginBottom: 6, textAlign: "left" }}>
                    Click a cohort to filter the list below by track{ncvTrack ? <> · <button onClick={() => setNcvTrack(null)} style={{ border: "none", background: "none", color: C.accent, cursor: "pointer", fontSize: 11, padding: 0, textDecoration: "underline" }}>show all</button></> : null}
                  </div>
                  <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                    {rs.cohorts.map(c => {
                      const active = ncvTrack === c.track;
                      return (
                      <div key={c.track}
                        onClick={() => setNcvTrack(active ? null : c.track)}
                        role="button"
                        aria-pressed={active}
                        title={active ? "Click to show all tracks" : `Show only ${c.track} pages`}
                        style={{ ...card({ padding: "12px 16px", flex: 1, minWidth: 250 }), cursor: "pointer",
                          // Light outline by default; darker + bolder when selected.
                          border: active ? `3px solid ${C.primary}` : `2px solid ${C.border}`,
                          background: active ? "#EAF2FB" : undefined,
                          opacity: ncvTrack && !active ? 0.55 : 1, transition: "opacity .12s, border-color .12s, border-width .12s" }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>{c.track} {active ? "▾" : ""}</div>
                        <div style={{ fontSize: 24, fontWeight: 800, color: C.primary, margin: "2px 0" }}>{c.count} <span style={{ fontSize: 12, fontWeight: 400, color: C.muted }}>pages</span></div>
                        <div style={{ fontSize: 12, color: C.muted }}>{c.impressions.toLocaleString()} impr · {c.clicks} clicks · avg pos {c.avgPosition ?? "—"}</div>
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 8 }}>
                          {Object.entries(c.verdicts).map(([v, n]) => (
                            <span key={v} style={{ fontSize: 10, fontWeight: 600, color: VC[v], background: C.bg, padding: "1px 6px", borderRadius: 4 }}>{v} {n}</span>
                          ))}
                        </div>
                      </div>
                      );
                    })}
                  </div>
                  {(() => {
                    const adviceCtx = {
                      brand: "GrowthBook",
                      objective: "Maximize AI-citation share + bottom-funnel signups per unit of effort.",
                      methodology: strat.note,
                      northStar: strat.northStar,
                      portfolio: strat.portfolio,
                      verdictMeaning: { Winner: "promote", Stranded: "refresh", Surprise: "harvest intent", "Let it ride": "deprioritize" },
                    };
                    // Column spec: `sort` returns the value to sort by (null = not sortable).
                    const COLS = [
                      { key: "title", label: "Page", align: "left", sort: it => (it.title || "").toLowerCase(), render: it => it.title },
                      { key: "track", label: "Track", align: "left", sort: it => it.track || "", render: it => it.track },
                      { key: "ncvScore", label: "NCV", align: "right", sort: it => it.ncvScore ?? -1, render: it => <strong style={{ color: C.primary }}>{it.ncvScore}</strong> },
                      { key: "strategicValue", label: "Strat", align: "right", sort: it => it.strategicValue ?? -1, render: it => it.strategicValue },
                      { key: "impressions", label: "Impr", align: "right", sort: it => it.impressions ?? -1, render: it => it.impressions.toLocaleString() },
                      { key: "clicks", label: "Clicks", align: "right", sort: it => it.clicks ?? -1, render: it => (it.clicks ?? 0).toLocaleString() },
                      { key: "position", label: "Pos", align: "right", sort: it => it.position ?? 9999, render: it => it.position ?? "—" },
                      { key: "shippedDate", label: "Shipped", align: "left", sort: it => it.shippedDate || "",
                        render: it => <span title={it.dateSource === "published" ? "verified publish date" : "first detected — publish date unverified"}
                          style={{ color: it.dateSource === "published" ? "#2C3E50" : C.muted }}>{it.shippedDate || "—"}{it.dateSource !== "published" && it.shippedDate ? " ~" : ""}</span> },
                      { key: "verdict", label: "Verdict", align: "left", sort: it => it.verdict || "", render: it => <span style={{ color: VC[it.verdict], fontWeight: 600 }}>{it.verdict}</span> },
                      { key: null, label: "Action", align: "left", sort: null, render: it => <AdviceCell item={it} fallback={it.action} context={adviceCtx} /> },
                    ];
                    let rows = rs.items.filter(it => !ncvTrack || it.track === ncvTrack);
                    if (shipSort.col) {
                      const col = COLS.find(c => c.key === shipSort.col);
                      rows = [...rows].sort((a, b) => {
                        const av = col.sort(a), bv = col.sort(b);
                        const cmp = (typeof av === "number" && typeof bv === "number") ? av - bv : String(av).localeCompare(String(bv));
                        return shipSort.dir === "asc" ? cmp : -cmp;
                      });
                    }
                    const totalRows = rows.length;
                    const shown = Math.min(shipLimit, totalRows);
                    rows = rows.slice(0, shipLimit);
                    return (
                      <>
                      <div style={{ fontSize: 11, color: C.muted, marginBottom: 6, textAlign: "left" }}>
                        Showing <b>{shown}</b> of <b>{totalRows}</b>
                        {ncvTrack ? ` ${ncvTrack} ` : " "}pages
                        {totalRows > shown && (
                          <> · <button onClick={() => setShipLimit(totalRows)}
                               style={{ background: "none", border: 0, padding: 0, cursor: "pointer",
                                        font: "inherit", color: C.accent, textDecoration: "underline" }}>
                            show all {totalRows}
                          </button></>
                        )}
                        {shipLimit > 25 && (
                          <> · <button onClick={() => setShipLimit(25)}
                               style={{ background: "none", border: 0, padding: 0, cursor: "pointer",
                                        font: "inherit", color: C.accent, textDecoration: "underline" }}>
                            show top 25
                          </button></>
                        )}
                      </div>
                      <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                        <thead>
                          <tr style={{ background: C.primary }}>
                            {COLS.map(c => {
                              const active = shipSort.col === c.key;
                              return (
                                <th key={c.label}
                                  onClick={c.sort ? () => cycleShipSort(c.key) : undefined}
                                  title={c.sort ? "Click to sort (desc → asc → none)" : undefined}
                                  style={{ padding: "6px 8px", color: "#fff", textAlign: c.align, fontWeight: 700, whiteSpace: "nowrap",
                                    cursor: c.sort ? "pointer" : "default", userSelect: "none" }}>
                                  {c.label}{active ? (shipSort.dir === "desc" ? " ▼" : " ▲") : (c.sort ? <span style={{ opacity: 0.4 }}> ⇅</span> : "")}
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody>
                          {rows.map((it, ri) => (
                            <tr key={it.url || ri} style={{ background: ri % 2 === 0 ? "#fff" : "#F8F9FA" }}>
                              {COLS.map(c => (
                                <td key={c.label} style={{ padding: "6px 8px", textAlign: c.align, verticalAlign: "top" }}>{c.render(it)}</td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      </>
                    );
                  })()}
                </Section>
              );
            })()}

            {/* Portfolio board */}
            <Section title="🎯 Opportunity Portfolio">
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-start" }}>
                {HZ.map(h => {
                  const items = opps.filter(o => o.horizon === h.key).slice(0, 6);
                  return (
                    <div key={h.key} style={{ flex: 1, minWidth: 250 }}>
                      <div style={{ fontSize: 13, fontWeight: 700, color: h.color }}>{h.emoji} {h.key}</div>
                      <div style={{ fontSize: 11, color: C.muted, marginBottom: 8 }}>{h.desc} · → moves {h.ns}</div>
                      {items.length === 0 && <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>None this week.</div>}
                      {items.map((o, i) => (
                        <div key={i} style={{ ...card({ padding: "10px 12px", marginBottom: 8 }) }}>
                          <div style={{ fontSize: 12, fontWeight: 600, color: C.primary, lineHeight: 1.3 }}>{o.title}</div>
                          <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6 }}>
                            <span style={{ fontSize: 22, fontWeight: 800, color: h.color }}>{o.acpScore}</span>
                            <span style={{ fontSize: 10, fontWeight: 700, background: C.bg, color: C.primary, padding: "1px 6px", borderRadius: 4 }}>{o.effortTier}</span>
                            {isActNow(o)
                              ? <span style={{ fontSize: 10, color: C.success, fontWeight: 700 }}>● act-now</span>
                              : <span style={{ fontSize: 10, color: C.muted }}>○ watch</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  );
                })}
              </div>
            </Section>

            {/* Scored opportunity table */}
            <Section title="📋 Scored Opportunities (ACP)">
              <details style={{ marginBottom: 10 }}>
                <summary style={{ cursor: "pointer", fontSize: 12, color: C.accent }}>Methodology — how ACP is scored</summary>
                <div style={{ fontSize: 12, color: C.muted, marginTop: 6, lineHeight: 1.5 }}>
                  ACP = (0.30·Pipeline + 0.30·AI-Citation + 0.20·Demand + 0.10·Winnability + 0.10·Strategic Fit) × 20 ÷ effort divisor (XS 1.0, S 1.5, M 2.5, L 4.0). Objective: maximize AI-citation share + bottom-funnel pipeline per unit of effort. Competitor activity feeds Demand / Strategic Fit only — never the trigger. An item is "act-now" only after clearing a ≥{strat.persistenceGate?.minWeeks ?? 2}-week / magnitude persistence gate; otherwise "watch". {strat.note}
                </div>
              </details>
              <Table
                compact
                headers={["Opportunity", "Type", "ACP", "Pipe", "AI-Cite", "Demand", "Win", "Fit", "Effort", "Horizon", "Status", "Action"]}
                rows={opps.map(o => [
                  o.title,
                  o.type,
                  <strong style={{ color: C.primary }}>{o.acpScore}</strong>,
                  o.subScores.pipeline, o.subScores.aiCitation, o.subScores.demand, o.subScores.winnability, o.subScores.strategicFit,
                  o.effortTier,
                  o.horizon,
                  isActNow(o) ? <span style={{ color: C.success, fontWeight: 600 }}>act-now</span> : <span style={{ color: C.muted }}>watch</span>,
                  <AdviceCell
                    item={{
                      title: o.title,
                      url: o.url,
                      type: o.type,
                      acpScore: o.acpScore,
                      subScores: o.subScores,
                      effortTier: o.effortTier,
                      horizon: o.horizon,
                      persistence: o.persistence,
                      dataPoints: o.dataPoints,
                      playbook: o.action,
                    }}
                    fallback={o.action}
                    context={{
                      brand: "GrowthBook",
                      objective: "Maximize AI-citation share + bottom-funnel signups per unit of effort.",
                      methodology: strat.note,
                      northStar: strat.northStar,
                      portfolio: strat.portfolio,
                      note: "ACP-scored opportunity. If no existing GrowthBook page URL is given (e.g. a new-page category play or a striking-distance query), advise what to create or which page to strengthen.",
                    }}
                  />,
                ])}
              />
            </Section>

            {/* Tactical content gaps — retired here from the old Opportunities tab.
                Composite competitor-gap score; complements the strategic ACP table. */}
            {(d.opportunities || []).length > 0 && (
              <Section title="🎯 Content Opportunities (competitor gaps)">
                <p style={{ fontSize: 12, color: C.muted, marginBottom: 14, textAlign: "left" }}>
                  Composite score (0–100): weighted blend of competitor domain authority, keyword difficulty (lower KD = easier to rank), and topic relevance.
                  ≥75 = Quick Win | 60–74 = Content Gap | &lt;60 = Competitor Capture. KD 'n/a' = page too new, treat as low competition.
                </p>
                <Table
                  headers={["Rank", "Topic", "Competitor", "Score", "KD", "Bucket", "Why It Matters"]}
                  rows={d.opportunities.map(o => [
                    `#${o.rank}`, o.topic, o.competitor, o.score, o.kd,
                    <BucketBadge bucket={o.bucket} />, <span style={{ fontSize: 12, color: "#555" }}>{o.why}</span>
                  ])}
                />
              </Section>
            )}

            {/* Striking Distance — retired here from the old Opportunities tab
                (this is now its single home; the GSC Detail copy was dropped). */}
            {(d.striking_distance || []).length > 0 && (
              <Section title="📈 Striking Distance (Positions 8–20)">
                <p style={{ fontSize: 12, color: C.muted, marginBottom: 14, textAlign: "left" }}>
                  Pages ranking just outside the top 10 — incremental optimization could move these into click territory.
                </p>
                <Table
                  headers={["Query", "Position", "Impressions", "Clicks", "Opportunity"]}
                  rows={d.striking_distance.map(q => [
                    <a href={`https://www.google.com/search?q=${encodeURIComponent(q.query)}+site:growthbook.io`} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none", display: "block", textAlign: "left" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{q.query}</a>,
                    q.position, q.impressions.toLocaleString(), q.clicks,
                    <OpportunityBadge opp={q.opportunity} />
                  ])}
                  compact
                />
              </Section>
            )}

            {/* GrowthBook video performance — own-channel signal sits next to own
                content (Recently Shipped) so "is what we ship working?" covers
                video too. Gated on d.video, NOT on the old d.youtube snapshot:
                that snapshot is competitor Data API data, and keying this panel to
                it meant the new own-channel summary would vanish whenever the old
                source was missing. */}
            {(d?.video?.recent_totals) && (() => {
              return (
                <Section title="🎬 GrowthBook Video — Is It Working?">
                  {(() => {
                    // Reads the SAME source as the GrowthBook YouTube tab. This
                    // panel used to run on youtube_latest.json — raw cumulative
                    // Data API views against a 90-day channel average — which
                    // contradicted the tab: it ranked by view count, the metric we
                    // established is a distribution artifact on this channel.
                    const v = d?.video || {};
                    const cur = (v.recent_totals || {}).all?.current;
                    if (!cur) {
                      return <p style={{ fontSize: 12, color: C.muted }}>
                        Own-channel video data not in this payload.
                      </p>;
                    }
                    const paid = (v.paid_totals || {}).recent_30d?.engaged_views || 0;
                    const paidPct = cur.engaged_views ? Math.round(paid / cur.engaged_views * 100) : 0;
                    const top = (v.cohort || [])
                      .filter(x => x.recent)
                      .sort((a, b) => b.recent.watch_min - a.recent.watch_min)
                      .slice(0, 5);
                    return (
                      <>
                        <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 10 }}>
                          Last 30 days: <strong>{Math.round(cur.watch_minutes / 60).toLocaleString()}h watched</strong>
                          {" "}from {cur.engaged_views.toLocaleString()} engaged views across {cur.videos} videos.
                          {paidPct >= 5 && <span style={{ color: C.danger }}>
                            {" "}{paidPct}% of those views were paid ads.
                          </span>}
                          {" "}Ranked by watch time, not views — full detail in the GrowthBook YouTube tab.
                        </p>
                        <Table
                          compact
                          headers={["Title", "Category", "Watch min", "Engaged views", "% watched"]}
                          rows={top.map(x => [
                            x.video_id
                              ? <a href={safeHref(`https://www.youtube.com/watch?v=${x.video_id}`)} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none" }}>{x.title}</a>
                              : x.title,
                            <span style={{ fontSize: 11, color: C.muted }}>{x.category}</span>,
                            Math.round(x.recent.watch_min).toLocaleString(),
                            (x.recent.engaged_views || 0).toLocaleString(),
                            `${x.recent.avg_pct}%`,
                          ])}
                        />
                      </>
                    );
                  })()}
                </Section>
              );
            })()}

            <p style={{ fontSize: 11, color: "#888", marginTop: 16, paddingTop: 8, borderTop: "1px solid #333", textAlign: "left" }}>
              🧭 ACP strategic scoring · {opps.length} opportunities · Run: {d.week || "—"}
            </p>
          </>);
        })()}

        {/* ── AI VISIBILITY ── */}
        {tab === "ai_visibility" && (() => {
          const ns = d.strategy?.northStar || {};
          const av = d.strategy?.aiVisibility || [];
          const aioCount = av.filter(r => r.hasAio).length;
          const citedCount = av.filter(r => r.hasAio && r.brandCited).length;
          const targets = av.filter(r => r.captureTarget).length;
          return (<>
            <Section title="🔎 AI Visibility — Brand Metrics (AthenaHQ)">
              <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
                <MetricCard label="AI Share of Voice" value={ns.aiShareOfVoice?.value != null ? `${ns.aiShareOfVoice.value}%` : "—"} change={ns.aiShareOfVoice?.trend4wk} sub={`target ${ns.aiShareOfVoice?.target || "15-25"}%`} />
                <MetricCard label="AI Citation Rate" value={ns.aiCitationRate?.value != null ? `${ns.aiCitationRate.value}%` : "—"} change={ns.aiCitationRate?.trend4wk} sub="vs 4-wk" />
                <MetricCard label="AI Mention Rate" value={ns.aiMentionRate?.value != null ? `${ns.aiMentionRate.value}%` : "—"} change={ns.aiMentionRate?.trend4wk} sub="vs 4-wk" />
              </div>
              <p style={{ fontSize: 12, color: C.muted, marginTop: 12, textAlign: "left" }}>
                Brand-level AI visibility from AthenaHQ. Share of Voice = GrowthBook's presence vs competitors in AI assistant answers; Citation Rate = how often GrowthBook is cited as a source; Mention Rate = how often it's named.
              </p>
            </Section>
            <Section title="🎯 AI Overview Capture Targets (per query, DataForSEO)">
              <p style={{ fontSize: 12, color: C.muted, marginBottom: 12, textAlign: "left" }}>
                {av.length} tracked queries · {aioCount} show an AI Overview · GrowthBook cited in {citedCount} · <strong style={{ color: C.danger }}>{targets} capture targets</strong> (AI Overview shows but GrowthBook is NOT cited — the clearest AI-citation opportunities).
              </p>
              {av.length === 0
                ? <div style={{ ...card({ padding: "16px 20px" }), color: C.muted, fontSize: 13 }}>No AI-Overview data this run.</div>
                : <Table
                    compact
                    headers={["Query", "Volume", "Intent", "AI Overview", "GB Cited", "Status"]}
                    rows={av.map(r => [
                      <span style={{ display: "block", textAlign: "left" }}>{r.keyword}</span>,
                      (r.volume || 0).toLocaleString(),
                      r.intent || "—",
                      r.hasAio ? "Yes" : "No",
                      r.hasAio ? (r.brandCited ? "✅" : "❌") : "—",
                      r.captureTarget
                        ? <span style={{ color: C.danger, fontWeight: 700 }}>Capture</span>
                        : (r.hasAio && r.brandCited ? <span style={{ color: C.success }}>Holding</span> : <span style={{ color: C.muted }}>—</span>),
                    ])}
                  />}
            </Section>
          </>);
        })()}

        {/* ── BACKLINKS ── */}
        {tab === "backlinks" && (() => {
          const bl = d.strategy?.backlinks || [];
          const maxRank = Math.max(1, ...bl.map(r => r.rank || 0));
          const gb = bl.find(r => r.isGB);
          const rank = gb ? bl.filter(r => r.rank > gb.rank).length + 1 : null;
          return (<>
            <Section title="🔗 Backlink Domain Strength (DataForSEO)">
              <p style={{ fontSize: 12, color: C.muted, marginBottom: 12, textAlign: "left" }}>
                DataForSEO domain rank (0–1000; higher = stronger backlink profile).
                {gb && rank ? <> GrowthBook ranks <strong style={{ color: C.primary }}>{gb.rank}</strong> — {rank} of {bl.length} in this set{rank === bl.length ? " (weakest backlink profile; link-building is a clear lever)" : ""}.</> : null}
              </p>
              <div style={{ ...card({ padding: "18px 20px" }) }}>
                {bl.map(r => (
                  <Bar key={r.domain} label={`${r.name}${r.isGB ? " ★" : ""}`} value={r.rank} max={maxRank}
                       color={r.isGB ? C.success : (COMP_COLORS[r.name] || C.accent)} />
                ))}
              </div>
            </Section>
            <Section title="Backlink Detail">
              <Table
                headers={["Domain", "Domain Rank", "Backlinks", "Referring Domains"]}
                rows={bl.map(r => [
                  <span style={{ fontWeight: r.isGB ? 800 : 600, color: r.isGB ? C.success : (COMP_COLORS[r.name] || C.primary) }}>{r.name}{r.isGB ? " ★" : ""}</span>,
                  r.rank,
                  (r.backlinks || 0).toLocaleString(),
                  (r.referringDomains || 0).toLocaleString(),
                ])}
              />
              <p style={{ fontSize: 11, color: "#888", marginTop: 12, textAlign: "left" }}>
                Referring domains (unique linking sites) matters more than raw backlink count for authority. ★ = GrowthBook.
              </p>
            </Section>
          </>);
        })()}

        {/* ── COMPETITORS ── */}
        {tab === "competitors" && (<>
          <Section title="Competitor Organic Traffic (ETV)">
            <div style={{ ...card({ padding: "18px 20px" }) }}>
              {(() => {
                const max = Math.max(...d.competitors.map(c => c.etv));
                return d.competitors.map(c => (
                  <Bar key={c.name} label={c.name} value={c.etv} max={max} color={COMP_COLORS[c.name] || C.accent} />
                ));
              })()}
              <p style={{ fontSize: 12, color: C.muted, fontStyle: "italic", marginTop: 10, marginBottom: 0, textAlign: "left" }}>
                Note: GrowthBook ETV underreports actual organic traffic — branded search (~55% of clicks) is not counted by DataForSEO. See GSC tab for real click data.
              </p>
            </div>
          </Section>

          {/* Bubble Chart — Content Volume vs DA vs ETV (pure SVG) */}
          <BubbleChart competitors={d.competitors} />

          {/* Chart 5 — ETV trend over time. One shared Y axis; see below. */}
          {d.etv_trend && Object.keys(d.etv_trend).length > 0 && (() => {
            // Series before this date are DAILY points (03-27, 03-28, 03-29),
            // not weekly. Mixing cadences in a chart titled "Weekly Trend" made
            // the left edge look like a burst of activity that never happened.
            // Filtered here rather than in the payload because etv_trend also
            // feeds Competitor Heat and the audit's ETV-swing check.
            const ETV_TREND_START = "2026-03-30";
            const allDates = [...new Set(Object.values(d.etv_trend).flatMap(pts => pts.map(p => p.date)))]
              .filter(dt => dt >= ETV_TREND_START).sort();
            const lineData = allDates.map(date => {
              const row = { date: date.slice(5).replace("-", "/") }; // "03/27"
              Object.entries(d.etv_trend).forEach(([comp, pts]) => {
                const pt = pts.find(p => p.date === date);
                row[comp] = pt ? pt.etv : null;
              });
              return row;
            });
            const mainComps = Object.keys(d.etv_trend).filter(c => c !== "GrowthBook");
            // DataForSEO rebuilt its ETV calculation and every line steps down on
            // the switch date — 54% for Datadog, 94% for Optimizely. That is the
            // formula, not the market, and without a marker the drop reads as a
            // collapse. The date comes from the payload (earliest row stamped
            // "improved") rather than being hardcoded here.
            const switchDate = d.etv_formula_switch || null;
            const switchTick = switchDate ? switchDate.slice(5).replace("-", "/") : null;
            const switchOnChart = switchTick && lineData.some(r => r.date === switchTick);
            return (
              <Section title="Competitor Total ETV — Weekly Trend">
                <div style={{ display: "flex", gap: 10, alignItems: "baseline", flexWrap: "wrap",
                              marginBottom: 10 }}>
                  <div style={{ display: "flex", border: `1px solid ${C.border}`, borderRadius: 6,
                                overflow: "hidden" }}>
                    {[["log", "Log scale"], ["linear", "Linear"]].map(([k, label]) => (
                      <button
                        key={k}
                        onClick={() => setEtvScale(k)}
                        aria-pressed={etvScale === k}
                        style={{ border: 0, cursor: "pointer", fontSize: 11.5, padding: "5px 11px",
                                 background: etvScale === k ? C.accent : C.white,
                                 color: etvScale === k ? C.white : C.muted,
                                 fontWeight: etvScale === k ? 700 : 400 }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <p style={{ fontSize: 12, color: C.muted, margin: 0, flex: "1 1 340px", textAlign: "left" }}>
                    {etvScale === "log"
                      ? <>One shared axis, log scale — the range runs 352 to 280K, so a linear
                          axis flattens everyone below Harness into the baseline. Equal vertical
                          distance means equal <em>ratio</em>, not equal ETV.</>
                      : <>One shared axis, linear. True to absolute size, but GrowthBook peaks at
                          about 2% of the axis height, so it and the four smaller competitors sit
                          on the baseline.</>}
                    {" "}DataForSEO undercounts GrowthBook's branded traffic, so its line
                    understates real organic performance — see the GSC tab.
                  </p>
                  {switchOnChart && (
                    <p style={{ fontSize: 12, color: C.muted, margin: "6px 0 0", flex: "1 1 100%",
                                textAlign: "left", borderLeft: `3px solid ${C.danger}`,
                                paddingLeft: 8 }}>
                      <strong style={{ color: C.danger }}>The step at {switchTick} is a formula
                      change, not a market move.</strong>{" "}
                      DataForSEO rebuilt its ETV calculation to account for AI Overviews and other
                      SERP features. Checked against Search Console on {switchDate}: the old formula
                      put GrowthBook at 17,814 against 2,968 actual US organic clicks — 6× over —
                      while the new one gives 2,142. The correction is uneven, so it also reorders
                      the field: Optimizely fell 94% and Datadog only 54%. Points left of this line
                      use the old formula and are <em>not</em> comparable to points right of it.
                    </p>
                  )}
                </div>
                <ResponsiveContainer width="100%" height={340}>
                  <LineChart data={lineData} margin={{ left: 10, right: 60, top: 10, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    {/* ONE axis. GrowthBook used to sit on a second right-hand scale,
                        which invents a correlation: two unrelated scales aligned by
                        accident. It was never warranted either — GrowthBook is 5,382,
                        mid-pack, while Flagsmith (1,107) and Unleash (352) were already
                        on this axis. */}
                    <YAxis yAxisId="left" tick={{ fontSize: 11 }}
                           scale={etvScale === "log" ? "log" : "linear"}
                           domain={etvScale === "log" ? [10, "auto"] : [0, "auto"]}
                           allowDataOverflow={false}
                           tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
                    <RTooltip formatter={(v, name) => [v != null ? v.toLocaleString() : "—", name]} />
                    <Legend />
                    {switchOnChart && (
                      <ReferenceLine
                        yAxisId="left" x={switchTick} stroke={C.danger} strokeDasharray="4 4"
                        label={{ value: "new ETV formula", position: "insideTopRight",
                                 fill: C.danger, fontSize: 11 }} />
                    )}
                    {mainComps.map(comp => (
                      <Line key={comp} yAxisId="left" type="monotone" dataKey={comp} stroke={COMP_COLORS[comp] || C.accent} strokeWidth={2} dot={false} connectNulls />
                    ))}
                    <Line yAxisId="left" type="monotone" dataKey="GrowthBook" stroke={C.success} strokeWidth={2.5} strokeDasharray="5 3" dot={{ r: 3 }} connectNulls />
                  </LineChart>
                </ResponsiveContainer>
              </Section>
            );
          })()}

          <Section title="Competitor Detail">
            <Table
              headers={["Competitor", "Total ETV", "Pages", "Top Page", "Top Page ETV"]}
              rows={d.competitors.map(c => [
                <span style={{ fontWeight: 600, color: COMP_COLORS[c.name] || C.primary }}>{c.name}</span>,
                c.etv.toLocaleString(), c.pages, c.top_page, c.top_etv.toLocaleString()
              ])}
            />
          </Section>

          <p style={{ fontSize: 11, color: '#888', marginTop: 16, paddingTop: 8, borderTop: '1px solid #333', textAlign: 'left' }}>
            📅 ETV snapshot: {d.week || '—'} (DataForSEO) · GSC compare: {d.gsc?.week_start || '—'} to {d.gsc?.week_end || '—'}
          </p>
        </>)}

        {/* ── GSC DETAIL ── */}
        {tab === "gsc" && (<>
          {d.gsc?.page_split && Object.keys(d.gsc.page_split).some(k => ["homepage","pricing","docs","all_other_pages"].includes(k)) && (() => {
            const ps = d.gsc.page_split;
            const fmt = (v) => v != null ? `${v > 0 ? "+" : ""}${v}%` : "—";
            const clr = (v) => v == null ? C.muted : v > 0 ? C.success : v < 0 ? C.danger : C.muted;
            const rows = [
              ["Homepage (/)", ps.homepage],
              ["Pricing (/pricing)", ps.pricing],
              ["Docs (docs.*)", ps.docs],
              ["All other pages", ps.all_other_pages],
            ].filter(([, s]) => s != null);
            return (
              <Section title="Clicks by Section">
                <Table
                  headers={["Section", "Clicks", "WoW", "Impressions", "Imp WoW"]}
                  rows={rows.map(([label, s]) => [
                    <span style={{ display: "block", textAlign: "left" }}>{label}</span>,
                    (s.clicks || 0).toLocaleString(),
                    <span style={{ color: clr(s.clicks_wow_pct), fontWeight: 700 }}>{fmt(s.clicks_wow_pct)}</span>,
                    (s.impressions || 0).toLocaleString(),
                    <span style={{ color: clr(s.impressions_wow_pct) }}>{fmt(s.impressions_wow_pct)}</span>,
                  ])}
                  compact
                />
              </Section>
            );
          })()}

          <Section title="Top Movers — Gains">
            <Table
              headers={["Page", "This Week", "Prior Week", "Change"]}
              rows={d.top_movers.gains.map(m => [
                <span style={{ display: "block", textAlign: "left" }}>{m.url}</span>, m.clicks, m.prior,
                <span style={{ color: C.success, fontWeight: 700 }}>+{m.change}</span>
              ])}
              compact
            />
          </Section>

          <Section title="Top Movers — Declines">
            <Table
              headers={["Page", "This Week", "Prior Week", "Change"]}
              rows={d.top_movers.declines.map(m => [
                <span style={{ display: "block", textAlign: "left" }}>{m.url}</span>, m.clicks, m.prior,
                <span style={{ color: C.danger, fontWeight: 700 }}>{m.change}</span>
              ])}
              compact
            />
          </Section>

          {/* Striking Distance moved to the Strategy tab (single home) to remove
              the duplicate that previously appeared in both GSC Detail and Opportunities. */}

          {(d.compare_pages || []).length > 0 && (
            <Section title="Compare Pages (GSC)">
              <p style={{ fontSize: 12, color: C.muted, marginBottom: 14, textAlign: "left" }}>
                GrowthBook /compare/ page performance from Google Search Console. Clicks, impressions, and average position this week vs prior week.
              </p>
              {(() => {
                const cps = d.compare_pages || [];
                const sum = (f) => cps.reduce((a, p) => a + (f(p) || 0), 0);
                const tImp = sum(p => p.impressions);
                // Position is an average, so it cannot be added. Weighted by
                // impressions it answers "where does a typical impression for
                // these pages sit", which is the only meaningful aggregate.
                const wPos = tImp ? sum(p => p.position * p.impressions) / tImp : null;
                const totals = {
                  position: wPos, impressions: tImp,
                  clicks_this: sum(p => p.clicks_this),
                  clicks_delta: sum(p => p.clicks_delta),
                  clicks_28d: sum(p => p.clicks_28d),
                  clicks_28d_delta: sum(p => p.clicks_28d_delta),
                };
                const dColor = (v) => v > 0 ? C.success : v < 0 ? C.danger : C.muted;
                const totalRow = [
                  <span style={{ fontWeight: 800, color: C.primary, textAlign: "left", display: "block" }}>
                    All {cps.length} pages
                  </span>,
                  <span style={{ fontWeight: 700 }} title="Impression-weighted average — positions cannot be summed">
                    {wPos != null ? wPos.toFixed(1) : "—"}<span style={{ color: C.muted, fontWeight: 400 }}> avg</span>
                  </span>,
                  <span style={{ fontWeight: 800 }}>{totals.impressions.toLocaleString()}</span>,
                  <span style={{ fontWeight: 800 }}>{totals.clicks_this}</span>,
                  <span style={{ fontWeight: 800, color: dColor(totals.clicks_delta) }}>
                    {totals.clicks_delta > 0 ? "+" : ""}{totals.clicks_delta}</span>,
                  <span style={{ fontWeight: 800 }}>{totals.clicks_28d}</span>,
                  <span style={{ fontWeight: 800, color: dColor(totals.clicks_28d_delta) }}>
                    {totals.clicks_28d_delta > 0 ? "+" : ""}{totals.clicks_28d_delta}</span>,
                ];
                return (
              <Table
                headers={["Page", "Position", "Impressions", "Clicks (7d)", "WoW", "Clicks (28d)", "28d Δ"]}
                totalRow={totalRow}
                rows={cps.map(p => [
                  <a href={p.url} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none", display: "block", textAlign: "left" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{p.label}</a>,
                  p.position,
                  p.impressions.toLocaleString(),
                  p.clicks_this,
                  <span style={{ color: p.clicks_delta > 0 ? C.success : p.clicks_delta < 0 ? C.danger : C.muted, fontWeight: 700 }}>{p.clicks_delta > 0 ? "+" : ""}{p.clicks_delta}</span>,
                  p.clicks_28d,
                  <span style={{ color: p.clicks_28d_delta > 0 ? C.success : p.clicks_28d_delta < 0 ? C.danger : C.muted, fontWeight: 700 }}>{p.clicks_28d_delta > 0 ? "+" : ""}{p.clicks_28d_delta}</span>,
                ])}
                compact
              />
                );
              })()}
            </Section>
          )}

          <p style={{ fontSize: 11, color: '#888', marginTop: 16, paddingTop: 8, borderTop: '1px solid #333', textAlign: 'left' }}>
            📅 GSC window: {d.gsc?.week_start || '—'} to {d.gsc?.week_end || '—'} (Mon–Sun, 1-week lag)
          </p>
        </>)}

        {/* ── YOUTUBE ── */}
        {tab === "youtube" && (() => {
          const channels = d.youtube.channels;
          const gbCh = channels.find(c => c.name === "GrowthBook") || { videos: [], avg_views: 0, video_count: 0 };
          // Show all videos from the payload sorted by date, most recent first (Python already applies 90-day window)
          const gbAllRecent = (gbCh.videos || [])
            .filter(v => v.date)
            .sort((a, b) => new Date(b.date) - new Date(a.date))
            .slice(0, 10);
          const gbOutliers = (gbCh.videos || []).filter(v => v.is_outlier).sort((a, b) => b.mult - a.mult);
          const compOutliers = channels
            .filter(c => c.name !== "GrowthBook")
            .flatMap(c => (c.videos || []).filter(v => v.is_outlier).map(v => ({ ...v, competitor: c.name })))
            .sort((a, b) => b.mult - a.mult);

          const gbNarrative = gbOutliers.length === 0
            ? "No GrowthBook videos exceeded 2× channel average this week."
            : (() => {
                const top = gbOutliers[0];
                let line = `GrowthBook's '${top.title}' is running at ${top.mult}× channel average with ${top.views.toLocaleString()} views`;
                if (gbOutliers.length > 1) {
                  const others = gbOutliers.slice(1, 3).map(v => `'${v.title}' at ${v.mult}× with ${v.views.toLocaleString()} views`).join("; ");
                  line += `, followed by ${others}`;
                }
                return line + ".";
              })();

          const compNarrative = compOutliers.length === 0
            ? "No competitor videos exceeded 2× channel average this week."
            : "On the competitor side: " + compOutliers.slice(0, 4).map(v =>
                `${v.competitor}'s '${v.title.slice(0, 55)}${v.title.length > 55 ? "…" : ""}' at ${v.mult}× (${v.views.toLocaleString()} views)`
              ).join("; ") + ".";

          return (<>
            {/* Content output — publishing volume and back-catalogue growth */}
            {d.video_output && (d.video_output.months || []).length > 0 && (() => {
              const vo = d.video_output;
              const cal = vo.engaged_calibration;
              const months = vo.months || [];
              // One line per vendor. Colour comes from COMP_COLORS, which is
              // keyed on the competitor name — so a vendor keeps its colour
              // whatever its rank, and the eye can follow it between charts.
              const kindChart = (kind, title, note) => {
                const data = (vo.published || {})[kind] || {};
                const chans = Object.keys(data).filter(c =>
                  months.some(m => ((data[c] || {})[m] || {}).views > 0));
                if (!chans.length) return null;
                const rows = months.map(m => {
                  const row = { month: m.slice(2) };
                  chans.forEach(c => {
                    const cell = (data[c] || {})[m];
                    // null, not 0 — a month with no upload is a gap, and a log
                    // axis cannot plot zero anyway.
                    row[c] = cell && cell.views > 0 ? cell.views : null;
                  });
                  return row;
                });
                const ordered = [...chans].sort((a, b) => {
                  const t = (c) => months.reduce((x, m) => x + (((data[c] || {})[m] || {}).views || 0), 0);
                  return t(b) - t(a);
                });
                return (
                  <div style={{ marginBottom: 26 }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>{title}</div>
                    <div style={{ fontSize: 11, color: C.muted, margin: "2px 0 10px", textAlign: "left" }}>{note}</div>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={rows} margin={{ top: 6, right: 16, bottom: 4, left: 4 }}>
                        <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="month" tick={{ fontSize: 11, fill: C.muted }}
                               axisLine={{ stroke: C.border }} tickLine={false} />
                        <YAxis scale={logScale ? "log" : "linear"}
                               domain={logScale ? [10, "auto"] : [0, "auto"]}
                               allowDataOverflow={false}
                               tick={{ fontSize: 11, fill: C.muted }}
                               axisLine={{ stroke: C.border }} tickLine={false}
                               tickFormatter={(v) => v >= 1000 ? `${Math.round(v / 1000)}k` : v} />
                        <RTooltip
                          contentStyle={{ fontSize: 12, borderRadius: 6, border: `1px solid ${C.border}` }}
                          formatter={(v, n) => [v != null ? v.toLocaleString() + " views" : "no upload", n]}
                          itemSorter={(it) => -(it.value || 0)} />
                        <Legend wrapperStyle={{ fontSize: 11, paddingTop: 6 }} iconType="plainline" />
                        {ordered.map(c => (
                          <Line key={c} type="monotone" dataKey={c} name={c}
                                stroke={c === "GrowthBook" ? C.success : (COMP_COLORS[c] || C.accent)}
                                strokeWidth={c === "GrowthBook" ? 3 : 1.6}
                                dot={{ r: c === "GrowthBook" ? 3 : 2 }}
                                activeDot={{ r: 5 }} connectNulls={false} />
                        ))}
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                );
              };

              return (
                <Section title="\ud83d\udcf9 Content Output \u2014 what each channel ships, and how it lands">
                  <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 14, textAlign: "left" }}>
                    <b>Total views</b> earned by videos <b>published</b> in each month, one line per vendor.
                    Advertised videos are excluded. Note this counts output as well as performance \u2014 a
                    higher line can mean a vendor shipped more, not that each video did better; hover a point
                    for the exact figure. Gaps are months with no upload.
                    {cal && (<> <b>Shorts and long-form are listed apart on purpose:</b> on our own channel, where
                      both raw and engaged views are visible, shorts convert at <b>{cal.short_pct}%</b> engaged
                      against <b>{cal.long_pct}%</b> for long-form. Competitor APIs expose raw views only, so treat
                      a shorts number as worth roughly a third of a long-form one.</>)}
                  </p>
                  <div style={{ display: "flex", justifyContent: "flex-end", marginBottom: 4 }}>
                    <button onClick={() => setLogScale(!logScale)}
                      style={{ fontSize: 11, padding: "3px 9px", borderRadius: 4, cursor: "pointer",
                               border: `1px solid ${C.border}`, background: C.white, color: C.primary }}
                      title="Views span roughly 2,000x between the biggest and smallest vendor. On a linear axis every line except the leader flattens to the floor.">
                      {logScale ? "Log scale \u2713" : "Linear scale"}
                    </button>
                  </div>
                  {kindChart("long", "Long-form (> 3 min)",
                    "Total views earned by videos published each month. Distributed by search and suggestion.")}
                  {kindChart("short", "Shorts (\u2264 3 min)",
                    "Total views earned by shorts published each month. Distributed by the Shorts feed.")}
                  <div style={{ marginTop: 6, paddingTop: 12, borderTop: `1px solid ${C.border}` }}>
                    <div style={{ fontSize: 13, fontWeight: 700, color: C.primary }}>Back-catalogue growth</div>
                    {vo.incremental_available ? (
                      <div style={{ overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                          <tbody>
                            {Object.entries(vo.incremental).map(([c, series]) => (
                              <tr key={c}>
                                <td style={{ padding: "5px 8px", fontWeight: 600, textAlign: "left" }}>{c}</td>
                                {series.map(pt => (
                                  <td key={pt.month} style={{ padding: "5px 8px", textAlign: "right",
                                       fontVariantNumeric: "tabular-nums" }}>{pt.views.toLocaleString()}
                                    <span style={{ color: C.muted, fontSize: 10 }}> /{pt.videos}</span></td>))}
                              </tr>))}
                          </tbody>
                        </table>
                      </div>
                    ) : (
                      <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic", textAlign: "left", marginTop: 4 }}>
                        Needs two consecutive monthly captures. Collection started 2026-10 \u2014 the first
                        figures appear with the November run, then build from there.
                      </div>)}
                    <div style={{ fontSize: 11, color: C.muted, marginTop: 6, textAlign: "left" }}>
                      Views gained month over month on videos already tracked \u2014 the only way to see whether an
                      older video is still earning attention. Same-video basis only.
                    </div>
                  </div>
                </Section>);
            })()}

            <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginBottom: 24 }}>
              <div style={{ ...card({ padding: 18, flex: 1, minWidth: 280, borderLeft: `4px solid ${C.success}` }) }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.success, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>GrowthBook YouTube</div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: "#2C3E50", textAlign: "left" }}>{gbNarrative}</p>
              </div>
              <div style={{ ...card({ padding: 18, flex: 1, minWidth: 280, borderLeft: `4px solid ${C.accent}` }) }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: C.accent, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 8 }}>Competitor YouTube</div>
                <p style={{ margin: 0, fontSize: 13, lineHeight: 1.65, color: "#2C3E50", textAlign: "left" }}>{compNarrative}</p>
              </div>
            </div>

            <Section title="GrowthBook — Recent Videos (Last 90 Days)">
              {gbAllRecent.length === 0 ? (
                <p style={{ color: '#888', fontSize: 13 }}>No GrowthBook videos published in the last 21 days.</p>
              ) : (
                <Table
                  headers={["Published", "Title", "Views", "vs Avg", "Outlier?"]}
                  rows={gbAllRecent.map(v => ([
                    v.date,
                    <a href={v.url} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{v.title}</a>,
                    (v.views || 0).toLocaleString(),
                    <span style={{ color: v.mult != null && v.mult >= 2 ? C.success : "inherit", fontWeight: v.mult != null && v.mult >= 2 ? 700 : 400 }}>
                      {v.mult != null ? v.mult.toFixed(1) + "×" : "—"}
                    </span>,
                    v.is_outlier ? <span style={{ color: C.success, fontWeight: 700 }}>🔥 Yes</span> : <span style={{ color: C.muted }}>No</span>,
                  ]))}
                  compact
                />
              )}
              <p style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>
                Most recent GrowthBook videos (up to 10), sorted by date. 90-day lookback window. Channel avg: {gbCh.avg_views?.toLocaleString() || '—'} views.
              </p>
            </Section>

            <Section title="All Channels — YouTube Tracker (90-day window, organic only)">
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ background: "#1B4F72" }}>
                    {["Channel", "Videos (90d)", "Typical views", "Outliers", "Title", "Views", "vs typical", "Date"].map(h => (
                      <th key={h} style={{ padding: "6px 8px", color: "#fff", textAlign: "left", fontWeight: 700, whiteSpace: "nowrap", ...(h === "Title" ? { minWidth: 360 } : {}) }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {channels.map((ch, ci) => {
                    const isGB = ch.name === "GrowthBook";
                    const outlierVids = (ch.videos || []).filter(v => v.is_outlier);
                    const topNonOutliers = (ch.videos || []).filter(v => !v.is_outlier).sort((a, b) => b.views - a.views).slice(0, 2);
                    const displayVids = ch.no_recent ? [] : [...outlierVids, ...topNonOutliers];
                    const outlierCount = outlierVids.length;
                    const rowBg = isGB ? "#F0FFF4" : (ci % 2 === 0 ? "#fff" : "#F8F9FA");
                    const chColor = isGB ? C.success : (COMP_COLORS[ch.name] || C.primary);

                    if (ch.no_recent) {
                      return (
                        <tr key={ch.name} style={{ background: rowBg }}>
                          <td style={{ padding: "5px 8px", fontWeight: 700, color: chColor }}>{ch.name}</td>
                          <td style={{ padding: "5px 8px", color: C.muted, textAlign: "center" }}>0</td>
                          <td style={{ padding: "5px 8px", color: C.muted, textAlign: "right" }}>—</td>
                          <td style={{ padding: "5px 8px", color: C.muted, textAlign: "center" }}>0</td>
                          <td style={{ padding: "5px 8px", color: C.muted, fontStyle: "italic" }}>No uploads in last 90 days</td>
                          <td colSpan={4} />
                        </tr>
                      );
                    }

                    return displayVids.map((v, vi) => (
                      <tr key={`${ch.name}-${vi}`} style={{ background: rowBg, borderBottom: "1px solid #E9ECEF" }}>
                        {vi === 0 ? (
                          <>
                            <td style={{ padding: "5px 8px", fontWeight: 700, color: chColor, verticalAlign: "top" }}>{ch.name}</td>
                            <td style={{ padding: "5px 8px", color: C.muted, verticalAlign: "top", textAlign: "center" }}>{ch.video_count}</td>
                            <td style={{ padding: "5px 8px", color: C.muted, verticalAlign: "top", textAlign: "right" }}
                                title={ch.mean_to_median_ratio > 3
                                  ? `Median of ${ch.video_count} videos. The mean is ${(ch.avg_views || 0).toLocaleString()} — ${ch.mean_to_median_ratio}x higher — because promoted videos sit in this window.`
                                  : `Median views across ${ch.video_count} videos in the last 90 days.`}>
                              {(ch.baseline_views ?? ch.avg_views ?? 0).toLocaleString()}
                            </td>
                            <td style={{ padding: "5px 8px", color: outlierCount > 0 ? C.danger : C.muted, fontWeight: outlierCount > 0 ? 700 : 400, verticalAlign: "top", textAlign: "center" }}>{outlierCount}</td>
                          </>
                        ) : (
                          <><td /><td /><td /><td /></>
                        )}
                        <td style={{ padding: "5px 8px", minWidth: 360, maxWidth: 480, textAlign: "left" }}>{v.likely_promoted ? "📣 AD · " : v.is_outlier ? "🔥 " : "📊 "}<a href={v.url} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none" }} onMouseOver={e => e.target.style.textDecoration="underline"} onMouseOut={e => e.target.style.textDecoration="none"}>{v.title}</a></td>
                        <td style={{ padding: "5px 8px", textAlign: "right", whiteSpace: "nowrap" }}>{v.views.toLocaleString()}</td>
                        <td style={{ padding: "5px 8px", fontWeight: 700, color: isGB ? C.success : C.accent, whiteSpace: "nowrap" }}>{v.mult}×</td>
                        <td style={{ padding: "5px 8px", color: C.muted, whiteSpace: "nowrap" }}>{v.date}</td>
                      </tr>
                    ));
                  })}
                </tbody>
              </table>
              <p style={{ fontSize: 12, color: C.muted, marginTop: 10, textAlign: "left" }}>
                🔥 = in this channel's top 10% of the last 90 days AND at least 2× its typical video. 📣 <b>AD</b> = at or above 100× the channel's typical video — advertising, not reach. Nothing organic does that; the observed cases run 165× to 23,000×. These are excluded from "Typical views", from the outlier threshold and from the outlier count, so organic performance is judged against organic peers. 📊 = top non-outlier videos for context. "Typical views" is the median, not the mean: on channels running ads the mean is meaningless (Kameleoon's was 86,532 against a median of 46). Source: YouTube Data API v3.
              </p>
            </Section>

            <p style={{ fontSize: 11, color: '#888', marginTop: 16, paddingTop: 8, borderTop: '1px solid #333', textAlign: 'left' }}>
              📅 YouTube: 90-day lookback from {d.week || '—'} · Outlier = 2× channel average
            </p>
          </>);
        })()}

        {/* ── NEW CONTENT ── */}
        {tab === "gb_youtube" && (
          <TabErrorBoundary name="GrowthBook YouTube">
            <VideoTab video={d?.video} />
          </TabErrorBoundary>
        )}

        {tab === "content" && (<>
          {/* Newly-detected content-section blocks — a competitor hub/section that
              appeared in the sitemap as a large block this week. Documented (with a
              summary) so it isn't misread as a one-week publishing blitz. */}
          {(d.strategy?.newSections || []).length > 0 && (
            <Section title="🧱 New Content Blocks Detected">
              <p style={{ fontSize: 11, color: C.muted, marginTop: 0, marginBottom: 12, textAlign: "left" }}>
                A large block of pages under one section surfaced in a competitor's sitemap this week. These are counted in the totals below, but a block this size is usually a section newly exposed (hub launch / migration / sitemap change), not all published this week.
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {(d.strategy.newSections).map((s, i) => (
                  <div key={i} style={{ ...card({ padding: "14px 16px", borderLeft: `4px solid ${COMP_COLORS[s.competitor] || C.accent}` }) }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", flexWrap: "wrap", gap: 8 }}>
                      <span style={{ fontSize: 14, fontWeight: 700, color: COMP_COLORS[s.competitor] || C.primary }}>
                        {s.competitor} <code style={{ background: "#F4F6F7", padding: "1px 5px", borderRadius: 3, fontSize: 12 }}>{s.section}</code>
                      </span>
                      <span style={{ fontSize: 13, fontWeight: 800, color: C.primary }}>{s.count} pages</span>
                    </div>
                    {s.summary && <p style={{ fontSize: 13, color: "#2C3E50", lineHeight: 1.55, margin: "8px 0", textAlign: "left" }}>{s.summary}</p>}
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginBottom: 6 }}>
                      {(s.subsections || []).map((sub, j) => (
                        <span key={j} style={{ fontSize: 11, color: C.muted, background: C.bg, padding: "2px 7px", borderRadius: 4 }}>{sub.path} · {sub.count}</span>
                      ))}
                    </div>
                    {(s.sampleTitles || []).length > 0 && (
                      <div style={{ fontSize: 11, color: C.muted, textAlign: "left" }}>e.g. {s.sampleTitles.slice(0, 5).join(" · ")}</div>
                    )}
                    <div style={{ fontSize: 10, color: "#999", marginTop: 8, fontStyle: "italic", textAlign: "left" }}>{s.note}</div>
                  </div>
                ))}
              </div>
            </Section>
          )}
          {(() => {
            const counts = {};
            const gbUrls = new Set();
            (d.new_content || []).forEach(n => {
              // Normalise "GrowthBook Blog" / "GrowthBook Site" → "GrowthBook"
              const name = n.competitor.startsWith("GrowthBook") ? "GrowthBook" : n.competitor;
              counts[name] = (counts[name] || 0) + 1;
              if (name === "GrowthBook" && n.url) gbUrls.add(n.url);
            });
            // GrowthBook also has GSC-detected pages in gb_new_content. Count only the
            // ones whose URL isn't already in new_content (which already carries the
            // sitemap rows). Previously this blindly added gb_sitemap_new_count on top,
            // so any page present in both sources was counted twice (28 + 28 = 56).
            (d.gb_new_content || []).forEach(p => {
              if (p.url && !gbUrls.has(p.url)) {
                counts["GrowthBook"] = (counts["GrowthBook"] || 0) + 1;
                gbUrls.add(p.url);
              }
            });
            // Recharts layout="vertical" renders first item at top — sort descending so largest is on top
            const chartData = Object.entries(counts)
              .sort((a, b) => b[1] - a[1])
              .map(([name, count]) => ({ name, count }));
            return chartData.length > 0 ? (
              <Section title="New Pages Published This Week">
                <ResponsiveContainer width="100%" height={Math.max(120, chartData.length * 44)}>
                  <BarChart data={chartData} layout="vertical" margin={{ left: 120, right: 40, top: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} allowDecimals={false} />
                    <YAxis type="category" dataKey="name" tick={{ fontSize: 12 }} width={115} />
                    <RTooltip formatter={(v, _, props) => [v, props.payload.name === "GrowthBook" ? "New pages (sitemap + GSC)" : "New pages (sitemap)"]} />
                    <RBar dataKey="count" radius={[0, 4, 4, 0]}>
                      {chartData.map((entry, i) => <Cell key={i} fill={COMP_COLORS[entry.name] || C.accent} />)}
                    </RBar>
                  </BarChart>
                </ResponsiveContainer>
                <p style={{ fontSize: 11, color: C.muted, marginTop: 8, textAlign: "left" }}>
                  All counts from sitemap monitoring (week-over-week diff). GrowthBook includes both main site (www.growthbook.io) and blog new pages.
                </p>
              </Section>
            ) : null;
          })()}
          <Section title="New Competitor Pages This Week (High-Threat)">
            {(() => {
              // Sitemap-based rows (competitors + GrowthBook Blog/Site)
              const sitemapRows = (d.new_content || []).map(n => ({
                ...n,
                competitor: n.competitor.startsWith("GrowthBook") ? "GrowthBook" : n.competitor,
                source: n.source || "sitemap",
              }));
              // GSC/sitemap-based GrowthBook rows from gb_new_content (already merged in Python)
              // Deduplicate against sitemapRows to avoid double-counting
              const sitemapUrls = new Set(sitemapRows.map(r => r.url));
              const gbRows = (d.gb_new_content || [])
                .filter(p => !sitemapUrls.has(p.url))
                .map(p => ({
                  competitor: "GrowthBook",
                  slug: p.slug || (p.url || "").replace(/\/$/, "").split("/").pop() || p.url,
                  url: p.url,
                  date: p.date || "—",
                  threat: p.threat ?? null,
                  kd: p.kd ?? null,
                  clicks: p.clicks ?? 0,
                  source: p.source || "gsc",
                }));
              const allRows = [...sitemapRows, ...gbRows];
              // Compute counts for header
              const gbAllRows = allRows.filter(r => r.competitor === "GrowthBook");
              const gbSitemapCount = gbAllRows.filter(r => r.source === "sitemap").length;
              const gbGscCount = gbAllRows.filter(r => r.source === "gsc").length;
              return (
                <>
                  {gbAllRows.length > 0 && (
                    <p style={{ fontSize: 12, color: C.muted, marginBottom: 8, textAlign: "left" }}>
                      <strong style={{ color: C.primary }}>GrowthBook:</strong> {gbAllRows.length} new page{gbAllRows.length !== 1 ? "s" : ""} this week
                      {" "}({gbSitemapCount} from sitemap, {gbGscCount} from GSC)
                    </p>
                  )}
                  <Table
                    headers={["Competitor", "Page / Topic", "Published", "Threat", "KD", "Source"]}
                    rows={allRows.map(n => {
                      const dispName = n.competitor;
                      const isSitemapOnly = n.source === "sitemap" && (n.clicks === 0 || n.clicks == null);
                      return [
                        <span style={{ color: COMP_COLORS[dispName] || C.primary, fontWeight: 600, display: "block", textAlign: "left" }}>{dispName}</span>,
                        <a href={safeHref(n.url)} target="_blank" rel="noopener noreferrer" style={{ color: C.accent, textDecoration: "none", display: "block", textAlign: "left" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{n.slug}</a>,
                        n.date || "—",
                        n.threat != null ? <span style={{ fontWeight: 700, color: n.threat >= 8 ? C.danger : C.warning }}>{n.threat}/10</span> : <span style={{ color: C.muted }}>—</span>,
                        n.kd != null ? n.kd : "—",
                        isSitemapOnly
                          ? <span style={{ color: C.muted, fontSize: 11 }} title="Sitemap detected — no GSC data yet">Sitemap</span>
                          : <span style={{ color: C.accent, fontSize: 11 }}>{n.source === "gsc" ? "GSC" : "Sitemap"}</span>
                      ];
                    })}
                  />
                </>
              );
            })()}
            <p style={{ fontSize: 12, color: C.muted, marginTop: 10, textAlign: "left" }}>
              Competitors: pages scored ≥5 threat (domain authority × keyword difficulty × topic relevance). GrowthBook: new blog posts &lt;90 days old from GSC.
            </p>
          </Section>

          <p style={{ fontSize: 11, color: '#888', marginTop: 16, paddingTop: 8, borderTop: '1px solid #333', textAlign: 'left' }}>
            📅 New pages: since prior weekly run · Run: {d.week || '—'}
          </p>

        </>)}

        {/* ── ETV vs KD ── */}
        {tab === "etv_kd" && (<>
          {/* Chart 3 — Top 20 pages by ETV */}
          {(d.etv_kd || []).length > 0 && (() => {
            // Recharts layout="vertical" renders first item at top — sort descending so largest is on top
            const top20 = [...d.etv_kd]
              .sort((a, b) => b.etv - a.etv)
              .slice(0, 20)
              .map(r => ({
                label: (r.url || "").replace(/^https?:\/\//, ""),
                etv: r.etv,
                competitor: r.competitor,
              }));
            return (
              <Section title="Top 20 Competitor Pages by Estimated Traffic">
                <ResponsiveContainer width="100%" height={580}>
                  <BarChart data={top20} layout="vertical" margin={{ left: 10, right: 50, top: 4, bottom: 4 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                    <XAxis type="number" tick={{ fontSize: 11 }} tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} />
                    <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={360} />
                    <RTooltip formatter={(v) => [v.toLocaleString(), "Est. monthly traffic"]} />
                    <RBar dataKey="etv" radius={[0, 4, 4, 0]}>
                      {top20.map((entry, i) => <Cell key={i} fill={COMP_COLORS[entry.competitor] || C.accent} />)}
                    </RBar>
                  </BarChart>
                </ResponsiveContainer>
              </Section>
            );
          })()}

          {/* Chart 4 — ETV vs KD scatter */}
          {(d.etv_kd || []).length > 0 && (() => {
            const byComp = {};
            (d.etv_kd || []).forEach(r => {
              if (r.kd == null) return;
              if (!byComp[r.competitor]) byComp[r.competitor] = [];
              byComp[r.competitor].push({ x: r.kd, y: r.etv, title: r.title, url: r.url });
            });
            const comps = Object.keys(byComp).sort();
            return (
              <Section title="ETV vs Keyword Difficulty — Competitor Pages">
                <p style={{ fontSize: 12, color: C.muted, marginBottom: 12, textAlign: "left" }}>
                  Top-left quadrant (low KD, high ETV) = highest-leverage content opportunities. Each dot = one competitor page.
                </p>
                <ResponsiveContainer width="100%" height={400}>
                  <ScatterChart margin={{ left: 20, right: 30, top: 10, bottom: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis type="number" dataKey="x" name="KD" domain={[0, 100]} label={{ value: "Keyword Difficulty", position: "insideBottom", offset: -10, fontSize: 12 }} tick={{ fontSize: 11 }} />
                    <YAxis type="number" dataKey="y" name="ETV" tickFormatter={v => v >= 1000 ? `${(v/1000).toFixed(0)}K` : v} tick={{ fontSize: 11 }} />
                    <RTooltip cursor={{ strokeDasharray: "3 3" }} content={({ payload }) => {
                      if (!payload || !payload.length) return null;
                      const p = payload[0].payload;
                      return (
                        <div style={{ background: "#fff", border: `1px solid ${C.border}`, padding: "8px 12px", fontSize: 12, maxWidth: 260 }}>
                          <div style={{ fontWeight: 700, marginBottom: 4 }}>{payload[0].name || ""}</div>
                          <div style={{ color: C.muted, marginBottom: 2 }}>{(p.title || "").slice(0, 55)}</div>
                          <div>ETV: <strong>{(p.y || 0).toLocaleString()}</strong> · KD: <strong>{p.x}</strong></div>
                        </div>
                      );
                    }} />
                    <Legend />
                    {comps.map(comp => (
                      <Scatter key={comp} name={comp} data={byComp[comp]} fill={COMP_COLORS[comp] || C.accent} opacity={0.8} />
                    ))}
                  </ScatterChart>
                </ResponsiveContainer>
              </Section>
            );
          })()}

          <Section title="Top Pages: ETV vs Keyword Difficulty">
            <p style={{ fontSize: 12, color: C.muted, marginBottom: 14, textAlign: "left" }}>
              Top competitor pages ranked by estimated monthly visitors (ETV), with their keyword difficulty (KD 0–100). Lower KD = easier to rank; higher ETV = more traffic at stake. Pages in the top-left quadrant (high ETV, low KD) are the highest-leverage targets.
            </p>
            <Table
              headers={["Competitor", "Title", "URL", "ETV", "KD"]}
              rows={d.etv_kd.map(row => [
                <span style={{ color: COMP_COLORS[row.competitor] || C.primary, fontWeight: 600 }}>{row.competitor}</span>,
                <span style={{ display: "block", textAlign: "left" }}>{row.title}</span>,
                <a href={safeHref(row.url)} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: C.accent, textDecoration: "none", display: "block", textAlign: "left" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{(row.url || "").replace(/^https?:\/\//, "")}</a>,
                row.etv.toLocaleString(),
                <span style={{ fontWeight: 700, color: row.kd >= 60 ? C.danger : row.kd >= 30 ? C.warning : C.success }}>{row.kd}</span>,
              ])}
            />
            <p style={{ fontSize: 12, color: C.muted, marginTop: 10, textAlign: "left" }}>
              KD color: <span style={{ color: C.success, fontWeight: 700 }}>green = easy (&lt;30)</span> · <span style={{ color: C.warning, fontWeight: 700 }}>orange = moderate (30–59)</span> · <span style={{ color: C.danger, fontWeight: 700 }}>red = hard (60+)</span>.
              Source: DataForSEO. GrowthBook ETV underreports — see GSC for actual traffic.
            </p>
          </Section>

          <p style={{ fontSize: 11, color: '#888', marginTop: 16, paddingTop: 8, borderTop: '1px solid #333', textAlign: 'left' }}>
            📅 ETV + KD snapshot: {d.week || '—'} (DataForSEO)
          </p>
        </>)}

        {/* ── GROWTHBOOK ── */}
        {tab === "growthbook" && (() => {
          const gbPages = Array.isArray(d.gb_pages) ? d.gb_pages : [];
          // Table: full list sorted by clicks desc (homepage included)
          const gbSorted = [...gbPages].sort((a, b) => (b.clicks || 0) - (a.clicks || 0));
          // Graphs: exclude homepage, /pricing, and pages with ≤1 click
          const isHomepage = (p) => (p.url || "").replace(/^https?:\/\//, "").replace(/\/$/, "") === "www.growthbook.io";
          const isPricing = (p) => (p.url || "").includes("/pricing");
          const gbGraphPages = gbPages.filter((p) => !isHomepage(p) && !isPricing(p) && (p.clicks || 0) > 1);
          // Recharts layout="vertical" renders first item at top — sort descending so largest is on top
          const top20Bars = [...gbGraphPages]
            .sort((a, b) => (b.clicks || 0) - (a.clicks || 0))
            .slice(0, 20)
            .map((p) => ({
              ...p,
              label: (p.url || "").replace(/^https?:\/\//, ""),
            }));
          const scatterData = gbGraphPages
            .filter((p) => typeof p.avg_position === "number" && typeof p.clicks === "number")
            .map((p) => ({
              x: p.avg_position,
              y: p.clicks,
              z: p.impressions || 0,
              url: p.url || "",
              shortUrl: (p.url || "").replace(/^https?:\/\//, ""),
            }));

          return (
            <>
              {(d.homepage_weekly || []).length > 0 && (
                <Section title="Homepage Clicks by Week (2026)">
                  <ResponsiveContainer width="100%" height={220}>
                    <LineChart data={d.homepage_weekly} margin={{ left: 10, right: 20, top: 8, bottom: 8 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#333" />
                      <XAxis
                        dataKey="week"
                        tick={{ fontSize: 10, fill: C.muted }}
                        tickFormatter={w => w ? w.slice(5) : w}
                        interval="preserveStartEnd"
                      />
                      <YAxis tick={{ fontSize: 10, fill: C.muted }} tickFormatter={v => v.toLocaleString()} width={55} />
                      <RTooltip
                        contentStyle={{ background: C.white, border: `1px solid ${C.border}`, borderRadius: 6, fontSize: 12 }}
                        formatter={(v) => [v.toLocaleString(), "Clicks"]}
                        labelFormatter={(w) => `Week of ${w}`}
                      />
                      <Line
                        type="monotone"
                        dataKey="clicks"
                        stroke={COMP_COLORS["GrowthBook"] || C.accent}
                        strokeWidth={2}
                        dot={false}
                        activeDot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                  <p style={{ fontSize: 11, color: C.muted, marginTop: 8, textAlign: 'left' }}>
                    Weekly homepage (www.growthbook.io/) clicks from Google Search Console. Week = Mon-Sun.
                  </p>
                </Section>
              )}

              <Section title="Top GrowthBook Pages by GSC Clicks (28 days)">
                <p style={{ fontSize: 12, color: C.muted, fontStyle: "italic", marginBottom: 8, marginTop: 0 }}>
                  Homepage and /pricing excluded from charts — see full table below.
                </p>
                {top20Bars.length === 0 ? (
                  <div style={{ ...card({ padding: "16px 20px", color: C.muted }) }}>
                    GrowthBook page data will appear after the next weekly run.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={580}>
                    <BarChart data={top20Bars} layout="vertical" margin={{ left: 10, right: 50, top: 4, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                      <XAxis type="number" tick={{ fontSize: 11 }} />
                      <YAxis type="category" dataKey="label" tick={{ fontSize: 10 }} width={360} />
                      <RTooltip formatter={(v) => [Number(v || 0).toLocaleString(), "Clicks"]} />
                      <RBar dataKey="clicks" radius={[0, 4, 4, 0]} fill="#4CAF50" />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </Section>

              <Section title="GrowthBook Pages: Clicks vs Position">
                <p style={{ fontSize: 12, color: C.muted, fontStyle: "italic", marginBottom: 8, marginTop: 0 }}>
                  Homepage and /pricing excluded. Dot size = impressions. Pages in the top-left quadrant (low position, high clicks) are your strongest performers.
                </p>
                {scatterData.length === 0 ? (
                  <div style={{ ...card({ padding: "16px 20px", color: C.muted }) }}>
                    No GrowthBook page points available yet.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height={400}>
                    <ScatterChart margin={{ left: 20, right: 30, top: 10, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis
                        type="number"
                        dataKey="x"
                        name="Avg Position (lower = better)"
                        domain={[20, 1]}
                        label={{ value: "Avg Position (lower = better)", position: "insideBottom", offset: -10, fontSize: 12 }}
                        tick={{ fontSize: 11 }}
                      />
                      <YAxis
                        type="number"
                        dataKey="y"
                        name="Clicks (28d)"
                        label={{ value: "Clicks (28d)", angle: -90, position: "insideLeft", fontSize: 12 }}
                        tick={{ fontSize: 11 }}
                      />
                      <ZAxis type="number" dataKey="z" range={[40, 200]} name="Impressions" />
                      <RTooltip
                        cursor={{ strokeDasharray: "3 3" }}
                        content={({ payload }) => {
                          if (!payload || !payload.length) return null;
                          const p = payload[0].payload || {};
                          const shown = (p.shortUrl || "").length > 80 ? `${p.shortUrl.slice(0, 80)}...` : (p.shortUrl || "");
                          return (
                            <div style={{ background: "#fff", border: `1px solid ${C.border}`, padding: "8px 12px", fontSize: 12, maxWidth: 300 }}>
                              <div style={{ fontWeight: 700, marginBottom: 4 }}>{shown}</div>
                              <div>Clicks: <strong>{Number(p.y || 0).toLocaleString()}</strong></div>
                              <div>Position: <strong>{Number(p.x || 0).toFixed(2)}</strong></div>
                            </div>
                          );
                        }}
                      />
                      <Scatter data={scatterData} fill="#4CAF50" />
                    </ScatterChart>
                  </ResponsiveContainer>
                )}
              </Section>

              <Section title="GrowthBook Pages — Full GSC Data">
                <p style={{ fontSize: 12, color: C.muted, fontStyle: "italic", marginBottom: 8, marginTop: 0 }}>
                  Pages with ≥2 clicks, sorted largest first (28-day GSC window).
                </p>
                <DataTable
                  headers={["URL", "Clicks", "Impressions", "CTR", "Avg Position"]}
                  rows={gbSorted.filter((row) => (row.clicks || 0) >= 2).map((row) => {
                    const ctrRaw = Number(row.ctr || 0);
                    const ctrPct = ctrRaw <= 1 ? ctrRaw * 100 : ctrRaw;
                    return [
                      <a href={row.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 11, color: C.accent, textDecoration: "none", display: "block", textAlign: "left" }} onMouseOver={e => e.currentTarget.style.textDecoration="underline"} onMouseOut={e => e.currentTarget.style.textDecoration="none"}>{row.url}</a>,
                      Number(row.clicks || 0).toLocaleString(),
                      Number(row.impressions || 0).toLocaleString(),
                      `${ctrPct.toFixed(2)}%`,
                      Number(row.avg_position || 0).toFixed(2),
                    ];
                  })}
                />
              </Section>
            </>
          );
        })()}

        {/* ── SEO SCORECARD ── */}
        {tab === "seo_scorecard" && (() => {
          const aeo = d.athenahq || {
            share_of_voice: 10.6, share_of_voice_mom: 0.9,
            mention_rate: 34.1, mention_rate_mom: 4.4,
            citation_rate: 7.0, citation_rate_mom: 2.4,
            is_sample: true, history: [],
          };
          const aeoIsSample = !d.athenahq;
          const sem = d.keyword_rankings || {};
          const hw = d.homepage_weekly || [];

          // 4-week branded clicks from homepage_weekly (last 4 vs prior 4)
          const last4w = hw.slice(-4);
          const prev4w = hw.slice(-8, -4);
          const sum4w = arr => arr.reduce((s, w) => s + (w.clicks || 0), 0);
          const branded4wCur = sum4w(last4w);
          const branded4wPrv = sum4w(prev4w);
          const branded4wPct = prev4w.length === 4 && branded4wPrv > 0
            ? +((branded4wCur - branded4wPrv) / branded4wPrv * 100).toFixed(1) : null;

          // Monthly branded from homepage_weekly
          const mbMap = {};
          hw.forEach(w => { const m = w.week.slice(0, 7); mbMap[m] = (mbMap[m] || 0) + (w.clicks || 0); });
          const monthlyBranded = Object.entries(mbMap).sort(([a],[b]) => a.localeCompare(b))
            .map(([mo, clicks]) => ({ label: mo.slice(5), v: clicks }));

          // AEO trend history (needs ≥2 points to chart)
          const aeoHist = (aeo.history || []).length >= 2 ? aeo.history : null;

          // AEO period-over-period pp delta (oldest vs newest snapshot in history)
          const aeo4wMom = aeoHist ? {
            sov:      +((aeoHist[aeoHist.length-1].share_of_voice ?? 0) - (aeoHist[0].share_of_voice ?? 0)).toFixed(1),
            mention:  +((aeoHist[aeoHist.length-1].mention_rate   ?? 0) - (aeoHist[0].mention_rate   ?? 0)).toFixed(1),
            citation: +((aeoHist[aeoHist.length-1].citation_rate  ?? 0) - (aeoHist[0].citation_rate  ?? 0)).toFixed(1),
          } : { sov: null, mention: null, citation: null };

          // ── KPI card ──────────────────────────────────────────────
          const KpiCard = ({ label, value, pct, period, pending, sample }) => {
            const clr = (pct == null) ? C.muted : pct > 0 ? C.success : pct < 0 ? C.danger : C.muted;
            return (
              <div style={{ ...card({ padding: "13px 16px", flex: 1, minWidth: 130 }), position: "relative" }}>
                {sample && <div style={{ position:"absolute", top:4, right:6, fontSize:9, background:"#F0D060", color:"#7A6000", padding:"1px 4px", borderRadius:3, fontWeight:700 }}>SAMPLE</div>}
                <div style={{ fontSize: 10, color: C.muted, textTransform: "uppercase", letterSpacing: 0.5 }}>{label}</div>
                <div style={{ fontSize: 20, fontWeight: 700, color: pending ? C.muted : C.primary, margin: "3px 0 2px" }}>
                  {pending ? "—" : value}
                </div>
                <div style={{ fontSize: 11, color: clr }}>
                  {pct != null
                    ? `${pct > 0 ? "↑" : pct < 0 ? "↓" : ""} ${Math.abs(pct)}% ${period}`
                    : <span style={{ color: C.muted, fontStyle: "italic" }}>— {period}</span>}
                </div>
              </div>
            );
          };

          // ── Group label ────────────────────────────────────────────
          const GL = ({ txt, color = C.primary }) => (
            <div style={{ fontSize: 11, fontWeight: 700, color, textTransform: "uppercase", letterSpacing: 0.5, marginBottom: 6, marginTop: 2 }}>{txt}</div>
          );

          // ── Trend chart (or placeholder) ───────────────────────────
          const TrendLine = ({ data, color, label, isPct, h = 130 }) => {
            if (!data || data.length < 2) return (
              <div style={{ height: h, ...card({ background: "#F8F9FA", display:"flex", alignItems:"center", justifyContent:"center", padding:8 }) }}>
                <div style={{ fontSize: 11, color: C.muted, textAlign:"center" }}>Building history…</div>
              </div>
            );
            return (
              <ResponsiveContainer width="100%" height={h}>
                <LineChart data={data} margin={{ left: 2, right: 8, top: 6, bottom: 2 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="label" tick={{ fontSize: 9 }} />
                  <YAxis tick={{ fontSize: 9 }} width={38}
                    tickFormatter={v => isPct ? `${v}%` : v >= 1000 ? `${(v/1000).toFixed(0)}k` : v} />
                  <RTooltip formatter={v => [isPct ? `${v}%` : v.toLocaleString(), label]} />
                  <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} connectNulls />
                </LineChart>
              </ResponsiveContainer>
            );
          };

          // ── 7 metric definitions (used across all sections) ────────
          const SEO_METRICS = [
            { id:"organic",  label:"Organic Search",     color: C.accent },
            { id:"ai",       label:"AI Assistant",       color: "#9B59B6" },
            { id:"branded",  label:"Branded Clicks",      color: C.success },
            { id:"top10",    label:"Top 10 Keywords",     color: "#8B4513" },
            { id:"signups",  label:"Total Sign-ups",      color: "#6A5ACD" },
          ];
          const AEO_METRICS = [
            { id:"sov",      label:"AI Share of Voice",  color: "#E67E22", isPct: true },
            { id:"mention",  label:"AI Mention Rate",    color: "#1ABC9C", isPct: true },
            { id:"citation", label:"AI Citation Rate",   color: "#E74C3C", isPct: true },
          ];
          const ALL_METRICS = [...SEO_METRICS, ...AEO_METRICS];

          // ── Per-metric data for each section ───────────────────────

          // Total sign-ups (Hex). Clean weekly series (drop duplicate-window
          // re-runs), clipped to weeks up to the selected dashboard date.
          const suAll = (d.signups?.trend || []).filter(p => !p.overlap);
          const suUpto = suAll.filter(p => p.week <= d.week);
          const suCur = d.signups?.total ?? (suUpto.length ? suUpto[suUpto.length - 1].total : null);
          const suPrev = suUpto.length >= 2 ? suUpto[suUpto.length - 2].total : null;
          const suWowPct = (suCur != null && suPrev) ? +(((suCur - suPrev) / suPrev) * 100).toFixed(1) : null;
          const suSum = arr => arr.reduce((s, p) => s + (p.total || 0), 0);
          const su4wCur = suSum(suUpto.slice(-4));
          const su4wPrev = suSum(suUpto.slice(-8, -4));
          const su4wPct = (suUpto.slice(-8, -4).length === 4 && su4wPrev > 0)
            ? +(((su4wCur - su4wPrev) / su4wPrev) * 100).toFixed(1) : null;
          const suWeekly = suUpto.map(p => ({ label: p.week.slice(5), v: p.total }));
          const suMoMap = {};
          suUpto.forEach(p => { const m = p.week.slice(0, 7); suMoMap[m] = (suMoMap[m] || 0) + (p.total || 0); });
          const suMonthly = Object.entries(suMoMap).sort(([a], [b]) => a.localeCompare(b)).map(([mo, v]) => ({ label: mo.slice(5), v }));

          // SEO Scorecard series from d.seo_trends, clipped to <= the selected week.
          // Organic Search and AI Assistant are separate GA4 channels. Monthly:
          // sessions summed per month; top-10 keeps the latest in-month value
          // (point-in-time count, not summable).
          const seoT = d.seo_trends || {};
          const _clip = a => (a || []).filter(p => p.week <= d.week);
          const orgT = _clip(seoT.organic_search);
          const aiT = _clip(seoT.ai_assistant);
          const top10T = _clip(seoT.top10);
          const _cur = a => (a.length ? a[a.length - 1].v : null);
          const _wow = a => { const c = _cur(a), p = a.length >= 2 ? a[a.length - 2].v : null; return (c != null && p) ? +(((c - p) / p) * 100).toFixed(1) : null; };
          // A null `v` means the week was NOT MEASURED, which is different from a
          // week that measured zero. AI Assistant data only starts 2026-06-13
          // (when GA4 added that channel grouping), and a vendor switch can leave
          // a gap too. Summing nulls as 0 would quietly understate a 4-week total
          // and then compare it against a fully-measured window.
          const _sum = a => a.reduce((s, p) => s + (p.v ?? 0), 0);
          const _whole = a => a.length > 0 && a.every(p => p.v != null);
          const _4w = a => (_whole(a.slice(-4)) ? _sum(a.slice(-4)) : null);
          const _4wp = a => {
            const cw = a.slice(-4), pw = a.slice(-8, -4);
            if (!_whole(cw) || pw.length !== 4 || !_whole(pw)) return null;
            const c = _sum(cw), p = _sum(pw);
            return p > 0 ? +(((c - p) / p) * 100).toFixed(1) : null;
          };
          const _ser = a => a.map(p => ({ label: p.week.slice(5), v: p.v }));
          const _kpi = a => (_cur(a) != null ? { value: _cur(a).toLocaleString(), pct: _wow(a) } : { pending: true });
          const _kpi4 = a => { const t = _4w(a); return (t != null && t > 0)
            ? { value: t.toLocaleString(), pct: _4wp(a) } : { pending: true }; };
          const _moAgg = (a, mode) => {
            const m = {}, order = [];
            (a || []).forEach(p => { const mo = p.week.slice(0, 7); if (!(mo in m)) { m[mo] = (mode === "sum" ? 0 : null); order.push(mo); } m[mo] = mode === "sum" ? m[mo] + (p.v || 0) : p.v; });
            return order.map(mo => ({ label: mo.slice(5), v: m[mo] }));
          };

          const wowData = {
            organic:  _kpi(orgT),
            ai:       _kpi(aiT),
            branded:  { value: (d.gsc?.branded ?? 0).toLocaleString(), pct: d.gsc?.wow_branded ?? null },
            top10:    { value: sem.top10_count ?? "—", pct: sem.top10_mom ?? null },
            signups:  suCur != null ? { value: suCur.toLocaleString(), pct: suWowPct } : { pending: true },
            sov:      { value: `${aeo.share_of_voice}%`, pct: aeo.share_of_voice_mom, sample: aeoIsSample },
            mention:  { value: `${aeo.mention_rate}%`,   pct: aeo.mention_rate_mom,   sample: aeoIsSample },
            citation: { value: `${aeo.citation_rate}%`,  pct: aeo.citation_rate_mom,  sample: aeoIsSample },
          };

          const fourWkData = {
            organic:  _kpi4(orgT),
            ai:       _kpi4(aiT),
            branded:  { value: branded4wCur.toLocaleString(), pct: branded4wPct },
            top10:    sem.top10_count != null
              ? { value: sem.top10_count.toLocaleString(), pct: sem.top10_mom ?? null }
              : { pending: true },
            signups:  su4wCur > 0 ? { value: su4wCur.toLocaleString(), pct: su4wPct } : { pending: true },
            sov:      { value: `${aeo.share_of_voice}%`, pct: aeo4wMom.sov,      sample: aeoIsSample },
            mention:  { value: `${aeo.mention_rate}%`,   pct: aeo4wMom.mention,  sample: aeoIsSample },
            citation: { value: `${aeo.citation_rate}%`,  pct: aeo4wMom.citation, sample: aeoIsSample },
          };

          const weeklyCharts = {
            organic:  orgT.length >= 2 ? _ser(orgT) : null,
            ai:       aiT.length >= 2 ? _ser(aiT) : null,
            branded:  hw.map(w => ({ label: w.week.slice(5), v: w.clicks })),
            top10:    top10T.length >= 2 ? _ser(top10T) : null,
            signups:  suWeekly.length >= 2 ? suWeekly : null,
            sov:      aeoHist ? aeoHist.map(h => ({ label: (h.month||"").slice(5), v: h.share_of_voice })) : null,
            mention:  aeoHist ? aeoHist.map(h => ({ label: (h.month||"").slice(5), v: h.mention_rate }))   : null,
            citation: aeoHist ? aeoHist.map(h => ({ label: (h.month||"").slice(5), v: h.citation_rate }))  : null,
          };

          const monthlyCharts = {
            organic:  _moAgg(orgT, "sum").length >= 2 ? _moAgg(orgT, "sum") : null,
            ai:       _moAgg(aiT, "sum").length >= 2 ? _moAgg(aiT, "sum") : null,
            branded:  monthlyBranded,
            top10:    _moAgg(top10T, "last").length >= 2 ? _moAgg(top10T, "last") : null,
            signups:  suMonthly.length >= 2 ? suMonthly : null,
            sov:      aeoHist ? aeoHist.map(h => ({ label: (h.month||"").slice(5), v: h.share_of_voice })) : null,
            mention:  aeoHist ? aeoHist.map(h => ({ label: (h.month||"").slice(5), v: h.mention_rate }))   : null,
            citation: aeoHist ? aeoHist.map(h => ({ label: (h.month||"").slice(5), v: h.citation_rate }))  : null,
          };

          // ── Row of KPI cards for one section ──────────────────────
          const KpiSection = ({ dataMap, period }) => (
            <>
              <GL txt="📈 SEO" />
              <div style={{ display:"flex", gap:10, flexWrap:"wrap", marginBottom:14 }}>
                {SEO_METRICS.map(m => <KpiCard key={m.id} label={m.label} period={period} {...dataMap[m.id]} />)}
              </div>
              <GL txt="🤖 AEO — AI Visibility" color={C.accent} />
              {aeoIsSample && <div style={{ fontSize:11, color:"#7A6000", background:"#FFF9E6", border:"1px solid #F0D060", borderRadius:4, padding:"4px 10px", marginBottom:6 }}>Sample data (Apr 2026) — connect AthenaHQ API for live figures</div>}
              <div style={{ display:"flex", gap:10, flexWrap:"wrap" }}>
                {AEO_METRICS.map(m => <KpiCard key={m.id} label={m.label} period={period} {...dataMap[m.id]} />)}
              </div>
            </>
          );

          // ── Grid of 7 trend charts ─────────────────────────────────
          const ChartGrid = ({ chartMap }) => (
            <>
              <GL txt="📈 SEO" />
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(240px, 1fr))", gap:14, marginBottom:16 }}>
                {SEO_METRICS.map(m => (
                  <div key={m.id}>
                    <div style={{ fontSize:11, fontWeight:600, color:C.primary, marginBottom:4 }}>{m.label}</div>
                    <TrendLine data={chartMap[m.id]} color={m.color} label={m.label} isPct={m.isPct} />
                  </div>
                ))}
              </div>
              <GL txt="🤖 AEO — AI Visibility" color={C.accent} />
              {aeoIsSample && <div style={{ fontSize:11, color:"#7A6000", background:"#FFF9E6", border:"1px solid #F0D060", borderRadius:4, padding:"4px 10px", marginBottom:6 }}>Sample data — trend charts available once AthenaHQ API is connected</div>}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(auto-fill, minmax(240px, 1fr))", gap:14 }}>
                {AEO_METRICS.map(m => (
                  <div key={m.id}>
                    <div style={{ fontSize:11, fontWeight:600, color:C.accent, marginBottom:4 }}>{m.label}</div>
                    <TrendLine data={chartMap[m.id]} color={m.color} label={m.label} isPct={m.isPct} />
                  </div>
                ))}
              </div>
            </>
          );

          return (<>
            {/* ── SECTION 1: WoW ── */}
            <Section title="1 — This Week vs Prior Week">
              <KpiSection dataMap={wowData} period="WoW" />
            </Section>

            {/* ── SECTION 2: 4-Week ── */}
            <Section title="2 — Last 4 Weeks vs Prior 4 Weeks">
              <KpiSection dataMap={fourWkData} period="4-week" />
              {prev4w.length < 4 && (
                <p style={{ fontSize: 11, color: C.muted, marginTop: 8 }}>
                  Sessions, keywords, and AEO 4-week comparisons will populate as more weekly pipeline runs accumulate. Branded clicks use homepage GSC history.
                </p>
              )}
            </Section>

            {/* ── SECTION 3: Weekly Charts ── */}
            <Section title="3 — Weekly Trends">
              <ChartGrid chartMap={weeklyCharts} />
              <p style={{ fontSize: 11, color: C.muted, marginTop: 10 }}>
                Branded clicks (homepage GSC) and Total Sign-ups (Hex) available now. Sessions, keywords, and AEO charts build as weekly pipeline runs accumulate.
              </p>
            </Section>

            {/* ── SECTION 4: Monthly Charts ── */}
            <Section title="4 — Monthly Trends">
              <ChartGrid chartMap={monthlyCharts} />
              <p style={{ fontSize: 11, color: C.muted, marginTop: 10 }}>
                Branded clicks aggregated monthly from GSC homepage data. Other metrics build as data accumulates.
              </p>
            </Section>

            {/* ── SECTION 5: New Keywords ── */}
            <Section title="5 — Search Surfaces">
              <p style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>
                Clicks by Google surface for the latest complete week. Compy counted only
                plain web search until now, so Lens / Circle-to-Search, Image and Discover
                were uncounted rather than zero.
              </p>
              {(d.gsc?.search_types || []).filter(r => r.impressions > 0).length ? (
                <Table
                  headers={["Surface", "Clicks", "Prior", "WoW", "Impressions", "CTR"]}
                  rows={(d.gsc.search_types || []).filter(r => r.impressions > 0).map(r => [
                    r.search_type === "webMultimodal" ? "Lens / Circle to Search"
                      : r.search_type === "web" ? "Web search"
                      : r.search_type.charAt(0).toUpperCase() + r.search_type.slice(1),
                    (r.clicks || 0).toLocaleString(),
                    (r.prior_clicks || 0).toLocaleString(),
                    r.wow_clicks_pct == null ? "—" : (
                      <span style={{ color: r.wow_clicks_pct >= 0 ? C.success : C.danger }}>
                        {r.wow_clicks_pct >= 0 ? "+" : ""}{r.wow_clicks_pct}%
                      </span>),
                    (r.impressions || 0).toLocaleString(),
                    `${r.ctr ?? 0}%`,
                  ])}
                />
              ) : (
                <div style={{ fontSize: 12, color: C.muted, fontStyle: "italic" }}>
                  Collected from the next weekly run.
                </div>
              )}
              <div style={{ fontSize: 10, color: C.muted, marginTop: 7, textAlign: "left" }}>
                Google's Generative AI report (AI Overviews + AI Mode clicks) is interface-only
                Beta — the Search Analytics API rejects every AI searchAppearance value, and the
                API reference does not mention it. Compy probes for it weekly and will post to
                Slack the run it becomes available.
              </div>
            </Section>

            <Section title="6 — New Keywords Entering Top 10">
              {(sem.new_top10 || []).length > 0 ? (
                <>
                  <p style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>
                    {sem.new_top10.length} keyword{sem.new_top10.length !== 1 ? "s" : ""} newly entered top 10 since {sem.prev_snapshot_date || "last snapshot"}.
                  </p>
                  <Table
                    headers={["Keyword", "Position", "Previous", "Search Vol"]}
                    rows={sem.new_top10.map(k => [
                      k.keyword,
                      <span style={{ fontWeight: 700, color: C.success }}>{k.position}</span>,
                      k.prev_position ?? <span style={{ color: C.muted }}>New</span>,
                      (k.search_volume || 0).toLocaleString(),
                    ])}
                  />
                </>
              ) : (sem.top10_keywords || []).length > 0 ? (
                <>
                  <p style={{ fontSize: 12, color: C.muted, marginBottom: 10 }}>
                    Showing all {sem.top10_keywords.length} current top-10 keywords. Week-over-week "new" tracking starts after the second snapshot.
                  </p>
                  <Table
                    headers={["Position", "Keyword", "Search Volume", "URL"]}
                    rows={sem.top10_keywords.map(k => [
                      <span style={{ fontWeight: 700, color: C.primary }}>{k.position}</span>,
                      k.keyword,
                      (k.search_volume || 0).toLocaleString(),
                      <a href={k.url} target="_blank" rel="noopener noreferrer"
                         style={{ fontSize: 11, color: C.accent, textDecoration: "none" }}
                         onMouseOver={e => e.currentTarget.style.textDecoration = "underline"}
                         onMouseOut={e => e.currentTarget.style.textDecoration = "none"}>
                        {(k.url || "").replace(/^https?:\/\//, "").slice(0, 55)}
                      </a>,
                    ])}
                  />
                </>
              ) : (
                <p style={{ fontSize: 13, color: C.muted }}>No keyword data available yet.</p>
              )}
            </Section>

            <p style={{ fontSize: 11, color: "#888", marginTop: 16, paddingTop: 8, borderTop: "1px solid #333", textAlign: "left" }}>
              📅 GA4: {d.ga4?.main_site?.week_start || "—"} – {d.ga4?.main_site?.week_end || "—"} ·
              GSC: {d.gsc?.week_start || "—"} – {d.gsc?.week_end || "—"} ·
              Keywords: {sem.snapshot_date || "—"} · AEO: {aeoIsSample ? "sample (Apr 2026)" : "live"}
            </p>
          </>);
        })()}

      </div>

      {/* Footer */}
      <div style={{ borderTop: `1px solid ${C.border}`, padding: "14px 24px", textAlign: "center", color: C.muted, fontSize: 12, background: C.white }}>
        Compy · GrowthBook Competitive Intelligence · {d.week || "—"} · Data: GSC + DataForSEO + YouTube API
      </div>
    </div>
  );
}
