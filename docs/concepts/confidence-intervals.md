# Confidence intervals

**In one line:** the range of true values that fit the data reasonably well.

"55% (95% interval 43–67%)" means: our best estimate is 55%, but a true level anywhere from 43% to 67% would fit what we saw.

**What "95%" means:** if we repeated the whole study many times and made an interval each time, about 95 in 100 of those intervals would contain the truth. Any single one either does or doesn't. So about 1 in 20 misses, which matters when you look at many (see [multiple comparisons](multiple-comparisons.md)).

**Reading them:** look at the width first. A narrow interval is an informative result. A wide one says "we don't know much", whatever the middle value is.

## Two versions

- **Wilson:** the standard simple interval for a percentage. Behaves well near 0% and 100% and with small samples. It assumes every isolate is an independent piece of information.
- **Clustered:** allows for isolates from one laboratory resembling each other. Usually much wider. See [clustered data](clustered-data.md).

For *E. coli* and cephalosporins: Wilson gives 54–57%, clustered gives 43–67%. Same data, same 55%. The first is falsely confident.

**What an interval does not cover:** a biased sample. It only measures luck, not whether the right patients were tested.

## How this project uses it

- `stats.py` has both: `wilson_interval` and `cluster_interval`.
- `reported_interval` shows the wider of the two. With few laboratories, the clustered one can come out too narrow when they happen to agree.
