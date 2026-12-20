# Build journal

Dated notes written while working: what was decided and why, what went wrong and how it was fixed, and what I'd change. Newest entries at the bottom. These feed the write-up's "Limitations" and the case study's "Challenges" and "What I'd do differently" sections.

---

## 2026-12-19/20: Choosing the data, setting up (M0)

### Choosing the topic
- Considered: antibiotic resistance in Europe (ECDC), malaria in Nigeria (WHO), tuberculosis treatment outcomes (WHO), Lassa fever in Nigeria (NCDC).
- **Lassa fever ruled out:** the NCDC situation reports say they may not be published or redistributed, and the data is only in PDFs.
- **Malaria (WHO) set aside:** the country figures are model estimates, not counted cases, so the statistics would partly be analysing someone else's model.
- **Chosen: antibiotic resistance in Nigeria, with Europe and other African countries as context.** Combines a Nigerian focus with Europe's long, well-documented surveillance data.

### Finding Nigerian data
- The MAAP paper (PLOS Medicine 2025) has per-country counts in its supplementary table S8 (number tested; number resistant), but only as PDF tables.
- Its data statement points to a **Zenodo record (CC BY 4.0) that holds the de-identified, isolate-level data**: 558,540 test results across 14 countries. Far better than the PDF tables, because it allows recomputing every figure and running regression with age, sex and specimen type.
- Nigeria: 60,928 results, 17,196 cultures, 25 labs, 2016–2018 only. 13,745 results come from blood samples, which matters because Europe's EARS-Net reports blood and cerebrospinal fluid only.

### Dropped: Nigeria on Europe's "antibiotic use vs resistance" chart
- The MAAP national report for Nigeria says national consumption data could not be converted to defined daily doses because pack sizes were missing. Pharmacy totals exist, but without a population denominator they can't be compared with Europe's "doses per 1,000 people per day". This goes in the report's limitations.

### Data handling decisions
- **Raw data stays out of Git.** It is de-identified but patient-level, and 118 MB. The download script verifies a SHA-256 checksum so results are reproducible from the exact same file.
- **Keep fewer columns than available:** free-text clinical fields (diagnosis, comments, prior prescriptions) are dropped at load time. Not needed for the questions, and keeping less patient detail is safer.
- **Report by country and region only, never by laboratory.**

### Problems and fixes
- **Excel file too big to read the normal way.** `pandas.read_excel` on the 50 MB sheet first took over ten minutes with the default reader, then was killed for running out of memory (4 GB machine) with a faster one. Fix: stream rows with `python-calamine` and write Parquet in chunks of 50,000 rows. Now about 10 seconds, ~10 MB output.
- **The codebook lists a column that doesn't exist** (`specimen_source`). Requesting it made the load fail. The sheet has `spec_type` and `spec_source` instead. The loader now checks every expected column and names any missing ones.
- **Two package installs overlapped** and the second overwrote the first's dependency list. Re-added the packages; lesson: run `uv add` commands one at a time.

## 2026-12-20: Planning the whole build

Decided to agree every milestone up front and then build start to finish (full plan in `CLAUDE.md`).

### Stack
- **Analysis in Python, counting in SQL (DuckDB).** DuckDB runs inside the Python process and queries the Parquet file directly. Considered a hosted PostgreSQL (Neon, as in the accessibility-audit project): rejected, because this data is written once and only read, a server would add an account, secrets and a network dependency, and anyone should be able to rerun the analysis with nothing but `uv sync`. It also keeps patient-level rows off third-party services.
- **Website in React Router 8 framework mode, pre-rendered** (`ssr: false`, `prerender: true`), served as static files from Cloudflare Workers at `amr.yishawu.workers.dev`. The site only displays JSON that Python wrote; it calculates nothing. A notebook-to-HTML report (Quarto) was the simpler alternative; the site was chosen to present the results accessibly and interactively (every chart has a table view).
- Netlify would also work (pre-rendered output is plain files and React Router documents Netlify), but Cloudflare keeps the same account and deploy pattern as the portfolio.

### Statistical rules taken from the paper
- Resistance = resistant ÷ all tested ("intermediate" counts as not resistant); first isolate per patient per year; no percentage under 30 isolates; confidence intervals clustered by laboratory. Following these makes our numbers comparable with the published ones. We add a Wilson interval for contrast, a sensitivity check counting "intermediate" as resistant, and adjusted trend models.

### Repo reshaped
- Python moved into `analysis/`; `site/` holds the website. Tests still pass after the move.
