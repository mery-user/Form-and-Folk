import test from "node:test";
import assert from "node:assert/strict";
import {
  blankAssembly,
  createPiece,
  addSupports,
  overlaps,
} from "../src/assembly.js";
import { build, validate } from "../src/model.js";

test("l'établi vide reste vide après sérialisation", () => {
  const p = JSON.parse(JSON.stringify(blankAssembly()));
  assert.equal(validate(p), "");
  const model = build(p);
  assert.equal(model.count, 0);
  assert.equal(model.area, 0);
  assert.equal(model.size.width, 0);
});
test("un plateau et quatre pieds forment une table de 750 mm de haut", () => {
  const first = createPiece("top"),
    p = addSupports({ ...blankAssembly(), pieces: [first] }, first, "leg", 720);
  const m = build(p);
  assert.equal(m.count, 5);
  assert.deepEqual(
    [m.size.width, m.size.height, m.size.depth],
    [1200, 750, 600],
  );
  assert.equal(m.parts.length, 2);
  assert.equal(m.parts[1].quantity, 4);
  assert.equal(first.y, 0);
  assert.ok(p.pieces.every((a) => !p.pieces.some((b) => overlaps(a, b))));
});
test("meuble bas avec tablette entre deux joues", () => {
  const first = createPiece("top", { w: 1500, d: 400, h: 24 });
  const p = addSupports(
    { ...blankAssembly(), pieces: [first] },
    first,
    "side",
    420,
  );
  p.pieces.push(createPiece("shelf", { x: 18, y: 200, w: 1464, d: 400 }));
  const m = build(p);
  assert.equal(m.count, 4);
  assert.equal(m.size.height, 444);
  assert.equal(m.size.width, 1500);
  assert.ok(p.pieces.every((a) => !p.pieces.some((b) => overlaps(a, b))));
});
test("déplacer tout le meuble conserve sa fiche et sa géométrie centrée", () => {
  const a = {
    ...blankAssembly(),
    pieces: [createPiece("top"), createPiece("side", { y: 30, x: 500 })],
  };
  const b = {
    ...a,
    pieces: a.pieces.map((p) => ({
      ...p,
      x: p.x - 350,
      y: p.y + 900,
      z: p.z + 11,
    })),
  };
  assert.deepEqual(build(a).parts, build(b).parts);
  assert.deepEqual(build(a).panels, build(b).panels);
});
test("deux finitions distinctes ont deux références et une identité dupliquée est refusée", () => {
  const a = createPiece("side"),
    b = createPiece("side", { x: 18, finish: "ink" });
  assert.equal(build({ ...blankAssembly(), pieces: [a, b] }).parts.length, 2);
  assert.ok(validate({ ...blankAssembly(), pieces: [a, a] }));
});
