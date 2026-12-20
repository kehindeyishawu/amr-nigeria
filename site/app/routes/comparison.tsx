import { useState } from "react";
import { DataTable } from "~/components/DataTable";
import { IntervalChart, type Row } from "~/components/IntervalChart";
import { Caution, PageIntro, Section } from "~/components/Page";
import { PairList, PairName, pairText } from "~/components/PairName";
import { PairPicker, usePair } from "~/components/PairPicker";
import { comparison, forPair, meta as info, summary } from "~/data";
import type { AreaEstimate, PairComparison } from "~/data/types";
import { count, percent, percentRange } from "~/lib/format";
import { percentScale } from "~/lib/scale";
import { estimateSentence } from "~/lib/sentences";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/comparison";

export const meta = () =>
  pageMeta(
    "Nigeria compared",
    "Antibiotic resistance in Nigeria beside 13 other African countries and the EU/EEA, 2016 to 2018, with matching bacteria, antibiotics and sample types.",
    "/comparison",
  );

export const loader = () => ({
  comparison: comparison.pairs,
  pairs: info.pairs,
  pooled: info.pooledPeriod,
  europe: summary.europe,
  africa: summary.africa,
  retrieved: info.ecdc.retrieved,
});

// The data is fixed when the site is built, so a change of ?pair= needs no refetch.
export const shouldRevalidate = () => false;

const percentTick = (t: number) => `${t}%`;

const pooledEurope = (c: PairComparison, pooled: string) => {
  const found = c.europe.find((e) => e.period === pooled);
  if (!found) throw new Error(`No European figure for ${c.pairId}`);
  return found;
};

export default function ComparisonPage({ loaderData: d }: Route.ComponentProps) {
  const [pair, choose] = usePair(d.pairs);
  const [wide, setWide] = useState(false);
  const chosen = forPair(d.comparison, pair.id);
  const all = d.pairs.map((p) => {
    const c = forPair(d.comparison, p.id);
    return { pair: p, countries: c.euCountries, ...pooledEurope(c, d.pooled) };
  });
  const notClear = d.pairs.filter((p) => !d.europe.clearlyAbove.includes(p.id));
  const aboveAll = d.pairs.filter((p) => d.europe.aboveEveryCountry.includes(p.id));

  return (
    <>
      <PageIntro title="How does Nigeria compare?">
        <p>
          Against Europe, resistance was clearly higher for {d.europe.clearlyAbove.length} of{" "}
          {d.europe.pairs} pairs. Against the other African countries in the same study taken together,
          Nigeria's interval overlaps theirs for {d.africa.overlapping.length} of {d.europe.pairs}: no
          clear difference.
        </p>
      </PageIntro>

      <IntervalChart
        heading="h2"
        title="Nigeria and the EU/EEA, blood and spinal-fluid samples only"
        note="2016 to 2018. Europe's surveillance counts only these serious infections, so Nigerian urine and wound samples are left out here."
        legend={[
          { tone: "nigeria", label: "Nigeria, with 95% interval" },
          { tone: "europe", label: "EU/EEA, all isolates together" },
          { tone: "europe", label: "Each European country", spread: true },
        ]}
        rows={all.map(({ pair: p, nigeria, eu, countries }): Row => ({
          key: p.id,
          label: <PairName pair={p} />,
          value: percent(nigeria.pct),
          value2: `EU ${percent(eu.pct)}`,
          sentence:
            `${estimateSentence(pairText(p), nigeria)} EU/EEA: ${percent(eu.pct)} of ` +
            `${count(eu.tested)} isolates; countries range from ${percent(eu.min)}` +
            `${eu.minCountry ? ` (${eu.minCountry})` : ""} to ${percent(eu.max)} (${eu.maxCountry}).`,
          marks: [
            ...(nigeria.pct === null
              ? []
              : [{ tone: "nigeria" as const, value: nigeria.pct, low: nigeria.low, high: nigeria.high }]),
            { tone: "europe", value: eu.pct, spread: countries.map((c) => c.pct) },
          ],
        }))}
        scale={percentScale}
        tickLabel={percentTick}
        axisLabel="Isolates resistant"
        table={
          <DataTable
            caption="Blood and spinal-fluid isolates, 2016 to 2018"
            head={["Pair", "Nigeria", "95% interval", "Nigeria tested", "EU/EEA", "EU/EEA tested", "Lowest country", "Highest country"]}
            rows={all.map(({ pair: p, nigeria, eu }) => [
              <PairName key="n" pair={p} />,
              percent(nigeria.pct),
              percentRange(nigeria.low, nigeria.high),
              count(nigeria.tested),
              percent(eu.pct),
              count(eu.tested),
              `${percent(eu.min)}${eu.minCountry ? ` (${eu.minCountry})` : ""}`,
              `${percent(eu.max)} (${eu.maxCountry})`,
            ])}
          />
        }
      />
      <div className="prose-text mt-5 space-y-3">
        <p>
          "Clearly higher" means Nigeria's whole interval lies above the EU/EEA figure. The exception
          is <PairList pairs={notClear} />. For {aboveAll.length} pairs the Nigerian estimate is above
          every single European country: <PairList pairs={aboveAll} />.
        </p>
        <p>Europe is not one place, though: for several pairs, some countries match or exceed Nigeria.</p>
      </div>

      <Section title="Other African countries">
        <PairPicker pairs={d.pairs} selected={pair} onChoose={choose} />
        <label className="flex w-fit cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={wide}
            onChange={(e) => setWide(e.target.checked)}
            className="size-4 accent-nigeria"
          />
          Count "intermediate" results as resistant too
        </label>
        <AfricaChart areas={chosen.africa} title={<PairName pair={pair} />} name={pairText(pair)} wide={wide} />
        {pair.id === "ecoli-fq" && (
          <Caution title="Nigeria's position here depends on the definition">
            <p>
              With the usual definition, Nigeria is well below the other countries. Tick the box above
              and it is above them: Nigerian laboratories recorded many more results as intermediate.
            </p>
          </Caution>
        )}
      </Section>

      <Section title="Why these are not league tables">
        <ul className="prose-text list-disc space-y-2 pl-5">
          <li>
            Each country's figures come from the few laboratories able to take part. They are not
            national averages, and the original study says so too.
          </li>
          <li>
            Where testing is rare, doctors may mostly send samples from patients whose treatment has
            already failed. That would push resistance up compared with Europe, where testing is more routine.
          </li>
          <li>Laboratories differ in methods and in the standards they read results against.</li>
          <li>
            The EU/EEA figure adds up all isolates, so countries reporting more count for more. It can
            differ from ECDC's own population-weighted averages. The United Kingdom was a member then
            and is included.
          </li>
        </ul>
        <p className="text-sm text-muted">European figures retrieved from ECDC on {d.retrieved}.</p>
      </Section>
    </>
  );
}

function AfricaChart(props: {
  areas: AreaEstimate[];
  title: React.ReactNode;
  name: string;
  wide: boolean;
}) {
  const { areas, title, name, wide } = props;
  const value = (a: AreaEstimate) => (wide ? a.nsPct : a.pct);
  const shown = areas
    .filter((a) => a.pct !== null)
    // Groups first, then countries from highest to lowest.
    .sort(
      (a, b) =>
        Number(b.kind === "region") - Number(a.kind === "region") ||
        (value(b) ?? 0) - (value(a) ?? 0),
    );
  const hidden = areas.filter((a) => a.pct === null);
  return (
    <IntervalChart
      title={title}
      note={
        <>
          All sample types, 2016 to 2018. Not every country has all three years.
          {hidden.length > 0 &&
            ` Not drawn, fewer than 30 isolates: ${hidden.map((a) => a.area).join(", ")}.`}
        </>
      }
      rows={shown.map((a) => ({
        key: a.area,
        label: a.area,
        emphasis: a.area === "Nigeria",
        value: percent(value(a)),
        sentence: `${estimateSentence(a.area, a, wide)} Years: ${a.years.join(", ")}.`,
        marks: [
          {
            tone: a.area === "Nigeria" ? "nigeria" : "other",
            value: value(a) ?? 0,
            low: wide ? a.nsLow : a.low,
            high: wide ? a.nsHigh : a.high,
          },
        ],
      }))}
      scale={percentScale}
      tickLabel={percentTick}
      axisLabel={wide ? "Isolates resistant or intermediate" : "Isolates resistant"}
      table={
        <DataTable
          caption={`${name}, by country, all sample types`}
          head={["Area", "Tested", "Resistant", "Laboratories", "Percentage", "95% interval", "With intermediate", "Years"]}
          rows={[...shown, ...hidden].map((a) => [
            a.area,
            count(a.tested),
            count(a.resistant),
            a.labs,
            percent(a.pct),
            percentRange(a.low, a.high),
            percent(a.nsPct),
            a.years.join(", "),
          ])}
        />
      }
    />
  );
}
