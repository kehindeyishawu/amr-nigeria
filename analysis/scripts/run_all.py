"""Run every step in order, from download to website data.

    uv run python scripts/run_all.py

Takes a minute or two, mostly the 118 MB download the first time. Stops at the
first step that fails.
"""

import subprocess
import sys
from pathlib import Path

for script in ("01_get_data.py", "02_tidy.py", "03_analyse.py", "04_export.py"):
    print(f"\n== {script}", flush=True)
    subprocess.run([sys.executable, Path(__file__).with_name(script)], check=True)
