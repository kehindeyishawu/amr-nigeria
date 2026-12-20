"""Step 3: answer the four questions and save the aggregate tables to results/.

    uv run python scripts/03_analyse.py [--refresh-ecdc]

ECDC figures come from the committed snapshot unless --refresh-ecdc is given.
"""

import json
import sys

from amr_nigeria import analyse
from amr_nigeria.ecdc import load_ecdc
from amr_nigeria.tidy import connect

con = connect()
ecdc = load_ecdc(refresh="--refresh-ecdc" in sys.argv)

tables = {
    "q1_resistance": analyse.resistance(con),
    "q1_mrsa_by_test": analyse.mrsa_agents(con),
    "q2_trends": analyse.trends(con),
    "q3_africa": analyse.africa(con),
    "q3_europe": analyse.europe(con, ecdc),
    "q4_gaps": analyse.gaps(con),
    "q4_test_share": analyse.test_share(con),
}
(analyse.RESULTS / "maap_size.json").write_text(
    json.dumps(analyse.dataset_size(con), indent=2) + "\n"
)

for name, table in tables.items():
    analyse.save(table, name)
    print(f"results/{name}.csv: {len(table)} rows")
