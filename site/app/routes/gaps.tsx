import { DataTable } from "~/components/DataTable";
import { IntervalChart } from "~/components/IntervalChart";
import { PageIntro, Section } from "~/components/Page";
import { PairName, pairText } from "~/components/PairName";
import { forPair, gaps, meta as info, summary } from "~/data";
import { count, percent } from "~/lib/format";
import { percentScale } from "~/lib/scale";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/gaps";

export const meta = () =>
  pageMeta(
    "Testing gaps",
    "Which important bacteria and antibiotics were rarely tested in Nigeria from 2016 to 2018, and what that limits.",
    "/gaps",
  );

export const loader = () => ({ gaps, pairs: info.pairs, totals: summary.gaps });

export default function GapsPage({ loaderData: d }: Route.ComponentProps) {
  const carbapenem = forPair(d.gaps.testShare, "ecoli-carb");
  const years = d.gaps.pairs[0]?.years.map((y) => y.year) ?? [];
  return (
    <>
      <PageIntro title="What was hardly tested?">
        <p>
          The World Health Organization lists bacteria and antibiotics that matter most. Of the{" "}
          {d.totals.pairs} combinations checked here, {d.totals.belowEveryYear} never reached{" "}
          {d.gaps.minIsolates} tested isolates in any year, and {d.totals.neverTested} of those were
          never tested at all. Below {d.gaps.minIsolates}, a percentage says very little.
        </p>
      </PageIntro>

      {/* Already a table, so it needs no "Show as table" switch. */}
      <div
        className="relative overflow-x-auto rounded-xl border border-line bg-surface p-4 sm:p-6"
        tabIndex={0}
        role="region"
        aria-label="Isolates tested by year"
      >
        <table className="w-full border-collapse text-left text-sm">
          <caption className="pb-4 text-left">
            <span className="font-display text-xl font-semibold">Isolates tested in Nigeria, by year</span>
            <span className="mt-1 block text-muted">
              Dashed cells are below {d.gaps.minIsolates}. WHO 2017 priority list, grouped as in the
              published study.
            </span>
          </caption>
          <thead>
            <tr className="border-b border-line">
              <th scope="col" className="py-2 pr-4 font-semibold">Bacterium and antibiotic</th>
              {years.map((y) => (
                <th key={y} scope="col" className="px-1 py-2 text-right font-semibold">{y}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {d.gaps.pairs.map((p) => (
              <tr key={p.pathogen + p.antibiotic} className="border-b border-line">
                <th scope="row" className="py-2 pr-2 font-normal [overflow-wrap:anywhere]">
                  {/* Enterobacterales is an order, not a species, but is italic too. */}
                  <i>{p.pathogen.replace(" species", "")}</i>
                  {p.pathogen.endsWith(" species") && " species"}
                  <span className="block text-muted">{p.antibiotic}</span>
                </th>
                {p.years.map((y) => (
                  <td key={y.year} className="px-1 py-2">
                    <span
                      className={`ml-auto block w-fit min-w-11 rounded px-1.5 py-1 text-right tabular-nums ${
                        y.belowMinimum
                          ? "border border-dashed border-other text-muted"
                          : "bg-tint font-semibold"
                      }`}
                    >
                      {count(y.tested)}
                      {y.belowMinimum && <span className="sr-only"> (too few)</span>}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Section title="Even common bacteria were tested selectively">
        <IntervalChart
          title="Share of isolates tested against each antibiotic group"
          note="Nigeria, 2016 to 2018. Out of all isolates of that bacterium, how many have a result for the group?"
          rows={d.pairs.map((p) => {
            const s = forPair(d.gaps.testShare, p.id);
            return {
              key: p.id,
              label: <PairName pair={p} />,
              value: percent(s.share),
              sentence: `${pairText(p)}: ${percent(s.share)} tested, ${count(s.tested)} of ${count(s.isolates)} isolates.`,
              marks: [{ tone: "nigeria", value: s.share }],
            };
          })}
          scale={percentScale}
          tickLabel={(t) => `${t}%`}
          axisLabel="Isolates tested"
          table={
            <DataTable
              caption="Share of isolates tested, Nigeria, 2016 to 2018"
              head={["Pair", "Isolates", "Tested", "Share"]}
              rows={d.pairs.map((p) => {
                const s = forPair(d.gaps.testShare, p.id);
                return [<PairName key="n" pair={p} />, count(s.isolates), count(s.tested), percent(s.share)];
              })}
            />
          }
        />
      </Section>

      <Section title="What this limits">
        <ul className="prose-text list-disc space-y-3 pl-5">
          <li>
            <strong>Carbapenem figures may be too high.</strong> Only {percent(carbapenem.share)} of{" "}
            <i>E. coli</i> isolates were tested. If laboratories tested mainly the isolates that had
            already resisted other drugs, the result describes the hardest cases, not typical ones.
          </li>
          <li>
            <strong>Some threats can't be seen at all.</strong> With no vancomycin results for{" "}
            <i>Enterococcus faecium</i>, for example, the data can't say whether resistance is absent
            or just unmeasured.
          </li>
          <li>
            <strong>Cutting by year or sample type quickly runs out of data.</strong> That is why the
            comparison with Europe pools three years.
          </li>
        </ul>
      </Section>
    </>
  );
}
