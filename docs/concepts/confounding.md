# Confounding: why adjust for age, sex and sample type

**In one line:** two things can look linked because a third thing drives both.

Suppose resistance is higher in older patients, and 2018 has more older patients than 2016. The 2018 percentage goes up even if nothing changed for anyone of any age. Age is a **confounder**: it's related to both the year and the resistance.

**Adjusting** means comparing like with like: 2018 patients with 2016 patients of similar age, sex and sample type, in the same laboratory.

Here the biggest confounder was the **laboratory**. Different ones sent data in different years. For *P. aeruginosa* and carbapenems, the odds of resistance in 2017 looked 61% lower than in 2016 (odds ratio 0.39). Comparing each laboratory with itself, it was 0.65 with an interval from 0.26 to 1.62, which fits no change.

**The limit:** you can only adjust for what was recorded. How ill patients were, or which antibiotics they had already taken, is mostly missing.

## How this project uses it

- The trends page shows unadjusted and adjusted results together, so the effect of adjusting is visible.
- Patients with no recorded age or sex are kept in a "missing" group rather than thrown away.
- A test in `test_stats.py` builds fake data where only the mix of laboratories changes, and checks that the adjusted model correctly finds no change.
