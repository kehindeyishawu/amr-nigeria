"""From raw test rows to counted isolates, in SQL (DuckDB).

DuckDB is a database engine that runs inside this Python process and reads the
Parquet file directly: no server, no account, nothing to set up.

The steps, each a short SQL statement below:

1. `tests`     clean one row per test result (types, age groups, specimen groups)
2. `results`   one row per culture and antibiotic GROUP (R if any agent was R)
3. `isolates`  one row per patient, laboratory, bacterium, group and year: the
               FIRST isolate only, so a patient tested ten times counts once
"""

from __future__ import annotations

import duckdb
import pandas as pd

from amr_nigeria.data import MAAP_AMR_PARQUET
from amr_nigeria.definitions import (
    FOCUS_PAIRS,
    MRSA_BROAD,
    MRSA_BROAD_PAIR,
    PRIORITY_PAIRS,
    YEARS,
    PriorityPair,
)

TESTS_SQL = """
CREATE OR REPLACE TABLE tests AS
SELECT DISTINCT                       -- drops exact repeats of the same test row
    country,
    gbd_region AS region,
    laboratory_codes AS lab,
    -- The same short patient code turns up in several laboratories, so a patient
    -- is only identified by laboratory + code together.
    laboratory_codes || '/' || patient_id AS patient,
    culture_code AS culture,
    -- Some dates carry a time part; the first 10 characters are the date.
    TRY_CAST(left(collectdate, 10) AS DATE) AS collected,
    TRY_CAST(year AS INTEGER) AS year,
    organism_name AS organism,
    antimicrobial_agent AS agent,
    antibiotic_class AS class,
    interpreted_result AS result,
    CASE
        -- Ages above 100 are treated as missing: one value (101) appears hundreds
        -- of times in Nigeria, which looks like a code for "unknown", not an age.
        WHEN TRY_CAST(age AS DOUBLE) IS NULL OR TRY_CAST(age AS DOUBLE) > 100 THEN 'missing'
        WHEN TRY_CAST(age AS DOUBLE) < 5 THEN '<5'
        WHEN TRY_CAST(age AS DOUBLE) < 18 THEN '5-17'
        WHEN TRY_CAST(age AS DOUBLE) < 65 THEN '18-64'
        ELSE '65+'
    END AS age_group,
    CASE WHEN sex IN ('F', 'M') THEN sex ELSE 'missing' END AS sex,
    CASE
        WHEN coalesce(spec_type, spec_source) IN ('Blood', 'CSF') THEN 'blood/CSF'
        WHEN coalesce(spec_type, spec_source) = 'Urine' THEN 'urine'
        ELSE 'other'                  -- wounds, swabs, stool... and unrecorded
    END AS specimen
FROM read_parquet($path)
WHERE interpreted_result IN ('R', 'I', 'S')   -- one row holds a stray number instead
"""

RESULTS_SQL = """
CREATE OR REPLACE TABLE results AS
SELECT
    p.pair_id, t.country, t.region, t.lab, t.patient, t.culture, t.year,
    min(t.collected) AS collected,
    any_value(t.age_group) AS age_group,
    any_value(t.sex) AS sex,
    any_value(t.specimen) AS specimen,
    -- Resistant to the group = resistant to ANY tested member of it.
    max(CASE WHEN t.result = 'R' THEN 1 ELSE 0 END) AS resistant,
    -- For the sensitivity check: "intermediate" also counted against the drug.
    max(CASE WHEN t.result IN ('R', 'I') THEN 1 ELSE 0 END) AS nonsusceptible
FROM tests t
JOIN pair_agents p ON p.organism = t.organism AND p.agent = t.agent
GROUP BY ALL
"""

# QUALIFY keeps the first row of each window: a patient's earliest isolate of that
# bacterium, in that laboratory and year, that was tested against the group.
# The culture code breaks ties, so every run picks the same row.
FIRST_ISOLATE_SQL = """
SELECT * EXCLUDE (patient, culture, collected)
FROM results
WHERE year IN (SELECT unnest($years)) AND ($specimen IS NULL OR specimen = $specimen)
QUALIFY row_number() OVER (
    PARTITION BY pair_id, country, lab, patient, year
    ORDER BY collected NULLS LAST, culture
) = 1
ORDER BY pair_id, country, lab, year, age_group, sex, specimen, resistant, nonsusceptible
"""

# The paper's own rule, found by testing candidates against table S8: one row per
# patient, laboratory, species and year, resistant if ANY isolate that year was R
# (ours takes the first isolate). Both give identical numbers TESTED.
S8_SQL = """
SELECT country, year, lab, patient, organism,
       max(CASE WHEN result = 'R' THEN 1 ELSE 0 END) AS resistant
FROM tests
WHERE (SELECT bool_or(organism LIKE pattern) FROM unnest($organisms) AS u(pattern))
  AND (list_contains($classes, class) OR list_contains($agents, agent))
GROUP BY ALL ORDER BY ALL
"""

# How many isolates of each focus bacterium exist at all, whatever they were
# tested against. Comparing this with the number tested against one group shows
# how selective the testing was.
ORGANISM_TOTALS_SQL = """
SELECT organism, year, count(DISTINCT patient) AS isolates
FROM tests WHERE country = $country AND year IN (SELECT unnest($years))
GROUP BY ALL ORDER BY ALL
"""

# MRSA by the individual test drug: each patient's first result for that drug that
# year (arg_min = "the result on the earliest date").
MRSA_AGENTS_SQL = """
SELECT agent, year, lab, patient,
       (arg_min(result, (collected, culture)) = 'R')::INTEGER AS resistant,
       (arg_min(result, (collected, culture)) IN ('R', 'I'))::INTEGER AS nonsusceptible
FROM tests
WHERE country = $country AND organism = 'Staphylococcus aureus'
  AND list_contains($agents, agent) AND year IN (SELECT unnest($years))
GROUP BY ALL ORDER BY ALL
"""


def connect(parquet_path: str | None = None) -> duckdb.DuckDBPyConnection:
    """Open an in-memory database with the `tests` and `results` tables built."""
    path = str(parquet_path or MAAP_AMR_PARQUET)
    con = duckdb.connect()
    con.execute(TESTS_SQL, {"path": path})

    mapping = pd.DataFrame(
        [(p.id, p.organism, agent) for p in (*FOCUS_PAIRS, MRSA_BROAD_PAIR) for agent in p.agents],
        columns=["pair_id", "organism", "agent"],
    )
    con.register("mapping_df", mapping)
    con.execute("CREATE OR REPLACE TABLE pair_agents AS SELECT * FROM mapping_df")
    con.execute(RESULTS_SQL)
    return con


def first_isolates(con: duckdb.DuckDBPyConnection, specimen: str | None = None) -> pd.DataFrame:
    """One row per counted isolate. Patient-level: never write this to results/.

    With `specimen="blood/CSF"` the filter is applied BEFORE choosing the first
    isolate, as EARS-Net does: a patient's first blood isolate still counts if
    they had a urine isolate earlier in the year.
    """
    return con.execute(FIRST_ISOLATE_SQL, {"years": list(YEARS), "specimen": specimen}).df()


def priority_isolates(con: duckdb.DuckDBPyConnection, pair: PriorityPair) -> pd.DataFrame:
    """Isolates for one WHO priority pair, every country, by the paper's rule."""
    return con.execute(
        S8_SQL,
        {
            "organisms": list(pair.organism_like),
            "classes": list(pair.classes),
            "agents": list(pair.agents),
        },
    ).df()


def priority_counts(con: duckdb.DuckDBPyConnection) -> pd.DataFrame:
    """Counts for every WHO priority pair, country and year, by the paper's rule."""
    frames = []
    for pair in PRIORITY_PAIRS:
        counts = (
            priority_isolates(con, pair)
            .groupby(["country", "year"], as_index=False)
            .agg(tested=("resistant", "size"), resistant=("resistant", "sum"),
                 labs=("lab", "nunique"))
        )  # fmt: skip
        counts.insert(0, "antibiotic", pair.antibiotic)
        counts.insert(0, "pathogen", pair.pathogen)
        frames.append(counts)
    return pd.concat(frames, ignore_index=True)


def organism_totals(con: duckdb.DuckDBPyConnection, country: str) -> pd.DataFrame:
    return con.execute(ORGANISM_TOTALS_SQL, {"country": country, "years": list(YEARS)}).df()


def mrsa_by_agent(con: duckdb.DuckDBPyConnection, country: str) -> pd.DataFrame:
    """Patient-level rows behind the "which test was used?" check for MRSA."""
    return con.execute(
        MRSA_AGENTS_SQL, {"country": country, "agents": list(MRSA_BROAD), "years": list(YEARS)}
    ).df()
