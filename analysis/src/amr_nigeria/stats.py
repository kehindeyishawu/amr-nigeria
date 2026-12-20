"""The statistics: intervals for percentages, and the trend models.

Everything here takes plain arrays or data frames, so it can be tested with
small made-up examples.
"""

from __future__ import annotations

import warnings
from dataclasses import asdict, dataclass

import numpy as np
import pandas as pd
import statsmodels.api as sm
from scipy import stats

from amr_nigeria.definitions import MIN_ISOLATES


def wilson_interval(resistant: int, tested: int, level: float = 0.95) -> tuple[float, float]:
    """Simple 95% interval for a percentage, treating every isolate as independent."""
    if tested == 0:
        return (np.nan, np.nan)
    z = stats.norm.ppf(0.5 + level / 2)
    p = resistant / tested
    centre = (p + z**2 / (2 * tested)) / (1 + z**2 / tested)
    half = z / (1 + z**2 / tested) * np.sqrt(p * (1 - p) / tested + z**2 / (4 * tested**2))
    return (max(0.0, centre - half), min(1.0, centre + half))


def cluster_interval(
    resistant: np.ndarray, lab: np.ndarray, level: float = 0.95
) -> tuple[float, float]:
    """95% interval that allows for isolates from one laboratory resembling each other.

    In words: look at how far each laboratory's count of resistant isolates is
    from what the overall percentage predicts. If laboratories disagree a lot,
    the overall percentage is less certain than its sample size suggests.

    Worked out on the log-odds scale (so the limits stay between 0% and 100%),
    using a t-distribution with (laboratories - 1) degrees of freedom, which
    widens the interval further when there are few laboratories. Applied to the
    paper's own counts, this lands within about 1 percentage point of the limits
    printed in its table S8 (checked in results/s8_interval_check.csv).

    Returns (nan, nan) when it can't be computed: a single laboratory, or a
    percentage of exactly 0 or 100.
    """
    y = np.asarray(resistant, dtype=float)
    labs, index = np.unique(np.asarray(lab), return_inverse=True)
    n, g, p = len(y), len(labs), y.mean() if len(y) else np.nan
    if g < 2 or not 0 < p < 1:
        return (np.nan, np.nan)
    lab_surplus = np.bincount(index, weights=y - p)  # resistant minus expected, per lab
    variance = g / (g - 1) * np.sum(lab_surplus**2) / n**2
    se_logit = np.sqrt(variance) / (p * (1 - p))
    half = stats.t.ppf(0.5 + level / 2, df=g - 1) * se_logit
    logit = np.log(p / (1 - p))
    return tuple(float(1 / (1 + np.exp(-(logit + d)))) for d in (-half, half))


def reported_interval(resistant: np.ndarray, lab: np.ndarray) -> tuple[float, float, str]:
    """The interval shown to readers, and which method produced it.

    Normally the clustered one. The simple Wilson interval is used instead when
    the clustered interval
      - can't be computed (one laboratory, or exactly 0% or 100%), or
      - comes out NARROWER than Wilson. With few laboratories that happens when
        they agree by luck, and luck shouldn't make us look more certain than
        if every isolate were independent.
    So the reported interval is always the more cautious of the two.
    """
    y = np.asarray(resistant)
    wilson = wilson_interval(int(y.sum()), len(y))
    cluster = cluster_interval(y, lab)
    if np.isnan(cluster[0]) or cluster[1] - cluster[0] < wilson[1] - wilson[0]:
        return (*wilson, "wilson")
    return (*cluster, "clustered")


def summarise(isolates: pd.DataFrame) -> dict:
    """Tested, resistant, percentage and intervals for one group of isolates.

    Percentages are fractions (0.25 = 25%). Under MIN_ISOLATES they are left
    empty, so no later step can show one by accident. Columns starting "ns_" are
    the sensitivity check: the same numbers with "intermediate" also counted.
    """
    tested = len(isolates)
    row = {
        "tested": tested,
        "resistant": int(isolates["resistant"].sum()),
        "labs": isolates["lab"].nunique(),
        **dict.fromkeys(("pct", "ci_low", "ci_high"), np.nan),
        "ci_method": None,
        **dict.fromkeys(("wilson_low", "wilson_high", "cluster_low", "cluster_high"), np.nan),
        "nonsusceptible": int(isolates["nonsusceptible"].sum()),
        **dict.fromkeys(("ns_pct", "ns_ci_low", "ns_ci_high"), np.nan),
    }
    if tested >= MIN_ISOLATES:
        y, lab = isolates["resistant"], isolates["lab"]
        row["pct"] = row["resistant"] / tested
        row["ci_low"], row["ci_high"], row["ci_method"] = reported_interval(y, lab)
        row["wilson_low"], row["wilson_high"] = wilson_interval(row["resistant"], tested)
        row["cluster_low"], row["cluster_high"] = cluster_interval(y, lab)
        row["ns_pct"] = row["nonsusceptible"] / tested
        row["ns_ci_low"], row["ns_ci_high"], _ = reported_interval(isolates["nonsusceptible"], lab)
    return row


@dataclass
class OddsRatio:
    """Change in the odds of resistance in `year`, compared with 2016."""

    model: str  # "unadjusted" or "adjusted"
    year: int
    odds_ratio: float
    ci_low: float
    ci_high: float
    isolates: int  # isolates in the model
    labs: int  # laboratories in the model
    labs_both_years: int  # labs with isolates in 2016 AND `year`


def _fit(y: pd.Series, x: pd.DataFrame, labs: pd.Series) -> tuple[pd.Series, pd.Series]:
    """Logistic regression with lab-clustered standard errors: coefficients and SEs."""
    model = sm.GLM(y, x, family=sm.families.Binomial())
    simple = model.fit(maxiter=200)
    with warnings.catch_warnings():
        # statsmodels warns when there are more columns than clusters. That only
        # rules out testing all columns jointly, which we never do.
        warnings.simplefilter("ignore")
        clustered = model.fit(
            cov_type="cluster", cov_kwds={"groups": pd.factorize(labs)[0]}, maxiter=200
        )
    # Same caution as reported_interval(): never claim more certainty than a model
    # that treats every isolate as independent.
    return clustered.params, np.maximum(clustered.bse, simple.bse)


def trend_models(
    isolates: pd.DataFrame, baseline: int = 2016, outcome: str = "resistant"
) -> list[OddsRatio]:
    """Did the odds of resistance change after `baseline`? Two answers.

    unadjusted: compares the years as they are.
    adjusted:   compares like with like: same age group, sex, specimen type and
                laboratory. Each laboratory gets its own starting level (a "fixed
                effect"), so a change only counts if it happened WITHIN labs, not
                because different labs sent data in different years.
    """
    df = isolates.reset_index(drop=True)
    df["resistant"] = df[outcome]
    years = sorted(y for y in df["year"].unique() if y != baseline)
    year_columns = pd.DataFrame({f"year_{y}": (df["year"] == y).astype(float) for y in years})

    # A laboratory whose isolates are ALL resistant or ALL susceptible says
    # nothing about change within it, and makes its own level infinite, so the
    # adjusted model has to leave it out.
    varies = df.groupby("lab")["resistant"].transform("nunique") > 1

    out: list[OddsRatio] = []
    for model in ("unadjusted", "adjusted"):
        keep = varies if model == "adjusted" else pd.Series(True, index=df.index)
        d, x = df[keep], year_columns[keep]
        if model == "adjusted":
            # Laboratory columns replace the usual constant: one level per lab.
            x = pd.concat(
                [x, pd.get_dummies(d["lab"], prefix="lab", dtype=float), _patient_mix(d)], axis=1
            )
        else:
            x = sm.add_constant(x)

        coef, se = _fit(d["resistant"], x, d["lab"])
        labs = d["lab"].nunique()
        t = stats.t.ppf(0.975, df=labs - 1)
        base_labs = set(d.loc[d["year"] == baseline, "lab"])
        for y in years:
            b, s = coef[f"year_{y}"], se[f"year_{y}"]
            out.append(
                OddsRatio(
                    model, int(y), float(np.exp(b)), float(np.exp(b - t * s)),
                    float(np.exp(b + t * s)), len(d), labs,
                    len(base_labs & set(d.loc[d["year"] == y, "lab"])),
                )
            )  # fmt: skip
    return out


def _patient_mix(d: pd.DataFrame) -> pd.DataFrame:
    """Columns for age group, sex and specimen type, each against its largest category.

    A category with only resistant or only susceptible isolates can't be
    estimated (its effect would be infinite), so it is merged into the reference.
    """
    columns = {}
    for name in ("age_group", "sex", "specimen"):
        reference = d[name].value_counts().idxmax()
        for value, rows in d.groupby(name):
            if value != reference and rows["resistant"].nunique() > 1:
                columns[f"{name}={value}"] = (d[name] == value).astype(float)
    return pd.DataFrame(columns, index=d.index)


def as_frame(rows: list[OddsRatio]) -> pd.DataFrame:
    return pd.DataFrame([asdict(r) for r in rows])
