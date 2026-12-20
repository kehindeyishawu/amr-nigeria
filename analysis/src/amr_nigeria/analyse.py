"""The four questions, one function each. Every function returns a small
aggregate table (no patients, no laboratory names) that is saved to results/.
"""

from __future__ import annotations

import duckdb
import pandas as pd

from amr_nigeria import tidy
from amr_nigeria.data import PROJECT_ROOT
from amr_nigeria.definitions import (
    FEW_LABS,
    FOCUS_PAIRS,
    MIN_ISOLATES,
    MRSA_BROAD_PAIR,
    PRIORITY_PAIRS,
    YEARS,
)
from amr_nigeria.stats import as_frame, cluster_interval, summarise, trend_models, wilson_interval

RESULTS = PROJECT_ROOT / "results"
REFERENCE = PROJECT_ROOT / "reference"
COUNTRY = "Nigeria"
POOLED = "2016-2018"
REPORTED_PAIRS = (*FOCUS_PAIRS, MRSA_BROAD_PAIR)


# --- Check against the published table -------------------------------------


def s8_count_check(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Our counts beside every cell of the paper's table S8, all 14 countries."""
    published = pd.read_csv(REFERENCE / "s8_counts.csv")
    ours = tidy.priority_counts(con).drop(columns="labs")
    merged = published.merge(
        ours, how="outer", on=["country", "pathogen", "antibiotic", "year"],
        suffixes=("_published", "_ours"),
    )  # fmt: skip
    merged = merged[merged["year"].between(2016, 2019)]  # S8 stops at 2019
    counts = [c for c in merged if c.endswith(("_published", "_ours"))]
    merged[counts] = merged[counts].fillna(0).astype(int)
    merged["tested_diff"] = merged["tested_ours"] - merged["tested_published"]
    merged["resistant_diff"] = merged["resistant_ours"] - merged["resistant_published"]
    return merged


def s8_interval_check(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Our clustered intervals beside the published ones, for Nigeria."""
    published = pd.read_csv(REFERENCE / "s8_nigeria_intervals.csv")
    rows = []
    for pair in PRIORITY_PAIRS:
        isolates = tidy.priority_isolates(con, pair).query("country == @COUNTRY")
        for year, d in isolates.groupby("year"):
            low, high = cluster_interval(d["resistant"], d["lab"])
            rows.append((pair.pathogen, pair.antibiotic, year, 100 * low, 100 * high))
    ours = pd.DataFrame(rows, columns=["pathogen", "antibiotic", "year", "our_low", "our_high"])
    return published.merge(ours, on=["pathogen", "antibiotic", "year"]).round(1)


# --- Question 1: how resistant? --------------------------------------------


def resistance(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Nigeria, all specimen types, per year and pooled."""
    isolates = tidy.first_isolates(con).query("country == @COUNTRY")
    rows = []
    for pair in REPORTED_PAIRS:
        d = isolates[isolates["pair_id"] == pair.id]
        periods = [(str(y), d[d["year"] == y]) for y in YEARS] + [(POOLED, d)]
        for period, part in periods:
            rows.append({"pair_id": pair.id, "period": period, **summarise(part)})
    return pd.DataFrame(rows)


def mrsa_agents(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """MRSA percentage by the drug used in the test, all years together."""
    d = tidy.mrsa_by_agent(con, COUNTRY)
    return pd.DataFrame(
        [{"agent": agent, **summarise(part)} for agent, part in d.groupby("agent")]
    ).sort_values("tested", ascending=False)


# --- Question 2: did it change? --------------------------------------------


def trends(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    isolates = tidy.first_isolates(con).query("country == @COUNTRY")
    frames = []
    for pair in REPORTED_PAIRS:
        for outcome in ("resistant", "nonsusceptible"):  # the second is the "I" check
            d = isolates[isolates["pair_id"] == pair.id]
            table = as_frame(trend_models(d, outcome=outcome))
            table.insert(0, "outcome", outcome)
            table.insert(0, "pair_id", pair.id)
            frames.append(table)
    out = pd.concat(frames, ignore_index=True)
    out["few_labs"] = out["labs"] < FEW_LABS
    return out


# --- Question 3: compared with whom? ---------------------------------------


def africa(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Nigeria, each other MAAP country, and two regional groups. All specimens, pooled.

    Nigeria is left out of the regional groups; otherwise it would partly be
    compared with itself.
    """
    isolates = tidy.first_isolates(con)
    others = isolates[isolates["country"] != COUNTRY]
    rows = []
    for pair in FOCUS_PAIRS:
        d, o = isolates[isolates["pair_id"] == pair.id], others[others["pair_id"] == pair.id]
        areas = [("country", name, part) for name, part in d.groupby("country")]
        areas.append(("region", "Other Western Africa", o[o["region"] == "Western"]))
        areas.append(("region", "All other MAAP countries", o))
        for kind, name, part in areas:
            rows.append(
                {
                    "pair_id": pair.id,
                    "kind": kind,
                    "area": name,
                    "countries": part["country"].nunique(),
                    "years": " ".join(map(str, sorted(part["year"].unique()))),
                    **summarise(part),
                }
            )
    return pd.DataFrame(rows)


def europe(con: duckdb.DuckDBPyConnection, ecdc: pd.DataFrame) -> pd.DataFrame:
    """Nigerian blood/CSF isolates beside the EU/EEA, which only counts blood/CSF."""
    isolates = tidy.first_isolates(con, specimen="blood/CSF").query("country == @COUNTRY")
    rows = []
    for pair in FOCUS_PAIRS:
        for period in (*map(str, YEARS), POOLED):
            d = isolates[isolates["pair_id"] == pair.id]
            e = ecdc[ecdc["pair_id"] == pair.id]
            if period != POOLED:
                d, e = d[d["year"] == int(period)], e[e["year"] == int(period)]
            by_country = e.groupby("country")[["tested", "resistant"]].sum()
            # The same 30-isolate rule for European countries, so the "range
            # across countries" isn't set by a handful of isolates.
            by_country = by_country[by_country["tested"] >= MIN_ISOLATES]
            pct = by_country["resistant"] / by_country["tested"]
            tested, resistant = int(e["tested"].sum()), int(e["resistant"].sum())
            low, high = wilson_interval(resistant, tested)
            rows.append(
                {
                    "pair_id": pair.id,
                    "period": period,
                    **summarise(d),
                    "eu_tested": tested,
                    "eu_resistant": resistant,
                    "eu_pct": resistant / tested,
                    "eu_wilson_low": low,
                    "eu_wilson_high": high,
                    "eu_countries": len(pct),
                    "eu_min": pct.min(),
                    # No name when several countries share the lowest value (0%).
                    "eu_min_country": pct.idxmin() if (pct == pct.min()).sum() == 1 else None,
                    "eu_median": pct.median(),
                    "eu_max": pct.max(),
                    "eu_max_country": pct.idxmax(),
                }
            )
    return pd.DataFrame(rows)


# --- Question 4: what was hardly tested? -----------------------------------


def gaps(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Isolates tested in Nigeria for every WHO priority pair and year, zeros included."""
    counts = tidy.priority_counts(con).query("country == @COUNTRY")
    grid = pd.DataFrame(
        [(p.pathogen, p.antibiotic, y) for p in PRIORITY_PAIRS for y in YEARS],
        columns=["pathogen", "antibiotic", "year"],
    )
    out = grid.merge(counts.drop(columns="country"), how="left")
    columns = ["tested", "resistant", "labs"]
    out[columns] = out[columns].fillna(0).astype(int)
    out["below_minimum"] = out["tested"] < MIN_ISOLATES
    return out


def test_share(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Of all isolates of a focus bacterium, how many were tested against each group?"""
    totals = tidy.organism_totals(con, COUNTRY).groupby("organism")["isolates"].sum()
    tested = tidy.first_isolates(con).query("country == @COUNTRY").groupby("pair_id").size()
    return pd.DataFrame(
        [
            {
                "pair_id": p.id,
                "isolates": int(totals[p.organism]),
                "tested": int(tested[p.id]),
                "share": tested[p.id] / totals[p.organism],
            }
            for p in REPORTED_PAIRS
        ]
    )


def dataset_size(con: duckdb.DuckDBPyConnection) -> dict:
    """How much Nigerian data there is, quoted on the site and in the report."""
    results, cultures, labs = con.execute(
        "SELECT count(*), count(DISTINCT culture), count(DISTINCT lab) "
        "FROM tests WHERE country = ?", [COUNTRY],
    ).fetchone()  # fmt: skip
    countries = con.execute("SELECT count(DISTINCT country) FROM tests").fetchone()[0]
    return {"testResults": results, "cultures": cultures, "labs": labs, "countries": countries}


def save(table: pd.DataFrame, name: str) -> pd.DataFrame:
    RESULTS.mkdir(exist_ok=True)
    table.to_csv(RESULTS / f"{name}.csv", index=False, float_format="%.6g")
    return table
