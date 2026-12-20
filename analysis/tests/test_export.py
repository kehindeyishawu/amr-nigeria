"""The published JSON: valid, complete, and free of anything lab- or patient-level."""

import json
import math
import re

import pytest

from amr_nigeria.definitions import FOCUS_PAIRS, MIN_ISOLATES
from amr_nigeria.export import SITE_DATA, export_all

FILES = ("summary", "resistance", "trends", "comparison", "gaps", "meta")


def load(name: str) -> dict:
    def refuse(value):
        raise AssertionError(f"{name}.json contains {value}")

    return json.loads((SITE_DATA / f"{name}.json").read_text(), parse_constant=refuse)


def walk(node):
    yield node
    for child in (
        node.values() if isinstance(node, dict) else node if isinstance(node, list) else ()
    ):
        yield from walk(child)


def test_committed_json_matches_the_committed_results(tmp_path):
    export_all(tmp_path)
    for name in FILES:
        fresh, published = json.loads((tmp_path / f"{name}.json").read_text()), load(name)
        fresh.pop("generated", None), published.pop("generated", None)
        assert fresh == published, f"{name}.json is out of date: run scripts/04_export.py"


@pytest.mark.parametrize("name", FILES)
def test_no_nan_and_no_lab_codes(name):
    for node in walk(load(name)):
        if isinstance(node, float):
            assert math.isfinite(node)
        if isinstance(node, str):
            assert not re.match(r"Lab_|CDDEP", node)


def test_every_estimate_follows_the_rules():
    estimates = [
        n for name in ("resistance", "comparison") for n in walk(load(name))
        if isinstance(n, dict) and "wilsonLow" in n
    ]  # fmt: skip
    assert len(estimates) > 100
    for e in estimates:
        assert (e["pct"] is None) == (e["tested"] < MIN_ISOLATES)
        if e["pct"] is not None:
            assert 0 <= e["low"] <= e["pct"] <= e["high"] <= 100
            assert e["high"] - e["low"] >= e["wilsonHigh"] - e["wilsonLow"] - 0.02  # rounding


@pytest.mark.parametrize("name", ["resistance", "trends", "comparison"])
def test_every_focus_pair_is_present(name):
    assert [p["pairId"] for p in load(name)["pairs"]] == [p.id for p in FOCUS_PAIRS]
