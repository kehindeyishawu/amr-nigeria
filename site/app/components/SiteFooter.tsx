import { Link } from "react-router";

/** Credits on every page: both licences ask for them. */
export function SiteFooter() {
  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto max-w-5xl space-y-3 px-5 py-8 text-sm leading-relaxed text-muted">
        <p className="max-w-[75ch]">
          African data: Mapping AMR and AMU Partnership (MAAP),{" "}
          <a className="link" href="https://doi.org/10.5281/zenodo.15256005">
            dataset on Zenodo
          </a>
          , CC BY 4.0, published in{" "}
          <a className="link" href="https://doi.org/10.1371/journal.pmed.1004638">
            Osena et al., PLOS Medicine (2025)
          </a>
          . European data: Data provided by ECDC based on data reported by EU/EEA Member States. The
          analysis here is this project's own and is not endorsed by either.
        </p>
        <p>
          Laboratory samples, not a national survey.{" "}
          <Link className="link" to="/methods">
            What that limits
          </Link>
        </p>
        <p>
          Built by{" "}
          <a className="link" href="https://kehinde.yishawu.workers.dev">
            Kehinde Yishawu
          </a>
          .{" "}
          <a className="link" href="https://github.com/kehindeyishawu/amr-nigeria">
            Code and data tables on GitHub
          </a>
          .{" "}
          <a className="link" href="https://kehinde.yishawu.workers.dev/projects/amr-nigeria">
            How it was built
          </a>
        </p>
      </div>
    </footer>
  );
}
