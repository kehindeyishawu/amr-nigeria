# Clustered data, robust standard errors and fixed effects

**In one line:** 100 isolates from one laboratory tell you less than 100 from twenty laboratories.

Isolates from one laboratory share a neighbourhood, a hospital, local prescribing habits and the same testing method. Once you've seen 50 of them, the next 50 mostly repeat the story. The data come in **clusters**.

Nigeria has 3,561 *E. coli* isolates for cephalosporins, but only 24 laboratories. The middle half of the larger laboratories range from 34% to 70% resistant. The real uncertainty is "which laboratories did we happen to get?", and for that question we have 24 pieces of information, not 3,561.

## Two tools

**Cluster-robust standard errors** change the *uncertainty*, not the estimate. A standard error is the typical size of the luck in an estimate. The ordinary one assumes independence. The robust one looks at whole laboratories: how far is each one's count from what the overall figure predicts? If they disagree a lot, the interval widens.

**Fixed effects** change the *question*. Each laboratory gets its own starting level in the model. The year effect is then learned only from changes *within* laboratories. It's like judging runners by whether each beat their own previous time, not by who turned up. The price: a laboratory with only one year of data says nothing about change.

**Weak spot:** with few laboratories (under about 10), robust standard errors can still be too small.

## How this project uses it

- Percentages: clustered intervals, as in the published study.
- Trends: both tools together, in `trend_models` in `stats.py`.
- Models with fewer than 10 laboratories are marked "few".
- Figures for single laboratories are never shown. They are used only inside the calculations.
