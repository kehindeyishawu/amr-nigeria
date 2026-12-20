import { useState } from "react";
import { DataTable } from "~/components/DataTable";
import { IntervalChart, type Row } from "~/components/IntervalChart";
import { Caution, PageIntro, Section } from "~/components/Page";
import { groupInText, PairName, pairText } from "~/components/PairName";
import { PairPicker, usePair } from "~/components/PairPicker";
import { forPair, meta as info, resistance } from "~/data";
import type { Estimate } from "~/data/types";
import { count, percent, percentRange, period } from "~/lib/format";
import { percentScale } from "~/lib/scale";
import { estimateSentence } from "~/lib/sentences";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/resistance";

export const meta = () =>
  pageMeta(
    "Resistance levels",
    "Percentage of E. coli, K. pneumoniae, S. aureus and P. aeruginosa isolates in Nigeria resistant to key antibiotics, by year, with 95% intervals.",
    "/resistance",
  );

export const loader = () => ({ resistance, pairs: info.pairs, pooled: info.pooledPeriod });

// The data is fixed when the site is built, so a change of ?pair= needs no refetch.
export const shouldRevalidate = () => false;

const percentTick = (t: number) => `${t}%`;

function row(key: string, label: React.ReactNode, name: string, e: Estimate, wide = false): Row {
  const [value, low, high] = wide ? [e.nsPct, e.nsLow, e.nsHigh] : [e.pct, e.low, e.high];
  return {
    key,
    label,
    value: value === null ? "too few" : percent(value),
    sentence: estimateSentence(name, e, wide),
    marks: value === null ? [] : [{ tone: "nigeria", value, low, high }],
  };
}

const estimateHead = ["Tested", "Resistant", "Laboratories", "Percentage", "95% interval", "With intermediate"];
const estimateCells = (e: Estimate) => [
  count(e.tested),
  count(e.resistant),
  e.labs,
  percent(e.pct),
  percentRange(e.low, e.high),
  percent(e.nsPct),
];

export default function Resistance({ loaderData: d }: Route.ComponentProps) {
  const [pair, choose] = usePair(d.pairs);
  const [wide, setWide] = useState(false);
  const { periods } = forPair(d.resistance.pairs, pair.id);
  const overall = d.pairs.map((p) => {
    const found = forPair(d.resistance.pairs, p.id).periods.find((x) => x.period === d.pooled);
    if (!found) throw new Error(`No pooled estimate for ${p.id}`);
    return { pair: p, estimate: found };
  });
  const broad = d.resistance.mrsaBroad.find((p) => p.period === d.pooled);

  return (
    <>
      <PageIntro title="How resistant were common bacteria?">
        <p>
          Each percentage is the share of tested isolates that resisted at least one antibiotic in
          the group. One isolate is counted per patient, laboratory, bacterium and year, from every
          kind of sample.
        </p>
      </PageIntro>

      <IntervalChart
        heading="h2"
        title="All eight pairs, 2016 to 2018 together"
        note="The dot is the percentage resistant. The line is the 95% interval: the range of true values that fit the data, allowing for differences between laboratories."
        rows={overall.map(({ pair: p, estimate }) =>
          row(p.id, <PairName pair={p} />, pairText(p), estimate),
        )}
        scale={percentScale}
        tickLabel={percentTick}
        axisLabel="Isolates resistant"
        table={
          <DataTable
            caption="Nigeria, all sample types, 2016 to 2018 pooled"
            head={["Pair", ...estimateHead]}
            rows={overall.map(({ pair: p, estimate }) => [
              <PairName key="n" pair={p} />,
              ...estimateCells(estimate),
            ])}
          />
        }
      />

      <Section title="Look closer at one pair">
        <PairPicker pairs={d.pairs} selected={pair} onChoose={choose} />
        <label className="flex w-fit cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={wide}
            onChange={(e) => setWide(e.target.checked)}
            className="mt-1 size-4 accent-nigeria"
          />
          <span>
            Count "intermediate" results as resistant too
            <span className="block text-sm text-muted">
              Intermediate means the drug might work at a higher dose. The main figures count it as
              not resistant, as the published study does.
            </span>
          </span>
        </label>
        <IntervalChart
          title={<PairName pair={pair} />}
          note={`Agents counted: ${pair.agents.join(", ").toLowerCase()}. Nigeria, all sample types.`}
          rows={periods.map((p) => ({
            ...row(p.period, period(p.period), period(p.period), p, wide),
            emphasis: p.period === d.pooled,
          }))}
          scale={percentScale}
          tickLabel={percentTick}
          axisLabel={wide ? "Isolates resistant or intermediate" : "Isolates resistant"}
          table={
            <DataTable
              caption={`Nigeria: ${pairText(pair)}`}
              head={["Period", ...estimateHead]}
              rows={periods.map((p) => [period(p.period), ...estimateCells(p)])}
            />
          }
        />
        {pair.id === "ecoli-fq" && (
          <Caution title="This pair depends on the definition">
            <p>
              An unusually large share of <i>E. coli</i> results for {groupInText(pair)} were recorded
              as intermediate. Tick the box above: the percentage rises from{" "}
              {percent(periods.at(-1)?.pct ?? null)} to {percent(periods.at(-1)?.nsPct ?? null)}.
            </p>
          </Caution>
        )}
      </Section>

      {broad && (
        <Section title="MRSA: the answer depends on the test">
          <p className="prose-text">
            MRSA is <i>S. aureus</i> that resists methicillin-type drugs. Laboratories detect it with
            a stand-in drug. Standards recommend cefoxitin or oxacillin, so this site's main figure
            uses those two. Many Nigerian laboratories tested cloxacillin instead, and those tests
            gave far higher figures.
          </p>
          <IntervalChart
            title="MRSA percentage by the drug used in the test"
            note="Nigeria, 2016 to 2018. Few isolates were tested with both drugs, so different laboratories and patients may explain part of the gap."
            rows={[
              ...d.resistance.mrsaByTest.map((e) => row(e.agent, e.agent, e.agent, e)),
              row("broad", "All of these together", "All of these tests together", broad),
            ]}
            scale={percentScale}
            tickLabel={percentTick}
            axisLabel="Isolates resistant"
            table={
              <DataTable
                caption="S. aureus in Nigeria, 2016 to 2018, by test drug"
                head={["Test drug", ...estimateHead]}
                rows={[
                  ...d.resistance.mrsaByTest.map((e) => [e.agent, ...estimateCells(e)]),
                  ["All together", ...estimateCells(broad)],
                ]}
              />
            }
          />
          <p className="prose-text">
            The published study counted every one of these tests, which is why it reports higher MRSA
            figures for Nigeria than this site does.
          </p>
        </Section>
      )}
    </>
  );
}
