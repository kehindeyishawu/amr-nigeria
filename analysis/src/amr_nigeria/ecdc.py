"""European figures: ECDC Surveillance Atlas (EARS-Net), counts per country and year.

The Atlas website is a page in front of a small public JSON service. We ask that
service for the same numbers the page shows: isolates tested and isolates
resistant. No account is needed.

"Data provided by ECDC based on data reported by EU/EEA Member States."
"""

from __future__ import annotations

import datetime as dt
import json
import urllib.parse
import urllib.request

import pandas as pd

from amr_nigeria.data import PROJECT_ROOT
from amr_nigeria.definitions import FOCUS_PAIRS, YEARS

ATLAS = "https://atlas.ecdc.europa.eu/public/AtlasService/rest/"
DATASET_AMR_YEARLY = 354  # "CURRENT.AMR.YEARLY" in the Atlas
TOPIC_AMR = 4  # "Antimicrobial resistance"
GEO_LEVEL_COUNTRY = 2

# Committed on purpose (aggregate data, reusable with credit): ECDC revises past
# years now and then, so a snapshot is the only way to keep our numbers stable.
ECDC_CSV = PROJECT_ROOT / "results" / "ecdc_ears_net.csv"
ECDC_META = PROJECT_ROOT / "results" / "ecdc_ears_net_source.json"

# ECDC uses EL for Greece and UK for the United Kingdom, which was still a member
# state, and reported, in 2016-2018.
COUNTRY_NAMES = {
    "AT": "Austria", "BE": "Belgium", "BG": "Bulgaria", "CY": "Cyprus", "CZ": "Czechia",
    "DE": "Germany", "DK": "Denmark", "EE": "Estonia", "EL": "Greece", "ES": "Spain",
    "FI": "Finland", "FR": "France", "HR": "Croatia", "HU": "Hungary", "IE": "Ireland",
    "IS": "Iceland", "IT": "Italy", "LI": "Liechtenstein", "LT": "Lithuania",
    "LU": "Luxembourg", "LV": "Latvia", "MT": "Malta", "NL": "Netherlands", "NO": "Norway",
    "PL": "Poland", "PT": "Portugal", "RO": "Romania", "SE": "Sweden", "SI": "Slovenia",
    "SK": "Slovakia", "UK": "United Kingdom",
}  # fmt: skip


def _open(request: str | urllib.request.Request) -> dict:
    with urllib.request.urlopen(request, timeout=90) as response:
        return json.load(response)


def _measure_ids(population: str) -> dict[int, str]:
    """Find the ids of "tested" and "resistant" for one pair.

    Looked up by name every time, because ECDC assigns new ids when it
    republishes the dataset.
    """
    query = urllib.parse.urlencode(
        {
            "datasetId": DATASET_AMR_YEARLY,
            "healthtopicId": TOPIC_AMR,
            "measurePopulation": population,
        },
        quote_via=urllib.parse.quote,
    )
    measures = _open(f"{ATLAS}GetIndicatorMeasuresForHealthTopicDatasetAndPopulation?{query}")
    wanted = {"Total tested isolates": "tested", "R - resistant isolates": "resistant"}
    ids = {
        m["Id"]: wanted[m["Label"].strip()]
        for m in measures["Measures"]
        if m["Label"].strip() in wanted
    }
    if sorted(ids.values()) != ["resistant", "tested"]:
        labels = [m["Label"] for m in measures["Measures"]]
        raise RuntimeError(f"Atlas measures changed for {population!r}; it now offers {labels}")
    return ids


def _results(ids: dict[int, str]) -> list[dict]:
    body = {
        "measureIds": ",".join(map(str, ids)),
        "timeCodes": "",
        "startTimeCode": str(min(YEARS)),
        # Despite the name ("Excl"), the service includes the end year, so this is
        # the last year we want; download_ecdc() also checks the years it gets.
        "endTimeCodeExcl": str(max(YEARS)),
        "geoLevel": GEO_LEVEL_COUNTRY,
    }
    request = urllib.request.Request(
        f"{ATLAS}post/GetMeasureResultsForTimePeriodAndGeoLevel",
        data=json.dumps(body).encode(),
        headers={"Content-Type": "application/json; charset=utf-8"},
    )
    return _open(request)["GetMeasureResultsForTimePeriodAndGeoLevelResult"]["MeasureResults"]


def download_ecdc() -> pd.DataFrame:
    """Download all focus pairs and save the tidy table."""
    frames = []
    for pair in FOCUS_PAIRS:
        ids = _measure_ids(pair.ecdc_population)
        long = pd.DataFrame(
            [
                (r["GeoCountry"], int(r["TimeCode"]), ids[r["MeasureId"]], r["YValue"])
                for r in _results(ids)
            ],
            columns=["country_code", "year", "measure", "value"],
        )
        wide = (
            long.pivot(index=["country_code", "year"], columns="measure", values="value")
            .dropna()
            .astype(int)
            .reset_index()
        )
        wide.insert(0, "pair_id", pair.id)
        frames.append(wide)

    df = pd.concat(frames, ignore_index=True)
    if set(df["year"]) != set(YEARS):
        raise RuntimeError(f"Expected years {YEARS} from ECDC, got {sorted(set(df['year']))}")
    unknown = set(df["country_code"]) - set(COUNTRY_NAMES)
    if unknown:
        raise RuntimeError(f"Unknown country codes from ECDC: {unknown}")
    df.insert(2, "country", df["country_code"].map(COUNTRY_NAMES))
    df = df[["pair_id", "country_code", "country", "year", "tested", "resistant"]]
    df = df.sort_values(["pair_id", "country_code", "year"])
    df.to_csv(ECDC_CSV, index=False)
    ECDC_META.write_text(
        json.dumps(
            {
                "source": "ECDC Surveillance Atlas, Antimicrobial resistance (EARS-Net)",
                "url": "https://atlas.ecdc.europa.eu/public/index.aspx",
                "credit": "Data provided by ECDC based on data reported by EU/EEA Member States.",
                "retrieved": dt.date.today().isoformat(),
            },
            indent=2,
        )
        + "\n"
    )
    return df


def load_ecdc(refresh: bool = False) -> pd.DataFrame:
    """Use the committed snapshot, unless it is missing or a refresh is asked for."""
    return download_ecdc() if refresh or not ECDC_CSV.exists() else pd.read_csv(ECDC_CSV)
