# Antibiotic resistance in Nigeria, 2016–2018

**Live site: [amr.yishawu.workers.dev](https://amr.yishawu.workers.dev)** · [Written report](docs/report.md) · [Notebook](analysis/notebooks/analysis.ipynb)

How resistant are common disease-causing bacteria in Nigeria to the antibiotics used to treat them? Did that change between 2016 and 2018, and how does Nigeria compare with other African countries and with Europe? This project answers those questions from public laboratory data, and states plainly what the data cannot show.

![The home page: "In Nigerian laboratories, about 55 in every 100 E. coli resisted a key group of antibiotics", beside a plate of 100 dots, 55 of them violet](docs/screenshots/home.png)

## Findings

- **55% of *E. coli*** (95% interval 43–67%) resisted third-generation cephalosporins in the participating laboratories.
- **No clear change in three years:** 15 of 16 adjusted comparisons fit "no change", though most intervals are wide.
- **Above the EU/EEA** for 7 of 8 bacterium–antibiotic pairs in blood and spinal-fluid samples.
- **Definitions can make a result.** Nigeria looks better than its neighbours on one pair (35% against 51%) until "intermediate" results are counted too (60% against 53%).
- **Our counts match the published study exactly** in all 34 Nigerian entries of its results table.

The data come from 25 laboratories that were able to take part. They are not a national survey.

## How it works

```mermaid
flowchart LR
  Z[MAAP data on Zenodo<br>Excel, 118 MB zip] -->|download,<br>check SHA-256| P[Parquet file<br>not in Git]
  P -->|DuckDB SQL:<br>clean, count each patient once| I[Isolates<br>in memory only]
  I -->|statsmodels:<br>intervals, regression| R[results/*.csv<br>totals only]
  E[ECDC Atlas<br>European counts] --> R
  R -->|export.py| J[site/app/data/*.json]
  J -->|React Router build| H[HTML files]
  H --> C[Cloudflare]
```

Python and SQL do all the statistics. The website only displays what they wrote; if a number is on a page, it is in a JSON file that came from `results/`.

| Part | Built with |
|---|---|
| Analysis | Python, DuckDB (SQL), pandas, statsmodels, pytest |
| Website | React Router 8 (framework mode, pre-rendered), TypeScript, Tailwind CSS, hand-built SVG charts |
| Checks | GitHub Actions, Vitest, Playwright with axe-core |
| Hosting | Cloudflare Workers static files |

## Run it

**Analysis** (needs [uv](https://docs.astral.sh/uv/)):

```bash
cd analysis
uv sync                              # install the exact package versions
uv run python scripts/run_all.py     # download, check, analyse, write the JSON
uv run pytest                        # tests (no data needed)
uv run jupyter lab notebooks/        # the analysis as a notebook
```

Rerunning on the same data leaves Git with no changes. European figures come from the saved copy in `results/`; add `--refresh-ecdc` to `scripts/03_analyse.py` to fetch them again.

**Website** (needs Node 22.22 or newer; no Python needed):

```bash
cd site
npm ci
npm run dev                          # development server
npm run typecheck && npm test        # types and unit tests
npm run build && npm run test:e2e    # browser and accessibility tests on the built site
```

The first browser test run needs a browser: `npx playwright install --only-shell chromium`.

## Where things are

```
analysis/
  src/amr_nigeria/
    definitions.py    what was counted: pairs, drugs, age groups. Start here
    data.py           download, checksum, Excel -> Parquet
    tidy.py           SQL: one row per test -> one row per counted isolate
    stats.py          intervals and trend models
    ecdc.py           European figures
    analyse.py        one function per question
    export.py         writes the website's JSON
  scripts/            the steps in order, and run_all.py
  reference/          published figures, used only to check ours
  results/            result tables (totals only, never patients or laboratories)
  tests/              the counting and statistics rules, on made-up data
site/
  app/routes/         one file per page
  app/components/     IntervalChart.tsx is every chart on the site
  app/data/           JSON from Python, and its types
  e2e/                browser and accessibility tests
docs/
  report.md           the full write-up
  concepts/           plain-language notes on each method
  journal.md          decisions, problems and fixes, by date
```

## When something goes wrong

- **`Checksum mismatch`:** the download was cut short, or the file on Zenodo changed. Delete `analysis/data/raw/MAAP_AMR_AMC_Data.zip` and run again.
- **`maap_amr.parquet not found`, or an error about a missing column:** run `scripts/01_get_data.py`.
- **`Nigeria's counts no longer match table S8`:** a change to `tidy.py` or `definitions.py` altered the counting. `results/s8_check.csv` shows which rows differ.
- **`Atlas measures changed`:** ECDC renamed something. The error lists what is available now; the saved copy still works without `--refresh-ecdc`.
- **`test_committed_json_matches_the_committed_results` fails:** run `scripts/04_export.py` and commit the JSON.
- **`npm run typecheck` fails in `app/data/index.ts`:** the JSON and `types.ts` disagree. Change both together.
- **The local preview shows 404 on every page:** it was running during a rebuild. Stop it and run `npm run preview` again.

## Data and credits

- **MAAP:** Mapping AMR and AMU Partnership, [10.5281/zenodo.15256005](https://doi.org/10.5281/zenodo.15256005), CC BY 4.0. Published in Osena et al., *PLOS Medicine* 2025, [10.1371/journal.pmed.1004638](https://doi.org/10.1371/journal.pmed.1004638).
- **ECDC:** Data provided by ECDC based on data reported by EU/EEA Member States.

Neither endorses this analysis. The raw data is de-identified but patient-level, so it is never stored here; the scripts download it.

**Status:** finished.
