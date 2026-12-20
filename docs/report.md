# Antibiotic resistance in Nigeria, 2016–2018: report

The written version of the analysis. The website's methods page is a shorter form of this; `analysis/notebooks/analysis.ipynb` shows the steps with code.

## Summary

- **Resistance to first-choice hospital antibiotics was high.** In participating laboratories, about 55% of *E. coli* (95% interval 43–67%) and 61% of *K. pneumoniae* (56–66%) resisted third-generation cephalosporins.
- **No clear change over three years.** 15 of 16 adjusted comparisons fit "no change". Most intervals are wide, so moderate changes can't be ruled out.
- **Well above Europe in blood and spinal-fluid samples** for 7 of 8 bacterium–antibiotic pairs. Nigeria's interval overlaps that of the other African countries in the dataset, taken together, for 7 of 8 pairs.
- **Two results depend on definitions:** *E. coli* and fluoroquinolones (35% or 60%, depending on how "intermediate" is counted) and MRSA (45% or 61%, depending on which test drugs are accepted).
- **Important tests were rarely done.** 9 of 15 WHO priority combinations never reached 30 isolates in a year.

These figures describe the patients of 25 laboratories, not Nigeria as a whole.

## Data

| | Africa | Europe |
|---|---|---|
| Source | MAAP dataset, [10.5281/zenodo.15256005](https://doi.org/10.5281/zenodo.15256005), CC BY 4.0 | ECDC Surveillance Atlas (EARS-Net) |
| Level | One row per test result, de-identified | Counts per country and year |
| Used here | 14 countries, 2016–2018. Nigeria: 60,928 results, 17,196 cultures, 25 laboratories | 30 EU/EEA countries (including the United Kingdom, then a member), 2016–2018 |
| Samples | All types; blood and spinal fluid alone for the European comparison | Blood and spinal fluid only |

MAAP was published in Osena et al., *PLOS Medicine* 2025, [10.1371/journal.pmed.1004638](https://doi.org/10.1371/journal.pmed.1004638). *Data provided by ECDC based on data reported by EU/EEA Member States.*

## Definitions

- **Isolate:** the first per patient, laboratory, bacterium and year that was tested against the antibiotic group. Patient codes repeat between laboratories, so a patient is identified by laboratory and code together.
- **Resistant to a group:** resistant ("R") to at least one tested drug in it. "Intermediate" ("I") counts as not resistant.
- **Percentage:** resistant ÷ all tested isolates, shown only with 30 or more.
- **Drugs per group:** as in the EARS-Net protocol of 2018, except MRSA (below). Full list in `analysis/src/amr_nigeria/definitions.py`.

## Check against the published study

Table S8 of the MAAP paper was rebuilt from the raw data. All 34 Nigerian entries match exactly, as do 468 of 481 across all countries; the other 13 differ by at most 5 isolates (cause not found). Our 95% limits for Nigeria are within 1.2 percentage points of the published ones.

Matching revealed a detail: the paper's text says the *first* isolate is counted, but its numbers come from counting a patient as resistant if *any* isolate that year was. We use the first isolate, as EARS-Net does. The number tested is identical, and the number resistant barely differs.

## Methods

- **Intervals.** Clustered by laboratory, on the log-odds scale, using a t-distribution. Where a clustered interval can't be computed or is narrower than the simple Wilson interval, the Wilson interval is shown.
- **Trends.** Logistic regression of resistant (yes/no) on year, with age group, sex, sample type and a separate level for each laboratory, and laboratory-clustered standard errors (never smaller than the ordinary ones). An unadjusted model is shown beside it.
- **Europe.** Tested and resistant isolates added up over countries, plus the range across countries with at least 30 isolates.
- **Sensitivity check.** Everything repeated with "intermediate" counted as resistant.
- **Fixed in advance.** The eight pairs were chosen before seeing any result.

## Results

### 1. Resistance levels (Nigeria, all samples, 2016–2018)

| Pair | Tested | Labs | Resistant (95% interval) | Counting intermediate |
|---|---|---|---|---|
| *E. coli*, 3rd-gen. cephalosporins | 3,561 | 24 | 55% (43–67) | 71% |
| *E. coli*, carbapenems | 944 | 17 | 11% (6.5–19) | 13% |
| *E. coli*, fluoroquinolones | 4,101 | 25 | 35% (27–44) | 60% |
| *K. pneumoniae*, 3rd-gen. cephalosporins | 1,235 | 16 | 61% (56–66) | 63% |
| *K. pneumoniae*, carbapenems | 833 | 11 | 14% (8.2–23) | 16% |
| *K. pneumoniae*, fluoroquinolones | 1,123 | 16 | 43% (39–48) | 48% |
| *S. aureus*, methicillin (MRSA) | 1,086 | 12 | 45% (31–59) | 47% |
| *P. aeruginosa*, carbapenems | 545 | 13 | 32% (22–43) | 33% |

**MRSA depends on the test.** Cefoxitin tests gave 41%, cloxacillin tests 75%. Standards recommend cefoxitin or oxacillin, so those are our definition. The published study and the 2018 EARS-Net protocol also accept cloxacillin, which gives 61%. Very few isolates had both tests, so part of the gap may come from different laboratories and patients.

### 2. Change over time

Odds ratios against 2016; 1 means no change.

| Pair | 2017, adjusted | 2018, adjusted |
|---|---|---|
| *E. coli*, 3rd-gen. cephalosporins | 0.81 (0.56–1.17) | 0.97 (0.63–1.48) |
| *E. coli*, carbapenems | 1.83 (0.41–8.19) | 0.98 (0.23–4.17) |
| *E. coli*, fluoroquinolones | 0.97 (0.76–1.23) | 0.95 (0.75–1.20) |
| *K. pneumoniae*, 3rd-gen. cephalosporins | **1.68 (1.03–2.73)** | 0.99 (0.47–2.08) |
| *K. pneumoniae*, carbapenems | 1.99 (0.41–9.58) | 1.50 (0.27–8.39) |
| *K. pneumoniae*, fluoroquinolones | 1.18 (0.72–1.92) | 1.00 (0.57–1.75) |
| *S. aureus*, MRSA | 0.77 (0.36–1.67) | 0.51 (0.17–1.50) |
| *P. aeruginosa*, carbapenems | 0.65 (0.26–1.62) | 0.69 (0.28–1.70) |

One interval of 16 excludes "no change". About one would be expected by chance alone, and it was gone a year later, so it is not reported as a finding.

Adjustment matters: the unadjusted drop for *P. aeruginosa* in 2017 (0.39, 0.16–0.95) becomes 0.65 (0.26–1.62) once laboratories are compared with themselves. The laboratories sending data changed more than resistance did.

### 3. Comparison

**Europe, blood and spinal fluid, 2016–2018:**

| Pair | Nigeria | EU/EEA | Range across countries |
|---|---|---|---|
| *E. coli*, 3rd-gen. cephalosporins | 67% (47–82) | 12% | 6.1–40% |
| *E. coli*, carbapenems | 12% (6.4–22) | under 0.1% | 0–1.2% |
| *E. coli*, fluoroquinolones | 31% (16–50) | 22% | 12–44% |
| *K. pneumoniae*, 3rd-gen. cephalosporins | 77% (68–84) | 30% | 1.7–76% |
| *K. pneumoniae*, carbapenems | 24% (13–40) | 7.4% | 0–65% |
| *K. pneumoniae*, fluoroquinolones | 47% (35–61) | 29% | 1.9–68% |
| *S. aureus*, MRSA | 45% (34–58) | 14% | 0.9–46% |
| *P. aeruginosa*, carbapenems | 39% (22–59) | 16% | 2.2–57% |

**Africa, all samples:** Nigeria's interval overlaps that of all other MAAP countries together for every pair except *E. coli* and fluoroquinolones (35% against 51%). That exception reverses when "intermediate" is counted (60% against 53%), so it says more about how results were recorded than about resistance.

### 4. Gaps

- Of 15 WHO priority combinations, 5 had at least 30 isolates every year, 9 never did, and 3 of those were never tested.
- Only 19% of *E. coli* isolates were tested against carbapenems. If those were mostly isolates that had resisted other drugs, the 11% is too high for *E. coli* in general. The same caution applies to the European comparison.

## Limitations

1. **Not a national survey.** Laboratories took part because they had the capacity. The study's authors say its estimates are not generalisable to countries.
2. **Who gets tested.** Sicker patients and failed treatments are more likely to be sampled, probably more so in Nigeria than in Europe.
3. **Few laboratories** for some pairs (9 to 12 in several models), where intervals can still be too narrow.
4. **Results are taken as recorded.** Laboratories use different standards (CLSI or EUCAST) and quality varies.
5. **Missing details.** Missing age or sex is its own category. Ages above 100 are treated as missing: the value 101 appears 595 times in Nigerian results.
6. **EU/EEA figures are isolate totals,** not ECDC's population-weighted averages.
7. **The data end in 2018** for Nigeria.

## Dropped question

Placing Nigeria on Europe's "antibiotic use against resistance" chart needs national use in defined daily doses. MAAP's national report for Nigeria says this could not be calculated because pack sizes were missing.
