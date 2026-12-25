# Upstream provenance

- Source: `https://github.com/emilkowalski/skills`
- Imported skill: `skills/review-animations`
- Pinned revision: `220e8607c90b17337d210125777b7b695f26c221` (2026-07-10)
- License: MIT; full text is in [LICENSE](LICENSE).

## Local adaptation

The upstream `STANDARDS.md` was moved to `references/STANDARDS.md` so detailed
rules remain on demand. Its content is unchanged. The nonstandard
`disable-model-invocation` frontmatter field was removed because this Codex
skill stack does not use it as an admission control. Routing is instead kept
narrow in `review-router`.
