import { DataTable } from "~/components/DataTable";
import { PageIntro, Section } from "~/components/Page";
import { PairName } from "~/components/PairName";
import { forPair, meta as info, resistance, summary } from "~/data";
import { count, percentRange } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/methods";

export const meta = () =>
  pageMeta(
    "Methods and limits",
    "Data sources, definitions, statistical methods in plain language, assumptions, limitations and how to reproduce every number.",
    "/methods",
  );

export const loader = () => ({
  info,
  check: summary.countCheck,
  intervals: info.pairs.map((pair) => {
    const pooled = forPair(resistance.pairs, pair.id).periods.find((p) => p.period === info.pooledPeriod);
    if (!pooled) throw new Error(`No pooled estimate for ${pair.id}`);
    return { pair, pooled };
  }),
});

export default function Methods({ loaderData: { info: m, check, intervals } }: Route.ComponentProps) {
  return (
    <>
      <PageIntro title="Methods and limits">
        <p>Where the numbers come from, how they were worked out, and what they can't tell you.</p>
      </PageIntro>

      <div className="[&_li]:max-w-[68ch] [&_p]:max-w-[68ch] [&_p]:leading-relaxed [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5">
        <Section title="Data">
          <ul>
            <li>
              <strong>Africa:</strong> the{" "}
              <a className="link" href={`https://doi.org/${m.maap.doi}`}>MAAP dataset</a> (
              {m.maap.licence}), laboratory results collected by the Mapping AMR and AMU Partnership
              in {m.maap.countries} countries and published in{" "}
              <a className="link" href={`https://doi.org/${m.maap.paperDoi}`}>
                Osena et al., PLOS Medicine (2025)
              </a>
              . For Nigeria: {count(m.maap.testResults)} test results from {count(m.maap.cultures)}{" "}
              cultures in {m.maap.labs} laboratories, 2016 to 2018. Patients are not identifiable, and
              this site publishes only totals by country.
            </li>
            <li>
              <strong>Europe:</strong> the{" "}
              <a className="link" href={m.ecdc.url}>ECDC Surveillance Atlas</a> (EARS-Net). {m.ecdc.credit}{" "}
              Retrieved {m.ecdc.retrieved}.
            </li>
          </ul>
        </Section>

        <Section title="What counts as what">
          <ul>
            <li>
              <strong>An isolate</strong> is bacteria of one species grown from one patient's sample.
              Only the first per patient, laboratory, bacterium and year is counted, so a patient
              tested ten times doesn't count ten times.
            </li>
            <li>
              <strong>Resistant to a group</strong> means resistant to at least one antibiotic tested
              from that group. "Intermediate" counts as not resistant.
            </li>
            <li>
              <strong>The percentage</strong> is resistant isolates divided by all tested isolates. It
              is shown only with at least {m.minIsolates} tested.
            </li>
          </ul>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Antibiotics counted">
            <DataTable
              caption="Antibiotics counted in each group, following the EARS-Net protocol of 2018 (MRSA: see below)"
              head={["Pair", "Antibiotics"]}
              rows={m.pairs.map((p) => [<PairName key="n" pair={p} />, p.agents.join(", ")])}
            />
          </div>
          <p>
            For MRSA, the 2018 protocol and the published study also accept cloxacillin and similar
            drugs. This site's main figure uses only oxacillin and cefoxitin, the tests laboratory
            standards are built around, and shows the wider version beside it.
          </p>
        </Section>

        <Section title="Checking the counts">
          <p>
            Before any analysis, the published study's table was rebuilt from the raw data using its own
            rules. All {check.nigeriaCells} Nigerian entries match exactly, and {check.exact} of{" "}
            {check.cells} across every country. The rest differ by at most {check.largestDifference}{" "}
            isolates.
          </p>
        </Section>

        <Section title="95% intervals, and why laboratories matter">
          <p>
            A percentage from a sample is an estimate. The 95% interval is the range of true values that
            fit the data reasonably well. The simple version (Wilson) assumes every isolate is
            independent. Here they aren't: isolates from one laboratory share the same patients, habits
            and methods. 100 isolates from one laboratory tell you less than 100 from twenty.
          </p>
          <p>
            The clustered interval accounts for that by measuring how much laboratories disagree. It is
            usually far wider, and more honest. We show whichever of the two is wider, because a few
            laboratories that agree by luck shouldn't make us look more certain.
          </p>
          <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Simple and reported intervals">
            <DataTable
              caption="The same percentages with both intervals, Nigeria, 2016 to 2018"
              head={["Pair", "Simple (Wilson)", "Reported"]}
              rows={intervals.map(({ pair, pooled }) => [
                <PairName key="n" pair={pair} />,
                percentRange(pooled.wilsonLow, pooled.wilsonHigh),
                percentRange(pooled.low, pooled.high),
              ])}
            />
          </div>
        </Section>

        <Section title="Trends">
          <p>
            Change over time uses logistic regression, a standard method for yes/no outcomes. It
            estimates the odds of resistance in 2017 and 2018 relative to 2016 while holding age group,
            sex, sample type and laboratory constant. Uncertainty again allows for clustering by
            laboratory. A laboratory with data from one year only can't show change within itself, and
            one where every isolate had the same result is left out of the adjusted model.
          </p>
        </Section>

        <Section title="Choices fixed in advance">
          <p>
            The eight pairs were chosen before seeing results: they are WHO priorities, Europe reports
            the same measures, and Nigeria tested them in volume. Testing many combinations and showing
            only the striking ones would produce false findings.
          </p>
        </Section>

        <Section title="Limits">
          <ul>
            <li>
              <strong>Not a national survey.</strong> Laboratories took part because they could do the
              tests and share records. The study's authors say the results don't generalise to whole
              countries.
            </li>
            <li>
              <strong>Who gets tested.</strong> Patients who are sicker, or whose treatment failed, are
              more likely to be sampled. This tends to raise resistance figures.
            </li>
            <li>
              <strong>Laboratory quality and standards vary,</strong> and results are taken as recorded.
            </li>
            <li>
              <strong>Missing details.</strong> Some patients have no recorded age or sex. They are kept
              as a separate "missing" group. Ages above 100 are treated as missing, because one such
              value appears hundreds of times and looks like a placeholder.
            </li>
            <li>
              <strong>Few laboratories for some pairs.</strong> With fewer than about 10, even clustered
              intervals can be too narrow.
            </li>
            <li>
              <strong>Old data.</strong> 2016 to 2018 is the latest the dataset has for Nigeria.
            </li>
          </ul>
        </Section>

        <Section title="A question we dropped">
          <p>
            The plan included Europe's chart of antibiotic use against resistance, with Nigeria added.
            That needs national use in standard daily doses. MAAP's national report for Nigeria says
            this could not be calculated because pack sizes were missing, so no comparable figure exists.
          </p>
        </Section>

        <Section title="Reproduce it">
          <p>
            All code and result tables are{" "}
            <a className="link" href="https://github.com/kehindeyishawu/amr-nigeria">on GitHub</a>. One
            command downloads the data, checks it is the exact same file, and rebuilds every number here:
          </p>
          <pre className="max-w-[68ch] overflow-x-auto rounded-lg border border-line bg-surface p-4 text-sm" tabIndex={0}>
            <code>cd analysis{"\n"}uv run python scripts/run_all.py</code>
          </pre>
          <p className="text-sm text-muted">Figures on this site last changed on {m.generated}.</p>
        </Section>
      </div>
    </>
  );
}
