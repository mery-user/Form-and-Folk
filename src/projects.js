import { validate } from "./model.js";

const prefix = "traitbois.project.";
const lastKey = "traitbois.last";

export function readProject(id) {
  if (!id) return null;
  const raw = localStorage.getItem(prefix + id);
  if (!raw) return null;
  try {
    const p = JSON.parse(raw);
    return p &&
      p.id === id &&
      typeof p.name === "string" &&
      typeof p.updated === "string" &&
      !validate(p.config)
      ? p
      : null;
  } catch {
    return null;
  }
}
export function lastProject() {
  return readProject(localStorage.getItem(lastKey));
}
export function listProjects() {
  return Object.keys(localStorage)
    .filter((k) => k.startsWith(prefix))
    .map((k) => readProject(k.slice(prefix.length)))
    .filter(Boolean)
    .sort((a, b) => b.updated.localeCompare(a.updated));
}
export function remember(id) {
  localStorage.setItem(lastKey, id);
}
export function storeProject(id, name, config) {
  const record = {
    id: id || crypto.randomUUID(),
    name,
    config,
    updated: new Date().toISOString(),
  };
  localStorage.setItem(prefix + record.id, JSON.stringify(record));
  remember(record.id);
  return record;
}
