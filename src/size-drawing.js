// Orthographic front and side envelopes share a scale, including for flat pieces.
export function drawSize(canvas, spec) {
  const ctx = canvas.getContext("2d");
  const w = canvas.width, h = canvas.height;
  const pad = w * 0.035, base = h * 0.74;
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = "#f3f1e8";
  ctx.fillRect(0, 0, w, h);
  const scale = Math.min(w * 0.66 / (spec.width + spec.depth), h * 0.48 / spec.height);
  const start = (w - (spec.width + spec.depth) * scale - 2 * pad) / 2;
  function outline(left, size, label) {
    const width = size * scale, height = spec.height * scale;
    ctx.fillStyle = "#d5ddca";
    ctx.fillRect(left, base - height, width, height);
    ctx.strokeStyle = "#52634d";
    ctx.lineWidth = Math.max(1, w / 640);
    ctx.strokeRect(left, base - height, width, height);
    ctx.textAlign = "center";
    ctx.font = w * 0.027 + "px sans-serif";
    ctx.fillStyle = "#354132";
    ctx.fillText(label, left + width / 2, h * 0.9);
  }
  outline(start, spec.width, "Front");
  outline(start + spec.width * scale + 2 * pad, spec.depth, "Side");
  ctx.textAlign = "left";
  ctx.font = w * 0.025 + "px sans-serif";
  ctx.fillText("Overall proportions", pad, h * 0.16);
}
