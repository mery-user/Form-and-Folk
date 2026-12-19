import { createOrderStore } from "./order-store.js";
export const categories = {
  storage: "Rangements et meubles TV",
  sofa: "Canapés et banquettes",
  table: "Tables et bureaux",
  bed: "Lits et têtes de lit",
  custom: "Autre meuble sur mesure",
};

const profiles = [
  { id: "salma", name: "Salma Idrissi", city: "Casablanca", trade: "Ébéniste", bio: "Buffets en chêne et façades à relief.", rating: 4.9, reviews: 23, prices: { storage: 3200, table: 2700, custom: 3100 } },
  { id: "amine", name: "Amine Bennis", city: "Fès", trade: "Menuisier", bio: "Bois massif, assemblages traditionnels et bibliothèques ajustées au mur.", rating: 4.8, reviews: 31, prices: { storage: 2900, bed: 3400, custom: 3000 } },
  { id: "nora", name: "Nora El Fassi", city: "Rabat", trade: "Tapissière d’ameublement", bio: "Banquettes de salon et têtes de lit en lin ou en velours.", rating: 4.9, reviews: 18, prices: { sofa: 4500, bed: 2600 } },
  { id: "younes", name: "Younes Amrani", city: "Casablanca", trade: "Tapissier garnisseur", bio: "Canapés modulaires, assises profondes et housses amovibles.", rating: 4.7, reviews: 26, prices: { sofa: 3900, bed: 2850 } },
  { id: "ines", name: "Inès Alaoui", city: "Marrakech", trade: "Menuisière designer", bio: "Tables de repas et bureaux compacts en bois clair.", rating: 4.8, reviews: 14, prices: { table: 2400, storage: 3050, custom: 2800 } },
];

export const { readAll, saveOrder } = createOrderStore("traitbois.market", profiles);
