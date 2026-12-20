"""Step 1: download the MAAP dataset, verify it, and build the compact table.

Run from the project folder:
    uv run python scripts/01_get_data.py
"""

from amr_nigeria.data import build_parquet, download_maap, load_maap

download_maap()
build_parquet()

df = load_maap()
nigeria = df[df["country"] == "Nigeria"]
print(
    f"Nigeria: {len(nigeria):,} test results, "
    f"{nigeria['culture_code'].nunique():,} cultures, "
    f"{nigeria['laboratory_codes'].nunique()} laboratories, "
    f"years {sorted(nigeria['year'].dropna().unique())}"
)
