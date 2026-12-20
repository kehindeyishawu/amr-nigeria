# Odds ratios and logistic regression

**In one line:** regression for yes/no outcomes, with results given as "how many times the odds".

## Odds

Odds compare "yes" with "no". If 50 of 100 isolates are resistant, the odds are 50 to 50 = 1. If 75 are, the odds are 75 to 25 = 3.

An **odds ratio** compares two odds:

- 1 = no difference
- 2 = twice the odds
- 0.5 = half the odds (the same size of effect as 2, the other way)

**The classic mistake** is reading it as a ratio of percentages. Going from 50% to 60% is 1.2 times the percentage, but the odds go from 1 to 1.5, so the odds ratio is 1.5. "1.5 times the odds" is right; "1.5 times as likely" is wrong.

## Logistic regression

Ordinary regression draws a straight line, which could predict 110% resistant. Logistic regression works with odds instead (on a log scale), which always turn back into something between 0% and 100%.

Its strength is handling several things at once. Feed it year, age group, sex, sample type and laboratory, and the result for year is the change in odds *with the others held the same*.

Because odds ratios of 0.5 and 2 are mirror images, charts use a log axis, where they sit the same distance from 1.

## How this project uses it

- One model per bacterium–antibiotic pair; 2017 and 2018 each compared with 2016.
- Years are separate categories, not a straight line, so a rise then a fall would show.
- The site's wording follows the interval: if it includes 1, the text says "no clear change" (`describeOdds` in `site/app/lib/format.ts`).
