/**
 * The only place that reads the JSON files. Import it from route loaders only:
 * loaders run while building, so the full data files never reach the browser,
 * just the parts each page returns.
 */
import comparisonJson from "./comparison.json";
import gapsJson from "./gaps.json";
import metaJson from "./meta.json";
import resistanceJson from "./resistance.json";
import summaryJson from "./summary.json";
import trendsJson from "./trends.json";
import type { Comparison, Gaps, Meta, Resistance, Summary, Trends } from "./types";

export const comparison: Comparison = comparisonJson;
export const gaps: Gaps = gapsJson;
export const meta: Meta = metaJson;
export const resistance: Resistance = resistanceJson;
export const summary: Summary = summaryJson;
export const trends: Trends = trendsJson;

/** Look up one pair's entry, failing the build if the id is wrong. */
export function forPair<T extends { pairId: string }>(items: T[], pairId: string): T {
  const found = items.find((item) => item.pairId === pairId);
  if (!found) throw new Error(`No data for pair "${pairId}"`);
  return found;
}
