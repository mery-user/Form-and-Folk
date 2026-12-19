import test from "node:test";
import assert from "node:assert/strict";
import { pieces, defaults, axes, limits } from "../src/catalogue.js";
import { pieceGeometry } from "../src/piece-geometry.js";
import { assessSpace } from "../src/space-fit.js";

test("all 40 meshes span the commissioned dimensions, including custom sizes", () => {
  for (const piece of pieces) {
    const spec = defaults(piece);
    spec.width = limits(piece.width)[1];
    spec.depth = limits(piece.depth)[0];
    const faces = pieceGeometry(piece, spec);
    assert.ok(faces.length > 5, piece.id);
    const points = faces.flatMap(f => f.points);
    for (const [axis, dim] of ["width","height","depth"].entries()) {
      const values = points.map(pt => pt[axis]);
      assert.ok(Math.abs(Math.max(...values) - Math.min(...values) - spec[dim]) < 1e-8, piece.id);
    }
  }
});

test("room check reserves clearance and reduces only oversize dimensions within the catalogue limits", () => {
  const piece = pieces.find(p => p.id === "storage-1"), spec = defaults(piece);
  const room = { width:166, depth:50, height:60, gap:3 };
  const fit = assessSpace(piece,spec,room);
  assert.equal(fit.fits,false);
  assert.deepEqual(fit.spare,{width:-20,depth:3,height:3});
  assert.deepEqual(fit.proposal,{width:160,depth:44,height:54});
  const adjusted = assessSpace(piece,{...spec,...fit.proposal},room);
  assert.equal(adjusted.fits,true);
  assert.equal(adjusted.spare.width,0);
  assert.equal(assessSpace(piece,spec,{...room,width:1}).proposal,null);
  assert.equal(assessSpace(piece,spec,{...room,gap:-1}),null);
  assert.equal(assessSpace(piece,spec,{...room,height:NaN}),null);
  const partial = assessSpace(piece,spec,{...room,width:166.4});
  assert.equal(partial.proposal.width,160);
  assert.deepEqual(axes.map(k=>spec[k]),[180,44,54]);
});
