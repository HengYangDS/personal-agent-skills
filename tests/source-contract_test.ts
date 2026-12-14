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
