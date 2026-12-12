import assert from "node:assert/strict";
import { test } from "node:test";
import { violations } from "../scripts/public-boundary.mjs";

test("public boundary rejects private paths, images and unexpected files", () => {
  assert.ok(
    violations("docs/example.md", ["", "Users", "sample", "secret"].join("/"))
      .length,
  );
  assert.ok(violations("test/session.png", "").length);
  assert.ok(violations(".local/state.json", "").length);
  assert.deepEqual(violations("test/fixture.json", '{"address":"demo-1"}'), []);
});
