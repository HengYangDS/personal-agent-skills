---
name: mermaid-design-review
description: Use when authoring, converting, or reviewing a Mermaid diagram whose rendered semantic fidelity and visual quality matter.
---

# Mermaid Design Review

Keep the editable `.mmd` as the semantic source and inspect the actual render before approval. Archify or a hand-authored visual can be a separate presentation artifact, never an assumed Mermaid-equivalent replacement.

## Source and intent

- Identify the reader, intended claim, diagram type, and display context. For a diagram of existing software, inspect the relevant code or authoritative specification; mark proposed architecture as proposed.
- Before drawing, list the essential nodes, directed relationships, condition labels, ordering, and boundaries. For an existing `.mmd`, preserve its topology and labels unless the user explicitly requests a semantic revision.
- Choose the smallest Mermaid grammar that represents the intended meaning. Prefer clear, accurate labels over visual ornament or arbitrary brand styling.

## Render, judge, revise

1. Save the `.mmd` and render it with an already installed `mmdc` to SVG and a reviewable PNG. Do not run `npx`, install a renderer, or send private source to a remote renderer as a fallback. If Puppeteer cannot find its browser, verify an existing browser executable and use a temporary `-p` config; do not change global browser configuration.
2. Open the rendered image with an image-capable viewer. Check every arrow direction and relationship label against the semantic list; for sequences check message order, and for states check transitions and terminal conditions. A successful CLI exit is only a syntax/render check.
3. At the intended display size, judge legibility, hierarchy, edge crossings, label collisions, clipping, contrast, and wasted space. Fix the `.mmd`, rerender, and inspect again. Never remove a meaningful edge or condition merely to improve layout. If the chosen Mermaid layout cannot satisfy both fidelity and readability, report that limit and offer a separately labeled presentation view.

## Delivery

Return the `.mmd` plus the inspected SVG/PNG, renderer version and command, a semantic-fidelity verdict, a separate visual verdict, and unresolved limits. `信` means no invented or lost relationship; `达` means the rendered path is unambiguous and readable; `雅` means restrained visual hierarchy after the first two pass. Do not claim visual approval if no image-capable review occurred.
