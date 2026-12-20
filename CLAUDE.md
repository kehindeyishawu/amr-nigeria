# CLAUDE.md: antibiotic resistance in Nigeria (data project)

Project-specific instructions. When Claude Code is started from the workspace folder one level up, that folder's `CLAUDE.md` adds the workspace-wide rules too.

> This file is committed with the project, so it must stay free of personal details about the author and of anything that could harm the project (secrets, keys, credentials). Those belong only in the root `CLAUDE.md`, which is never in Git.

## How to work on this project (agreed 2026-12-20)

**Declarative build.** Every decision below was agreed up front. Build the whole project from start to finish in milestone order, without stopping for check-ins between milestones. Stop only for things that need the owner. Creating and pushing the public GitHub repo, deploying the site, and putting the portfolio entry live are all **approved in advance** (2026-12-20); the owner reads the case study afterwards and asks for changes if needed. The only stops:
- approving a new website in the sandbox firewall (send one request to it first, so it appears in `sbx policy approval ls`, then ask);
- the one-time Cloudflare connection (M8): the sandbox has no Cloudflare login, so the owner connects the repo in the Cloudflare dashboard once. Keep building other milestones while waiting.

If a decision below turns out to be impossible or wrong once the data is in hand (for example a count check fails), choose the most defensible option, record why in `docs/journal.md`, and carry on; list such changes in the final summary.

Write each concept note in plain language (no formulas without a worded explanation), and finish with a walkthrough of the results.

## What the project is

A reproducible analysis of antibiotic resistance in Nigeria, 2016–2018, set against other African countries and Europe, presented as an accessible, pre-rendered website.
- **`analysis/`:** Python and SQL (DuckDB) do all the statistics and write small JSON result files.
- **`site/`:** a React Router 8 framework-mode site that only displays those results (it calculates nothing).
- Live at **`https://amr.yishawu.workers.dev`** (Cloudflare Workers, Worker name `amr`, account subdomain `yishawu`; same account and pattern as the portfolio).

## Questions

1. **How resistant are common bacteria in Nigeria to key antibiotics?** Resistance percentages with 95% confidence intervals, recomputed from the raw test results and checked against the published figures.
2. **Did resistance change between 2016 and 2018?** Logistic regression on year, adjusting for age group, sex and specimen type, with laboratory effects (see M3).
3. **How does Nigeria compare with other African countries and with Europe?** Same bacteria, antibiotics and years; for Europe also the same specimen type (blood/CSF).
4. **Where are the gaps?** Which important bacterium–antibiotic pairs are rarely tested, and what that limits.

**Dropped, with reason:** placing Nigeria on Europe's "antibiotic use vs resistance" chart. The MAAP national report for Nigeria states national consumption could not be converted to defined daily doses (pack sizes missing), so no comparable figure exists. Say so on the methods page.

## Focus pairs

Chosen because they are WHO priorities, are EARS-Net indicators (so Europe has the same measure), and Nigeria tested them in volume:

| Bacterium | Antibiotic group (agents counted) |
|---|---|
| *Escherichia coli* | 3rd-generation cephalosporins (cefotaxime, ceftriaxone, ceftazidime); carbapenems (imipenem, meropenem; ertapenem dropped, not in EARS-Net's 2018 group); fluoroquinolones (ciprofloxacin, levofloxacin, ofloxacin) |
| *Klebsiella pneumoniae* | same three groups as *E. coli* |
| *Staphylococcus aureus* | methicillin (MRSA: oxacillin or cefoxitin) |
| *Pseudomonas aeruginosa* | carbapenems (imipenem, meropenem) |

- Confirm the agent lists against the EARS-Net reporting protocol and the agent names actually present in the MAAP data; record the final mapping in `analysis/src/amr_nigeria/definitions.py` with a comment per choice.
- Species must match EARS-Net: *K. pneumoniae* only (not "Klebsiella Species", *K. oxytoca* or *K. aerogenes*).
- The paper's table S8 uses broader groups (e.g. "Enterobacterales"). Reproduce its groups once, only for the count check (M1), then use the focus pairs above.

## Data sources

- **MAAP (Mapping AMR and AMU Partnership):** isolate-level resistance data, 14 African countries, 2016–2019. Zenodo DOI [10.5281/zenodo.15256005](https://doi.org/10.5281/zenodo.15256005), **CC BY 4.0**. Paper: Osena et al., *PLOS Medicine* 2025, DOI 10.1371/journal.pmed.1004638 (CC BY).
  - Archive `MAAP_AMR_AMC_Data.zip`, 118,407,086 bytes, SHA-256 `1873adbbabb8d48b85d56df851bfb74529034337d92dc0aa47e3d0650b20b5a5`.
  - Nigeria: 60,928 test results, 17,196 cultures, 25 laboratories, 2016–2018 (no 2019). 13,745 results are from blood.
  - The codebook lists `specimen_source`, which the sheet lacks; use `spec_type` (and `spec_source`).
  - Table S8 (supplementary file `journal.pmed.1004638.s010`, PDF) has per-country counts "N tested; R resistant" by year, used for the M1 check. Example: Nigeria, Enterobacterales, 3rd-gen cephalosporins, 2016: 2,341; 1,395.
- **ECDC EARS-Net (Surveillance Atlas):** country-level resistance for EU/EEA (blood and CSF isolates), with number tested and percentage resistant. Credit line on every output: *"Data provided by ECDC based on data reported by EU/EEA Member States."* (ECDC content is CC BY 4.0.)
  - The Atlas page (`https://atlas.ecdc.europa.eu/public/index.aspx`) calls a JSON service at `AtlasService/rest/` (functions such as `GetMeasuresResultsExportText`, `GetRegions`); see `Js/app/ecdc.js`. Script the download through that service if it works without a login; otherwise ask the owner to use the Atlas "Export → CSV" button and save the file to `analysis/data/external/`.
  - ECDC data is aggregate and reusable with credit, so the tidy ECDC table may be committed under `analysis/results/`.
- **Cited only, not republished:** the MAAP national report for Nigeria (aslm.org), which states no licence.

## Statistical rules (decided)

Follow the paper's definitions so results are comparable with it, and say where we go further.

- **Counting unit:** one isolate. **First isolate per patient, per organism, per year** (the paper's and EARS-Net's rule); remove duplicate test rows first.
- **Group-level result:** an isolate is resistant to an antibiotic group if it is R to any agent in the group that was tested; tested if at least one agent in the group has a result.
- **Resistance percentage** = resistant isolates ÷ all tested isolates. "I" (intermediate) counts as not resistant (paper's definition). **Sensitivity check:** recompute with I counted as resistant ("non-susceptible") and report whether any conclusion changes.
- **Small counts:** no headline percentage below **30 isolates** (the paper's rule). Show "n tested, n resistant" and a caution instead.
- **Confidence intervals:**
  - Main: **cluster-robust** 95% intervals, clustered by laboratory, as the paper does (results from one lab resemble each other, so treating them as independent makes intervals too narrow).
  - Also compute the simple **Wilson** interval and show both on the methods page, to explain why clustering widens them.
  - **Shown to readers:** the wider of the two (decided during the build, see the journal). Same rule for the trend models' standard errors.
  - Check our Nigeria estimates against the paper's S8 intervals; small differences are fine if explained.
- **Trend (Question 2):** per focus pair, logistic regression of resistant (yes/no) on year (as categories 2016/2017/2018), age group (<5, 5–17, 18–64, 65+, missing), sex, specimen type (blood/CSF, urine, other), with laboratory fixed effects and lab-clustered standard errors. Report odds ratios with 95% intervals, translated into plain words ("about 1.3 times the odds"). Also report the unadjusted change, to show what adjustment does. Labs that contributed only one year cannot inform a within-lab trend; say so.
- **Comparison (Question 3):**
  - Nigeria vs other MAAP countries: same pipeline, same definitions, all specimens; use the Western Africa region for the regional view.
  - Nigeria vs Europe: **blood/CSF isolates only** for Nigeria, same years (2016–2018), against the EU/EEA pooled figure (sum of tested and resistant across countries) and the range across EU/EEA countries.
  - State plainly: MAAP labs are a sample of facilities, not a national survey; the paper itself says its estimates are not generalisable nationally.
- **Many comparisons:** there are many pairs and years; do not hunt for significant results. Pre-specified focus pairs only; present intervals rather than "significant / not significant".
- **Gaps (Question 4):** for every WHO priority pathogen–antibiotic pair in the data, isolates tested per year in Nigeria; flag pairs under 30.

## Data handling rules

- **Never commit raw or row-level data.** MAAP is de-identified but patient-level. `analysis/data/` is git-ignored; scripts download it and verify the checksum. Only aggregate tables go in `analysis/results/`, the JSON, and the site.
- **No attempt to identify patients, laboratories or facilities.** Report by country and region; never show laboratory codes. Laboratories appear only as an anonymous clustering variable inside models.
- Free-text clinical fields are dropped at load time (already done in `data.py`).
- Credit MAAP (CC BY 4.0, with the Zenodo DOI and the paper) and ECDC (credit line) on every published page and in the README.

## Stack and layout

```
health-data/                    (GitHub repo name: amr-nigeria, public)
  analysis/                     Python >= 3.12, managed with uv
    pyproject.toml, uv.lock
    src/amr_nigeria/
      data.py                   download, checksum, Excel -> Parquet (done)
      definitions.py            focus pairs, agent-to-group mapping, age groups
      tidy.py                   DuckDB SQL: dedupe, group results, counts
      stats.py                  Wilson + cluster-robust intervals, logistic models
      ecdc.py                   ECDC download and tidy
      export.py                 writes site/app/data/*.json
    scripts/                    01_get_data.py, 02_tidy.py, 03_analyse.py, 04_export.py
                                (run-all: `uv run python scripts/run_all.py`)
    tests/                      pytest; small hand-made fixtures, no real data needed
    notebooks/analysis.ipynb    narrative walk-through, imports from src/
    results/                    committed aggregate CSVs (and the tidy ECDC table)
  site/                         React Router 8 framework mode (TypeScript)
  docs/
    journal.md                  dated decisions, problems, fixes
    concepts/                   plain-language notes (list below)
    report.md                   the written report (also the source of the methods page text)
  .github/workflows/ci.yml
```

- **Analysis libraries:** pandas, pyarrow, python-calamine, **duckdb** (add it), statsmodels, scipy; pytest, ruff, jupyterlab, nbconvert for development. Why DuckDB rather than a database server: data is written once and only read, DuckDB queries the Parquet file directly inside Python, and anyone can rerun everything with no account or network database (see the journal entry of 2026-12-20).
- **SQL lives in `tidy.py`:** deduplication, group-level results and the count tables are written as readable SQL (DuckDB), with comments. pandas/statsmodels take over for modelling.
- **JSON contract:** `export.py` writes typed, documented JSON to `site/app/data/` (committed, so the site builds without Python): `summary.json`, `resistance.json` (Q1), `trends.json` (Q2), `comparison.json` (Q3), `gaps.json` (Q4), `meta.json` (data versions, generated date, credits). Matching TypeScript types in `site/app/data/types.ts`. A test checks every JSON file against the types' expectations (field names, no NaN).

### Site (React Router 8 framework mode)
- **Versions:** React Router 8.5.x (latest 8.5.5 when planned), React 19.2.7+, Vite 7+, Node 22.22+ (local Node is 26). Read the current docs at reactrouter.com before starting (Framework Mode installation, Pre-Rendering, Deploying); start from the official template with `npx create-react-router@latest` and strip what isn't needed.
- **Static:** `ssr: false` and `prerender: true` in `react-router.config.ts`. Output is plain files, served as Cloudflare Workers static assets (`wrangler.jsonc` with an `assets` directory, no Worker code needed). Data comes in through route `loader`s that import the JSON at build time.
- **Styling:** Tailwind CSS. Light and dark themes following the system setting, with a toggle.
- **Pages (routes):**
  - `/`: the headline findings in plain language, with key numbers and links to each question.
  - `/resistance`: Q1. Pick a bacterium and antibiotic group; chart of resistance by year with intervals; table view.
  - `/trends`: Q2. Odds ratios with intervals per pair, adjusted and unadjusted, explained in words.
  - `/comparison`: Q3. Nigeria vs other African countries and vs Europe (blood/CSF), dot-and-interval chart; table view.
  - `/gaps`: Q4. Testing volume by pair and year; which pairs fall below 30.
  - `/methods`: data sources and credits, definitions, the statistical methods in plain language, assumptions, limitations, the dropped question and why, how to reproduce.
  - 404 page.
- **Charts:** hand-built SVG React components (no chart library), following the dataviz skill: validated palette, one axis per chart, direct labels, visible intervals, a hover/focus tooltip, and a "Show as table" toggle on every chart. Charts are reachable and readable by keyboard and screen reader (summary text plus the table).
- **Quality bar:** Lighthouse Accessibility 100, others 90+; axe checks with Playwright on every page in both themes (reuse the approach from the a11y-audit project); responsive from phone width, no horizontal scroll; reduced-motion respected; no console errors.
- **Site tests:** Vitest for chart helpers (scales, formatting); Playwright + axe for pages.
- **SEO and sharing:** title, description and Open Graph tags per page; sitemap and robots.txt; favicon. No analytics.

### CI/CD
- `.github/workflows/ci.yml` (comment every setting): an **analysis** job (uv sync, ruff, pytest on fixtures) and a **site** job (npm ci, typecheck, build, Vitest, Playwright + axe against the built site). Both must pass on pull requests.
- **Deploy:** Cloudflare Workers Builds connected to the GitHub repo, root directory `site/`, building `main` only, Worker `amr` → `amr.yishawu.workers.dev`. Work on a branch; merge to `main` to deploy (approved in advance). The owner connects the repo once in the Cloudflare dashboard (Workers & Pages → Create → Import a repository → `amr-nigeria`, root directory `site`); give exact click-by-click steps, including the Worker name `amr` and the build and deploy commands. Confirm Workers Builds supports a subdirectory root; if not, deploy with a GitHub Actions step instead and record it.
- The full analysis (118 MB download) is not run in CI. A local command, `uv run python scripts/run_all.py`, regenerates every result; the JSON is committed.

## Concept notes (`docs/concepts/`)

One plain-language note per concept, each ending with "How this project uses it":
- percentages from samples, and why they're estimates
- confidence intervals (Wilson, and why clustering widens them)
- surveillance data and selection bias (who gets tested)
- deduplication: first isolate per patient
- confounding: why adjust for age, sex and specimen
- logistic regression and odds ratios
- clustered data and robust standard errors; fixed effects
- sensitivity analysis (the "I" check)
- multiple comparisons and why we pre-specified pairs
- DuckDB and columnar files (Parquet)
- pre-rendering (static generation) with React Router

## Milestones (build in order, no check-ins between them)

- **M0. Setup** (done 2026-12-20): repo, data download with checksum, Excel → Parquet loader, docs. Repo reshaped into `analysis/` + `site/`.
- **M1. Tidy data:** `definitions.py`, `tidy.py` (DuckDB SQL), tests on fixtures. **Count check:** reproduce Nigeria's S8 counts (N tested, R resistant per group and year). Matching exactly, or within a small explained difference, is required before going on; record the comparison in `analysis/results/s8_check.csv` and the journal.
- **M2. Question 1:** intervals (Wilson and cluster-robust); sensitivity check for "I"; results CSV.
- **M3. Question 2:** logistic models per pair; adjusted and unadjusted; results CSV.
- **M4. Question 3:** ECDC download and tidy; MAAP country comparison; Nigeria blood/CSF vs EU/EEA; results CSV.
- **M5. Question 4:** gaps table.
- **M6. Export + notebook:** JSON files and types; `notebooks/analysis.ipynb` telling the story end to end; `docs/report.md`.
- **M7. Site:** React Router 8 site, all pages and charts, tests, accessibility checks passing.
- **M8. CI, repo and deploy:** workflow; create the public `kehindeyishawu/amr-nigeria` repo with `gh repo create` (GitHub access works from the sandbox; approved in advance) after checking that no data files or secrets are staged, then push; Cloudflare Workers Builds; verify the live site.
- **M9. Docs and handover:** README (what, screenshot, how to run, folder map, architecture diagram, debugging), concept notes, journal; a plain-language walkthrough of every result for the owner.
- **M10. Portfolio entry:** case study and card in `portfolio/` (on its `redesign` branch, following `portfolio/docs/case-study-conventions.md`), status "Finished"; place it **second in the project list, straight after the accessibility-audit project** (cloud first, data second); add "React Router" to the stack badges; then merge `redesign` into `main` and push to put it live (approved in advance for this entry, overriding the portfolio's usual review-first rule); verify the live pages, and tell the owner the case study is ready to read.

**Build status (2026-12-20):** all milestones (M0 to M10) are done. Changes from the plan are in `docs/journal.md`.

## Working rules for this project

- State assumptions next to every result (what the denominator is, which specimens, which years).
- Every number on the site must be reproducible from a clean checkout with `scripts/run_all.py`.
- Comments explain why, not what; configuration (Vite, React Router, Wrangler, GitHub Actions, pyproject) is commented heavily.
- Free only. If any step could cost money, stop and ask.
- Tooling defaults: npm for the site (as in the other projects), Tailwind CSS v4, TypeScript strict mode; Jupyter for the notebook. Python 3.12+ (local 3.14).
- Optional finishing touch (M9): if the accessibility-audit app is running, scan the live site with it and mention the result in the case study.
