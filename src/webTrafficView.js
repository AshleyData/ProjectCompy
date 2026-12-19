// Web Traffic chart dimension config and view state. Its URL parameters are
// prefixed (wx, wstack, wep, wch) so it never overwrites the Conversions
// tab's view (x, stack, ep, ch).
import { useUrlView } from "./viewState.js";

// Only two of the Conversions dimensions apply to visits: there is no
// conversion page, type or button for a visit.
export const WT_DIMS = [
  { id: "ep", label: "Section (EP)", long: "entry page section" },
  { id: "ch", label: "Channel", long: "channel" },
];

// ep defaults to every growthbook.io section (null until the chart knows the
// list), which is the site's own "All pages" figure, as the tab has always
// opened on. Docs is a separate site and is one click away.
const SPEC = {
  x: "wx", stack: "wstack",
  dims: { ep: "wep", ch: "wch" },
  stackIds: ["ch", "ep"],
  defaults: { x: "week", stack: "ch" },
  defaultFilters: ["ep"],
};

export function useWebTrafficView() {
  return useUrlView(SPEC);
}
