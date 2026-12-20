"""Step 4: write the website's JSON files from the tables in results/.

uv run python scripts/04_export.py
"""

from amr_nigeria.export import SITE_DATA, export_all

changed = export_all()
print(f"{len(changed)} JSON files updated in {SITE_DATA}" if changed else "JSON already up to date")
