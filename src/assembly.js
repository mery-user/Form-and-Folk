// Component origins are the lower, left, rear corners, in workshop millimetres.
export const components = {
  top: { name: "Plateau", size: [1200, 30, 600] },
  shelf: { name: "Tablette", size: [760, 18, 350] },
  side: { name: "Joue", size: [18, 450, 400] },
  leg: { name: "Pied", size: [45, 720, 45] },
  back: { name: "Fond", size: [800, 400, 8] },
  front: { name: "Façade", size: [380, 390, 18] },
  rail: { name: "Traverse", size: [900, 80, 22] },
  block: { name: "Tasseau", size: [36, 36, 450] },
};
export const blankAssembly = () => ({ mode: "free", wood: "oak", pieces: [] });
export function createPiece(type, position = {}) {
  const {
    name,
    size: [w, h, d],
  } = components[type];
  return {
    id: crypto.randomUUID(),
    type,
    name,
    w,
    h,
    d,
    x: 0,
    y: 0,
    z: 0,
    finish: "wood",
    ...position,
  };
}
export function validateAssembly(p) {
  if (!Array.isArray(p.pieces)) return "Liste de pièces illisible.";
  const ids = new Set();
  for (const piece of p.pieces) {
    if (
      !piece ||
      !Object.hasOwn(components, piece.type) ||
      typeof piece.id !== "string" ||
      !piece.id ||
      ids.has(piece.id)
    )
      return "Pièce inconnue ou dupliquée.";
    ids.add(piece.id);
    if (
      typeof piece.name !== "string" ||
      !piece.name.trim() ||
      piece.name.length > 80
    )
      return "Donnez un nom à la pièce (80 caractères maximum).";
    if (
      ![piece.w, piece.h, piece.d].every(
        (v) => Number.isInteger(v) && v >= 1 && v <= 8000,
      )
    )
      return "Chaque dimension doit être comprise entre 1 et 8 000 mm.";
    if (
      ![piece.x, piece.y, piece.z].every(
        (v) => Number.isInteger(v) && Math.abs(v) <= 20000,
      )
    )
      return "Les positions doivent être comprises entre −20 000 et 20 000 mm.";
    if (!["wood", "clay", "moss", "linen", "ink"].includes(piece.finish))
      return "Finition inconnue.";
  }
  return "";
}
export function envelope(p) {
  if (!p.pieces.length)
    return { width: 0, height: 0, depth: 0, cx: 0, cy: 0, cz: 0 };
  const range = (axis, size) => {
    let min = Infinity,
      max = -Infinity;
    for (const part of p.pieces) {
      min = Math.min(min, part[axis]);
      max = Math.max(max, part[axis] + part[size]);
    }
    return [max - min, (max + min) / 2];
  };
  const [width, cx] = range("x", "w"),
    [height, cy] = range("y", "h"),
    [depth, cz] = range("z", "d");
  return { width, height, depth, cx, cy, cz };
}
export function assemblyModel(p) {
  const size = envelope(p),
    parts = [],
    panels = [];
  for (const piece of p.pieces) {
    const { name, finish, w, h, d } = piece;
    const [length, breadth, thickness] = [w, h, d].sort((a, b) => b - a);
    let part = parts.find(
      (row) =>
        row.name === name &&
        row.finish === finish &&
        row.length === length &&
        row.depth === breadth &&
        row.thickness === thickness,
    );
    if (!part) {
      part = {
        ref: String(parts.length + 1).padStart(2, "0"),
        name,
        finish,
        length,
        depth: breadth,
        thickness,
        quantity: 0,
      };
      parts.push(part);
    }
    part.quantity++;
    panels.push({
      ...piece,
      x: piece.x + w / 2 - size.cx,
      y: piece.y + h / 2 - size.cy,
      z: piece.z + d / 2 - size.cz,
      vertical: h > w,
      ref: part.ref,
    });
  }
  return {
    size,
    parts,
    panels,
    hardware: [],
    cells: [],
    count: panels.length,
    area:
      parts.reduce((sum, r) => sum + r.quantity * r.length * r.depth, 0) / 1e6,
  };
}
export function addSupports(p, target, kind, height) {
  const legs = kind === "leg",
    w = legs ? 45 : 18,
    d = legs ? 45 : target.d;
  const inset = legs
    ? Math.min(25, Math.floor((Math.min(target.w, target.d) - 90) / 2))
    : 0;
  if (target.w < 2 * w || target.d < (legs ? 2 * d : 1))
    throw new RangeError("Ce plateau est trop petit pour ces supports.");
  const lift = Math.max(0, height - target.y),
    y = target.y + lift - height;
  const pieces = p.pieces.map((piece) => ({ ...piece, y: piece.y + lift }));
  for (const x of [target.x + inset, target.x + target.w - inset - w]) {
    for (const z of legs
      ? [target.z + inset, target.z + target.d - inset - d]
      : [target.z]) {
      pieces.push(createPiece(kind, { x, y, z, w, h: height, d }));
    }
  }
  return { ...p, pieces };
}
export function overlaps(a, b) {
  return (
    a.id !== b.id &&
    a.x < b.x + b.w &&
    a.x + a.w > b.x &&
    a.y < b.y + b.h &&
    a.y + a.h > b.y &&
    a.z < b.z + b.d &&
    a.z + a.d > b.z
  );
}
