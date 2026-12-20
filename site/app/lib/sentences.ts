import type { Estimate } from "~/data/types";
import { count, percent, percentRange } from "./format";

/** One estimate in full, e.g. for a screen reader or a tooltip. */
export function estimateSentence(name: string, e: Estimate, withIntermediate = false): string {
  const labs = `${e.labs} ${e.labs === 1 ? "laboratory" : "laboratories"}`;
  if (e.pct === null) {
    return `${name}: ${e.resistant} of ${e.tested} isolates resistant, too few for a percentage.`;
  }
  const simple =
    e.method === "wilson" ? " The interval uses the simple method (see Methods)." : "";
  return withIntermediate
    ? `${name}: ${percent(e.nsPct)} resistant or intermediate, 95% interval ${percentRange(e.nsLow, e.nsHigh)}. ${count(e.tested)} isolates from ${labs}.`
    : `${name}: ${percent(e.pct)} resistant, 95% interval ${percentRange(e.low, e.high)}. ${count(e.resistant)} of ${count(e.tested)} isolates, ${labs}.${simple}`;
}
