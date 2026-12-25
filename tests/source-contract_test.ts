// The source contract this repository publishes: every package carries its own
// lineage record, every record parses, and no two packages claim one name.

const repository = new URL("../", import.meta.url);

async function skillDirectories(): Promise<string[]> {
  const names: string[] = [];
  for await (const entry of Deno.readDir(new URL("skills/", repository))) {
    if (entry.isDirectory) names.push(entry.name);
  }
  return names.sort();
}

function frontmatterName(source: string, path: string): string {
  const block = source.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (block === null) throw new Error(`${path} has no frontmatter block`);
  for (const line of block[1].split(/\r?\n/)) {
    const match = line.match(/^name:\s*(.+?)\s*$/);
    if (match !== null) return match[1].replace(/^["']|["']$/g, "");
  }
  throw new Error(`${path} has no frontmatter name`);
}

Deno.test("every package carries a lineage record that parses", async () => {
  const missing: string[] = [];
  const invalid: string[] = [];
  for (const name of await skillDirectories()) {
    const record = new URL(`provenance/${name}/lineage.json`, repository);
    let text: string;
    try {
      text = await Deno.readTextFile(record);
    } catch {
      missing.push(name);
      continue;
    }
    try {
      JSON.parse(text);
    } catch (error) {
      invalid.push(`${name}: ${(error as Error).message}`);
    }
  }
  if (missing.length > 0) {
    throw new Error(
      `Portable packages without provenance/${"<name>"}/lineage.json: ${missing.join(", ")}`,
    );
  }
  if (invalid.length > 0) {
    throw new Error(`Lineage records that do not parse: ${invalid.join("; ")}`);
  }
});

Deno.test("no two packages claim the same skill name", async () => {
  const owners = new Map<string, string[]>();
  for (const directory of await skillDirectories()) {
    const path = `skills/${directory}/SKILL.md`;
    const name = frontmatterName(
      await Deno.readTextFile(new URL(`skills/${directory}/SKILL.md`, repository)),
      path,
    );
    owners.set(name, [...(owners.get(name) ?? []), directory]);
  }
  const duplicates = [...owners].filter(([, directories]) => directories.length > 1);
  if (duplicates.length > 0) {
    throw new Error(
      `Duplicate skill names: ${duplicates.map(([name, directories]) => `${name} (${directories.join(", ")})`).join("; ")}`,
    );
  }
});

// Lineage minimal schema (AGENTS.md, "Keep one source class per package"):
// new packages, Owned packages, and any legacy record whose bytes changed since
// the 2026-12-17 baseline must carry these fields.
const LINEAGE_MINIMAL_FIELDS = [
  "package",
  "state",
  "scope",
  "scope_evidence",
  "license_spdx",
  "observed_at_utc",
];
const STATES = new Set(["Upstream", "Owned"]);
const SCOPES = new Set(["portable", "bound"]);

async function sha256Hex(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

Deno.test("new and changed lineage records carry the minimal schema", async () => {
  const baseline = await Deno.readTextFile(
    new URL("provenance/lineage-legacy-20261217.txt", repository),
  );
  const legacy = new Map(
    baseline
      .split(/\r?\n/)
      .filter((line) => line && !line.startsWith("#"))
      .map((line) => {
        const [name, digest] = line.trim().split(/\s+/);
        return [name, digest] as const;
      }),
  );
  const problems: string[] = [];
  for (const name of await skillDirectories()) {
    const text = await Deno.readTextFile(new URL(`provenance/${name}/lineage.json`, repository));
    if (legacy.get(name) === (await sha256Hex(text))) continue;
    const record = JSON.parse(text);
    const requireString = (field: string, allowEmpty = false) => {
      const value = record[field];
      if (typeof value !== "string" || (!allowEmpty && value.trim() === "")) {
        problems.push(`${name}: ${field}`);
      }
    };
    for (const field of LINEAGE_MINIMAL_FIELDS) requireString(field);
    if (!STATES.has(record.state)) problems.push(`${name}: state must be Upstream or Owned`);
    if (!SCOPES.has(record.scope)) problems.push(`${name}: scope must be portable or bound`);
    if (record.scope === "bound") requireString("scope_harness");
    if (record.state === "Owned") {
      requireString("owned_reason");
      requireString("no_upstream_evidence");
    }
    if (record.state === "Upstream") {
      requireString("publisher_url");
      requireString("publisher_subpath", true);
      requireString("publisher_pin");
    }
  }
  if (problems.length > 0) {
    throw new Error(`Lineage records missing the minimal schema: ${problems.join("; ")}`);
  }
});

Deno.test("relative links in README.md and AGENTS.md resolve", async () => {
  const missing: string[] = [];
  for (const document of ["README.md", "AGENTS.md"]) {
    const url = new URL(document, repository);
    const text = await Deno.readTextFile(url);
    for (const match of text.matchAll(/\]\(([^)\s]+)\)/g)) {
      const target = match[1];
      if (
        target.startsWith("http:") ||
        target.startsWith("https:") ||
        target.startsWith("mailto:")
      ) {
        continue;
      }
      const path = target.split("#")[0];
      if (path === "") continue;
      const resolved = new URL(path, url);
      try {
        await Deno.stat(resolved);
      } catch {
        missing.push(`${document}: ${target}`);
      }
    }
  }
  if (missing.length > 0) {
    throw new Error(`Relative links that do not resolve: ${missing.join("; ")}`);
  }
});

Deno.test("lineage records that cite the deleted build/ tree carry a retention note", async () => {
  const problems: string[] = [];
  for await (const entry of Deno.readDir(new URL("provenance/", repository))) {
    if (!entry.isDirectory) continue;
    const url = new URL(`provenance/${entry.name}/lineage.json`, repository);
    let text: string;
    try {
      text = await Deno.readTextFile(url);
    } catch {
      continue;
    }
    if (!text.includes("build/")) continue;
    const record = JSON.parse(text);
    if (typeof record.evidence_retention !== "string" || record.evidence_retention.trim() === "") {
      problems.push(entry.name);
    }
  }
  if (problems.length > 0) {
    throw new Error(`Lineage records citing build/ without evidence_retention: ${problems.join(", ")}`);
  }
});
