# Sensitivity analysis

**In one line:** repeat the analysis with a different reasonable choice, and see if the conclusion survives.

Every analysis contains choices someone else might make differently. If a conclusion flips when you change one, readers deserve to know.

Laboratories report S (susceptible), I (intermediate) or R (resistant). Is "I" resistant? The published study says no. EARS-Net also reports a version that says yes. We ran both.

- **Most pairs barely moved.** *K. pneumoniae* and cephalosporins: 61% and 63%. Trends: no conclusion changed.
- **One moved a lot.** *E. coli* and fluoroquinolones: 35% and 60%. Under the first definition Nigeria looks better than the other African countries (51%). Under the second it doesn't (53%).

So the "good" result is mostly about how laboratories recorded results. Without this check it would have been reported as a finding.

The **MRSA test drug** is a second example: 45% with the two recommended drugs, 61% if cloxacillin tests are added.

## How this project uses it

- Every estimate carries both versions: `pct` and `ns_pct` (ns = non-susceptible, meaning I or R).
- The site has a switch for it on the resistance and comparison pages.
