export const collections = {
  seating: "Chairs & sofas", tables: "Tables & desks", storage: "Cabinets & storage",
  joinery: "Windows & joinery", objects: "Objects & textiles",
};

// Entries follow the photographed reference pieces. Dimensions are W × D × H in cm.
const references = {
  seating: [
    ["Wishbone dining chair", "timber", 54, 52, 76, 340],
    ["Spindle dining chair", "timber", 48, 50, 86, 310],
    ["Cane lounge chair", "timber", 68, 74, 79, 520],
    ["Turned bar stool", "timber", 36, 36, 72, 195],
    ["Trestle entry bench", "timber", 130, 36, 45, 440],
    ["Moss reading chair", "fabric", 78, 86, 85, 790],
    ["Linen loveseat", "fabric", 165, 88, 83, 1280],
    ["Crescent sofa", "fabric", 220, 100, 78, 1860],
  ],
  tables: [
    ["Trestle dining table", "timber", 180, 90, 75, 960],
    ["Round pedestal table", "timber", 120, 120, 74, 1140],
    ["Farmhouse table", "timber", 210, 95, 76, 1220],
    ["Disc coffee table", "stone", 85, 85, 34, 880],
    ["Nesting tables", "timber", 60, 48, 50, 480],
    ["Hall console", "timber", 130, 34, 80, 580],
    ["Drawer writing desk", "timber", 130, 66, 75, 770],
    ["Fold-down wall desk", "timber", 88, 50, 58, 650],
  ],
  storage: [
    ["Slatted TV cabinet", "timber", 180, 44, 54, 1180],
    ["Floating media console", "timber", 160, 36, 32, 790],
    ["Arched display cabinet", "timber", 85, 42, 175, 1480],
    ["Glass-front showcase", "timber", 140, 40, 110, 1380],
    ["Five-drawer chest", "timber", 80, 46, 112, 995],
    ["Two-drawer nightstand", "timber", 48, 40, 54, 420],
    ["Grid bookcase", "timber", 150, 34, 165, 1040],
    ["Cane sideboard", "timber", 145, 44, 82, 1190],
  ],
  joinery: [
    ["Casement window", "timber", 76, 12, 112, 590],
    ["Arched window", "timber", 85, 14, 145, 960],
    ["Four-pane sash window", "timber", 96, 15, 120, 730],
    ["Panelled interior door", "timber", 82, 4, 204, 690],
    ["Louvred shutter", "timber", 44, 4, 95, 230],
    ["Fitted drawer", "timber", 54, 42, 18, 155],
    ["Drawer insert", "timber", 46, 38, 46, 260],
    ["Tambour wall cabinet", "timber", 80, 25, 46, 510],
  ],
  objects: [
    ["Wheel-thrown vase", "clay", 19, 19, 31, 95],
    ["Terracotta serving bowl", "clay", 32, 32, 10, 72],
    ["Glazed water jug", "clay", 20, 15, 26, 88],
    ["Stoneware table lamp", "clay", 32, 32, 49, 245],
    ["Oval market basket", "weave", 44, 32, 23, 95],
    ["Lidded laundry hamper", "weave", 42, 42, 65, 168],
    ["Cord ottoman", "weave", 54, 54, 40, 225],
    ["Braided floor rug", "weave", 160, 110, 2, 310],
  ],
};

export const recipes = {
  timber: { materials: ["Oak", "Walnut", "Ash"], styles: ["Classic profile", "Rounded edges", "Bevelled edges"], finishes: ["Natural oil", "Smoked stain", "Whitewash"], care: "Dust with a soft cloth and wipe spills promptly. Use a finish-compatible cleaner." },
  stone: { materials: ["Travertine", "Limestone", "Marble"], styles: ["Classic profile", "Rounded rim", "Bevelled rim"], finishes: ["Honed", "Brushed", "Polished"], care: "Use a pH-neutral stone cleaner. Protect the surface from acids and standing water." },
  fabric: { materials: ["Linen", "Velvet", "Wool blend"], styles: ["Plain seam", "Piped seam", "Channel stitch"], finishes: ["Oat", "Moss", "Rust"], care: "Vacuum gently with an upholstery brush. Blot spills and spot-test fabric cleaners." },
  clay: { materials: ["Stoneware", "Earthenware", "Porcelain"], styles: ["Smooth body", "Fluted body", "Ribbed body"], finishes: ["Ivory glaze", "Terracotta glaze", "Cobalt glaze"], care: "Clean the ceramic surface by hand using a soft damp cloth." },
  weave: { materials: ["Natural fibre", "Cotton cord", "Jute"], styles: ["Plain weave", "Braided weave", "Diagonal weave"], finishes: ["Undyed", "Honey", "Charcoal"], care: "Brush away dust with a soft dry brush. Allow the fibres to dry fully after spot cleaning." },
};
export const pieces = Object.entries(references).flatMap(([group, entries]) =>
  entries.map(([name, craft, width, depth, height, base], index) => ({
    id: group + "-" + (index + 1), group, name, craft, width, depth, height, base,
    photo: "/assets/" + group + "-" + (index + 1) + ".jpg",
  }))
);
const people = [
  ["Eleanor Reed", "Bath, UK", "Cabinetmaker", ["timber", "stone"], "I build quiet, practical pieces with tactile edges and a considered finish.", 4.9, 34, 1.04],
  ["Miles Bennett", "Toronto, Canada", "Furniture maker", ["timber", "stone"], "My workshop pairs traditional joinery with clean-lined furniture and stone tops.", 4.8, 29, 1],
  ["Emi Foster", "Kyoto, Japan", "Upholsterer", ["fabric", "weave"], "I shape soft seating around carefully stitched covers and natural fibres.", 4.9, 24, 1.06],
  ["Oliver Hayes", "Melbourne, Australia", "Upholsterer", ["fabric"], "I specialise in comfortable seating with generous proportions and durable seams.", 4.8, 37, 1],
  ["Maya Ellis", "Bristol, UK", "Ceramicist", ["clay"], "I throw functional stoneware in small batches and mix glazes in my studio.", 4.9, 19, 1.05],
  ["Noah Brooks", "Portland, USA", "Studio potter", ["clay"], "My wheel-thrown vessels celebrate simple silhouettes and richly coloured glazes.", 4.8, 22, 1],
  ["Alice Quinn", "Cork, Ireland", "Fibre artist", ["weave"], "I braid and weave plant fibres into textured pieces for everyday use.", 4.9, 26, 1],
  ["Theo Jameson", "Cape Town, South Africa", "Basket weaver", ["weave"], "My baskets and woven objects combine sculptural forms with close, strong weaving.", 4.8, 17, 1.03],
];
export const artisans = people.map(([name, city, role, crafts, bio, rating, reviews, rate], i) =>
  ({ id: "maker-" + (i + 1), name, city, role, crafts, bio, rating, reviews, rate, photo: "/assets/maker-" + (i + 1) + ".jpg" }));
export const axes = ["width", "depth", "height"];
export function defaults(piece) {
  const { materials, styles, finishes } = recipes[piece.craft];
  return { width: piece.width, depth: piece.depth, height: piece.height, material: materials[0], style: styles[0], finish: finishes[0] };
}
export function limits(size) {
  return [Math.max(1, Math.floor(size * 0.5)), Math.ceil(size * 1.8)];
}
export function validSpec(p, spec) {
  if (!spec || !axes.every(k => Number.isInteger(spec[k]) && spec[k] >= limits(p[k])[0] && spec[k] <= limits(p[k])[1])) return false;
  const recipe = recipes[p.craft];
  return recipe.materials.includes(spec.material) && recipe.styles.includes(spec.style) && recipe.finishes.includes(spec.finish);
}
export function price(p, s, maker) {
  const r = recipes[p.craft];
  const size = axes.reduce((total, k) => total + s[k] / p[k], 0) / 3;
  const factor = 1 + r.materials.indexOf(s.material) * 0.08 + r.styles.indexOf(s.style) * 0.045 + r.finishes.indexOf(s.finish) * 0.025;
  return Math.round(p.base * size * factor * (maker?.rate || 1));
}
export const usd = amount => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(amount);
