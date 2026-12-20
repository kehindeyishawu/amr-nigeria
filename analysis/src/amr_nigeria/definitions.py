"""Every definition the analysis depends on, in one place.

If someone asks "what exactly did you count?", the answer is in this file.

Agent lists follow Table 5 of ECDC's "EARS-Net reporting protocol 2018", the
protocol in force for the years studied here, so that the Nigerian and the
European percentages count the same tests.
https://www.ecdc.europa.eu/sites/default/files/documents/EARS-Net%20reporting%20protocol%202018.%20docx.pdf
"""

from __future__ import annotations

from dataclasses import dataclass

YEARS = (2016, 2017, 2018)

# The published paper gives no percentage below 30 tested isolates; neither do we.
MIN_ISOLATES = 30

# Below this many laboratories, cluster-robust intervals are known to be
# unreliable (usually too narrow). Results are still shown, with a warning.
FEW_LABS = 10

THIRD_GEN_CEPHALOSPORINS = ("Cefotaxime", "Ceftriaxone", "Ceftazidime")

# Ertapenem was in the original plan but is not in EARS-Net's 2018 carbapenem
# group for these bacteria, so it is left out to keep the comparison like for
# like. (Nigeria has only 4 ertapenem results for E. coli.)
CARBAPENEMS = ("Imipenem", "Meropenem")

FLUOROQUINOLONES = ("Ciprofloxacin", "Levofloxacin", "Ofloxacin")

# MRSA: oxacillin or cefoxitin, the two tests that laboratory standards are
# built around. The 2018 EARS-Net protocol and the MAAP paper ALSO accept
# cloxacillin-type drugs. In Nigeria that choice changes the answer a lot, so
# the wider list is run as a separate, clearly labelled check (see MRSA_BROAD).
METHICILLIN = ("Oxacillin", "Cefoxitin")
MRSA_BROAD = (*METHICILLIN, "Cloxacillin", "Flucloxacillin", "Dicloxacillin", "Methicillin")


@dataclass(frozen=True)
class Pair:
    """One bacterium-antibiotic pair that the project reports on."""

    id: str
    organism: str  # exact `organism_name` in the MAAP data
    short_organism: str
    group: str  # antibiotic group, as shown to readers
    agents: tuple[str, ...]  # exact `antimicrobial_agent` names in the MAAP data
    ecdc_population: str  # name of the same measure in the ECDC Atlas


# Species are matched exactly: "Klebsiella Species", K. oxytoca and K. aerogenes
# are NOT counted as K. pneumoniae, because EARS-Net does not count them either.
FOCUS_PAIRS: tuple[Pair, ...] = (
    Pair(
        "ecoli-3gc",
        "Escherichia coli",
        "E. coli",
        "3rd-generation cephalosporins",
        THIRD_GEN_CEPHALOSPORINS,
        "Escherichia coli|Third-generation cephalosporins",
    ),
    Pair(
        "ecoli-carb",
        "Escherichia coli",
        "E. coli",
        "Carbapenems",
        CARBAPENEMS,
        "Escherichia coli|Carbapenems",
    ),
    Pair(
        "ecoli-fq",
        "Escherichia coli",
        "E. coli",
        "Fluoroquinolones",
        FLUOROQUINOLONES,
        "Escherichia coli|Fluoroquinolones",
    ),
    Pair(
        "kpneu-3gc",
        "Klebsiella pneumoniae",
        "K. pneumoniae",
        "3rd-generation cephalosporins",
        THIRD_GEN_CEPHALOSPORINS,
        "Klebsiella pneumoniae|Third-generation cephalosporins",
    ),
    Pair(
        "kpneu-carb",
        "Klebsiella pneumoniae",
        "K. pneumoniae",
        "Carbapenems",
        CARBAPENEMS,
        "Klebsiella pneumoniae|Carbapenems",
    ),
    Pair(
        "kpneu-fq",
        "Klebsiella pneumoniae",
        "K. pneumoniae",
        "Fluoroquinolones",
        FLUOROQUINOLONES,
        "Klebsiella pneumoniae|Fluoroquinolones",
    ),
    Pair(
        "saureus-mrsa",
        "Staphylococcus aureus",
        "S. aureus",
        "Methicillin (MRSA)",
        METHICILLIN,
        "Staphylococcus aureus|Meticillin (MRSA)",
    ),
    Pair(
        "paeru-carb",
        "Pseudomonas aeruginosa",
        "P. aeruginosa",
        "Carbapenems",
        CARBAPENEMS,
        "Pseudomonas aeruginosa|Carbapenems",
    ),
)

# Same bacterium as "saureus-mrsa", wider agent list. Never shown as a headline.
MRSA_BROAD_PAIR = Pair(
    "saureus-mrsa-broad",
    "Staphylococcus aureus",
    "S. aureus",
    "Methicillin (MRSA), cloxacillin-type tests included",
    MRSA_BROAD,
    "Staphylococcus aureus|Meticillin (MRSA)",
)


@dataclass(frozen=True)
class PriorityPair:
    """A pair from WHO's 2017 priority list, grouped the way the paper's table S8 does.

    Used for the count check (M1) and the testing-gaps question (M5). The 2017
    list was in force for the data years; WHO published an updated list in 2024.
    """

    pathogen: str  # row label in S8
    antibiotic: str  # row label in S8
    organism_like: tuple[str, ...]  # SQL LIKE patterns on `organism_name`
    classes: tuple[str, ...] = ()  # match on `antibiotic_class`...
    agents: tuple[str, ...] = ()  # ...or on exact agent names


# The members of the "Enterobacterales" order that occur in the MAAP data.
# Salmonella and Shigella belong to it, and S8's totals only match if they are in.
ENTEROBACTERALES = (
    "Escherichia%", "Klebsiella%", "Enterobacter %", "Citrobacter%", "Proteus%",
    "Morganella%", "Providencia%", "Serratia%", "Hafnia%", "Yersinia%",
    "Salmonella%", "Shigella%", "Pantoea%", "Cronobacter%", "Edwardsiella%",
    "Kluyvera%", "Raoultella%", "Leclercia%", "Ewingella%", "Cedecea%", "Tatumella%",
)  # fmt: skip

_3GC = ("Cephalosporins (3rd generation)",)
_FQ = ("Fluoroquinolones",)

PRIORITY_PAIRS: tuple[PriorityPair, ...] = (
    PriorityPair(
        "Acinetobacter baumannii", "Carbapenems", ("Acinetobacter baumannii",), ("Carbapenems",)
    ),
    PriorityPair("Campylobacter species", "Fluoroquinolones", ("Campylobacter%",), _FQ),
    PriorityPair("Enterobacterales", "Carbapenems", ENTEROBACTERALES, ("Carbapenems",)),
    PriorityPair("Enterobacterales", "Cephalosporins (3rd generation)", ENTEROBACTERALES, _3GC),
    PriorityPair(
        "Enterococcus faecium", "Vancomycin", ("Enterococcus faecium",), agents=("Vancomycin",)
    ),
    PriorityPair(
        "Haemophilus influenzae", "Ampicillin", ("Haemophilus influenzae",), agents=("Ampicillin",)
    ),
    PriorityPair(
        "Helicobacter pylori",
        "Clarithromycin",
        ("Helicobacter pylori",),
        agents=("Clarithromycin",),
    ),
    PriorityPair(
        "Neisseria gonorrhoeae", "Cephalosporins (3rd generation)", ("Neisseria gonorrhoeae",), _3GC
    ),
    PriorityPair("Neisseria gonorrhoeae", "Fluoroquinolones", ("Neisseria gonorrhoeae",), _FQ),
    PriorityPair(
        "Pseudomonas aeruginosa", "Carbapenems", ("Pseudomonas aeruginosa",), ("Carbapenems",)
    ),
    PriorityPair("Salmonella species", "Fluoroquinolones", ("Salmonella%",), _FQ),
    PriorityPair("Shigella species", "Fluoroquinolones", ("Shigella%",), _FQ),
    # S8's "methicillin" = every anti-staphylococcal penicillin plus cefoxitin.
    PriorityPair(
        "Staphylococcus aureus",
        "Methicillin",
        ("Staphylococcus aureus",),
        ("Penicillins (Antistaphylococcal)",),
        ("Cefoxitin",),
    ),
    PriorityPair(
        "Streptococcus pneumoniae",
        "Beta-lactam combinations",
        ("Streptococcus pneumoniae",),
        ("Beta-lactam combinations",),
    ),
    PriorityPair(
        "Streptococcus pneumoniae", "Penicillins", ("Streptococcus pneumoniae",), ("Penicillins",)
    ),
)

AGE_GROUPS = ("<5", "5-17", "18-64", "65+", "missing")
SPECIMEN_GROUPS = ("urine", "blood/CSF", "other")
