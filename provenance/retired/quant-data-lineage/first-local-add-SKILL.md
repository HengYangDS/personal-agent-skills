---
name: quant-data-lineage
description: Use when quant features, parquet files, reports, backtests, or research outputs need source, fallback, run, or vendor traceability.
---

# Quant Data Lineage

Quant artifacts must carry enough lineage to prevent sample-data contamination.

## Workflow

1. Trace each derived artifact to raw input path, source, vendor, symbol universe, date range, run id, and fallback flag.
2. Put lineage columns in the dataset when practical; otherwise write a companion manifest.
3. Reports must state whether data is real public data, manual import, provider data, or local fallback.
4. Block investment or strategy claims when lineage is fallback, incomplete, or unverified.

## Minimum Manifest

`run_id`, `created_at`, `input_path`, `output_path`, `source`, `fallback`, `symbols`, `date_range`, `rows`, `verifier`.
