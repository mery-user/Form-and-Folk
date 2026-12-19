import test from "node:test";
import assert from "node:assert/strict";
import { access } from "node:fs/promises";
import { artisans, defaults, pieces, price, validSpec } from "../src/catalogue.js";

test("each reference has its own local image, valid specification and multiple qualified makers", async () => {
  assert.equal(pieces.length, 40);
  assert.equal(new Set(pieces.map(p => p.photo)).size, 40);
  for (const piece of pieces) {
    await access(new URL(".." + piece.photo, import.meta.url));
    const spec = defaults(piece);
    assert.ok(validSpec(piece, spec));
    assert.equal(price(piece, spec), piece.base);
    assert.ok(artisans.filter(m => m.crafts.includes(piece.craft)).length >= 2);
    assert.ok(!validSpec(piece, { ...spec, width: 0 }));
    assert.ok(!validSpec(piece, { ...spec, material: "unknown" }));
  }
});
