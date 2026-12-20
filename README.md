# Antibiotic resistance in Nigeria, 2016–2018

**Status: In progress** (data pipeline done; analysis next)

How resistant are common disease-causing bacteria in Nigeria to the antibiotics used to treat them, did that change between 2016 and 2018, and how does Nigeria compare with other African countries and with Europe? This project answers those questions from public laboratory data, with confidence intervals and regression, and states plainly what the data cannot show.

## Questions

1. Resistance levels in Nigeria for key bacterium–antibiotic pairs, with 95% confidence intervals.
2. Change over 2016–2018, using logistic regression that accounts for age, sex and specimen type.
3. Nigeria against other African countries and Europe, matching bacteria, antibiotics, years and specimen type.
4. Gaps: important combinations that were rarely tested, and what that limits.

## Data

| Source | What it holds | Licence |
|---|---|---|
| [MAAP dataset on Zenodo](https://doi.org/10.5281/zenodo.15256005) (Mapping AMR and AMU Partnership) | De-identified laboratory test results from 205 labs in 14 African countries, 2016–2019. Nigeria: 60,928 results from 17,196 cultures, 25 labs, 2016–2018. | CC BY 4.0 |
| [Osena et al., PLOS Medicine 2025](https://doi.org/10.1371/journal.pmed.1004638) | The study that published the MAAP data; its table S8 is used to check this project's numbers. | CC BY 4.0 |
| ECDC Surveillance Atlas (EARS-Net) | European resistance by country and year (blood and cerebrospinal-fluid samples). Added in a later step. | Reuse with credit: "Data provided by ECDC based on data reported by EU/EEA Member States." |

Raw data is **not** stored in this repository. The download script fetches it and checks its SHA-256 checksum, so everyone runs the analysis on exactly the same file. Only aggregate tables (counts and percentages by country) are published.

## How to run

Needs [uv](https://docs.astral.sh/uv/) (it installs the right Python packages automatically).

```bash
cd analysis
uv sync                                # install dependencies into .venv
uv run python scripts/01_get_data.py   # download (118 MB), verify, build data/processed/maap_amr.parquet
uv run pytest                          # tests
uv run ruff check .                    # lint
```

## Folder map

```
analysis/                Python + SQL (DuckDB): all the statistics
  scripts/               numbered steps, run in order (01_get_data.py, ...)
  src/amr_nigeria/       shared code: data.py (download, checksum, Excel -> Parquet)
  tests/                 pytest tests for the shared code
  notebooks/             the analysis narrative (imports from src/)
  results/               small aggregate tables used by the report and site
  data/                  downloaded and processed data (git-ignored)
site/                    React Router 8 website that displays the results (coming)
docs/journal.md          dated decisions, problems and fixes
docs/concepts/           plain-language notes on the methods used
```

## How the parts connect

```
Zenodo (MAAP zip) --download + SHA-256 check--> data/raw/
      --stream Excel rows, keep needed columns--> data/processed/maap_amr.parquet
      --clean + statistics (src/amr_nigeria)--> notebooks/ --> results/ --> report
```

## Debugging

- **`Checksum mismatch`:** the download was cut short or the file on Zenodo changed. Delete `analysis/data/raw/MAAP_AMR_AMC_Data.zip` and run step 1 again; if it still differs, check the Zenodo record for a new version.
- **Process killed while reading the Excel file:** don't load the sheet with `pandas.read_excel` whole; it needs more than 4 GB of memory. Step 1 streams it instead.
- **`maap_amr.parquet not found`:** run step 1 first.

## Credits

MAAP data: Mapping AMR and AMU Partnership consortium, via Zenodo (CC BY 4.0), as published in Osena et al., *PLOS Medicine* (2025). European data: ECDC, based on data reported by EU/EEA Member States.
