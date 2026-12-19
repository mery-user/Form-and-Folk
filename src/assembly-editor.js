import {
  components,
  createPiece,
  addSupports,
  overlaps,
  validateAssembly,
} from "./assembly.js";
import { finishes } from "./collection.js";

export function createAssemblyEditor({ getConfig, commit, select, notify }) {
  const el = (id) => document.getElementById(id);
  let active = null;
  const piece = () => getConfig().pieces.find((p) => p.id === active);
  function change(next, id = active) {
    const msg = validateAssembly(next);
    if (msg) {
      notify(msg);
      render(active);
      return;
    }
    commit(next, id);
  }
  function edit(values) {
    if (!piece()) return;
    const cfg = getConfig();
    change({
      ...cfg,
      pieces: cfg.pieces.map((p) =>
        p.id === active ? { ...p, ...values } : p,
      ),
    });
  }
  function add(type) {
    const cfg = getConfig(),
      base = piece();
    const item = createPiece(type);
    if (base) {
      Object.assign(item, { x: base.x, y: base.y + base.h, z: base.z });
      if (type === "shelf") {
        const sides = cfg.pieces
          .filter((p) => p.type === "side")
          .sort((a, b) => a.x - b.x);
        const left = sides[0],
          right = sides.at(-1);
        if (
          left &&
          right.x > left.x + left.w &&
          left.y === right.y &&
          left.z === right.z
        ) {
          Object.assign(item, {
            x: left.x + left.w,
            w: right.x - left.x - left.w,
            y: left.y + Math.floor((Math.min(left.h, right.h) - item.h) / 2),
            z: left.z,
            d: Math.min(left.d, right.d),
          });
        }
      }
    }
    change({ ...cfg, pieces: [...cfg.pieces, item] }, item.id);
  }
  for (const [type, info] of Object.entries(components)) {
    const b = document.createElement("button");
    b.type = "button";
    b.dataset.add = type;
    const ico = document.createElement("i");
    ico.className = "block-icon " + type;
    ico.setAttribute("aria-hidden", "true");
    b.append(ico, info.name);
    b.onclick = () => add(type);
    el("piece-palette").append(b);
  }
  el("first-piece").onclick = () => add("top");
  for (const [key, label] of Object.entries({
    w: "Largeur",
    h: "Hauteur",
    d: "Profondeur",
    x: "Gauche X",
    y: "Base Y",
    z: "Arrière Z",
  })) {
    const axis = "xyz".includes(key),
      field = document.createElement("label"),
      input = document.createElement("input");
    input.type = "number";
    input.step = 1;
    input.id = "piece-" + key;
    input.required = true;
    input.min = axis ? -20000 : 1;
    input.max = axis ? 20000 : 8000;
    field.append(label, input);
    el(axis ? "piece-coords" : "piece-dims").append(field);
    input.onchange = () => {
      if (input.reportValidity()) edit({ [key]: input.valueAsNumber });
      else render(active);
    };
  }
  for (const [k, f] of Object.entries(finishes))
    el("piece-finish").add(new Option(f.name, k));
  el("piece-finish").onchange = (e) => edit({ finish: e.target.value });
  el("piece-name").onchange = (e) => edit({ name: e.target.value.trim() });
  el("piece-select").onchange = (e) => select(e.target.value);
  el("turn-flat").onclick = () => edit({ w: piece().d, d: piece().w });
  el("turn-up").onclick = () => edit({ w: piece().h, h: piece().w });
  el("piece-remove").onclick = () => {
    const cfg = getConfig();
    change({ ...cfg, pieces: cfg.pieces.filter((p) => p.id !== active) }, null);
  };
  el("piece-copy").onclick = () => {
    const cfg = getConfig(),
      p = piece(),
      copy = { ...p, id: crypto.randomUUID(), x: p.x + p.w };
    change({ ...cfg, pieces: [...cfg.pieces, copy] }, copy.id);
  };
  for (const [id, kind] of [
    ["four-legs", "leg"],
    ["two-sides", "side"],
  ]) {
    el(id).onclick = () => {
      const input = el("support-height");
      if (!input.reportValidity()) return;
      try {
        change(addSupports(getConfig(), piece(), kind, input.valueAsNumber));
      } catch (e) {
        notify(e.message);
      }
    };
  }
  function render(id) {
    const cfg = getConfig();
    active =
      cfg.pieces.find((p) => p.id === id)?.id ?? cfg.pieces.at(-1)?.id ?? null;
    const p = piece();
    el("piece-detail").hidden = !p;
    el("empty-scene").hidden = !!p;
    el("move-tool").hidden = !p;
    if (p) {
      el("piece-select").replaceChildren(
        ...cfg.pieces.map(
          (obj, i) => new Option(i + 1 + ". " + obj.name, obj.id),
        ),
      );
      el("piece-select").value = active;
      el("piece-name").value = p.name;
      for (const key of ["w", "h", "d", "x", "y", "z"])
        el("piece-" + key).value = p[key];
      el("piece-finish").value = p.finish;
      el("supports").hidden = !["top", "shelf"].includes(p.type);
      const collision = cfg.pieces.find((other) => overlaps(p, other));
      el("intersection").textContent = collision
        ? "Chevauchement avec la pièce « " + collision.name + " »."
        : "";
    }
    return active;
  }
  return {
    render,
    move: (key, delta) => {
      active = key;
      const p = piece();
      if (p) edit({ x: p.x + delta.x, y: p.y + delta.y, z: p.z + delta.z });
    },
  };
}
