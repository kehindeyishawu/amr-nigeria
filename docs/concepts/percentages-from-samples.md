# Percentages from samples

**In one line:** a percentage worked out from a sample is an estimate of a truth we can't see directly.

Say a laboratory tests 100 *E. coli* and 55 are resistant. Another 100 from the same kind of patients might give 51, or 60. Nothing changed; the luck of which patients came in did. The 55% is our best guess at the underlying level, not the level itself.

Two things decide how good the guess is:

- **Size.** More isolates, less luck. With 10 isolates, one patient moves the figure by 10 points. With 1,000, by 0.1.
- **How the sample was chosen.** Size can't fix a lopsided sample (see [selection bias](selection-bias.md)).

Always ask: **a percentage of what?** Here the bottom number is *isolates that were tested against that drug*, not all patients, and not all infections.

## How this project uses it

- Every percentage is resistant ÷ tested, with both numbers in the table view.
- Below 30 tested isolates no percentage is shown, only the counts.
