import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { sourceRectangles } from "../mods/fay-tactics-atelier/art.js";
import { generatedArt } from "../mods/fay-tactics-atelier/art-data.js";
import { project } from "../mods/fay-tactics-atelier/model.js";
import { buildScene, geometry } from "../mods/fay-tactics-atelier/scene.js";
import fixture from "./fixture.json" with { type: "json" };

test("generated original art has bounded, complete native pixel data", () => {
  for (const kind of ["terrain", "portrait"]) {
    const asset = generatedArt[kind],
      rects = sourceRectangles(kind);
    assert.ok(rects.length > 1000);
    assert.ok(asset.palette.length <= 74);
    let area = 0;
    for (const [x, y, w, h, color] of rects) {
      assert.ok([x, y, w, h].every(Number.isFinite));
      assert.ok(
        w > 0 &&
          h > 0 &&
          x >= 0 &&
          y >= 0 &&
          x + w <= asset.width &&
          y + h <= asset.height,
      );
      assert.match(color, /^#[0-9a-f]{6}$/);
      area += w * h;
    }
    if (kind === "terrain") assert.equal(area, asset.width * asset.height);
    else
      assert.ok(
        area < asset.width * asset.height &&
          area > (asset.width * asset.height) / 2,
      );
  }
  assert.equal(generatedArt.terrain.width, 288);
  assert.equal(generatedArt.terrain.height, 216);
  assert.equal(generatedArt.portrait.width, 128);
  assert.equal(generatedArt.portrait.height, 128);
  const source = readFileSync("mods/fay-tactics-atelier/art-data.js", "utf8");
  assert.equal(
    source,
    `export const generatedArt = ${JSON.stringify(generatedArt)};\n`,
  );
});
test("shared scene keeps terminal boundary, dynamic message and exact hit identities", () => {
  const data = project(
      fixture.spaces,
      fixture.agents,
      fixture.machines,
      fixture.scopeName,
    ),
    scene = buildScene(data);
  assert.equal(scene.width, 640);
  assert.equal(geometry.width, 640);
  assert.ok(
    scene.items.every((p) => Number.isFinite(p.x) && Number.isFinite(p.y)),
  );
  for (const item of scene.items) {
    if (item.kind !== "text")
      assert.ok(
        item.x >= 0 &&
          item.x + item.w <= scene.width &&
          item.y >= 0 &&
          item.y + item.h <= scene.height,
      );
  }
  const hits = scene.items.filter((p) => p.kind === "hit" && p.address);
  assert.deepEqual(
    hits.map((p) => p.id).sort(),
    data.rows.flatMap((a) => [`map-${a.address}`, `unit-${a.address}`]).sort(),
  );
  assert.ok(
    scene.items.some((p) => p.kind === "text" && p.text === "INPUT REQUIRED"),
  );
  assert.ok(
    scene.items.some(
      (p) => p.kind === "text" && p.text.includes("入力待ち 1件"),
    ),
  );
});
