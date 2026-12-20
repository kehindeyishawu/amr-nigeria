import { DataTable } from "~/components/DataTable";
import { IntervalChart, type Row } from "~/components/IntervalChart";
import { Caution, PageIntro, Section } from "~/components/Page";
import { PairName, pairText } from "~/components/PairName";
import { forPair, meta as info, summary, trends } from "~/data";
import type { OddsRatio, PairInfo, PairTrend } from "~/data/types";
import { count, describeOdds, ratio } from "~/lib/format";
import { oddsScale } from "~/lib/scale";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/trends";

export const meta = () =>
  pageMeta(
    "Change over time",
    "Did antibiotic resistance in Nigeria change between 2016 and 2018? Odds ratios with 95% intervals, before and after adjusting for patients and laboratories.",
    "/trends",
  );

export const loader = () => ({ trends: trends.pairs, pairs: info.pairs, trend: summary.trend });

function forYear(list: OddsRatio[], year: number): OddsRatio {
  const found = list.find((r) => r.year === year);
  if (!found) throw new Error(`No odds ratio for ${year}`);
  return found;
}

function YearChart({ year, pairs, trends }: { year: number; pairs: PairInfo[]; trends: PairTrend[] }) {
  const items = pairs.map((pair) => {
    const t = forPair(trends, pair.id);
    return { pair, adjusted: forYear(t.adjusted, year), unadjusted: forYear(t.unadjusted, year) };
  });
  const rows: Row[] = items.map(({ pair, adjusted: a, unadjusted: u }) => ({
    key: pair.id,
    label: <PairName pair={pair} />,
    value: ratio(a.oddsRatio),
    sentence:
      `${pairText(pair)}, ${year} against 2016. ${describeOdds(a)} ` +
      `Before adjustment: ${ratio(u.oddsRatio)} (${ratio(u.low)} to ${ratio(u.high)}). ` +
      `${a.labsBothYears} laboratories had isolates in both years.`,
    marks: [
      { tone: "nigeria", value: a.oddsRatio, low: a.low, high: a.high },
      { tone: "other", value: u.oddsRatio, low: u.low, high: u.high, hollow: true },
    ],
  }));
  return (
    <IntervalChart
      heading="h2"
        title={`${year} compared with 2016`}
      note="Right of the dashed line means higher odds of resistance than in 2016, left means lower. If a line crosses it, the data fit no change."
      legend={[
        { tone: "nigeria", label: "Adjusted: same laboratory, similar patients" },
        { tone: "other", label: "Unadjusted: years as they are", hollow: true },
      ]}
      rows={rows}
      scale={oddsScale}
      tickLabel={String}
      axisLabel="Odds ratio"
      reference={{ value: 1, label: "1 = no change" }}
      table={
        <DataTable
          caption={`Odds of resistance in ${year} relative to 2016, with 95% intervals`}
          head={["Pair", "Adjusted", "Unadjusted", "Isolates", "Laboratories", "Labs in both years"]}
          rows={items.map(({ pair, adjusted: a, unadjusted: u }) => [
            <PairName key="n" pair={pair} />,
            `${ratio(a.oddsRatio)} (${ratio(a.low)} to ${ratio(a.high)})`,
            `${ratio(u.oddsRatio)} (${ratio(u.low)} to ${ratio(u.high)})`,
            count(a.isolates),
            `${a.labs}${a.fewLabs ? " (few)" : ""}`,
            a.labsBothYears,
          ])}
        />
      }
    />
  );
}

export default function TrendsPage({ loaderData: d }: Route.ComponentProps) {
  const pseudomonas = forPair(d.trends, "paeru-carb");
  const before = forYear(pseudomonas.unadjusted, 2017);
  const after = forYear(pseudomonas.adjusted, 2017);
  const klebsiella = forPair(d.trends, "kpneu-3gc");
  return (
    <>
      <PageIntro title="Did resistance change between 2016 and 2018?">
        <p>
          Not clearly. Of {d.trend.comparisons} comparisons, {d.trend.comparisons - d.trend.excludingOne}{" "}
          fit no change. But most intervals are wide, so "no clear change" does not mean "nothing
          changed": three years from these laboratories are not enough to see anything but a large
          shift.
        </p>
      </PageIntro>

      <div className="space-y-8">
        <YearChart year={2018} pairs={d.pairs} trends={d.trends} />
        <YearChart year={2017} pairs={d.pairs} trends={d.trends} />
      </div>

      <Section title="Reading an odds ratio">
        <p className="prose-text">
          If 50 of 100 isolates are resistant, the odds are 50 to 50, or 1. If 60 are, the odds are 60
          to 40, or 1.5. An odds ratio compares two such odds: 1.5 here means the odds were one and a
          half times as high as in 2016. It is not the same as 1.5 times the percentage, which went
          from 50% to 60%.
        </p>
      </Section>

      <Section title="Why adjusting matters">
        <p className="prose-text">
          Different laboratories sent data in different years. If one with a lot of resistance joins
          in 2017, the 2017 figure rises even if nothing changed anywhere. The adjusted model compares
          each laboratory with itself, and patients of similar age, sex and sample type.
        </p>
        <p className="prose-text">
          <i>P. aeruginosa</i> and carbapenems shows it best. Unadjusted, the odds in 2017 look far
          lower than in 2016: {ratio(before.oddsRatio)} ({ratio(before.low)} to {ratio(before.high)}).
          Adjusted, it is {ratio(after.oddsRatio)} ({ratio(after.low)} to {ratio(after.high)}), which
          fits no change.
        </p>
      </Section>

      <Section title="The one exception">
        <p className="prose-text">
          For <i>K. pneumoniae</i> and third-generation cephalosporins, the adjusted odds in 2017 were{" "}
          {ratio(forYear(klebsiella.adjusted, 2017).oddsRatio)} times those in 2016, and the interval
          just excludes no change. By 2018 the figure was back at{" "}
          {ratio(forYear(klebsiella.adjusted, 2018).oddsRatio)}.
        </p>
        <Caution title="Why we don't call this a finding">
          <p>
            A 95% interval misses the truth about 1 time in 20. Across {d.trend.comparisons}{" "}
            comparisons, about one false alarm is expected even if nothing changed at all.
          </p>
        </Caution>
        <p className="prose-text text-muted">
          Some models rest on fewer than 10 laboratories (marked "few" in the tables). Their intervals
          are less reliable. Counting intermediate results as resistant does not change any conclusion
          on this page.
        </p>
      </Section>
    </>
  );
}
