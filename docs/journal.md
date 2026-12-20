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

## 2026-12-20: Building it (M1 to M9)

### Counting: matching the published table
- Tried six counting rules against table S8. One matched every Nigerian number: one row per patient, **laboratory**, species and year, resistant if **any** isolate that year was. Across all 14 countries, 468 of 481 cells match; the other 13 are off by at most 5 isolates and I didn't find the cause.
- Two surprises. Patient codes repeat between laboratories, so without the laboratory in the key, strangers get merged. And the paper says "first isolate" but its numbers come from "any isolate resistant".
- **Decision:** use the true first isolate, by collection date, as planned. The number tested is identical. Collection date was added to the loaded columns for this and is never reported.

### Definitions checked against the EARS-Net protocol of 2018
- **Ertapenem dropped** from the carbapenem group: the protocol lists only imipenem and meropenem. (Nigeria had 4 such results for *E. coli*.)
- **MRSA kept as oxacillin or cefoxitin**, although the 2018 protocol and the paper also accept cloxacillin. The choice matters: cefoxitin tests gave 41% and cloxacillin tests 75%. The wider version (61%) is shown beside the main one.

### Intervals
- The clustered interval reproduces the paper's within 1.2 percentage points.
- **Changed from the plan:** we show the wider of the clustered and Wilson intervals. With few laboratories the clustered one sometimes came out *narrower*, because they happened to agree. It also can't be computed for one laboratory, or at exactly 0%. The trend models follow the same rule for standard errors. Under it, the one unusual trend result went from 1.24–2.27 to 1.03–2.73.

### What the sensitivity check caught
- *E. coli* and fluoroquinolones: 35% resistant, or 60% counting "intermediate". Nigeria looks better than other African countries only under the first. Without the check this would have been written up as good news.

### Smaller data problems
- Age 101 appears 595 times in the Nigerian results. It looks like a code for "unknown", so ages above 100 are treated as missing.
- One result held the number 18 instead of S, I or R. Dropped.
- ECDC's service has a setting named "end time, exclusive" that actually includes the end year. The download now checks which years it received.
- ECDC assigns new ids when it republishes, so measures are looked up by name.

### Website
- **Charts stretch without measuring the screen.** Each row is its own small SVG with positions in percent, and labels are ordinary HTML. They work in the pre-rendered page, before any JavaScript.
- **"Show as table" is a `<details>` element,** so it works without JavaScript too.
- **The bacterium buttons lagged.** Changing `?pair=` made the router fetch the page's data again. The data never changes, so `shouldRevalidate` now returns false, and the choice is also kept in local state.
- **Browser tests found** two regions with the same name, skipped heading levels, and sideways scrolling on a 320px phone. The last came from hidden screen-reader text escaping a scrolling box; making the box `position: relative` fixed it.
- The first notebook draft drew one dot per laboratory. Even unnamed, that breaks the "never report by laboratory" rule, so it became a one-line summary of the spread.
- Lighthouse on the local build: 100 for accessibility, best practices and SEO on all six pages; performance 93 to 100.

### Problems and fixes
- **A failed write emptied a good file.** Writing the Parquet file to a folder shared between host and container failed once, after the old file had been cleared. It is now written to a temporary folder and moved into place only when complete.
- **Local preview showed 404 everywhere** after a rebuild, because the server lost track of the replaced folder. Restarting it fixes that.

### What I'd do differently
- Check the sources' protocols before fixing definitions in the plan. Two of them had to be revisited once the 2018 protocol was read.
- Decide the "narrower than Wilson" rule at the start. It came from noticing odd results, which is a weaker position than having set it in advance.

### Publishing
- Repository made public; both CI jobs passed on the first run.
- `site/.node-version` pins Node 24, the version CI uses, because React Router 8 needs at least 22.22 and a hosting service's default may be older.
- Site live at amr.yishawu.workers.dev through Cloudflare Workers Builds (root directory `site`). All 27 browser and accessibility tests also pass against the live address.
- **Pushes weren't deploying.** The first deploy worked, but later pushes to `main` started no build. Cloudflare's GitHub app had not been given access to this repository; granting it in GitHub's settings fixed that. Check with a real push, not only the first deploy.
