import { Viewer } from "./viewer.js";
import { build, woods } from "./model.js";

export function roomPreview(container, config, onSave) {
  const pose = { x: 0.5, y: 0.6, scale: 60, angle: 25, ...config.placement };
  const frame = document.createElement("div");
  frame.className = "room-frame";
  const photo = new Image();
  photo.alt = "Votre pièce";
  photo.src = config.photo;
  const object = document.createElement("canvas");
  object.tabIndex = 0;
  object.setAttribute(
    "aria-label",
    "Meuble à placer. Déplacez-le avec les flèches.",
  );
  frame.append(photo, object);
  container.append(frame);
  const view = new Viewer(object, () => {}, {
    miniature: true,
    resolution: 740,
  });
  view.angle = (pose.angle * Math.PI) / 180;
  view.update(config, build(config), woods[config.wood].color);
  function position() {
    object.style.left = pose.x * 100 + "%";
    object.style.top = pose.y * 100 + "%";
    object.style.width = pose.scale + "%";
  }
  position();
  function move(x, y) {
    pose.x = Math.min(1, Math.max(0, x));
    pose.y = Math.min(1, Math.max(0, y));
    position();
  }
  let drag;
  object.onpointerdown = (e) => {
    if (e.button !== 0) return;
    object.setPointerCapture(e.pointerId);
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      startX: pose.x,
      startY: pose.y,
    };
  };
  object.onpointermove = (e) => {
    if (drag?.id === e.pointerId)
      move(
        drag.startX + (e.clientX - drag.x) / frame.clientWidth,
        drag.startY + (e.clientY - drag.y) / frame.clientHeight,
      );
  };
  object.onlostpointercapture = () => {
    drag = null;
  };
  object.onkeydown = (e) => {
    const v = {
      ArrowLeft: [-0.02, 0],
      ArrowRight: [0.02, 0],
      ArrowUp: [0, -0.02],
      ArrowDown: [0, 0.02],
    }[e.key];
    if (v) {
      e.preventDefault();
      move(pose.x + v[0], pose.y + v[1]);
    }
  };
  const controls = document.createElement("div");
  controls.className = "room-controls";
  function slider(label, key, min, max, unit, change) {
    const field = document.createElement("label"),
      val = document.createElement("span"),
      input = document.createElement("input");
    input.type = "range";
    input.min = min;
    input.max = max;
    input.value = pose[key];
    input.setAttribute("aria-label", label);
    val.textContent = pose[key] + unit;
    field.append(label, val, input);
    input.oninput = () => {
      pose[key] = input.valueAsNumber;
      val.textContent = pose[key] + unit;
      change();
    };
    controls.append(field);
  }
  slider("Taille visuelle", "scale", 15, 120, " %", position);
  slider("Orientation", "angle", -85, 85, "°", () => {
    view.angle = (pose.angle * Math.PI) / 180;
    view.draw();
  });
  const hint = document.createElement("p");
  hint.className = "control-help";
  hint.textContent =
    "Glissez le meuble sur la photo. L’échelle est visuelle ; les cotes du meuble restent celles de la fiche.";
  const save = document.createElement("button");
  save.className = "btn primary";
  save.textContent = "Garder ce placement";
  save.onclick = () => onSave({ ...pose });
  container.append(hint, controls, save);
}
