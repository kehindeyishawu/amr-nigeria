import numpy as np
import pandas as pd
import pytest

from amr_nigeria.stats import (
    cluster_interval,
    reported_interval,
    summarise,
    trend_models,
    wilson_interval,
)


def isolates(resistant, lab, **extra) -> pd.DataFrame:
    d = pd.DataFrame({"resistant": resistant, "lab": lab} | extra)
    return d.assign(nonsusceptible=d["resistant"])


def test_wilson_matches_a_published_example():
    # Newcombe (1998), 81 of 263: 25.5% to 36.6%
    assert wilson_interval(81, 263) == pytest.approx((0.2553, 0.3662), abs=1e-3)


def test_clustering_widens_the_interval_when_labs_disagree():
    lab = np.repeat(["a", "b", "c", "d"], 50)
    y = np.concatenate([np.repeat([1, 0], [k, 50 - k]) for k in (5, 15, 35, 45)])
    low, high = cluster_interval(y, lab)
    w_low, w_high = wilson_interval(100, 200)
    assert high - low > 2 * (w_high - w_low)
    assert low < 0.5 < high


def test_one_lab_or_zero_percent_falls_back_to_wilson():
    assert np.isnan(cluster_interval([1, 0, 1], ["a"] * 3)[0])
    assert reported_interval([0] * 40, ["a", "b"] * 20)[2] == "wilson"


def test_reported_interval_is_never_narrower_than_wilson():
    # Four labs that agree perfectly: clustered width would be zero.
    y = [1, 0] * 80
    low, high, method = reported_interval(y, np.repeat(list("abcd"), 40))
    assert method == "wilson"
    assert (low, high) == wilson_interval(80, 160)


def test_no_percentage_below_30_isolates():
    assert np.isnan(summarise(isolates([1] * 29, ["a"] * 29))["pct"])
    assert summarise(isolates([1, 0] * 15, ["a", "b"] * 15))["pct"] == 0.5


def simulated(lab_level, year_effect, years_per_lab, n=400, seed=1) -> pd.DataFrame:
    rng = np.random.default_rng(seed)
    frames = []
    for lab, level in lab_level.items():
        year = rng.choice(years_per_lab[lab], n)
        p = 1 / (1 + np.exp(-(level + year_effect * (year == 2017))))
        frames.append(
            isolates(
                rng.binomial(1, p), lab, year=year,
                age_group=rng.choice(["<5", "18-64"], n), sex=rng.choice(["F", "M"], n),
                specimen=rng.choice(["urine", "other"], n),
            )
        )  # fmt: skip
    return pd.concat(frames)


def test_adjusted_model_recovers_a_known_change():
    labs = {f"lab{i}": level for i, level in enumerate(np.linspace(-1, 1, 12))}
    d = simulated(labs, np.log(2), {lab: [2016, 2017] for lab in labs})
    adjusted = next(r for r in trend_models(d) if r.model == "adjusted")
    assert adjusted.ci_low < 2 < adjusted.ci_high
    assert adjusted.odds_ratio == pytest.approx(2, rel=0.2)


def test_adjustment_removes_a_change_caused_by_different_labs_reporting():
    # No lab changes at all, but high-resistance labs mostly report in 2017.
    levels = {f"low{i}": -1.5 for i in range(6)} | {f"high{i}": 1.5 for i in range(6)}
    years = {k: [2016, 2016, 2016, 2017] if k[0] == "l" else [2016, 2017, 2017, 2017]
             for k in levels}  # fmt: skip
    results = {r.model: r for r in trend_models(simulated(levels, 0.0, years))}
    assert results["unadjusted"].odds_ratio > 2
    assert results["adjusted"].odds_ratio == pytest.approx(1, abs=0.2)
