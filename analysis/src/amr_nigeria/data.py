"""Downloading the MAAP dataset and turning it into a fast, compact table.

The source is a 50 MB Excel sheet with 558,540 rows and 81 columns. Reading it
whole with pandas needs more memory than a small machine has (it was killed at
4 GB), so `build_parquet` streams it row by row and keeps only the columns the
analysis uses. The result is a ~10 MB Parquet file that loads in about a second.
"""

from __future__ import annotations

import hashlib
import shutil
import tempfile
import urllib.request
import zipfile
from pathlib import Path

import pandas as pd
import pyarrow as pa
import pyarrow.parquet as pq

PROJECT_ROOT = Path(__file__).resolve().parents[2]
RAW_DIR = PROJECT_ROOT / "data" / "raw"
PROCESSED_DIR = PROJECT_ROOT / "data" / "processed"

# Zenodo record 15256005 (CC BY 4.0). The checksum pins the exact file the
# analysis was built on: if Zenodo ever serves a different file, we stop
# instead of silently producing different numbers.
MAAP_URL = "https://zenodo.org/api/records/15256005/files/MAAP_AMR_AMC_Data.zip/content"
MAAP_ZIP = RAW_DIR / "MAAP_AMR_AMC_Data.zip"
MAAP_SHA256 = "1873adbbabb8d48b85d56df851bfb74529034337d92dc0aa47e3d0650b20b5a5"
MAAP_AMR_XLSX = "MAAP Data/MAAP_AMR_data.xlsx"
MAAP_AMR_PARQUET = PROCESSED_DIR / "maap_amr.parquet"

# Columns kept from the 81 in the sheet. Free-text clinical fields (diagnosis,
# comments, prior prescriptions...) are left out on purpose: the analysis does
# not need them, and keeping less patient detail is the safer default.
# Note: the codebook also lists `specimen_source`, but the sheet has no such
# column; `spec_type` and `spec_source` carry the specimen information.
AMR_COLUMNS = [
    "patient_id",
    "age",
    "sex",
    "culture_code",
    # Collection date is used for one thing only: deciding which isolate came
    # first when a patient has several in a year. It is never reported.
    "collectdate",
    "year",
    "organism_name",
    "gram_type",
    "antimicrobial_agent",
    "antibiotic_class",
    "interpreted_result",
    "antimicrobial_susceptibility_method",
    "ast_standard",
    "spec_type",
    "spec_source",
    "patient_department",
    "country",
    "gbd_region",
    "laboratory_codes",
]


def sha256_of(path: Path) -> str:
    """Return the SHA-256 of a file, reading it in chunks to keep memory flat."""
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            digest.update(chunk)
    return digest.hexdigest()


def download_maap(force: bool = False) -> Path:
    """Download the MAAP archive (118 MB) once and verify its checksum."""
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    if MAAP_ZIP.exists() and not force:
        print(f"Already downloaded: {MAAP_ZIP}")
    else:
        print(f"Downloading {MAAP_URL}\n  -> {MAAP_ZIP} (about 118 MB)")
        tmp = MAAP_ZIP.with_suffix(".part")
        urllib.request.urlretrieve(MAAP_URL, tmp)
        tmp.replace(MAAP_ZIP)

    actual = sha256_of(MAAP_ZIP)
    if actual != MAAP_SHA256:
        raise RuntimeError(
            f"Checksum mismatch for {MAAP_ZIP}.\n"
            f"  expected {MAAP_SHA256}\n  got      {actual}\n"
            "The file on Zenodo may have changed, or the download is incomplete. "
            "Delete the file and run again; if it still differs, check the Zenodo record."
        )
    print("Checksum OK")
    return MAAP_ZIP


def _cell_to_text(value: object) -> str | None:
    """Store every cell as text (or missing), so no column is silently mistyped.

    Excel gives years as floats (2016.0) and ages as ints or floats; we convert
    types deliberately later, in the cleaning step, where it can be tested.
    """
    if value is None or value == "":
        return None
    if isinstance(value, float) and value.is_integer():
        return str(int(value))
    return str(value)


def build_parquet(chunk_rows: int = 50_000) -> Path:
    """Stream the resistance sheet out of the Excel file into Parquet."""
    from python_calamine import CalamineWorkbook  # fast Rust-based Excel reader

    PROCESSED_DIR.mkdir(parents=True, exist_ok=True)
    extracted = RAW_DIR / MAAP_AMR_XLSX
    if not extracted.exists():
        with zipfile.ZipFile(MAAP_ZIP) as zf:
            zf.extract(MAAP_AMR_XLSX, RAW_DIR)

    rows = CalamineWorkbook.from_path(extracted).get_sheet_by_name("AMR_data").iter_rows()
    header = [str(h) for h in next(rows)]
    missing = [c for c in AMR_COLUMNS if c not in header]
    if missing:
        raise RuntimeError(f"Expected columns not found in the sheet: {missing}")
    positions = [header.index(c) for c in AMR_COLUMNS]
    schema = pa.schema([(c, pa.string()) for c in AMR_COLUMNS])

    total = 0
    buffer: list[list[str | None]] = []
    # Write to the system's temp folder first and move the finished file into
    # place. If writing fails halfway (it did once, on a folder shared between a
    # host and a container), the previous good file is still there.
    tmp = Path(tempfile.mkdtemp()) / "maap_amr.parquet"
    with pq.ParquetWriter(tmp, schema) as writer:

        def flush() -> None:
            columns = list(zip(*buffer))
            writer.write_table(
                pa.table(
                    {name: pa.array(col, pa.string()) for name, col in zip(AMR_COLUMNS, columns)},
                    schema=schema,
                )
            )
            buffer.clear()

        for row in rows:
            buffer.append([_cell_to_text(row[i]) for i in positions])
            total += 1
            if len(buffer) >= chunk_rows:
                flush()
        if buffer:
            flush()

    shutil.move(tmp, MAAP_AMR_PARQUET)
    tmp.parent.rmdir()
    print(f"Wrote {total:,} rows to {MAAP_AMR_PARQUET}")
    return MAAP_AMR_PARQUET


def load_maap() -> pd.DataFrame:
    """Load the compact table built by `build_parquet` (all columns as text)."""
    if not MAAP_AMR_PARQUET.exists():
        raise FileNotFoundError(
            f"{MAAP_AMR_PARQUET} not found. Run `uv run python scripts/01_get_data.py` first."
        )
    return pd.read_parquet(MAAP_AMR_PARQUET)
