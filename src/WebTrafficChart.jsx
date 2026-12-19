// Web Traffic chart: the same controls as Conversions over Plausible visitors
// by entry-page section and channel.
//
// Unlike conversions, visitors cannot be summed from days into weeks:
// Plausible counts a visitor once per period, so a week is fewer people than
// its days added up. Each X-axis setting therefore reads the series Plausible
// returned at that grain, and the headline is the last complete period (with
// change on the one before), never a total across periods.
import { useState, useEffect } from "react";
import { WT_DIMS } from "./webTrafficView.js";
import { T, UNIT, colorAt, periodLabel } from "./chartTheme.js";
import {
  ChartShell, ControlsCard, ControlRow, Divider, XAxisControl, YAxisPill, StackBySelect,
  FiltersBlock, ChartCard, Headline, EmptyState, StackedBars, ChartLegend,
} from "./chartControls.jsx";

const MAIN_TOTAL = "growthbook.io|total";
const secName = (s) => (s.site === "docs.growthbook.io" ? "Docs" : s.label);
const sameSet = (a, b) => a.length === b.length && a.every((v) => b.includes(v));

export default function WebTrafficChart({ tc, view, setView }) {
  const [openDim, setOpenDim] = useState(null);
  const [sameScale, setSameScale] = useState(false);
  const x = view.x;

  // Full, fixed value lists: colours are keyed by position in them and match
  // the Conversions tab.
  const sections = (tc.sections || []).filter((s) => s.key !== MAIN_TOTAL)
    .map((s) => ({ ...s, name: secName(s) }));
  const secNames = sections.map((s) => s.name);
  const mainNames = sections.filter((s) => s.site === "growthbook.io").map((s) => s.name);
  const channels = tc.channels || [];
  const values = { ep: secNames, ch: channels };

  useEffect(() => {
    if (view.filters.ep === null) {
      setView((v) => (v.filters.ep !== null ? v : { ...v, filters: { ...v.filters, ep: mainNames } }));
    }
  }, [view.filters.ep, mainNames, setView]);

  const filters = { ...view.filters, ep: view.filters.ep ?? mainNames };
  const setFilter = (id, vals) => setView((v) => ({ ...v, filters: { ...v.filters, [id]: vals } }));
  const clearAll = () => { setOpenDim(null); setView((v) => ({ ...v, filters: { ep: [], ch: [] } })); };
  const stackDim = WT_DIMS.find((d) => d.id === view.stack);

  // period -> point, per series key.
  const byPeriod = (key) => Object.fromEntries((((tc.series || {})[key] || {})[x] || [])
    .map((p) => [p.period, p]));
  const secPts = Object.fromEntries(sections.map((s) => [s.name, byPeriod(s.key)]));
  const mainPts = byPeriod(MAIN_TOTAL);
  const docs = sections.find((s) => s.name === "Docs");

  // Which Plausible series to read for a section selection. Every
  // growthbook.io section together is the site's own deduplicated All pages
  // series; anything else is sections added together, which counts a visitor
  // who arrived twice by different routes twice.
  const sourcesFor = (epSel) => {
    if (!epSel.length) return [mainPts, ...(docs ? [secPts.Docs] : [])];
    if (sameSet(epSel, mainNames)) return [mainPts];
    return epSel.filter((n) => secPts[n]).map((n) => secPts[n]);
  };
  const chOn = (c, chSel) => !chSel.length || chSel.includes(c);
  // One point's visitors under a channel selection: Plausible's own total when
  // every channel counts, else the selected channels added up.
  const pointTotal = (p, chSel) => (!p ? 0 : !chSel.length && p.total != null ? p.total
    : Object.entries(p.by_channel || {}).reduce((n, [c, v]) => n + (chOn(c, chSel) ? v : 0), 0));

  const sources = sourcesFor(filters.ep);
  const exact = sources.length === 1 && !filters.ch.length;
  const periods = [...new Set([...Object.keys(mainPts), ...Object.values(secPts).flatMap(Object.keys)])].sort();
  const isPartial = (pd) => [mainPts, ...Object.values(secPts)].some((m) => m[pd]?.partial);
  const complete = periods.filter((pd) => !isPartial(pd));
  const lastDone = complete[complete.length - 1];
  const priorDone = complete[complete.length - 2];
  const open = periods.find((pd) => isPartial(pd));

  // Segment values for one period under the current stack.
  const effSecs = filters.ep.length ? filters.ep.filter((n) => secPts[n]) : secNames;
  const segsAt = (pd) => {
    const out = {};
    if (view.stack === "ch") {
      for (const c of channels) {
        if (!chOn(c, filters.ch)) continue;
        out[c] = sources.reduce((n, m) => n + ((m[pd]?.by_channel || {})[c] || 0), 0);
      }
    } else {
      for (const n of effSecs) out[n] = pointTotal(secPts[n][pd], filters.ch);
    }
    return out;
  };
  const headlineAt = (pd) => sources.reduce((n, m) => n + pointTotal(m[pd], filters.ch), 0);

  const segRows = periods.map((pd) => ({ pd, segs: segsAt(pd) }));
  const rangeTot = {};
  for (const r of segRows) for (const [k, v] of Object.entries(r.segs)) rangeTot[k] = (rangeTot[k] || 0) + v;
  // Largest across the range at the bottom of the stack.
  const order = values[view.stack].filter((v) => rangeTot[v]).sort((a, b) => rangeTot[b] - rangeTot[a]);
  const colorOf = (v) => colorAt(values[view.stack], v);
  const data = segRows.map(({ pd, segs }) => {
    const row = { label: periodLabel(pd, x), _partial: isPartial(pd), _total: 0 };
    for (const v of order) { row[v] = segs[v] || 0; row._total += row[v]; }
    return row;
  });

  // Facet counts: visitors in the last complete period, every other filter
  // applied but not this dimension's own.
  const options = {
    ep: secNames.map((n) => ({ value: n, count: lastDone ? pointTotal(secPts[n][lastDone], filters.ch) : 0 })),
    ch: channels.map((c) => ({
      value: c,
      count: lastDone ? sourcesFor(filters.ep)
        .reduce((n, m) => n + ((m[lastDone]?.by_channel || {})[c] || 0), 0) : 0,
    })),
  };

  // "in the week of 12/07", "in Nov", "on 12/17"
  const when = (pd) => (x === "week" ? `in the week of ${periodLabel(pd, x)}`
    : x === "month" ? `in ${periodLabel(pd, x)}` : `on ${periodLabel(pd, x)}`);
  const latest = lastDone ? headlineAt(lastDone) : null;
  const prior = priorDone ? headlineAt(priorDone) : null;
  const pct = latest != null && prior ? ((latest - prior) / prior) * 100 : null;
  const lastPoint = exact && lastDone ? sources[0][lastDone] : null;
  const legendCounts = lastDone ? segsAt(lastDone) : {};
  const anyData = data.some((r) => r._total > 0);

  // "Same scale as All pages": the axis ceiling is the All pages peak, so
  // one section at a time can be compared at a fixed scale. Never lower than
  // the data itself (Docs is a separate site and can exceed it).
  const allPagesPeak = Math.max(0, ...Object.values(mainPts).map((p) =>
    Object.values(p.by_channel || {}).reduce((n, v) => n + v, 0)));

  const unitWord = UNIT[x].slice(0, -1);
  return (
    <ChartShell>
      <ControlsCard>
        <ControlRow>
          <XAxisControl value={x} onChange={(v) => setView((s) => ({ ...s, x: v }))} />
          <YAxisPill label="Visitors" />
          <StackBySelect id="wt-stack-by" dims={WT_DIMS} value={view.stack}
                         onChange={(stack) => setView((s) => ({ ...s, stack }))} />
          <label style={{ display: "inline-flex", alignItems: "center", gap: 8, height: 44,
                          fontSize: 14, color: T.text, cursor: "pointer" }}>
            <input type="checkbox" className="cvc-focus" checked={sameScale}
                   onChange={(e) => setSameScale(e.target.checked)}
                   style={{ width: 16, height: 16, margin: 0, accentColor: T.violet }} />
            Same scale as All pages
          </label>
        </ControlRow>
        <Divider />
        <FiltersBlock dims={WT_DIMS} options={options} filters={filters}
                      openDim={openDim} setOpenDim={setOpenDim}
                      onChange={setFilter} onClearAll={clearAll}
                      countNote={lastDone ? `Visitors ${when(lastDone)}, the last complete ${unitWord}` : null} />
      </ControlsCard>

      <ChartCard label="Web traffic chart">
        {latest != null && anyData && (
          <Headline
            value={latest.toLocaleString()}
            text={<>
              visitors {when(lastDone)}, the last complete {unitWord}
              {pct != null && <> · <strong style={{ color: pct >= 0 ? "#1f7a45" : "#c2302f", fontWeight: 600 }}>
                {pct >= 0 ? "▲" : "▼"} {Math.abs(pct).toFixed(1)}%</strong> vs the {unitWord} before</>}
              {lastPoint?.pageviews != null && <> · {lastPoint.pageviews.toLocaleString()} pageviews,
                {" "}{(lastPoint.visits || 0).toLocaleString()} visits</>}.
              {!exact && " Sections or channels are added together here, so a visitor who arrives twice by different routes counts twice."}
            </>}
            note={open && <>{x === "week" ? `Week of ${periodLabel(open, x)}` : periodLabel(open, x)} in
              progress: <strong style={{ color: T.text, fontWeight: 600 }}>{headlineAt(open).toLocaleString()}</strong> so
              far. Shown faded and left out of the comparison.</>} />)}
        {!anyData
          ? <EmptyState message="No visitors match these filters" onClearAll={clearAll} />
          : <>
              <StackedBars data={data} order={order} colorOf={colorOf} x={x}
                           yLabel="Visitors" unit="visitors" yTop={sameScale ? allPagesPeak : 0} />
              <ChartLegend title={stackDim.label}
                           note={lastDone ? `visitors ${when(lastDone)}` : null}
                           items={[...order].sort((a, b) => (legendCounts[b] || 0) - (legendCounts[a] || 0))
                             .map((v) => ({ name: v, color: colorOf(v), count: legendCounts[v] || 0 }))} />
            </>}
      </ChartCard>
    </ChartShell>
  );
}
