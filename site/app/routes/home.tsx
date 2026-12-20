import { Link } from "react-router";
import { Plate } from "~/components/Plate";
import { forPair, comparison, gaps, meta as info, resistance, summary } from "~/data";
import { count, percent, percentRange } from "~/lib/format";
import { pageMeta } from "~/lib/seo";
import type { Route } from "./+types/home";

export const meta = () =>
  pageMeta(
    "Antibiotic resistance in Nigeria, 2016 to 2018",
    "How often common bacteria resisted key antibiotics in Nigerian laboratories, whether that changed, and how it compares with Africa and Europe.",
    "/",
  );

export function loader() {
  const pooled = (id: string) => {
    const found = forPair(resistance.pairs, id).periods.find((p) => p.period === info.pooledPeriod);
    if (!found) throw new Error(`No pooled estimate for ${id}`);
    return found;
  };
  const africa = forPair(comparison.pairs, "ecoli-fq").africa;
  const area = (name: string) => {
    const found = africa.find((a) => a.area === name);
    if (!found) throw new Error(`No area ${name}`);
    return found;
  };
  const europe = forPair(comparison.pairs, "ecoli-3gc").europe.find(
    (e) => e.period === info.pooledPeriod,
  );
  if (!europe) throw new Error("No pooled European figure");
  return {
    main: pooled("ecoli-3gc"),
    klebsiella: pooled("kpneu-3gc"),
    europe,
    fqNigeria: area("Nigeria"),
    fqOthers: area("All other MAAP countries"),
    carbapenemShare: forPair(gaps.testShare, "ecoli-carb"),
    summary,
    maap: info.maap,
  };
}

export default function Home({ loaderData: d }: Route.ComponentProps) {
  const inHundred = Math.round(d.main.pct ?? 0);
  return (
    <>
      <div className="grid items-center gap-10 py-12 md:grid-cols-[1.15fr_1fr] md:py-16">
        <div>
          <h1 className="text-4xl leading-[1.08] font-bold sm:text-5xl">
            In Nigerian laboratories, about {inHundred} in every 100{" "}
            <i className="whitespace-nowrap">E. coli</i> resisted a key
            group of antibiotics
          </h1>
          <p className="prose-text mt-6 text-lg">
            These are third-generation cephalosporins, such as ceftriaxone, widely used for serious
            infections. The figure covers {count(d.main.tested)} isolates (bacteria grown from one
            patient's sample) from {d.main.labs} laboratories, 2016 to 2018. Because laboratories
            differ so much, the true level for places like these could be anywhere from{" "}
            {percentRange(d.main.low, d.main.high)}.
          </p>
          <p className="mt-6">
            <Link className="link text-lg font-semibold" to="/resistance">
              See every bacterium and antibiotic
            </Link>
          </p>
        </div>
        <div className="mx-auto w-full max-w-sm">
          <Plate
            resistant={inHundred}
            label={`A round plate of 100 dots. ${inHundred} are violet, for resistant E. coli.`}
          />
          <p className="mt-3 text-center text-sm text-muted">
            Each dot is one isolate in 100. Violet: resistant.
          </p>
        </div>
      </div>

      <h2 className="text-2xl font-bold sm:text-3xl">What the data show</h2>
      <div className="mt-2 divide-y divide-line">
        <Finding title="No clear rise or fall in three years" to="/trends" more="See the trends">
          Comparing each laboratory with itself, {d.summary.trend.comparisons - d.summary.trend.excludingOne}{" "}
          of {d.summary.trend.comparisons} year-to-year comparisons fit "no change". The exception is
          a rise in <i>K. pneumoniae</i> in 2017 that was gone in 2018, and one such result among{" "}
          {d.summary.trend.comparisons} can easily be chance.
        </Finding>
        <Finding
          title="Far above the European average for most pairs"
          to="/comparison"
          more="Compare countries"
        >
          In blood and spinal-fluid samples, {percent(d.europe.nigeria.pct)} of Nigerian{" "}
          <i>E. coli</i> resisted third-generation cephalosporins, against {percent(d.europe.eu.pct)}{" "}
          across the EU/EEA. Nigeria was clearly above the European figure for{" "}
          {d.summary.europe.clearlyAbove.length} of {d.summary.europe.pairs} pairs.
        </Finding>
        <Finding
          title="One good-looking result depends on a definition"
          to="/resistance?pair=ecoli-fq"
          more="Switch the definition yourself"
        >
          For fluoroquinolones, Nigerian <i>E. coli</i> look better than in other African countries
          ({percent(d.fqNigeria.pct)} against {percent(d.fqOthers.pct)}). Count "intermediate"
          results as resistant too, and the advantage disappears ({percent(d.fqNigeria.nsPct)} against{" "}
          {percent(d.fqOthers.nsPct)}).
        </Finding>
        <Finding title="Important tests were rarely done" to="/gaps" more="See the gaps">
          Only {percent(d.carbapenemShare.share)} of <i>E. coli</i> isolates were tested against
          carbapenems, the usual next step when cephalosporins fail. {d.summary.gaps.belowEveryYear}{" "}
          of {d.summary.gaps.pairs} combinations the World Health Organization calls a priority never
          reached 30 tested isolates in a year.
        </Finding>
      </div>

      <section className="mt-14 rounded-xl bg-tint px-6 py-6">
        <h2 className="text-xl font-bold">How far to trust this</h2>
        <p className="prose-text mt-2">
          The data come from {count(d.maap.testResults)} test results in {d.maap.labs} laboratories
          that could take part, not from a survey of the country, and sicker or previously treated
          patients are more likely to be tested. The numbers describe those laboratories' patients,
          not Nigeria as a whole. Our counts match the published study's table exactly in all{" "}
          {d.summary.countCheck.nigeriaCells} Nigerian entries.
        </p>
        <p className="mt-3">
          <Link className="link" to="/methods">
            Read the methods and limits
          </Link>
        </p>
      </section>
    </>
  );
}

function Finding(props: { title: string; to: string; more: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-2 py-7 md:grid-cols-[18rem_1fr]">
      <h3 className="text-xl leading-snug font-semibold">{props.title}</h3>
      <div>
        <p className="prose-text">{props.children}</p>
        <p className="mt-2">
          <Link className="link" to={props.to}>
            {props.more}
          </Link>
        </p>
      </div>
    </section>
  );
}
