---
name: mcp-gateway-pilot-doctor
description: Use when evaluating OneMCP-style gateways, MCP aggregation, read-only proxies, server discovery, or MCP failure isolation.
---

# MCP Gateway Pilot Doctor

Evaluate gateway ideas as pilots, not as automatic replacements for profile boundaries.

## Workflow

1. Classify each MCP server as local read-only, local write, provider read, provider write, or secret-bearing.
2. Test discovery, latency, failure isolation, logging, and secret redaction in a disposable setup.
3. Compare direct MCP use to gateway use.
4. Keep provider/account servers disabled unless explicitly authorized.

## Output

Record recommendation: `direct`, `gateway-pilot`, `on-demand`, `reject`, with evidence and rollback.
