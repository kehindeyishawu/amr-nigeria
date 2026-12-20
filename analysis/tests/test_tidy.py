"""The counting rules, on a tiny hand-made dataset (no real patients)."""

import pandas as pd
import pytest

from amr_nigeria.data import AMR_COLUMNS
from amr_nigeria.definitions import PRIORITY_PAIRS
from amr_nigeria.tidy import connect, first_isolates, priority_isolates


def row(**changes) -> dict:
    base = dict.fromkeys(AMR_COLUMNS) | {
        "patient_id": "p1", "culture_code": "c1", "collectdate": "2016-03-01", "year": "2016",
        "age": "30", "sex": "F", "organism_name": "Escherichia coli",
        "antimicrobial_agent": "Ceftriaxone",
        "antibiotic_class": "Cephalosporins (3rd generation)", "interpreted_result": "S",
        "spec_type": "Urine", "country": "Nigeria", "gbd_region": "Western",
        "laboratory_codes": "LabA",
    }  # fmt: skip
    return base | changes


@pytest.fixture
def build(tmp_path):
    def _build(*rows: dict):
        path = tmp_path / "t.parquet"
        pd.DataFrame(rows, columns=AMR_COLUMNS).astype("string").to_parquet(path)
        return connect(str(path))

    return _build


def test_resistant_to_any_agent_means_resistant_to_the_group(build):
    con = build(row(), row(antimicrobial_agent="Cefotaxime", interpreted_result="R"))
    d = first_isolates(con)
    assert len(d) == 1 and d["resistant"].item() == 1


def test_only_the_first_isolate_of_the_year_counts(build):
    con = build(
        row(culture_code="late", collectdate="2016-09-01", interpreted_result="R"),
        row(culture_code="early", collectdate="2016-01-15"),
    )
    d = first_isolates(con)
    assert len(d) == 1 and d["resistant"].item() == 0


def test_same_patient_code_in_two_labs_is_two_patients(build):
    con = build(row(), row(culture_code="c2", laboratory_codes="LabB"))
    assert len(first_isolates(con)) == 2


def test_new_year_counts_again(build):
    con = build(row(), row(culture_code="c2", collectdate="2017-03-01", year="2017"))
    assert len(first_isolates(con)) == 2


def test_intermediate_is_tested_but_not_resistant(build):
    d = first_isolates(build(row(interpreted_result="I")))
    assert (d["resistant"].item(), d["nonsusceptible"].item()) == (0, 1)


def test_other_klebsiella_is_not_k_pneumoniae(build):
    con = build(
        row(organism_name="Klebsiella Species"),
        row(culture_code="c2", organism_name="Klebsiella pneumoniae"),
    )
    assert len(first_isolates(con)) == 1


def test_blood_filter_comes_before_choosing_the_first_isolate(build):
    con = build(
        row(),
        row(culture_code="c2", collectdate="2016-05-01", spec_type="Blood", interpreted_result="R"),
    )
    blood = first_isolates(con, specimen="blood/CSF")
    assert len(blood) == 1 and blood["resistant"].item() == 1


def test_ages_over_100_and_unreadable_results_are_handled(build):
    con = build(row(age="101"), row(culture_code="c2", patient_id="p2", interpreted_result="18"))
    d = first_isolates(con)
    assert d["age_group"].tolist() == ["missing"]


def test_paper_rule_counts_any_resistant_isolate_in_the_year(build):
    con = build(
        row(),
        row(culture_code="late", collectdate="2016-09-01", interpreted_result="R"),
    )
    pair = next(
        p for p in PRIORITY_PAIRS
        if p.pathogen == "Enterobacterales" and "Cephalosporins" in p.antibiotic
    )  # fmt: skip
    assert priority_isolates(con, pair)["resistant"].tolist() == [1]
