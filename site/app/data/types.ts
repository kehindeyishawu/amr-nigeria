/**
 * The shape of the JSON files written by analysis/src/amr_nigeria/export.py.
 *
 * All percentages are 0-100. `null` means "not shown": fewer than 30 isolates.
 * app/data/index.ts assigns each file to its type, so `npm run typecheck` fails
 * if Python and TypeScript ever disagree.
 */

export interface Estimate {
  tested: number;
  resistant: number;
  labs: number;
  pct: number | null;
  /** The 95% interval shown to readers (the more cautious of the two methods). */
  low: number | null;
  high: number | null;
  /** "clustered" or "wilson". */
  method: string | null;
  wilsonLow: number | null;
  wilsonHigh: number | null;
  /** "ns" = non-susceptible: "intermediate" results counted as resistant too. */
  nsPct: number | null;
  nsLow: number | null;
  nsHigh: number | null;
}

export interface PeriodEstimate extends Estimate {
  /** "2016", "2017", "2018" or "2016-2018". */
  period: string;
}

export interface PairInfo {
  id: string;
  organism: string;
  shortOrganism: string;
  group: string;
  agents: string[];
}

export interface Resistance {
  pairs: { pairId: string; periods: PeriodEstimate[] }[];
  mrsaBroad: PeriodEstimate[];
  mrsaByTest: (Estimate & { agent: string })[];
}

export interface OddsRatio {
  year: number;
  oddsRatio: number;
  low: number;
  high: number;
  isolates: number;
  labs: number;
  labsBothYears: number;
  fewLabs: boolean;
  excludesOne: boolean;
}

export interface PairTrend {
  pairId: string;
  unadjusted: OddsRatio[];
  adjusted: OddsRatio[];
  adjustedNonsusceptible: OddsRatio[];
}

export interface Trends {
  baseline: number;
  pairs: PairTrend[];
}

export interface AreaEstimate extends Estimate {
  area: string;
  /** "country" or "region". */
  kind: string;
  years: number[];
}

export interface EuropeFigure {
  tested: number;
  resistant: number;
  pct: number;
  countries: number;
  min: number;
  minCountry: string | null;
  median: number;
  max: number;
  maxCountry: string;
}

export interface PairComparison {
  pairId: string;
  africa: AreaEstimate[];
  europe: { period: string; nigeria: Estimate; eu: EuropeFigure }[];
  euCountries: { country: string; tested: number; resistant: number; pct: number }[];
}

export interface Comparison {
  pairs: PairComparison[];
}

export interface Gaps {
  minIsolates: number;
  pairs: {
    pathogen: string;
    antibiotic: string;
    years: { year: number; tested: number; belowMinimum: boolean }[];
    yearsBelow: number;
  }[];
  testShare: { pairId: string; isolates: number; tested: number; share: number }[];
}

export interface Summary {
  countCheck: {
    cells: number;
    exact: number;
    nigeriaCells: number;
    nigeriaExact: number;
    largestDifference: number;
  };
  trend: { comparisons: number; excludingOne: number };
  europe: { pairs: number; clearlyAbove: string[]; aboveEveryCountry: string[] };
  africa: { overlapping: string[] };
  gaps: { pairs: number; belowEveryYear: number; neverTested: number; enoughEveryYear: number };
}

export interface Meta {
  years: number[];
  pooledPeriod: string;
  minIsolates: number;
  pairs: PairInfo[];
  mrsaBroadAgents: string[];
  maap: {
    doi: string;
    paperDoi: string;
    licence: string;
    testResults: number;
    cultures: number;
    labs: number;
    countries: number;
  };
  ecdc: { source: string; url: string; credit: string; retrieved: string };
  generated: string;
}
