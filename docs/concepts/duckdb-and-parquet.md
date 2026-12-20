# DuckDB and Parquet

**In one line:** DuckDB is a database that runs inside your program, like SQLite, but built for analysing data rather than running an app.

| | PostgreSQL | DuckDB |
|---|---|---|
| Runs as | a separate server | a library inside Python |
| Good at | many small reads and writes at once | few, large questions over whole tables |
| Stores data by | row | column |
| Needs | host, account, password | `import duckdb` |

**Why storing by column helps:** "what share of results are R?" needs one column of eighteen. A row store reads everything; a column store reads just that one. Similar values sitting together also compress well.

**Parquet** is a file format that stores tables by column. The 50 MB Excel sheet becomes a Parquet file of about 10 MB that loads in about a second, where Excel took minutes.

DuckDB can query a Parquet file directly: `SELECT ... FROM read_parquet('file.parquet')`. There is no import step.

**When it would be wrong:** a website where many users write at the same time. That's PostgreSQL's job.

## How this project uses it

- `data.py` turns the Excel file into Parquet once.
- `tidy.py` does all cleaning and counting in SQL, and hands small tables to pandas and statsmodels for the statistics.
- Anyone can rerun everything with no account and no server.
