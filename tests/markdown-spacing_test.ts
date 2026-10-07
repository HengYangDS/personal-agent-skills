const encoder = new TextEncoder();
const decoder = new TextDecoder();
const repository = new URL("../", import.meta.url);

async function nativeFormat(command: string, args: string[], input: string) {
  const child = new Deno.Command(command, {
    args,
    cwd: repository,
    stdin: "piped",
    stdout: "piped",
    stderr: "piped",
  }).spawn();
  const deadline = setTimeout(() => {
    try {
      child.kill("SIGKILL");
    } catch {
      // The child may have exited at the deadline boundary.
    }
  }, 10_000);
  try {
    const writer = child.stdin.getWriter();
    await writer.write(encoder.encode(input));
    await writer.close();
    const result = await child.output();
    if (!result.success) {
      throw new Error(`${command}: ${decoder.decode(result.stderr)}`);
    }
    return decoder.decode(result.stdout);
  } finally {
    clearTimeout(deadline);
  }
}

async function format(input: string) {
  const formatted = await nativeFormat(
    "deno",
    ["fmt", "--no-editorconfig", "--ext", "md", "-"],
    input,
  );
  return await nativeFormat("markdownlint-cli2", ["--format"], formatted);
}

function equal(actual: string, expected: string) {
  if (actual !== expected) {
    throw new Error(
      `Expected ${JSON.stringify(expected)}; received ${
        JSON.stringify(actual)
      }`,
    );
  }
}

Deno.test("front matter, headings and paragraphs have one separating blank line", async () => {
  equal(
    await format(
      "---\ntitle: Example\n---\n# Title\nText.\n\n\nNext paragraph.\n",
    ),
    "---\ntitle: Example\n---\n\n# Title\n\nText.\n\nNext paragraph.\n",
  );
});

Deno.test("blockquote paragraphs use one prefixed blank line without padding", async () => {
  equal(
    await format("Text.\n> Quote.\n>\n>\n> Second paragraph.\n\nNext.\n"),
    "Text.\n\n> Quote.\n>\n> Second paragraph.\n\nNext.\n",
  );
});

Deno.test("tight list items and their nested code stay tight", async () => {
  const input = "- Parent:\n  ```text\n  sample\n  ```\n- Next\n  - Nested\n";
  equal(await format(input), input);
});

Deno.test("multi-paragraph list items keep their semantic separation", async () => {
  const input = "- First paragraph.\n\n  Second paragraph.\n\n- Next item.\n";
  equal(await format(input), input);
});

Deno.test("top-level lists and fenced code have one separating blank line", async () => {
  equal(
    await format("Text.\n- First\n- Second\n```text\nsample\n```\nNext.\n"),
    "Text.\n\n- First\n- Second\n\n```text\nsample\n```\n\nNext.\n",
  );
});

Deno.test("tables are separated from prose and following blockquotes", async () => {
  equal(
    await format("Text.\n| A | B |\n| --- | --- |\n| x | y |\n> Quote.\n"),
    "Text.\n\n| A | B |\n| - | - |\n| x | y |\n\n> Quote.\n",
  );
});

Deno.test("file boundaries have no padding and one final newline", async () => {
  equal(await format("\n\n# Title\n\nText.\n\n\n"), "# Title\n\nText.\n");
});

Deno.test("prose spacing does not compress Python declarations inside fences", async () => {
  const input =
    "```python\ndef first():\n    pass\n\n\ndef second():\n    pass\n```\n";
  equal(await format(input), input);
});

Deno.test("existing prose wrapping and Chinese text are preserved", async () => {
  const input =
    "This operational paragraph deliberately retains a long line with precise source references, original wording and no forced reflow.\n\n中文内容保持原有语义，不用多余空行制造视觉层级。\n";
  equal(await format(input), input);
});

Deno.test("the two native tools agree at the formatting fixed point", async () => {
  const input = "# Title\n\n- Parent:\n  ```text\n  sample\n  ```\n- Next\n";
  const first = await format(input);
  equal(await format(first), first);
  equal(
    await nativeFormat(
      "deno",
      ["fmt", "--no-editorconfig", "--ext", "md", "-"],
      first,
    ),
    first,
  );
});
