import { categories, readAll, saveOrder } from "./market-store.js";
import { downloadInvoice } from "./invoice.js";

const money = amount => new Intl.NumberFormat("fr-MA").format(amount) + " MAD";
const dateLabel = date => new Date(date).toLocaleDateString("fr-FR");
function node(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}
function action(text, callback, primary = false) {
  const button = node("button", text, primary ? "btn primary" : "btn");
  button.type = "button";
  button.onclick = callback;
  return button;
}
function field(label, input) {
  const wrap = node("label", label, "market-field");
  wrap.append(input);
  return wrap;
}

export async function openMarket(content, project) {
  const root = node("div", "", "market");
  content.replaceChildren(root);
  root.textContent = "Chargement des ateliers…";
  let profiles, orders;
  try {
    [profiles, orders] = await Promise.all([readAll("makers"), readAll("orders")]);
  } catch {
    root.textContent = "La base locale est indisponible. Vérifiez que le navigateur autorise le stockage puis rouvrez les artisans.";
    return;
  }
  let category = project?.category || "storage", city = "";
  function directory() {
    const heading = node("div", "", "market-intro");
    heading.append(node("p", "Choisissez le meuble à fabriquer, puis la personne à qui le confier."), action("Mes commandes (" + orders.length + ")", history));
    root.replaceChildren(heading, node("small", "Démonstration locale · Profils, avis et tarifs fictifs.", "market-note"));
    const filter = node("div", "", "market-filters");
    const type = node("select"), town = node("select");
    for (const [key, label] of Object.entries(categories)) type.add(new Option(label, key));
    type.value = category;
    town.add(new Option("Toutes les villes", ""));
    for (const value of [...new Set(profiles.map(p => p.city))].sort()) town.add(new Option(value, value));
    town.value = city;
    filter.append(field("Type de meuble", type), field("Ville de l’atelier", town));
    const grid = node("div", "", "maker-grid");
    root.append(filter, grid);
    function results() {
      category = type.value;
      city = town.value;
      grid.replaceChildren();
      const matches = profiles.filter(p => p.prices[category] && (!city || p.city === city))
        .sort((a, b) => b.rating - a.rating || b.reviews - a.reviews);
      for (const p of matches) {
        const card = node("article", "", "maker-card");
        card.append(node("small", p.trade + " · " + p.city), node("h3", p.name),
          node("p", p.bio), node("span", "★ " + p.rating.toFixed(1).replace(".", ",") + "/5 · " + p.reviews + " avis"),
          node("strong", money(p.prices[category])), action("Choisir " + p.name.split(" ")[0], () => checkout(p)));
        grid.append(card);
      }
      if (!matches.length) grid.append(node("p", "Aucun atelier pour cette sélection. Essayez une autre ville."));
    }
    type.onchange = town.onchange = results;
    results();
  }

  function checkout(profile) {
    const form = node("form", "", "market-form");
    const name = node("input"), furniture = node("input"), details = node("textarea");
    name.required = furniture.required = true;
    name.maxLength = furniture.maxLength = 80;
    name.placeholder = "Nom ou pseudonyme";
    furniture.placeholder = "Ex. Banquette d’angle pour mon salon";
    details.maxLength = 240;
    details.rows = 3;
    details.placeholder = "Dimensions, matières et finitions souhaitées";
    const linked = project?.category === category;
    if (linked) {
      furniture.value = project.name;
      details.value = project.detail;
    }
    const orderId = crypto.randomUUID();
    const amount = profile.prices[category];
    const commit = node("button", "Confirmer la commande de démonstration", "btn primary");
    commit.type = "submit";
    const error = node("p", "", "error");
    error.setAttribute("role", "alert");
    form.append(node("h3", profile.name + " · " + profile.trade), node("p", categories[category] + " · " + profile.city),
      field("Votre nom sur la facture", name), field("Meuble à fabriquer", furniture), field("Détails du meuble", details),
      node("strong", "Forfait de démonstration · " + money(amount)), node("small", "La commande reste sur cet appareil. Aucun paiement ni envoi à un artisan."), error, commit);
    form.onsubmit = async event => {
      event.preventDefault();
      if (commit.disabled) return;
      if (!name.value.trim() || !furniture.value.trim()) {
        error.textContent = "Renseignez votre nom et le meuble à fabriquer.";
        return;
      }
      commit.disabled = true;
      const order = { id: orderId, date: new Date().toISOString(), customer: name.value.trim(),
        furniture: furniture.value.trim(), details: details.value.trim(), category: categories[category],
        maker: profile.name, city: profile.city, amount };
      try {
        await saveOrder(order);
        orders.push(order);
        history(orderId);
      } catch {
        error.textContent = "La commande n’a pas pu être enregistrée. Réessayez.";
        commit.disabled = false;
      }
    };
    root.replaceChildren(action("← Artisans", directory), form);
  }

  function history(latest) {
    root.replaceChildren(action("← Artisans", directory), node("h3", "Mes commandes"));
    if (latest) root.append(node("p", "Commande enregistrée. Votre facture est disponible."));
    if (!orders.length) root.append(node("p", "Vous n’avez pas encore commandé de meuble."));
    for (const order of [...orders].sort((a, b) => b.date.localeCompare(a.date))) {
      const row = node("article", "", "order-row");
      row.append(node("h4", order.furniture), node("p", order.maker + " · " + dateLabel(order.date) + " · " + money(order.amount)),
        action("Télécharger la facture PDF", () => downloadInvoice(order)));
      root.append(row);
    }
  }
  directory();
}
