# CLAUDE.md: antibiotic resistance in Nigeria (data project)

Project-specific instructions. When Claude Code is started from the workspace folder one level up, that folder's `CLAUDE.md` adds the workspace-wide rules too.

> This file is committed with the project, so it must stay free of personal details about the author and of anything that could harm the project (secrets, keys, credentials). Those belong only in the root `CLAUDE.md`, which is never in Git.

## What the project is

A reproducible Python analysis of antibiotic resistance in Nigeria, 2016–2018, set against other African countries and Europe. Output: a notebook, a short written report with real statistics (confidence intervals, logistic regression, stated assumptions and limits), and a published, readable version of both.

## Questions (agreed 2026-12-19)

1. **How resistant are common bacteria in Nigeria to key antibiotics?** Resistance percentages with 95% confidence intervals, recomputed from the raw test results and checked against the published figures.
2. **Did resistance change between 2016 and 2018?** Logistic regression on year, adjusting for age, sex and specimen type where the data allow.
3. **How does Nigeria compare with other African countries and with Europe?** Same bacteria, same antibiotics, same years, and, for Europe, the same specimen type (blood/CSF only).
4. **Where are the gaps?** Which important bacterium–antibiotic combinations are rarely tested, and what that means for what can be concluded.

**Dropped, with reason:** placing Nigeria on Europe's "antibiotic use vs resistance" chart. The Nigeria national report states that national consumption could not be converted to defined daily doses (pack sizes missing), so no comparable figure exists. Say so in the report.

## Data sources

- **MAAP (Mapping AMR and AMU Partnership):** isolate-level resistance data from 14 African countries, 2016–2019, Zenodo DOI [10.5281/zenodo.15256005](https://doi.org/10.5281/zenodo.15256005), **CC BY 4.0**. Paper: Osena et al., *PLOS Medicine* 2025, DOI 10.1371/journal.pmed.1004638 (CC BY). Its supplementary table S8 has per-country counts used to check our numbers.
  - Archive `MAAP_AMR_AMC_Data.zip`, 118,407,086 bytes, SHA-256 `1873adbbabb8d48b85d56df851bfb74529034337d92dc0aa47e3d0650b20b5a5`.
  - Nigeria: 60,928 test results, 17,196 cultures, 25 laboratories, 2016–2018 (no 2019).
- **ECDC (European Centre for Disease Prevention and Control):** EARS-Net country-level resistance from the Surveillance Atlas (blood/CSF isolates). Reuse allowed with the credit line *"Data provided by ECDC based on data reported by EU/EEA Member States."* Download method still to confirm (the Atlas has a CSV export).
- **Cited only, not republished:** the MAAP national report for Nigeria (2016–2018), which states no licence.

## Data handling rules

- **Never commit raw or row-level data.** The MAAP file is de-identified but patient-level. `data/` is git-ignored; scripts download it and verify the checksum. Only aggregate tables (counts and percentages) go in `results/` and the published report.
- **No attempt to identify patients, laboratories or facilities.** Report by country and region only; never by laboratory code.
- **Small counts:** do not report a percentage on fewer than 30 isolates without saying so; show the count and a wide interval instead (the paper's table S8 likewise gives no percentage for small counts; its exact cut-off is to be confirmed from its methods).
- Credit both sources on every published output, with links and licence names.

## Stack and layout

- Python ≥ 3.12, managed with **uv** (`uv sync`, `uv run …`). pandas + pyarrow for data, statsmodels and scipy for statistics, matplotlib for charts, pytest for tests, ruff for lint.
- `scripts/`: numbered, runnable steps (download, build tidy data, …).
- `src/amr_nigeria/`: shared functions (loading, cleaning, statistics), each covered by tests in `tests/`.
- `notebooks/`: the analysis narrative; it imports from `src/` rather than repeating code.
- `results/`: small aggregate CSVs and figures that the report uses (committed).
- `docs/journal.md`: dated decisions and problems. `docs/concepts/`: one plain-language note per statistical or data concept the project uses, ending with "how this project uses it".

## Working rules for this project

- Explain each statistical method in plain terms when it is first used, and add a concept note for it.
- State assumptions next to every result (independence, sampling, what the denominator is).
- Every number in the report must be reproducible by running the scripts and notebook from a clean checkout.
- Publishing: free only (decide later between GitHub Pages and a `*.yishawu.workers.dev` page).

## Milestones

- **M0. Setup:** repo, README skeleton, journal, data download script with checksum. 
- **M1. Tidy data:** one clean table of isolate × antibiotic results for Nigeria and comparison countries; organism and antibiotic names harmonised; checks against the paper's S8 counts.
- **M2. Question 1:** resistance with confidence intervals; concept note on confidence intervals for proportions.
- **M3. Question 2:** logistic regression over time with covariates; concept note on logistic regression.
- **M4. Question 3:** ECDC download, matching rules, comparison chart.
- **M5. Question 4 and report:** gaps, limitations, written report, published page, portfolio case study.
