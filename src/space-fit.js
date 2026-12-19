import { axes, limits } from "./catalogue.js";

// A gap is reserved on each side, at the back and above. The piece rests on the floor.
export function assessSpace(piece, spec, space) {
  if (!space || !axes.every(k => Number.isFinite(space[k]) && space[k] > 0) ||
      !Number.isFinite(space.gap) || space.gap < 0) return null;
  const capacity = { width: space.width - 2 * space.gap, depth: space.depth - space.gap, height: space.height - space.gap };
  const spare = {};
  const proposal = {};
  for (const axis of axes) {
    spare[axis] = Math.round((capacity[axis] - spec[axis]) * 1000) / 1000;
    proposal[axis] = Math.min(spec[axis], Math.floor(capacity[axis] + 1e-9));
  }
  const fits = axes.every(k => spare[k] >= 0);
  const possible = axes.every(k => proposal[k] >= limits(piece[k])[0]);
  return { fits, spare, proposal: !fits && possible ? proposal : null };
}
