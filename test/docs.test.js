import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { test } from "node:test";

const names = ["README.md", "README.ja.md"];
const commands = (s) =>
  [...s.matchAll(/```sh\n([\s\S]*?)```/g)].map((m) => m[1].trim());
test("both READMEs have equivalent runnable examples and valid local links", () => {
  const [english, japanese] = names.map((name) => readFileSync(name, "utf8"));
  assert.deepEqual(commands(english), commands(japanese));
  for (const [index, name] of names.entries()) {
    const content = [english, japanese][index];
    assert.match(
      content,
      /\[English\]\(README.md\) \| \[日本語\]\(README.ja.md\)/,
    );
    for (const match of content.matchAll(/\]\(([^)]+)\)/g)) {
      if (/^https?:/.test(match[1])) continue;
      assert.ok(
        existsSync(resolve(dirname(name), match[1].split("#")[0])),
        `${name}: broken link ${match[1]}`,
      );
    }
    for (const version of [
      "0.1.21",
      "24.23.0",
      "1.7.12",
      "8.30.1",
      "7.0.2",
      "2.6.10",
      "0.175.0",
    ])
      assert.ok(content.includes(version), `${name}: missing ${version}`);
  }
});
