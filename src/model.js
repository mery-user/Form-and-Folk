import { assemblyModel, validateAssembly } from "./assembly.js";
export const woods = {
  oak: { name: "Chêne naturel", color: "#cfaa7c" },
  walnut: { name: "Noyer", color: "#916d53" },
  ash: { name: "Frêne clair", color: "#dfcfae" },
};
export const example = Object.freeze({
  width: 1200,
  height: 1800,
  depth: 350,
  thickness: 18,
  shelves: 4,
  wood: "oak",
});
export const bounds = {
  width: [100, 4000],
  height: [100, 4000],
  depth: [80, 1200],
  shelves: [0, 15],
};
export const thicknesses = [12, 15, 18, 20, 22, 25, 30];
export function validate(p) {
  if (!p || typeof p !== "object") return "Configuration illisible.";
  if (
    p.photo !== undefined &&
    (typeof p.photo !== "string" ||
      !/^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/.test(p.photo))
  )
    return "Référence photo invalide.";
  if (p.placement !== undefined) {
    const v = p.placement;
    if (
      !v ||
      ![v.x, v.y, v.scale, v.angle].every(Number.isFinite) ||
      Math.min(v.x, v.y) < 0 ||
      Math.max(v.x, v.y) > 1 ||
      v.scale < 15 ||
      v.scale > 120 ||
      Math.abs(v.angle) > 85
    )
      return "Placement photo invalide.";
  }
  if (p.mode === "free")
    return Object.hasOwn(woods, p.wood)
      ? validateAssembly(p)
      : "Essence inconnue.";
  const labels = {
    width: "La largeur",
    height: "La hauteur",
    depth: "La profondeur",
    shelves: "Le nombre de tablettes",
  };
  for (const [key, [min, max]] of Object.entries(bounds)) {
    if (!Number.isInteger(p[key]) || p[key] < min || p[key] > max)
      return (
        labels[key] + " doit être un entier entre " + min + " et " + max + "."
      );
  }
  if (!thicknesses.includes(p.thickness))
    return "Épaisseur de panneau non disponible.";
  if (!Object.hasOwn(woods, p.wood)) return "Essence de bois inconnue.";
  const columns = p.columns ?? 1,
    feet = p.feet ?? 0;
  if (!Number.isInteger(columns) || columns < 1 || columns > 5)
    return "Choisissez de 1 à 5 colonnes.";
  if (![0, 80, 100, 140].includes(feet)) return "Hauteur de pieds inconnue.";
  if (p.width <= (columns + 1) * p.thickness)
    return "Les séparations occupent toute la largeur.";
  if (p.height - feet <= (p.shelves + 2) * p.thickness)
    return "Les panneaux occupent toute la hauteur. Retirez une tablette ou augmentez la hauteur.";
  const bayWidth = (p.width - (columns + 1) * p.thickness) / columns;
  const bayHeight =
    (p.height - feet - (p.shelves + 2) * p.thickness) / (p.shelves + 1);
  if (
    p.cells != null &&
    (typeof p.cells !== "object" || Array.isArray(p.cells))
  )
    return "Composition illisible.";
  for (const [key, cell] of Object.entries(p.cells || {})) {
    if (
      !/^\d+:\d+$/.test(key) ||
      !cell ||
      !["door", "drawer", "open"].includes(cell.kind) ||
      !["wood", "clay", "moss", "linen", "ink"].includes(
        cell.finish ?? "wood",
      ) ||
      !["brass", "black", "push"].includes(cell.handle ?? "brass")
    )
      return "Composition de case inconnue.";
    const [col, row] = key.split(":").map(Number);
    if (col >= columns || row > p.shelves) continue;
    if (cell.kind !== "open" && Math.min(bayWidth, bayHeight) <= 16)
      return "Case trop petite pour une façade.";
    if (
      cell.kind === "drawer" &&
      (bayWidth <= 2 * p.thickness + 26 ||
        bayHeight <= 40 ||
        p.depth <= 2 * p.thickness + 26)
    )
      return "Cette case est trop petite pour un tiroir.";
  }
  return "";
}
// y is measured from the centre of the overall envelope, including the feet.
export function build(p) {
  const error = validate(p);
  if (error) throw new RangeError(error);
  if (p.mode === "free") return assemblyModel(p);
  const { width: w, height: h, depth: d, thickness: t, shelves: n } = p;
  const cols = p.columns ?? 1,
    feet = p.feet ?? 0,
    body = h - feet,
    span = w - 2 * t;
  const gap = (body - (n + 2) * t) / (n + 1),
    bay = (span - (cols - 1) * t) / cols;
  const bottom = -h / 2 + feet,
    panels = [],
    hardware = [],
    cells = [],
    parts = [];
  function board(
    name,
    x,
    y,
    z,
    width,
    height,
    depth,
    orientation = "flat",
    style = {},
  ) {
    const [length, breadth, gauge] =
      orientation === "upright"
        ? [height, depth, width]
        : orientation === "front"
          ? [height, width, depth]
          : [width, depth, height];
    const finish = style.finish ?? "wood";
    let part = parts.find(
      (r) =>
        r.name === name &&
        r.length === length &&
        r.depth === breadth &&
        r.thickness === gauge &&
        r.finish === finish,
    );
    if (!part) {
      part = {
        ref: String(parts.length + 1).padStart(2, "0"),
        name,
        length,
        depth: breadth,
        thickness: gauge,
        quantity: 0,
        finish,
      };
      parts.push(part);
    }
    part.quantity++;
    panels.push({
      ref: part.ref,
      x,
      y,
      z,
      w: width,
      h: height,
      d: depth,
      vertical: orientation !== "flat",
      ...style,
    });
  }
  for (const side of [-1, 1])
    board(
      "Montants latéraux",
      (side * (w - t)) / 2,
      feet / 2,
      0,
      t,
      body,
      d,
      "upright",
    );
  board("Panneau supérieur", 0, (h - t) / 2, 0, span, t, d);
  board("Panneau inférieur", 0, bottom + t / 2, 0, span, t, d);
  for (let row = 1; row <= n; row++)
    board(
      "Tablettes intérieures",
      0,
      bottom + t / 2 + row * (gap + t),
      0,
      span,
      t,
      d,
    );
  for (let row = 0; row <= n; row++) {
    const y = bottom + t + gap / 2 + row * (gap + t);
    for (let col = 0; col < cols; col++) {
      const x = -w / 2 + t + bay / 2 + col * (bay + t),
        key = col + ":" + row;
      if (col > 0)
        board("Séparations", x - (bay + t) / 2, y, 0, t, gap, d, "upright");
      cells.push({ key, x, y, w: bay, h: gap, z: d / 2 });
      const cell = p.cells?.[key];
      if (!cell || cell.kind === "open") continue;
      const drawer = cell.kind === "drawer",
        style = { cell: key, finish: cell.finish ?? "wood" };
      board(
        drawer ? "Façade de tiroir" : "Porte",
        x,
        y,
        (d - t) / 2,
        bay - 4,
        gap - 4,
        t,
        "front",
        style,
      );
      if (drawer) {
        const box = bay - 24,
          boxHeight = Math.min(gap - 18, 200),
          boxDepth = d - t - 20,
          base = y - gap / 2 + 8,
          z = 10 - t / 2;
        board("Fond de tiroir", x, base + 3, z, box, 6, boxDepth);
        for (const side of [-1, 1])
          board(
            "Joues de tiroir",
            x + (side * (box - t)) / 2,
            base + 6 + boxHeight / 2,
            z,
            t,
            boxHeight,
            boxDepth,
            "upright",
          );
        board(
          "Dos de tiroir",
          x,
          base + 6 + boxHeight / 2,
          z - (boxDepth - t) / 2,
          box - 2 * t,
          boxHeight,
          t,
          "front",
        );
      }
      const handle = cell.handle ?? "brass";
      if (handle !== "push") {
        const bar = handle === "brass",
          len = Math.min(100, bay * 0.5);
        hardware.push({
          x: drawer ? x : x + bay * 0.25,
          y: drawer ? y : y + gap * 0.22,
          z: d / 2 + 9,
          w: bar ? len : Math.min(22, bay * 0.25),
          h: Math.min(bar ? 9 : 22, gap * 0.25),
          d: 18,
          color: bar ? "#ab8854" : "#353732",
          cell: key,
        });
      }
    }
  }
  if (feet) {
    const leg = Math.min(40, w / 5, d / 5);
    for (const sx of [-1, 1])
      for (const sz of [-1, 1])
        board(
          "Pieds",
          sx * (w / 2 - leg),
          -h / 2 + feet / 2,
          sz * (d / 2 - leg),
          leg,
          feet,
          leg,
          "upright",
        );
  }
  return {
    parts,
    panels,
    hardware,
    cells,
    gap,
    count: panels.length,
    area: parts.reduce((s, r) => s + r.quantity * r.length * r.depth, 0) / 1e6,
  };
}
