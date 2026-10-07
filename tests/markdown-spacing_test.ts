const encoder = new TextEncoder();
const decoder = new TextDecoder();
const repository = new URL("../", import.meta.url);

async function nativeTask(task: string, args: string[], input = "") {
  const child = new Deno.Command("deno", {
    args: ["task", task, ...args],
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
    return await child.output();
  } finally {
    clearTimeout(deadline);
  }
}

async function format(input: string) {
  const result = await nativeTask(
    "fmt",
    ["--ext", "md", "-"],
    input,
  );
  requireSuccess(result);
  return decoder.decode(result.stdout);
}

function requireSuccess(result: Deno.CommandOutput) {
  if (!result.success) {
    throw new Error(decoder.decode(result.stderr));
  }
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

Deno.test("the declared formatter is unchanged at its fixed point", async () => {
  const input = "# Title\n\n- Parent:\n  ```text\n  sample\n  ```\n- Next\n";
  const first = await format(input);
  equal(await format(first), first);
  requireSuccess(
    await nativeTask("check", ["--ext", "md", "-"], first),
  );
});

Deno.test("tight list headings do not acquire loose-list padding", async () => {
  const input = "- Parent\n  ## Heading\n  Text.\n- Next\n";
  equal(await format(input), input);
});

Deno.test("independent blockquotes pass the declared check after formatting", async () => {
  const input = "> First quotation.\n\n> Second quotation.\n";
  const formatted = await format(input);
  equal(formatted, input);
  requireSuccess(
    await nativeTask("check", ["--ext", "md", "-"], formatted),
  );
});

Deno.test("real-file fix and check stay bound to repository policy across a conflicting nested config", async () => {
  const createdParents: string[] = [];
  let directory: string | undefined;
  const input =
    "# Title\nThis complete paragraph deliberately retains its existing long line under the owning repository formatter.\n\n\nNext paragraph.\n\n- Parent\n  ## Heading\n  Text.\n- Next\n\n> First quotation.\n\n> Second quotation.\n";
  const expected =
    "# Title\n\nThis complete paragraph deliberately retains its existing long line under the owning repository formatter.\n\nNext paragraph.\n\n- Parent\n  ## Heading\n  Text.\n- Next\n\n> First quotation.\n\n> Second quotation.\n";
  try {
    for (const parent of ["build", "build/runtime", "build/runtime/work"]) {
      try {
        await Deno.mkdir(parent);
        createdParents.push(parent);
      } catch (error) {
        if (!(error instanceof Deno.errors.AlreadyExists)) throw error;
      }
      const info = await Deno.lstat(parent);
      if (!info.isDirectory || info.isSymlink) {
        throw new Error(
          `The test output parent is not a physical directory: ${parent}`,
        );
      }
    }
    directory = await Deno.makeTempDir({
      dir: "build/runtime/work",
      prefix: "markdown-spacing-test-",
    });
    const path = `${directory}/example.md`;
    await Deno.writeTextFile(
      `${directory}/deno.jsonc`,
      '{ "fmt": { "lineWidth": 24, "proseWrap": "always" } }\n',
    );
    await Deno.writeTextFile(path, expected);
    requireSuccess(await nativeTask("check", [path]));
    equal(await Deno.readTextFile(path), expected);
    await Deno.writeTextFile(path, input);
    const refused = await nativeTask("check", [path]);
    if (refused.success) {
      throw new Error("The declared real-file check accepted invalid spacing");
    }
    equal(await Deno.readTextFile(path), input);
    requireSuccess(await nativeTask("fmt", [path]));
    equal(await Deno.readTextFile(path), expected);
    requireSuccess(await nativeTask("check", [path]));
    requireSuccess(await nativeTask("fmt", [path]));
    equal(await Deno.readTextFile(path), expected);
  } finally {
    if (directory) await Deno.remove(directory, { recursive: true });
    for (const parent of createdParents.reverse()) await Deno.remove(parent);
  }
});

Deno.test("thematic breaks use one separator on each side", async () => {
  equal(
    await format("Text.\n***\nNext.\n"),
    "Text.\n\n---\n\nNext.\n",
  );
});

Deno.test("nested blockquote separators retain their current quote depth", async () => {
  equal(
    await format("> > First.\n> >\n> >\n> > Second.\n"),
    ">> First.\n>>\n>> Second.\n",
  );
});

Deno.test("byte-exact embedded Markdown uses the original formatter ignore control", async () => {
  const input =
    "<!-- deno-fmt-ignore -->\n```markdown\n# Captured heading\nCaptured text.\n\n\nCaptured paragraph.\n```\n";
  equal(await format(input), input);
});
