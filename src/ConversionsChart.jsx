// Conversions chart: X-axis / Stack by / five multi-select filters over one
// set of daily conversion rows. Everything the controls show (buckets, stack,
// facet counts, totals) is derived from the rows and the view state; nothing
// derived is stored.
import { useState, useEffect } from "react";
import { CV_DIMS, DIM_IDS, CLICK_ONLY, emptyFilters } from "./conversionsView.js";
import { toDate, md, MONTHS, UNIT, colorAt } from "./chartTheme.js";
import {
  ChartShell, ControlsCard, ControlRow, Divider, XAxisControl, YAxisPill, StackBySelect,
  FiltersBlock, ChartCard, Headline, EmptyState, StackedBars, ChartLegend,
} from "./chartControls.jsx";

const iso = (d) => d.toISOString().slice(0, 10);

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

// `events` is conversions.events: {start, end, dims, rows: [[day, ep, cp, ch, cv, pl, n]]}.
export default function ConversionsChart({ events, view, setView }) {
  const [openDim, setOpenDim] = useState(null);
  const dims = events.dims;

  // Resolve the cv default once the list of types is known.
  useEffect(() => {
    if (view.filters.cv === null) {
      setView((v) => (v.filters.cv !== null ? v : {
        ...v, filters: { ...v.filters, cv: dims.cv.filter((x) => !CLICK_ONLY.includes(x)) },
      }));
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
  const colorOf = (v) => colorAt(dims[view.stack], v);
  // The last bucket is always the one still accruing.
  const data = buckets.map((b) => {
    const row = { label: b.label, _total: b._total, _partial: b === last };
    for (const v of order) row[v] = b.counts[v] || 0;
    return row;
  });
  const partialLabel = view.x === "week" ? `Week of ${last.label}` : last.label;

  return (
    <ChartShell>
      <ControlsCard>
        <ControlRow>
          <XAxisControl value={view.x} onChange={(x) => setView((s) => ({ ...s, x }))} />
          <YAxisPill label="Conversions (count)" />
          <StackBySelect id="cvc-stack-by" dims={CV_DIMS} value={view.stack}
                         onChange={(stack) => setView((s) => ({ ...s, stack }))} />
        </ControlRow>
        <Divider />
        <FiltersBlock dims={CV_DIMS} options={options} filters={filters}
                      openDim={openDim} setOpenDim={setOpenDim}
                      onChange={setFilter} onClearAll={clearAll} />
      </ControlsCard>

      <ChartCard label="Conversions chart">
        <Headline
          value={headline.toLocaleString()}
          text={<>conversions across the {complete.length} complete {UNIT[view.x]}, stacked
            by {stackDim.long}. Conversion types are added together, so one visitor doing two
            counts twice.</>}
          note={last && <>{partialLabel} in progress: <strong style={{ color: "#0c1225", fontWeight: 600 }}>
            {last._total.toLocaleString()}</strong> so far. Shown faded and left out of the total.</>} />
        {!filtered.length
          ? <EmptyState message="No conversions match these filters" onClearAll={clearAll} />
          : <>
              <StackedBars data={data} order={order} colorOf={colorOf} x={view.x}
                           yLabel="Conversions" unit="conversions" />
              <ChartLegend title={stackDim.label}
                           items={order.map((v) => ({ name: v, color: colorOf(v), count: totals[v] }))} />
            </>}
      </ChartCard>
    </ChartShell>
  );
}
