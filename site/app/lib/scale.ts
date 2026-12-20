/** Where a value sits along a chart's axis, as 0-100 (% of the plot width). */
export interface Scale {
  position: (value: number) => number;
  ticks: number[];
}

const clamp = (n: number) => Math.min(100, Math.max(0, n));

export function linearScale(min: number, max: number, ticks: number[]): Scale {
  return { position: (v) => clamp(((v - min) / (max - min)) * 100), ticks };
}

/**
 * For odds ratios. On a log axis "half the odds" (0.5) and "twice the odds" (2)
 * sit equally far from "no change" (1), which is how they should be read.
 */
export function logScale(min: number, max: number, ticks: number[]): Scale {
  const [a, b] = [Math.log(min), Math.log(max)];
  return { position: (v) => clamp(((Math.log(v) - a) / (b - a)) * 100), ticks };
}

export const percentScale = linearScale(0, 100, [0, 25, 50, 75, 100]);
export const oddsScale = logScale(0.1, 10, [0.1, 0.25, 0.5, 1, 2, 4, 10]);
