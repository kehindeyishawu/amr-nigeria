const whole = new Intl.NumberFormat("en-GB");

export const count = (n: number) => whole.format(n);

/** 55.12 -> "55%"; small values keep a decimal so 0.07 isn't shown as "0%". */
export function percent(value: number | null): string {
  if (value === null) return "not shown";
  if (value > 0 && value < 0.1) return "under 0.1%";
  return value < 10 && value > 0 ? `${value.toFixed(1)}%` : `${Math.round(value)}%`;
}

export function percentRange(low: number | null, high: number | null): string {
  if (low === null || high === null) return "not shown";
  return `${percent(low)} to ${percent(high)}`;
}

export const ratio = (value: number) => value.toFixed(2);

/** "2016-2018" -> "2016 to 2018", which screen readers read correctly. */
export const period = (value: string) => value.replace("-", " to ");

/**
 * An odds ratio in words. The wording follows the interval, not the estimate:
 * if "no change" (1) is inside the interval, we don't claim a change.
 */
export function describeOdds(r: { oddsRatio: number; low: number; high: number }): string {
  const size = `${ratio(r.oddsRatio)} times the odds`;
  const range = `anywhere from ${ratio(r.low)} to ${ratio(r.high)} times`;
  if (r.low > 1) return `Higher: ${size} (${range}).`;
  if (r.high < 1) return `Lower: ${size} (${range}).`;
  return `No clear change: best estimate ${size}, but the data fit ${range}.`;
}
