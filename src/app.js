import { openMarket } from "./market.js";
import { blankAssembly, envelope } from "./assembly.js";
import { createAssemblyEditor } from "./assembly-editor.js";
import { build, example, thicknesses, validate, woods } from "./model.js";
import {
  templates,
  nameOf,
  cellOf,
  layouts,
  handles,
  finishes,
} from "./collection.js";
import { roomPreview } from "./room.js";
import { Viewer } from "./viewer.js";
import { loadIcons } from "./icons.js";
import {
  lastProject,
  listProjects,
  storeProject,
  remember,
} from "./projects.js";

loadIcons();
const el = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat("fr-FR");
const areaFormat = new Intl.NumberFormat("fr-FR", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});
const fields = ["width", "height", "depth", "thickness", "shelves"];
const modal = el("modal"),
  content = el("modal-content");
let selected = "0:0";
const past = [],
  future = [];
let current = null,
  config = { ...example },
  dirty = false,
  valid = true,
  toastTimer;
const freeEditor = createAssemblyEditor({
  getConfig: () => config,
  notify: toast,
  commit: (next, id) => {
    selected = id;
    applyConfig(next);
  },
  select: (id) => {
    selected = id;
    render();
  },
});
const viewer = new Viewer(
  el("canvas"),
  (z) => {
    el("zoom").textContent = Math.round(z * 100) + " %";
    el("zoom-in").disabled = z >= 1.8;
    el("zoom-out").disabled = z <= 0.6;
  },
  {
    onMove: (id, delta) => freeEditor.move(id, delta),
    onPick: (key) => {
      if (valid) {
        selected = key;
        showPanel("compose");
        render();
      }
    },
  },
);
function toast(text) {
  el("toast").textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (el("toast").textContent = ""), 3200);
}
function element(tag, text, cls) {
  const node = document.createElement(tag);
  node.textContent = text;
  if (cls) node.className = cls;
  return node;
}
function button(text, cls, action) {
  const node = element("button", text, cls);
  node.type = "button";
  node.addEventListener("click", action);
  return node;
}
function showDialog(title) {
  modal.classList.remove("room-dialog", "market-dialog");
  el("modal-title").textContent = title;
  content.replaceChildren();
  if (!modal.open) modal.showModal();
}
el("close").onclick = () => modal.close();

function setFields() {
  if (config.mode !== "free")
    for (const key of fields) el(key).value = config[key];
  el("columns").value = config.columns ?? 1;
  el("feet").value = config.feet ?? 0;
  for (const node of el("woods").children)
    node.setAttribute("aria-pressed", node.dataset.wood === config.wood);
}
function render() {
  const free = config.mode === "free",
    empty = free && !config.pieces.length;
  const wasFree = document.body.classList.contains("free-mode");
  document.body.classList.toggle("free-mode", free);
  document.querySelector('[data-panel="sizes"]').hidden = free;
  document.querySelector('[data-panel="compose"]').textContent = free
    ? "Assemblage"
    : "Composition";
  if (free !== wasFree) {
    showPanel("compose");
    viewer.moveMode = false;
    el("move-tool").setAttribute("aria-pressed", "false");
  }
  if (!free) {
    el("empty-scene").hidden = true;
    el("move-tool").hidden = true;
  }
  const error = validate(config);
  valid = !error;
  el("error").hidden = valid;
  el("error").textContent = error;
  el("save").disabled = !valid;
  el("room").disabled = !valid || empty;
  el("print").disabled = !valid || empty;
  el("minus").disabled = config.shelves <= 0;
  el("plus").disabled = config.shelves >= 15;
  el("project-title").textContent = current?.name || nameOf(config);
  el("undo").disabled = !past.length;
  el("redo").disabled = !future.length;
  for (const item of el("templates").children)
    item.setAttribute("aria-pressed", item.dataset.type === config.template);
  el("reference").hidden = !config.photo;
  if (config.photo) {
    if (el("reference-image").getAttribute("src") !== config.photo)
      el("reference-image").src = config.photo;
  } else el("reference-image").removeAttribute("src");
  el("status").textContent = current
    ? dirty
      ? "Modifié"
      : "Enregistré"
    : "Brouillon";
  if (!valid) {
    el("view-label").textContent = "Dernière vue valide";
    el("area").textContent = "—";
    el("hardware-summary").textContent = "";
    el("parts").replaceChildren();
    el("count").textContent = "Dimensions à corriger";
    el("measure").textContent = "Aperçu en attente";
    el("print-info").textContent = error;
    return;
  }
  const model = build(config);
  el("view-label").textContent = viewer.front ? "Vue de face" : "Perspective";
  if (free) selected = freeEditor.render(selected);
  else syncEditor(model);
  viewer.selected = selected;
  viewer.update(config, model, woods[config.wood].color);
  const fittings = new Map();
  for (const { key } of model.cells) {
    const cell = cellOf(config, key);
    if (cell.kind === "open") continue;
    fittings.set(cell.handle, (fittings.get(cell.handle) || 0) + 1);
  }
  el("hardware-summary").textContent = [...fittings]
    .map(([k, v]) => handles[k] + " × " + v)
    .join(" · ");
  el("area").textContent = areaFormat.format(model.area) + " m²";
  const size = model.size || config;
  el("measure").textContent = empty
    ? "Aucune pièce"
    : [size.width, size.height, size.depth]
        .map((x) => fmt.format(x))
        .join(" × ") + " mm";
  el("count").textContent =
    model.count + (model.count === 1 ? " pièce" : " pièces");
  el("parts").replaceChildren(
    ...model.parts.map((part) => {
      const row = document.createElement("tr");
      const ref = document.createElement("td");
      ref.append(element("span", part.ref, "ref"));
      row.append(ref);
      for (const value of [
        part.name,
        part.quantity,
        part.length,
        part.depth,
        part.thickness,
        part.finish === "wood"
          ? woods[config.wood].name
          : finishes[part.finish].name,
      ]) {
        row.append(
          element("td", typeof value === "number" ? fmt.format(value) : value),
        );
      }
      return row;
    }),
  );
  el("print-info").textContent =
    "Form & Folk · " +
    woods[config.wood].name +
    " · " +
    el("measure").textContent +
    " · Surface nette : " +
    el("area").textContent +
    (free
      ? " · Assemblage libre."
      : " · Assemblage entre montants, sans fond.");
}
function applyConfig(next) {
  past.push(config);
  if (past.length > 45) past.shift();
  future.length = 0;
  config = next;
  setFields();
  dirty = true;
  render();
}
function update(key, value) {
  if (Object.is(config[key], value)) return;
  // Preserve the insertion point while the user is typing a dimension.
  past.push(config);
  if (past.length > 45) past.shift();
  future.length = 0;
  config = { ...config, [key]: value };
  dirty = true;
  render();
}
for (const t of thicknesses)
  el("thickness").add(new Option(t + " mm", String(t)));
for (const [key, wood] of Object.entries(woods)) {
  const node = button(wood.name, "wood", () => {
    update("wood", key);
    setFields();
  });
  node.dataset.wood = key;
  node.setAttribute("aria-label", wood.name);
  node.style.setProperty("--wood", wood.color);
  node.prepend(document.createElement("span"));
  el("woods").append(node);
}
for (const key of fields) {
  el(key).addEventListener("input", () =>
    update(key, el(key).value === "" ? NaN : Number(el(key).value)),
  );
}
function step(delta) {
  const n = Number.isFinite(config.shelves) ? config.shelves : 0;
  el("shelves").value = Math.max(0, Math.min(15, n + delta));
  update("shelves", Number(el("shelves").value));
}
el("minus").onclick = () => step(-1);
el("plus").onclick = () => step(1);
function setView(front) {
  viewer.front = front;
  el("view-3d").setAttribute("aria-pressed", !front);
  el("view-front").setAttribute("aria-pressed", front);
  el("gesture").textContent = front
    ? "Élévation de face"
    : "Glisser pour pivoter";
  render();
}
el("view-front").onclick = () => setView(true);
el("view-3d").onclick = () => setView(false);
el("zoom-out").onclick = () => viewer.setZoom(viewer.zoom - 0.1);
el("zoom-in").onclick = () => viewer.setZoom(viewer.zoom + 0.1);
el("reset").onclick = () => {
  viewer.reset();
  setView(false);
};
el("dimensions-toggle").onclick = (e) => {
  viewer.dimensions = !viewer.dimensions;
  e.currentTarget.setAttribute("aria-pressed", viewer.dimensions);
  viewer.draw();
};
function loadProject(p, initial = templates.buffet.config) {
  current = p;
  config = { ...(p?.config || initial) };
  selected = "0:0";
  past.length = 0;
  future.length = 0;
  dirty = false;
  setFields();
  viewer.reset();
  setView(false);
  if (p) {
    try {
      remember(p.id);
    } catch {
      toast("La mémoire locale est indisponible.");
    }
  }
}
function switchProject(p, initial) {
  if (!dirty) {
    modal.close();
    loadProject(p, initial);
    return;
  }
  showDialog("Quitter le projet en cours ?");
  content.append(
    element(
      "p",
      "Les modifications non enregistrées seront perdues.",
      "modal-copy",
    ),
  );
  const actions = element("div", "", "modal-actions");
  actions.append(
    button("Revenir", "btn", () => modal.close()),
    button("Quitter le projet", "btn primary", () => {
      modal.close();
      loadProject(p, initial);
    }),
  );
  content.append(actions);
}
el("projects").onclick = () => {
  showDialog("Mes projets");
  let items;
  try {
    items = listProjects();
  } catch {
    content.append(
      element("p", "Le navigateur bloque la sauvegarde locale.", "modal-copy"),
    );
    return;
  }
  if (!items.length)
    content.append(
      element(
        "p",
        "Vos projets enregistrés dans ce navigateur apparaîtront ici.",
        "modal-copy",
      ),
    );
  for (const item of items) {
    const row = button("", "project-row", () => switchProject(item));
    const caption = element("span", item.name);
    row.append(caption);
    caption.append(
      element(
        "small",
        woods[item.config.wood].name +
          " · " +
          (item.config.mode === "free"
            ? envelope(item.config).width
            : item.config.width) +
          " × " +
          (item.config.mode === "free"
            ? envelope(item.config).height
            : item.config.height) +
          " mm",
      ),
    );
    row.prepend(thumbnail(item.config));
    content.append(row);
  }
  content.append(
    button("Nouveau projet", "btn", () => switchProject(null, blankAssembly())),
  );
};
el("artisans").onclick = () => {
  showDialog("Artisans du meuble");
  modal.classList.add("market-dialog");
  const free = config.mode === "free";
  const size = free ? envelope(config) : config;
  const project = valid && (!free || config.pieces.length) ? {
    name: current?.name || nameOf(config),
    detail: [size.width, size.height, size.depth].join(" × ") + " mm · " + woods[config.wood].name,
    category: free ? "custom" : "storage",
  } : null;
  openMarket(content, project);
};
el("atelier").onclick = () => window.scrollTo({ top: 0, behavior: "smooth" });
el("save").onclick = () => {
  if (!valid) return;
  showDialog("Enregistrer le projet");
  const form = document.createElement("form");
  const label = element("label", "Nom du projet");
  const input = document.createElement("input");
  input.className = "name-input";
  input.required = true;
  input.maxLength = 80;
  input.value = current?.name || nameOf(config);
  label.append(input);
  const submit = element("button", "Enregistrer", "btn primary");
  form.append(
    label,
    element("p", "Enregistrement local sur ce navigateur.", "modal-copy"),
    submit,
  );
  let copy = false;
  if (current) {
    const duplicate = button("Enregistrer une copie", "btn", () => {
      copy = true;
      form.requestSubmit();
      copy = false;
    });
    form.append(duplicate);
  }
  form.onsubmit = (e) => {
    e.preventDefault();
    const name = input.value.trim();
    if (!name) {
      input.setCustomValidity("Saisissez un nom.");
      input.reportValidity();
      return;
    }
    try {
      current = storeProject(copy ? null : current?.id, name, config);
      dirty = false;
      render();
      modal.close();
      toast("Projet enregistré.");
    } catch {
      toast("Enregistrement impossible. Vérifiez le stockage du navigateur.");
    }
  };
  input.oninput = () => input.setCustomValidity("");
  content.append(form);
  input.focus();
  input.select();
};
el("print").onclick = () => {
  if (valid) window.print();
};
window.addEventListener("beforeprint", () => {
  viewer.printing = true;
  viewer.draw();
});
window.addEventListener("afterprint", () => {
  viewer.printing = false;
  viewer.draw();
});
window.addEventListener("beforeunload", (e) => {
  if (dirty) {
    e.preventDefault();
    e.returnValue = "";
  }
});
function showPanel(id) {
  const target =
    id === "compose" && config.mode === "free" ? "free-editor" : id;
  for (const panel of document.querySelectorAll(".editor-panel"))
    panel.hidden = panel.id !== target;
  for (const tab of document.querySelectorAll("[data-panel]"))
    tab.setAttribute("aria-pressed", tab.dataset.panel === id);
}
for (const tab of document.querySelectorAll("[data-panel]"))
  tab.onclick = () => showPanel(tab.dataset.panel);
function thumbnail(config) {
  const wrapper = element("span", "", "thumb"),
    canvas = document.createElement("canvas");
  canvas.setAttribute("aria-hidden", "true");
  wrapper.append(canvas);
  const mini = new Viewer(canvas, () => {}, { miniature: true });
  mini.update(config, build(config), woods[config.wood].color);
  return wrapper;
}
el("free-start").onclick = () => switchProject(null, blankAssembly());
function openLinkedWorkshop() {
  if (location.hash !== "#creation-libre") return;
  history.replaceState(null, "", location.pathname + location.search);
  switchProject(null, blankAssembly());
}
window.addEventListener("hashchange", openLinkedWorkshop);
el("move-tool").onclick = () => {
  viewer.moveMode = !viewer.moveMode;
  el("move-tool").setAttribute("aria-pressed", viewer.moveMode);
  el("gesture").textContent = viewer.moveMode
    ? "Glisser une pièce pour la déplacer"
    : "Glisser pour pivoter";
};
function useTemplate(id, changes = {}) {
  selected = "0:0";
  applyConfig({ ...templates[id].config, ...changes });
  viewer.reset();
  setView(false);
  showPanel("compose");
}
for (const [id, item] of Object.entries(templates)) {
  const btn = button("", "template", () => useTemplate(id));
  btn.dataset.type = id;
  const caption = element("span", "");
  caption.append(element("strong", item.name), element("small", item.use));
  btn.append(thumbnail(item.config), caption);
  el("templates").append(btn);
}
function editCell(changes) {
  if (!valid) {
    toast("Corrigez les dimensions avant de modifier une case.");
    return;
  }
  applyConfig({
    ...config,
    cells: {
      ...config.cells,
      [selected]: { ...cellOf(config, selected), ...changes },
    },
  });
}
for (const [key, name] of Object.entries(layouts)) {
  const node = button(name, "choice", () => editCell({ kind: key }));
  node.dataset.layout = key;
  node.prepend(element("span", "", "choice-icon " + key));
  el("layout-choices").append(node);
}
for (const [key, finish] of Object.entries(finishes)) {
  const node = button("", "paint", () => editCell({ finish: key }));
  node.title = finish.name;
  node.setAttribute("aria-label", finish.name);
  node.dataset.finish = key;
  el("finishes").append(node);
}
for (const [id, label] of Object.entries(handles))
  el("handle").add(new Option(label, id));
function cellName(key) {
  const [col, row] = key.split(":").map(Number);
  return String.fromCharCode(65 + col) + (row + 1);
}
function syncEditor(model) {
  if (!model.cells.some((c) => c.key === selected))
    selected = model.cells[0].key;
  const cell = cellOf(config, selected),
    sel = el("active-cell");
  sel.replaceChildren(
    ...model.cells.map((c) => new Option("Case " + cellName(c.key), c.key)),
  );
  sel.value = selected;
  for (const b of el("layout-choices").children)
    b.setAttribute("aria-pressed", b.dataset.layout === cell.kind);
  el("front-controls").hidden = cell.kind === "open";
  for (const b of el("finishes").children) {
    b.setAttribute("aria-pressed", b.dataset.finish === cell.finish);
    b.style.background =
      finishes[b.dataset.finish].color || woods[config.wood].color;
  }
  el("handle").value = cell.handle;
}
el("active-cell").onchange = (e) => {
  selected = e.target.value;
  render();
};
el("handle").onchange = (e) => editCell({ handle: e.target.value });
for (const key of ["columns", "feet"])
  el(key).onchange = (e) => update(key, Number(e.target.value));
function travel(from, to) {
  if (!from.length) return;
  to.push(config);
  config = from.pop();
  setFields();
  dirty = true;
  render();
}
el("undo").onclick = () => travel(past, future);
el("redo").onclick = () => travel(future, past);
el("remove-photo").onclick = () =>
  applyConfig({ ...config, photo: undefined, placement: undefined });
function openRoom() {
  showDialog("Dans ma pièce");
  modal.classList.add("room-dialog");
  if (config.photo) {
    roomPreview(content, config, (pose) => {
      applyConfig({ ...config, placement: pose });
      modal.close();
      toast("Placement conservé dans le projet.");
    });
  } else {
    content.append(
      element(
        "p",
        "Choisissez une photo de votre pièce pour y placer votre meuble.",
        "modal-copy",
      ),
    );
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/jpeg,image/png,image/webp";
    input.setAttribute("aria-label", "Photo de la pièce");
    input.onchange = async () => {
      if ((await importPhoto(input.files[0])) && modal.open) openRoom();
    };
    content.append(input);
  }
}
el("room").onclick = openRoom;
el("photo").onchange = async (e) => {
  const file = e.target.files[0];
  e.target.value = "";
  await importPhoto(file);
};
async function importPhoto(file) {
  if (!file) return;
  const original = config;
  try {
    if (
      !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
      file.size > 12 * 1024 * 1024
    )
      throw Error();
    const bitmap = await createImageBitmap(file),
      scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
    const thumb = document.createElement("canvas");
    thumb.width = Math.max(1, Math.round(bitmap.width * scale));
    thumb.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = thumb.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, thumb.width, thumb.height);
    ctx.drawImage(bitmap, 0, 0, thumb.width, thumb.height);
    bitmap.close();
    if (config !== original) return false;
    applyConfig({
      ...config,
      photo: thumb.toDataURL("image/jpeg", 0.78),
      placement: undefined,
    });
    return true;
  } catch {
    toast("Choisissez une image JPG, PNG ou WebP de moins de 12 Mo.");
  }
}
el("guide").onclick = () => {
  showDialog("Qu’aimeriez-vous ranger ?");
  const form = document.createElement("form");
  const use = element("select", "");
  const label = element("label", "Usage principal", "modal-label");
  label.append(use);
  form.append(label);
  for (const [key, item] of Object.entries(templates))
    use.add(new Option(item.use, key));
  const style = element("select", "");
  for (const [id, text] of [
    ["mixed", "Alterner niches et façades"],
    ["open", "Tout garder visible"],
    ["closed", "Tout ranger derrière des portes"],
  ])
    style.add(new Option(text, id));
  const styleLabel = element(
    "label",
    "Comment préférez-vous ranger ?",
    "modal-label",
  );
  styleLabel.append(style);
  form.append(styleLabel);
  function proposal() {
    const cfg = templates[use.value].config;
    if (style.value === "mixed") return cfg;
    const cells = {};
    if (style.value === "closed")
      for (let row = 0; row <= cfg.shelves; row++)
        for (let col = 0; col < cfg.columns; col++)
          cells[col + ":" + row] = { kind: "door", finish: "linen" };
    return { ...cfg, cells };
  }
  let suggestion = element("div", "", "suggestion");
  form.append(suggestion);
  function suggest() {
    const item = templates[use.value];
    suggestion.replaceChildren(
      thumbnail(proposal()),
      element("strong", item.name),
    );
  }
  use.onchange = suggest;
  style.onchange = suggest;
  suggest();
  const width = document.createElement("input");
  width.type = "number";
  width.min = 100;
  width.max = 4000;
  width.step = 1;
  width.placeholder = "Utiliser la largeur du modèle";
  const widthLabel = element(
    "label",
    "Largeur du meuble en mm (facultatif)",
    "modal-label",
  );
  widthLabel.append(width);
  form.append(widthLabel);
  const error = element("p", "", "error");
  form.append(error);
  const submit = element("button", "Composer ce meuble", "btn primary");
  form.append(submit);
  form.onsubmit = (e) => {
    e.preventDefault();
    const changes = {
      ...proposal(),
      ...(width.value ? { width: width.valueAsNumber } : {}),
    };
    const issue = validate({ ...templates[use.value].config, ...changes });
    if (issue) {
      error.textContent = issue;
      return;
    }
    useTemplate(use.value, changes);
    modal.close();
  };
  content.append(form);
};
try {
  loadProject(lastProject());
} catch {
  loadProject(null);
  toast("Stockage indisponible.");
}
openLinkedWorkshop();
