import { example } from "./model.js";

export const finishes = {
  wood: { name: "Bois naturel", color: null },
  clay: { name: "Terracotta", color: "#b66c51" },
  moss: { name: "Vert mousse", color: "#66745e" },
  linen: { name: "Lin", color: "#ded4bd" },
  ink: { name: "Bleu encre", color: "#404e60" },
};
export const handles = {
  brass: "Barre laiton",
  black: "Bouton noir",
  push: "Poussoir sans poignée",
};
export const layouts = {
  open: "Niche ouverte",
  door: "Porte",
  drawer: "Tiroir",
};
export const templates = {
  buffet: {
    name: "Buffet Nuance",
    use: "Vaisselle et objets",
    config: {
      ...example,
      width: 1500,
      height: 800,
      depth: 420,
      shelves: 1,
      columns: 3,
      feet: 100,
      template: "buffet",
      cells: {
        "0:0": { kind: "door", finish: "moss" },
        "0:1": { kind: "door", finish: "moss" },
        "1:0": { kind: "drawer", finish: "wood" },
        "2:0": { kind: "drawer", finish: "wood" },
        "2:1": { kind: "drawer", finish: "wood" },
      },
    },
  },
  library: {
    name: "Bibliothèque Ligne",
    use: "Livres et collections",
    config: {
      ...example,
      width: 1000,
      height: 1650,
      columns: 2,
      shelves: 3,
      feet: 0,
      template: "library",
      cells: {
        "0:0": { kind: "door", finish: "linen" },
        "1:0": { kind: "door", finish: "linen" },
      },
    },
  },
  console: {
    name: "Console Horizon",
    use: "TV et multimédia",
    config: {
      ...example,
      width: 1650,
      height: 520,
      depth: 400,
      wood: "walnut",
      columns: 3,
      shelves: 0,
      feet: 80,
      template: "console",
      cells: {
        "0:0": { kind: "door", finish: "clay" },
        "2:0": { kind: "door", finish: "clay" },
      },
    },
  },
};
export const nameOf = (p) =>
  p.mode === "free"
    ? "Création libre"
    : templates[p.template]?.name || "Bibliothèque sur mesure";
export const cellOf = (p, key) => ({
  kind: "open",
  finish: "wood",
  handle: "brass",
  ...p.cells?.[key],
});
