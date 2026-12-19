// Compare depth at each pixel. Long tabletops and narrow slats can overlap on
// screen even when their centres are in the opposite depth order.
const buffers = new WeakMap();

function fillTriangle(a, b, c, colour, pixels, depth, width, height) {
  const left = Math.max(0, Math.floor(Math.min(a[0], b[0], c[0])));
  const right = Math.min(width - 1, Math.ceil(Math.max(a[0], b[0], c[0])));
  const top = Math.max(0, Math.floor(Math.min(a[1], b[1], c[1])));
  const bottom = Math.min(height - 1, Math.ceil(Math.max(a[1], b[1], c[1])));
  const dx1 = b[0] - a[0], dy1 = b[1] - a[1];
  const dx2 = c[0] - a[0], dy2 = c[1] - a[1];
  const area = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(area) < 1e-6) return;

  const du = dy2 / area, dv = -dy1 / area;
  const z1 = b[2] - a[2], z2 = c[2] - a[2];
  for (let y = top; y <= bottom; y++) {
    const x0 = left + .5 - a[0], y0 = y + .5 - a[1];
    let u = (dy2 * x0 - dx2 * y0) / area;
    let v = (dx1 * y0 - dy1 * x0) / area;
    let offset = y * width + left;
    for (let x = left; x <= right; x++, offset++, u += du, v += dv) {
      if (u < -1e-8 || v < -1e-8 || u + v > 1.00000001) continue;
      const z = a[2] + u * z1 + v * z2;
      if (z < depth[offset]) continue;
      depth[offset] = z;
      const i = offset * 4;
      pixels[i] = colour[0];
      pixels[i + 1] = colour[1];
      pixels[i + 2] = colour[2];
    }
  }
}

function surfaceColour(face, view) {
  let nx = 0, ny = 0, nz = 0;
  for (let i = 0; i < face.points.length; i++) {
    const [x, y, z] = face.points[i];
    const [xx, yy, zz] = face.points[(i+1) % face.points.length];
    nx += (y - yy) * (z + zz);
    ny += (z - zz) * (x + xx);
    nz += (x - xx) * (y + yy);
  }
  const length = Math.hypot(nx, ny, nz);
  if (length < 1e-9) return null;
  const direction = nx*view[0] + ny*view[1] + nz*view[2] < 0 ? -1 : 1;
  const light = .83 + .25 * direction * (-.4*nx + .85*ny + .32*nz) / length;
  return [1,3,5].map(i => Math.round(parseInt(face.color.slice(i,i+2),16) * light));
}

export function drawSurfaces(ctx, faces, project, view) {
  const {width, height} = ctx.canvas;
  let depth = buffers.get(ctx.canvas);
  if (depth?.length !== width * height) {
    depth = new Float32Array(width * height);
    buffers.set(ctx.canvas, depth);
  }
  depth.fill(-Infinity);
  const image = ctx.getImageData(0, 0, width, height);
  for (const face of faces) {
    const colour = surfaceColour(face, view);
    if (!colour) continue;
    const points = face.points.map(project);
    for (let i = 1; i < points.length - 1; i++) {
      fillTriangle(points[0], points[i], points[i+1], colour, image.data, depth, width, height);
    }
  }
  ctx.putImageData(image, 0, 0);
}
