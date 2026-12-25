---
name: market-data-contract-test
description: Use when checking CSV, parquet, OHLCV, adjusted close, symbol coverage, date coverage, duplicates, sorting, or missing market data.
---

# Market Data Contract Test

Check market data before analysis.

## Workflow

1. Verify schema, required columns, types, sorted dates, symbol coverage, duplicate keys, missing values, and row count.
2. Check date range against requested coverage and metadata.
3. Compare symbols in data to symbols in the manifest.
4. Fail closed when fallback or source mismatch is unclear.

## Typical Checks

Required keys: `date`, `symbol`; required price field: `close` or documented equivalent. For OHLCV, require nonnegative prices and volume.
