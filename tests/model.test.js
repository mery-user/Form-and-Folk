import test from "node:test";
import assert from "node:assert/strict";
import { build, example, validate } from "../src/model.js";

test("les tablettes sont prises entre les deux montants", () => {
  for (const [width, length] of [
    [1200, 1164],
    [1000, 964],
  ]) {
    const m = build({ ...example, width, shelves: 2 });
    assert.equal(m.count, 6);
    assert.equal(m.parts.at(-1).length, length);
    assert.equal(
      m.panels.filter((p) => !p.vertical).every((p) => p.w === length),
      true,
    );
  }
});
test("chaque ouverture a la même hauteur libre", () => {
  const m = build(example);
  const boards = m.panels.filter((p) => !p.vertical).sort((a, b) => a.y - b.y);
  for (let i = 1; i < boards.length; i++)
    assert.ok(
      Math.abs(boards[i].y - boards[i - 1].y - example.thickness - m.gap) <
        1e-9,
    );
});
test("sans tablette le caisson conserve quatre panneaux", () => {
  const m = build({ ...example, shelves: 0 });
  assert.equal(m.count, 4);
  assert.equal(m.parts.length, 3);
  assert.equal(m.area, ((2 * 1800 + 2 * 1164) * 350) / 1e6);
});
test("dimensions impossibles et données incomplètes rejetées", () => {
  for (const p of [
    { height: 100, shelves: 4 },
    { shelves: -1 },
    { width: NaN },
    { depth: 10 },
    { thickness: 0 },
    { wood: "?" },
  ]) {
    assert.ok(validate({ ...example, ...p }));
    assert.throws(() => build({ ...example, ...p }), RangeError);
  }
});

test("chaque séparation et façade correspond à une pièce et à sa finition", () => {
  const p = {
    ...example,
    columns: 3,
    shelves: 1,
    feet: 100,
    cells: {
      "0:0": { kind: "door", finish: "moss", handle: "push" },
      "1:1": { kind: "drawer", finish: "ink", handle: "black" },
    },
  };
  const m = build(p);
  assert.equal(m.cells.length, 6);
  assert.equal(m.hardware.length, 1);
  assert.equal(m.parts.find((r) => r.name === "Séparations").quantity, 4);
  const door = m.parts.find((r) => r.name === "Porte");
  assert.equal(door.finish, "moss");
  assert.equal(door.depth, (p.width - 4 * p.thickness) / 3 - 4);
  assert.equal(m.parts.find((r) => r.name === "Pieds").length, 100);
  assert.equal(m.parts.find((r) => r.name === "Joues de tiroir").quantity, 2);
  assert.equal(
    m.parts.reduce((n, r) => n + r.quantity, 0),
    m.panels.length,
  );
});
test("les cases hors de la grille ne sont ni fabriquées ni facturées", () => {
  const m = build({
    ...example,
    shelves: 0,
    cells: { "0:3": { kind: "drawer", finish: "wood" } },
  });
  assert.equal(m.count, 4);
  assert.equal(m.hardware.length, 0);
});
test("les pieds, la quincaillerie et les panneaux doivent tenir dans le meuble", () => {
  assert.ok(validate({ ...example, height: 100, feet: 140 }));
  assert.ok(validate({ ...example, width: 100, columns: 5 }));
  assert.ok(
    validate({
      ...example,
      width: 100,
      columns: 2,
      cells: { "0:0": { kind: "drawer" } },
    }),
  );
});
