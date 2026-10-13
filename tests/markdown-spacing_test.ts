const decoder = new TextDecoder();
const repository = new URL("../", import.meta.url);
const configuration = await Deno.readTextFile(new URL("deno.jsonc", repository));

async function nativeTask(
  task: string,
  directory: string,
  args: string[] = [],
  timeoutSeconds = 10,
) {
  const child = new Deno.Command("gtimeout", {
    args: [
      "--signal=KILL",
      `${timeoutSeconds}s`,
      "deno",
      "task",
      "--config",
      "./deno.jsonc",
      task,
      ...args,
    ],
    cwd: directory,
    stdin: "null",
    stdout: "piped",
    stderr: "piped",
  }).spawn();
  return await child.output();
}

async function withFixture(action: (directory: string) => Promise<void>) {
  const createdParents: string[] = [];
  let directory: string | undefined;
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
        throw new Error(`The test output parent is not a physical directory: ${parent}`);
      }
    }
    directory = await Deno.realPath(
      await Deno.makeTempDir({
        dir: "build/runtime/work",
        prefix: "markdown-spacing-test-",
      }),
    );
    await Deno.mkdir(`${directory}/provenance`);
    await Deno.mkdir(`${directory}/tests`);
    await Deno.writeTextFile(`${directory}/deno.jsonc`, configuration);
    await Deno.writeTextFile(`${directory}/AGENTS.md`, "# Fixture rules\n");
    await Deno.writeTextFile(`${directory}/README.md`, "# Fixture source\n");
    await Deno.writeTextFile(
      `${directory}/provenance/agents-installed-2026-09-30.md`,
      "# Fixture evidence\n",
    );
    await Deno.writeTextFile(`${directory}/tests/markdown-spacing_test.ts`, "export {};\n");
    await action(directory);
  } finally {
    if (directory) await Deno.remove(directory, { recursive: true });
    for (const parent of createdParents.reverse()) await Deno.remove(parent);
  }
}

async function formatAndVerify(directory: string, paths: string[], args: string[] = []) {
  requireSuccess(await nativeTask("fmt", directory, args));
  const outputs = await Promise.all(paths.map((path) => Deno.readTextFile(path)));
  requireSuccess(await nativeTask("check", directory, args));
  requireSuccess(await nativeTask("fmt", directory, args));
  for (const [index, path] of paths.entries()) {
    equal(await Deno.readTextFile(path), outputs[index]);
  }
  return outputs;
}

async function format(input: string) {
  let output = "";
  await withFixture(async (directory) => {
    const path = `${directory}/README.md`;
    await Deno.writeTextFile(path, input);
    [output] = await formatAndVerify(directory, [path]);
  });
  return output;
}

function requireSuccess(result: Deno.CommandOutput) {
  if (!result.success) {
    throw new Error(decoder.decode(result.stderr));
  }
}

function equal(actual: string, expected: string) {
  if (actual !== expected) {
    throw new Error(`Expected ${JSON.stringify(expected)}; received ${JSON.stringify(actual)}`);
  }
}

Deno.test("native task deadlines terminate owned child processes", async () => {
  await withFixture(async (directory) => {
    await Deno.writeTextFile(
      `${directory}/deno.jsonc`,
      JSON.stringify({
        tasks: {
          deadline: "deno run --allow-write=child-pid.txt linger.ts",
        },
      }),
    );
    await Deno.writeTextFile(
      `${directory}/linger.ts`,
      [
        "await Deno.writeTextFile('child-pid.txt', String(Deno.pid));",
        "console.log('owned-child-started');",
        "await new Promise((resolve) => setTimeout(resolve, 30_000));",
        "console.log('owned-child-finished');",
      ].join("\n"),
    );
    const began = performance.now();
    const result = await nativeTask("deadline", directory, [], 1);
    if (result.success || result.code !== 137 || performance.now() - began > 5_000) {
      throw new Error("The native task did not fail at its bounded deadline");
    }
    const output = decoder.decode(result.stdout);
    if (!output.includes("owned-child-started") || output.includes("owned-child-finished")) {
      throw new Error("The owned child did not execute the deadline path");
    }
    const pid = (await Deno.readTextFile(`${directory}/child-pid.txt`)).trim();
    if (!/^\d+$/.test(pid)) throw new Error("Invalid owned child identity");
    const absent = await new Deno.Command("ps", {
      args: ["-p", pid, "-o", "pid="],
      stdin: "null",
      stdout: "piped",
      stderr: "piped",
    }).output();
    if (absent.code !== 1 || absent.stdout.length || absent.stderr.length) {
      throw new Error("An owned task descendant survived its deadline");
    }
  });
});

Deno.test("front matter, headings and paragraphs have one separating blank line", async () => {
  equal(
    await format("---\ntitle: Example\n---\n# Title\nText.\n\n\nNext paragraph.\n"),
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
  for (const input of [
    "- Parent:\n  ```text\n  sample\n  ```\n- Next\n  - Nested\n",
    "# Title\n\n- Parent:\n  ```text\n  sample\n  ```\n- Next\n",
  ]) {
    equal(await format(input), input);
  }
});

Deno.test("multi-paragraph list items keep their semantic separation", async () => {
  const input = "- First paragraph.\n\n  Second paragraph.\n\n- Next item.\n";
  equal(await format(input), input);
});

Deno.test("multi-paragraph list items retain a separator before the next item", async () => {
  const input = "- Simple one\n- First paragraph.\n\n  Second paragraph.\n- Simple three\n";
  const expected = "- Simple one\n- First paragraph.\n\n  Second paragraph.\n\n- Simple three\n";
  equal(await format(input), expected);
});

Deno.test("numbered continuation lists keep their explicit paragraph boundary", async () => {
  const input = "Explanatory paragraph.\n\n4. Continue the procedure.\n5. Verify the result.\n";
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
    "Text.\n\n| A   | B   |\n| --- | --- |\n| x   | y   |\n\n> Quote.\n",
  );
});

Deno.test("file boundaries have no padding and one final newline", async () => {
  equal(await format("\n\n# Title\n\nText.\n\n\n"), "# Title\n\nText.\n");
});

Deno.test("prose spacing does not compress Python declarations inside fences", async () => {
  const input = "```python\ndef first():\n    pass\n\n\ndef second():\n    pass\n```\n";
  equal(await format(input), input);
});

Deno.test("existing prose wrapping and Chinese text are preserved", async () => {
  const input =
    "This operational paragraph deliberately retains a long line with precise source references, original wording and no forced reflow.\n\n中文内容保持原有语义，不用多余空行制造视觉层级。\n";
  equal(await format(input), input);
});

Deno.test("tight list headings do not acquire loose-list padding", async () => {
  const input = "- Parent\n  ## Heading\n  Text.\n- Next\n";
  equal(await format(input), input);
});

Deno.test("independent blockquotes pass the declared check after formatting", async () => {
  const input = "> First quotation.\n\n> Second quotation.\n";
  const formatted = await format(input);
  equal(formatted, input);
});

Deno.test(
  "real-file fix and check refuse ambient formatter, editorconfig and ignore overrides without mutation",
  async () => {
    const input =
      "# Title\nThis complete paragraph deliberately retains its existing long line under the owning repository formatter.\n\n\nNext paragraph.\n\n- Parent\n  ## Heading\n  Text.\n- Next\n\n> First quotation.\n\n> Second quotation.\n";
    const expected =
      "# Title\n\nThis complete paragraph deliberately retains its existing long line under the owning repository formatter.\n\nNext paragraph.\n\n- Parent\n  ## Heading\n  Text.\n- Next\n\n> First quotation.\n\n> Second quotation.\n";
    await withFixture(async (directory) => {
      await Deno.mkdir(`${directory}/nested`);
      await Deno.writeTextFile(`${directory}/.prettierignore`, "README.md\nnested/example.md\n");
      await Deno.writeTextFile(`${directory}/.gitignore`, "README.md\nnested/example.md\n");
      const path = `${directory}/nested/example.md`;
      await Deno.writeTextFile(
        `${directory}/nested/.prettierrc.json`,
        '{"printWidth":24,"proseWrap":"always"}\n',
      );
      await Deno.writeTextFile(
        `${directory}/nested/.editorconfig`,
        "root = true\n[*]\nmax_line_length = 24\n",
      );
      requireSuccess(await nativeTask("fmt", directory));
      await Deno.writeTextFile(path, expected);
      requireSuccess(await nativeTask("check", directory, [path]));
      equal(await Deno.readTextFile(path), expected);
      await Deno.writeTextFile(path, input);
      const refused = await nativeTask("check", directory, [path]);
      if (refused.success) throw new Error("The declared real-file check accepted invalid spacing");
      equal(await Deno.readTextFile(path), input);
      const [formatted] = await formatAndVerify(directory, [path], [path]);
      equal(formatted, expected);
    });
  },
);

Deno.test(
  "native formatter target width 100 ignores ambient configuration and preserves prose",
  async () => {
    await withFixture(async (directory) => {
      await Deno.mkdir(`${directory}/nested`);
      await Deno.writeTextFile(
        `${directory}/nested/.prettierrc.json`,
        '{"printWidth":24,"proseWrap":"always"}\n',
      );
      await Deno.writeTextFile(
        `${directory}/nested/.editorconfig`,
        "root = true\n[*]\nmax_line_length = 24\n",
      );
      await Deno.writeTextFile(
        `${directory}/.prettierignore`,
        "nested/example.ts\nnested/example.md\n",
      );
      const sourcePath = `${directory}/nested/example.ts`;
      const prosePath = `${directory}/nested/example.md`;
      const canonical =
        'export const mediumWidth = callWithValues("alpha-value", "beta-value", "gamma-value");\n';
      const narrower = [
        "export const mediumWidth = callWithValues(",
        '  "alpha-value",',
        '  "beta-value",',
        '  "gamma-value",',
        ");\n",
      ].join("\n");
      const prose =
        "# Width is a target\n\nThis deliberately long paragraph retains its existing complete line and https://example.com/a/long/original/resource/whose/identity/must/not/be/truncated.\n";
      await Deno.writeTextFile(sourcePath, canonical);
      await Deno.writeTextFile(prosePath, prose);
      const paths = [sourcePath, prosePath];
      requireSuccess(await nativeTask("check", directory, paths));
      await Deno.writeTextFile(sourcePath, narrower);
      const refused = await nativeTask("check", directory, paths);
      if (refused.success || refused.code !== 1) {
        throw new Error("The native check did not refuse the obsolete narrower layout");
      }
      equal(await Deno.readTextFile(sourcePath), narrower);
      equal(await Deno.readTextFile(prosePath), prose);
      const [source, markdown] = await formatAndVerify(directory, paths, paths);
      equal(source, canonical);
      equal(markdown, prose);
    });
  },
);

Deno.test(
  "declared default scope refuses each owned input without mutation and preserves complete sources",
  async () => {
    await withFixture(async (directory) => {
      const captured = "# Complete source\nOriginal text.\n\n\nOriginal separation.\n";
      for (const name of ["skills/publisher", "provenance/publisher-original", "references"]) {
        await Deno.mkdir(`${directory}/${name}`, { recursive: true });
      }
      const paths = [
        "skills/publisher/SKILL.md",
        "provenance/publisher-original/SKILL.md",
        "references/source.md",
      ];
      for (const path of paths) await Deno.writeTextFile(`${directory}/${path}`, captured);

      const cases = [
        {
          path: "AGENTS.md",
          input: "# Fixture rules\nOwned rules.\n\n\n",
          expected: "# Fixture rules\n\nOwned rules.\n",
        },
        {
          path: "README.md",
          input: "# Fixture source\nOwned source.\n\n\n",
          expected: "# Fixture source\n\nOwned source.\n",
        },
        {
          path: "provenance/agents-installed-2026-09-30.md",
          input: "# Fixture evidence\nReferenced acceptance.\n\n\n",
          expected: "# Fixture evidence\n\nReferenced acceptance.\n",
        },
        {
          path: "deno.jsonc",
          input: `\n${configuration}\n`,
          expected: configuration,
        },
        {
          path: "tests/markdown-spacing_test.ts",
          input: "export{}",
          expected: "export {};\n",
        },
      ];
      const ownedPaths = cases.map(({ path }) => `${directory}/${path}`);
      for (const subject of cases) {
        await Deno.writeTextFile(`${directory}/${subject.path}`, subject.expected);
      }
      requireSuccess(await nativeTask("check", directory));
      for (const subject of cases) {
        const path = `${directory}/${subject.path}`;
        await Deno.writeTextFile(path, subject.input);
        const before = await Promise.all(ownedPaths.map((path) => Deno.readTextFile(path)));
        const refused = await nativeTask("check", directory);
        if (refused.success || refused.code !== 1) {
          throw new Error(`The declared check did not refuse noncanonical ${subject.path}`);
        }
        for (const [index, path] of ownedPaths.entries()) {
          equal(await Deno.readTextFile(path), before[index]);
        }
        const formatted = await formatAndVerify(directory, ownedPaths);
        for (const [index, subject] of cases.entries()) {
          equal(formatted[index], subject.expected);
        }
      }
      for (const path of paths) equal(await Deno.readTextFile(`${directory}/${path}`), captured);
    });
  },
);

Deno.test("thematic breaks use one separator on each side", async () => {
  equal(await format("Text.\n***\nNext.\n"), "Text.\n\n---\n\nNext.\n");
});

Deno.test("nested blockquote separators retain their current quote depth", async () => {
  equal(await format("> > First.\n> >\n> >\n> > Second.\n"), "> > First.\n> >\n> > Second.\n");
});

Deno.test("byte-exact embedded Markdown uses the original formatter ignore control", async () => {
  const input =
    "<!-- prettier-ignore -->\n```markdown\n# Captured heading\nCaptured text.\n\n\nCaptured paragraph.\n```\n";
  equal(await format(input), input);
});
