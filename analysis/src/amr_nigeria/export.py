"""Write the JSON files the website shows.

The site calculates nothing: if a number appears on a page, it is in one of
these files, and it came from results/. Percentages are 0-100, rounded to two
decimals. A missing value is always null, never NaN (NaN is not valid JSON).

The matching TypeScript types are in site/app/data/types.ts.
"""

from __future__ import annotations

import datetime as dt
import json
import math
from pathlib import Path

import pandas as pd

from amr_nigeria.analyse import POOLED, RESULTS
from amr_nigeria.data import PROJECT_ROOT
from amr_nigeria.definitions import FOCUS_PAIRS, MIN_ISOLATES, MRSA_BROAD_PAIR, YEARS
from amr_nigeria.ecdc import ECDC_META

SITE_DATA = PROJECT_ROOT.parent / "site" / "app" / "data"


def _read(name: str) -> pd.DataFrame:
    return pd.read_csv(RESULTS / f"{name}.csv")


def _number(value: float, digits: int = 2) -> float | None:
    return None if value is None or math.isnan(value) else round(float(value), digits)


def _pct(value: float) -> float | None:
    return _number(100 * value)


def estimate(row: pd.Series) -> dict:
    """One percentage with everything needed to show it honestly."""
    return {
        "tested": int(row["tested"]),
        "resistant": int(row["resistant"]),
        "labs": int(row["labs"]),
        "pct": _pct(row["pct"]),
        "low": _pct(row["ci_low"]),
        "high": _pct(row["ci_high"]),
        "method": None if pd.isna(row["ci_method"]) else row["ci_method"],
        "wilsonLow": _pct(row["wilson_low"]),
        "wilsonHigh": _pct(row["wilson_high"]),
        "nsPct": _pct(row["ns_pct"]),
        "nsLow": _pct(row["ns_ci_low"]),
        "nsHigh": _pct(row["ns_ci_high"]),
    }


def _pair_info(pair) -> dict:
    return {
        "id": pair.id,
        "organism": pair.organism,
        "shortOrganism": pair.short_organism,
        "group": pair.group,
        "agents": list(pair.agents),
    }


def build_resistance() -> dict:
    q1, agents = _read("q1_resistance"), _read("q1_mrsa_by_test")

    def periods(pair_id: str) -> list[dict]:
        rows = q1[q1["pair_id"] == pair_id]
        return [{"period": r["period"], **estimate(r)} for _, r in rows.iterrows()]

    return {
        "pairs": [{"pairId": p.id, "periods": periods(p.id)} for p in FOCUS_PAIRS],
        "mrsaBroad": periods(MRSA_BROAD_PAIR.id),
        "mrsaByTest": [{"agent": r["agent"], **estimate(r)} for _, r in agents.iterrows()],
    }


def build_trends() -> dict:
    q2 = _read("q2_trends")

    def ratios(pair_id: str, outcome: str, model: str) -> list[dict]:
        rows = q2[(q2["pair_id"] == pair_id) & (q2["outcome"] == outcome) & (q2["model"] == model)]
        return [
            {
                "year": int(r["year"]),
                "oddsRatio": _number(r["odds_ratio"]),
                "low": _number(r["ci_low"]),
                "high": _number(r["ci_high"]),
                "isolates": int(r["isolates"]),
                "labs": int(r["labs"]),
                "labsBothYears": int(r["labs_both_years"]),
                "fewLabs": bool(r["few_labs"]),
                "excludesOne": bool(r["ci_low"] > 1 or r["ci_high"] < 1),
            }
            for _, r in rows.iterrows()
        ]

    return {
        "baseline": min(YEARS),
        "pairs": [
            {
                "pairId": p.id,
                "unadjusted": ratios(p.id, "resistant", "unadjusted"),
                "adjusted": ratios(p.id, "resistant", "adjusted"),
                "adjustedNonsusceptible": ratios(p.id, "nonsusceptible", "adjusted"),
            }
            for p in FOCUS_PAIRS
        ],
    }


def build_comparison() -> dict:
    q3a, q3e, ecdc = _read("q3_africa"), _read("q3_europe"), _read("ecdc_ears_net")

    def areas(pair_id: str) -> list[dict]:
        rows = q3a[q3a["pair_id"] == pair_id]
        return [
            {
                "area": r["area"],
                "kind": r["kind"],
                "years": [int(y) for y in str(r["years"]).split() if y.isdigit()],
                **estimate(r),
            }
            for _, r in rows.iterrows()
        ]

    def europe(pair_id: str) -> list[dict]:
        rows = q3e[q3e["pair_id"] == pair_id]
        return [
            {
                "period": r["period"],
                "nigeria": estimate(r),
                "eu": {
                    "tested": int(r["eu_tested"]),
                    "resistant": int(r["eu_resistant"]),
                    "pct": _pct(r["eu_pct"]),
                    "countries": int(r["eu_countries"]),
                    "min": _pct(r["eu_min"]),
                    "minCountry": None if pd.isna(r["eu_min_country"]) else r["eu_min_country"],
                    "median": _pct(r["eu_median"]),
                    "max": _pct(r["eu_max"]),
                    "maxCountry": r["eu_max_country"],
                },
            }
            for _, r in rows.iterrows()
        ]

    def countries(pair_id: str) -> list[dict]:
        """Each European country, 2016-2018 pooled, under the same 30-isolate rule."""
        rows = ecdc[ecdc["pair_id"] == pair_id].groupby("country")[["tested", "resistant"]].sum()
        rows = rows[rows["tested"] >= MIN_ISOLATES]
        return [
            {
                "country": name,
                "tested": int(r["tested"]),
                "resistant": int(r["resistant"]),
                "pct": _pct(r["resistant"] / r["tested"]),
            }
            for name, r in rows.iterrows()
        ]

    return {
        "pairs": [
            {
                "pairId": p.id,
                "africa": areas(p.id),
                "europe": europe(p.id),
                "euCountries": countries(p.id),
            }
            for p in FOCUS_PAIRS
        ]
    }


def build_gaps() -> dict:
    q4, share = _read("q4_gaps"), _read("q4_test_share")
    share = share[share["pair_id"] != MRSA_BROAD_PAIR.id]
    return {
        "minIsolates": MIN_ISOLATES,
        "pairs": [
            {
                "pathogen": pathogen,
                "antibiotic": antibiotic,
                "years": [
                    {
                        "year": int(r["year"]),
                        "tested": int(r["tested"]),
                        "belowMinimum": bool(r["below_minimum"]),
                    }
                    for _, r in rows.iterrows()
                ],
                "yearsBelow": int(rows["below_minimum"].sum()),
            }
            for (pathogen, antibiotic), rows in q4.groupby(["pathogen", "antibiotic"], sort=False)
        ],
        "testShare": [
            {
                "pairId": r["pair_id"],
                "isolates": int(r["isolates"]),
                "tested": int(r["tested"]),
                "share": _pct(r["share"]),
            }
            for _, r in share.iterrows()
        ],
    }


def build_summary(resistance: dict, trends: dict, comparison: dict, gaps: dict) -> dict:
    """Counts quoted in sentences, so that no sentence hides a hand-typed number."""
    check = _read("s8_check")
    exact = (check["tested_diff"] == 0) & (check["resistant_diff"] == 0)
    nigeria = check["country"] == "Nigeria"
    adjusted = [r for p in trends["pairs"] for r in p["adjusted"]]
    pooled = [
        (p["pairId"], e) for p in comparison["pairs"] for e in p["europe"] if e["period"] == POOLED
    ]

    def overlaps_rest_of_africa(areas: list[dict]) -> bool:
        by_name = {a["area"]: a for a in areas}
        nigeria, rest = by_name["Nigeria"], by_name["All other MAAP countries"]
        return nigeria["low"] <= rest["high"] and rest["low"] <= nigeria["high"]

    return {
        "countCheck": {
            "cells": len(check),
            "exact": int(exact.sum()),
            "nigeriaCells": int(nigeria.sum()),
            "nigeriaExact": int(exact[nigeria].sum()),
            "largestDifference": int(
                check[["tested_diff", "resistant_diff"]].abs().to_numpy().max()
            ),
        },
        "trend": {
            "comparisons": len(adjusted),
            "excludingOne": sum(r["excludesOne"] for r in adjusted),
        },
        "europe": {
            "pairs": len(pooled),
            # "clearly above" = the whole Nigerian interval is above the EU/EEA figure
            "clearlyAbove": [i for i, e in pooled if e["nigeria"]["low"] > e["eu"]["pct"]],
            "aboveEveryCountry": [i for i, e in pooled if e["nigeria"]["pct"] > e["eu"]["max"]],
        },
        "africa": {
            # Nigeria's interval and that of all other MAAP countries together overlap
            "overlapping": [
                p["pairId"] for p in comparison["pairs"] if overlaps_rest_of_africa(p["africa"])
            ],
        },
        "gaps": {
            "pairs": len(gaps["pairs"]),
            "belowEveryYear": sum(p["yearsBelow"] == len(YEARS) for p in gaps["pairs"]),
            "neverTested": sum(all(y["tested"] == 0 for y in p["years"]) for p in gaps["pairs"]),
            "enoughEveryYear": sum(p["yearsBelow"] == 0 for p in gaps["pairs"]),
        },
    }


def build_meta() -> dict:
    return {
        "years": list(YEARS),
        "pooledPeriod": POOLED,
        "minIsolates": MIN_ISOLATES,
        "pairs": [_pair_info(p) for p in FOCUS_PAIRS],
        "mrsaBroadAgents": list(MRSA_BROAD_PAIR.agents),
        "maap": {
            "doi": "10.5281/zenodo.15256005",
            "paperDoi": "10.1371/journal.pmed.1004638",
            "licence": "CC BY 4.0",
            **json.loads((RESULTS / "maap_size.json").read_text()),
        },
        "ecdc": json.loads(ECDC_META.read_text()),
    }


def export_all(out: Path = SITE_DATA) -> list[Path]:
    resistance, trends = build_resistance(), build_trends()
    comparison, gaps = build_comparison(), build_gaps()
    files = {
        "summary": build_summary(resistance, trends, comparison, gaps),
        "resistance": resistance,
        "trends": trends,
        "comparison": comparison,
        "gaps": gaps,
        "meta": build_meta(),
    }
    out.mkdir(parents=True, exist_ok=True)
    changed = []
    for name, content in files.items():
        path = out / f"{name}.json"
        # allow_nan=False: crash here rather than publish a broken number.
        text = json.dumps(content, indent=2, ensure_ascii=False, allow_nan=False) + "\n"
        if name == "meta":
            # Only move the "generated" date when a number changed, so that
            # rerunning everything on the same data leaves Git with no changes.
            old = json.loads(path.read_text()) if path.exists() else {}
            date = old.pop("generated", None)
            if changed or old != content or date is None:
                date = dt.date.today().isoformat()
            text = json.dumps({**content, "generated": date}, indent=2, allow_nan=False) + "\n"
        if not path.exists() or path.read_text() != text:
            path.write_text(text)
            changed.append(path)
    return changed
