# Counting each patient once (deduplication)

**In one line:** one very ill patient tested ten times shouldn't count as ten patients.

Patients with stubborn, resistant infections are sampled again and again. Counting every sample gives them extra votes and pushes the resistance percentage up.

The usual rule, also used by Europe's EARS-Net: keep the **first isolate per patient, per bacterium, per year**.

Two details mattered:

- **What identifies a patient?** The same short patient code turns up in several laboratories. Treating those as one person would merge strangers. We use laboratory + code. The published counts only match when you do this.
- **First by what?** By collection date, among isolates tested against the antibiotic group.

## How this project uses it

- The SQL is `FIRST_ISOLATE_SQL` in `tidy.py`. `row_number() OVER (PARTITION BY patient... ORDER BY date)` numbers each patient's isolates from earliest to latest, and `QUALIFY ... = 1` keeps the first.
- For the European comparison, blood and spinal-fluid samples are picked out *before* choosing the first. Otherwise an earlier urine sample would hide a patient's blood sample.
- `tests/test_tidy.py` has a test for each of these rules.
