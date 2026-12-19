import { finishes } from "./collection.js";
// Orthographic projection of the actual rectangular panels, with wood grain
// mapped along each board's length. The preview needs no network or GPU.
function grain(seed) {
  const tile = document.createElement("canvas");
  tile.width = 384;
  tile.height = 128;
  const ctx = tile.getContext("2d");
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  for (let i = 0; i < 235; i++) {
    const y = rand() * 132 - 2,
      phase = rand() * 7,
      amp = 0.2 + rand() * 2;
    ctx.beginPath();
    for (let x = 0; x <= 384; x += 6) {
      const v =
        y +
        Math.sin(x / 70 + phase) * amp +
        Math.sin(x / 27 + phase) * amp * 0.35;
      if (!x) ctx.moveTo(x, v);
      else ctx.lineTo(x, v);
    }
    ctx.lineWidth = 0.25 + rand() * 1.3;
    ctx.strokeStyle =
      rand() > 0.4 ? "rgba(71,38,14,.13)" : "rgba(255,248,218,.23)";
    ctx.stroke();
  }
  return tile;
}
const grains = [grain(14), grain(297), grain(806)];
const fmt = new Intl.NumberFormat("fr-FR");
// Split disjoint boxes at board boundaries once. Changes of camera angle
// only change the traversal order, so fronts and dividers occlude correctly.
function sceneTree(boxes) {
  if (boxes.length <= 1) return { boxes };
  let best = null;
  for (const [axis, size] of [
    ["x", "w"],
    ["y", "h"],
    ["z", "d"],
  ]) {
    const sorted = [...boxes].sort(
      (a, b) => a[axis] - a[size] / 2 - (b[axis] - b[size] / 2),
    );
    let high = -Infinity;
    for (let i = 1; i < sorted.length; i++) {
      high = Math.max(high, sorted[i - 1][axis] + sorted[i - 1][size] / 2);
      if (high > sorted[i][axis] - sorted[i][size] / 2 + 0.000001) continue;
      const balance = Math.abs(boxes.length - 2 * i);
      if (!best || balance < best.balance) best = { axis, sorted, i, balance };
    }
  }
  if (!best) return { boxes };
  return {
    axis: best.axis,
    low: sceneTree(best.sorted.slice(0, best.i)),
    high: sceneTree(best.sorted.slice(best.i)),
  };
}
function ordered(tree, view, out = []) {
  if (tree.boxes)
    out.push(
      ...[...tree.boxes].sort(
        (a, b) =>
          (a.x - b.x) * view.x + (a.y - b.y) * view.y + (a.z - b.z) * view.z,
      ),
    );
  else {
    const positive = view[tree.axis] >= 0;
    ordered(positive ? tree.low : tree.high, view, out);
    ordered(positive ? tree.high : tree.low, view, out);
  }
  return out;
}
export class Viewer {
  constructor(
    canvas,
    zoomChange = () => {},
    { miniature = false, resolution = 250, onPick, onMove } = {},
  ) {
    this.miniature = miniature;
    this.resolution = resolution;
    this.onPick = onPick;
    this.onMove = onMove;
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
    this.zoomChange = zoomChange;
    this.dimensions = !miniature;
    this.front = false;
    this.reset();
    if (miniature) return;
    this.observer = new ResizeObserver(() => this.draw());
    this.observer.observe(canvas);
    let drag;
    canvas.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      canvas.setPointerCapture(e.pointerId);
      const rect = canvas.getBoundingClientRect();
      const hit =
        this.moveMode && this.config?.mode === "free"
          ? this.pick?.(e.clientX - rect.left, e.clientY - rect.top)
          : null;
      drag = {
        piece: hit?.key,
        x: e.clientX,
        y: e.clientY,
        startX: e.clientX,
        startY: e.clientY,
        moved: false,
        id: e.pointerId,
      };
    });
    canvas.addEventListener("pointermove", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (Math.hypot(e.clientX - drag.startX, e.clientY - drag.startY) > 4)
        drag.moved = true;
      if (!drag.moved) return;
      if (drag.piece) {
        this.dragPreview = {
          id: drag.piece,
          ...this.dragDelta(e.clientX - drag.startX, e.clientY - drag.startY),
        };
        this.draw();
        return;
      }
      if (this.front) return;
      this.rotate((e.clientX - drag.x) * 0.008, (e.clientY - drag.y) * 0.006);
      drag.x = e.clientX;
      drag.y = e.clientY;
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!drag || drag.id !== e.pointerId) return;
      if (this.dragPreview) {
        const { id, ...delta } = this.dragPreview;
        this.dragPreview = null;
        this.onMove?.(id, delta);
        this.draw();
        return;
      }
      if (drag.moved || !this.pick) return;
      const rect = canvas.getBoundingClientRect();
      const cell = this.pick(e.clientX - rect.left, e.clientY - rect.top);
      if (cell) this.onPick?.(cell.key);
    });
    canvas.addEventListener("lostpointercapture", () => {
      drag = null;
      if (this.dragPreview) {
        this.dragPreview = null;
        this.draw();
      }
    });
    canvas.addEventListener("keydown", (e) => {
      const delta = {
        ArrowLeft: [-0.12, 0],
        ArrowRight: [0.12, 0],
        ArrowUp: [0, 0.08],
        ArrowDown: [0, -0.08],
      }[e.key];
      if (delta && !this.front) {
        e.preventDefault();
        this.rotate(...delta);
      }
    });
  }
  reset() {
    this.angle = 0.54;
    this.tilt = 0.26;
    this.setZoom(1);
  }
  rotate(x, y) {
    this.angle += x;
    this.tilt = Math.min(0.95, Math.max(-0.55, this.tilt + y));
    this.draw();
  }
  setZoom(z) {
    this.zoom = Math.min(1.8, Math.max(0.6, Math.round(z * 10) / 10));
    this.zoomChange(this.zoom);
    this.draw();
  }
  update(config, model, color) {
    this.config = config;
    this.model = model;
    this.scene = sceneTree([...model.panels, ...model.hardware]);
    this.color = color;
    this.draw();
  }
  draw() {
    if (!this.model) return;
    const c = this.canvas,
      ctx = this.ctx,
      width = this.miniature ? this.resolution : c.clientWidth,
      height = this.miniature
        ? Math.round(this.resolution * 0.592)
        : c.clientHeight;
    if (!width || !height) return;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    if (
      c.width !== Math.round(width * ratio) ||
      c.height !== Math.round(height * ratio)
    ) {
      c.width = Math.round(width * ratio);
      c.height = Math.round(height * ratio);
    }
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.clearRect(0, 0, width, height);
    if (!this.model.count) {
      this.pick = () => null;
      return;
    }
    const { width: w, height: h, depth: d } = this.model.size || this.config;
    const a = this.front ? 0 : this.angle,
      b = this.front ? 0 : this.tilt;
    const ca = Math.cos(a),
      sa = Math.sin(a),
      cb = Math.cos(b),
      sb = Math.sin(b);
    const vx = cb * sa,
      vy = sb,
      vz = cb * ca;
    const sceneW = Math.abs(ca) * w + Math.abs(sa) * d,
      sceneH = cb * h + Math.abs(sb) * (Math.abs(sa) * w + Math.abs(ca) * d);
    const scale =
      this.zoom *
      Math.min(
        (width - (this.miniature ? 14 : 92)) / sceneW,
        (height - (this.miniature ? 12 : 100)) / sceneH,
      );
    const cx = width / 2,
      cy = height / 2 - 3;
    function project([x, y, z]) {
      return [
        cx + (ca * x - sa * z) * scale,
        cy + (-cb * y + sb * (sa * x + ca * z)) * scale,
      ];
    }
    if (!this.front) {
      ctx.save();
      ctx.translate(cx, cy + (cb * h * scale) / 2);
      ctx.scale(
        Math.max(12, sceneW * scale * 0.65),
        Math.max(5, sceneW * scale * 0.09),
      );
      const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
      shadow.addColorStop(0, "rgba(58,49,32,.19)");
      shadow.addColorStop(1, "rgba(58,49,32,0)");
      ctx.fillStyle = shadow;
      ctx.fillRect(-1, -1, 2, 2);
      ctx.restore();
    }
    this.dragDelta = (dx, dy) => ({
      x: Math.round((ca * dx) / scale),
      y: Math.round(-dy / (cb * scale)),
      z: Math.round((-sa * dx) / scale),
    });
    const boxes = this.dragPreview
      ? this.model.panels.map((p) =>
          p.id === this.dragPreview.id
            ? {
                ...p,
                x: p.x + this.dragPreview.x,
                y: p.y + this.dragPreview.y,
                z: p.z + this.dragPreview.z,
              }
            : p,
        )
      : null;
    const panels = ordered(boxes ? sceneTree(boxes) : this.scene, {
      x: vx,
      y: vy,
      z: vz,
    });
    const faces = [];
    this.pick = (px, py) => {
      if (this.config.mode === "free") {
        for (let i = faces.length - 1; i >= 0; i--) {
          const { path, id } = faces[i];
          const sides = path.map(([x, y], j) => {
            const next = path[(j + 1) % path.length];
            return (next[0] - x) * (py - y) - (next[1] - y) * (px - x);
          });
          if (sides.every((v) => v >= -0.01) || sides.every((v) => v <= 0.01))
            return { key: id };
        }
        return null;
      }
      if (ca < 0.1) return null;
      const x = ((px - cx) / scale + (sa * d) / 2) / ca;
      const y = (sb * (sa * x + (ca * d) / 2) - (py - cy) / scale) / cb;
      return this.model.cells.find(
        (cell) =>
          Math.abs(x - cell.x) <= cell.w / 2 &&
          Math.abs(y - cell.y) <= cell.h / 2,
      );
    };
    for (const [idx, p] of panels.entries()) {
      const x0 = p.x - p.w / 2,
        x1 = p.x + p.w / 2,
        y0 = p.y - p.h / 2,
        y1 = p.y + p.h / 2,
        z0 = p.z - p.d / 2,
        z1 = p.z + p.d / 2;
      const face = (points, shade, turn = false) => {
        const q = points.map(project);
        if (p.id && !this.miniature) faces.push({ path: q, id: p.id });
        ctx.save();
        ctx.beginPath();
        q.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
        ctx.closePath();
        ctx.fillStyle = p.color || finishes[p.finish]?.color || this.color;
        ctx.fill();
        ctx.fillStyle = shade;
        ctx.fill();
        ctx.save();
        ctx.clip();
        let [o, u, , v] = q;
        if (turn) [u, v] = [v, u];
        ctx.transform(
          (u[0] - o[0]) / 384,
          (u[1] - o[1]) / 384,
          (v[0] - o[0]) / 128,
          (v[1] - o[1]) / 128,
          o[0],
          o[1],
        );
        if (!p.color && !finishes[p.finish]?.color)
          ctx.drawImage(grains[idx % 3], 0, 0);
        ctx.restore();
        const highlight =
          p.id &&
          p.id === (this.dragPreview?.id || this.selected) &&
          !this.miniature &&
          !this.printing;
        ctx.strokeStyle = highlight ? "#a55331" : "rgba(85,61,34,.55)";
        ctx.lineWidth = highlight ? 1.65 : 0.65;
        ctx.stroke();
        ctx.restore();
      };
      const x = vx > 0 ? x1 : x0,
        y = vy > 0 ? y1 : y0,
        z = vz >= 0 ? z1 : z0;
      if (Math.abs(vx) > 0.0001)
        face(
          [
            [x, y0, z0],
            [x, y0, z1],
            [x, y1, z1],
            [x, y1, z0],
          ],
          "rgba(92,56,23,.21)",
          p.vertical,
        );
      if (Math.abs(vy) > 0.0001)
        face(
          [
            [x0, y, z0],
            [x1, y, z0],
            [x1, y, z1],
            [x0, y, z1],
          ],
          vy > 0 ? "rgba(255,244,216,.32)" : "rgba(66,43,24,.31)",
        );
      if (Math.abs(vz) > 0.0001)
        face(
          [
            [x0, y0, z],
            [x1, y0, z],
            [x1, y1, z],
            [x0, y1, z],
          ],
          "rgba(255,242,213,.12)",
          p.vertical,
        );
    }
    if (this.miniature) return;
    if (this.selected && vz > 0.1 && !this.printing) {
      const cell = this.model.cells.find((c) => c.key === this.selected);
      if (cell) {
        const { x, y, z, w: sw, h: sh } = cell;
        ctx.save();
        ctx.beginPath();
        [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].forEach(([a, b], i) => {
          const pt = project([x + (a * sw) / 2, y + (b * sh) / 2, z + 1]);
          i ? ctx.lineTo(...pt) : ctx.moveTo(...pt);
        });
        ctx.closePath();
        ctx.lineWidth = 2;
        ctx.setLineDash([6, 4]);
        ctx.strokeStyle = "#a45134";
        ctx.stroke();
        ctx.restore();
      }
    }
    const line = (p, q) => {
      ctx.beginPath();
      ctx.moveTo(...p);
      ctx.lineTo(...q);
      ctx.stroke();
    };
    const dimension = (p, q, offset, val) => {
      const ax = project(p),
        bx = project(q),
        dx = bx[0] - ax[0],
        dy = bx[1] - ax[1],
        len = Math.hypot(dx, dy);
      if (len < 18) return;
      const nx = -dy / len,
        ny = dx / len;
      const shift = (a, n) => [a[0] + nx * n, a[1] + ny * n];
      const pa = shift(ax, offset),
        pb = shift(bx, offset);
      ctx.strokeStyle = "#71806e";
      ctx.lineWidth = 0.8;
      line(pa, pb);
      for (const a of [ax, bx])
        line(shift(a, offset - 3), shift(a, offset + 3));
      ctx.save();
      ctx.translate((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2);
      let rad = Math.atan2(dy, dx);
      if (rad > Math.PI / 2 || rad < -Math.PI / 2) rad += Math.PI;
      ctx.rotate(rad);
      ctx.font = "10px ui-monospace, monospace";
      const label = fmt.format(val),
        tw = ctx.measureText(label).width;
      ctx.fillStyle = "#f8f8f2";
      ctx.fillRect(-tw / 2 - 3, -7, tw + 6, 14);
      ctx.fillStyle = "#53654f";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(label, 0, 0);
      ctx.restore();
    };
    if (this.dimensions) {
      const z = vz >= 0 ? d / 2 : -d / 2,
        left = ca >= 0 ? -w / 2 : w / 2;
      dimension([left, -h / 2, z], [-left, -h / 2, z], 16, w);
      const hz = sa >= 0 ? d / 2 : -d / 2;
      dimension([left, -h / 2, hz], [left, h / 2, hz], -16, h);
    }
    if (!this.front) {
      const ox = 28,
        oy = height - 24;
      ctx.strokeStyle = "#ac806c";
      line([ox, oy], [ox + 14, oy + 5]);
      ctx.strokeStyle = "#79956d";
      line([ox, oy], [ox, oy - 15]);
      ctx.strokeStyle = "#7b929e";
      line([ox, oy], [ox - 11, oy + 6]);
    }
  }
}
