"""Step 2: count isolates, and prove the counting against the published table S8.

uv run python scripts/02_tidy.py
"""

import sys

from amr_nigeria import analyse
from amr_nigeria.tidy import connect

con = connect()

counts = analyse.save(analyse.s8_count_check(con), "s8_check")
exact = (counts["tested_diff"] == 0) & (counts["resistant_diff"] == 0)
nigeria = counts["country"] == "Nigeria"
print(f"S8 counts matched exactly: {exact.sum()} of {len(counts)} (all countries), "
      f"{exact[nigeria].sum()} of {nigeria.sum()} (Nigeria)")  # fmt: skip

intervals = analyse.save(analyse.s8_interval_check(con), "s8_interval_check")
gap = max(
    (intervals["our_low"] - intervals["published_low"]).abs().max(),
    (intervals["our_high"] - intervals["published_high"]).abs().max(),
)
print(f"Largest difference from a published 95% limit: {gap:.1f} percentage points")

# Everything after this step relies on the counting being right, so stop here if
# it ever stops matching for Nigeria.
if not exact[nigeria].all():
    sys.exit("Nigeria's counts no longer match table S8; see results/s8_check.csv")
