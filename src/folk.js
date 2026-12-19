import { previewMarkup, fitMarkup, initWorkshop } from "./piece-preview.js";
import { drawSize } from "./size-drawing.js";
import { artisans, axes, collections, defaults, limits, pieces, price, recipes, usd, validSpec } from "./catalogue.js";
import { createOrderStore } from "./order-store.js";
import { downloadDocument } from "./folk-documents.js";

const main = document.querySelector("main");
const store = createOrderStore("form-and-folk.market", artisans);
const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
const link = (url, label, cls = "") => '<a href="' + esc(url) + '" class="' + cls + '">' + label + '</a>';
const img = (src, alt, cls = "") => '<img loading="lazy" class="' + cls + '" src="' + esc(src) + '" alt="' + esc(alt) + '">';
const cta = (url, label, cls = "button") => link(url, label + ' <span aria-hidden="true">↗</span>', cls);
const date = s => new Date(s).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const section = (title, url, more) => '<div class="section-head"><h2>' + title + '</h2>' + cta(url, more, "text-link") + '</div>';
const memory = new Map();
function draft(piece) {
  let item = memory.get(piece.id);
  if (!item) {
    try { item = JSON.parse(sessionStorage.getItem("ff.draft." + piece.id)); } catch {}
  }
  return validSpec(piece, item) ? item : defaults(piece);
}
function keep(piece, spec) {
  memory.set(piece.id, spec);
  try { sessionStorage.setItem("ff.draft." + piece.id, JSON.stringify(spec)); } catch {}
}
function productLink(p, maker) {
  return "#/piece/" + p.id + (maker ? "?maker=" + maker.id : "");
}
function pieceCard(p, maker) {
  return link(productLink(p, maker), img(p.photo, p.name) +
    '<div class="card-meta">' + collections[p.group] + '</div><h3>' + p.name + '</h3><small>From ' + usd(price(p, defaults(p), maker)) + '</small>', "piece-card");
}
function makerCard(m) {
  return link("#/artisan/" + m.id, img(m.photo, m.name) + '<div><span class="card-meta">' + m.role + '</span><h3>' + m.name + '</h3><p>' + m.city + '</p><small>★ ' + m.rating.toFixed(1) + ' · ' + m.reviews + ' reviews</small></div>', "maker-card");
}
function home(makers) {
  const featured = [pieces[0],pieces[18],pieces[9],pieces[32]];
  const groups = [["seating",6],["tables",8],["storage",18],["joinery",24],["objects",32]];
  main.innerHTML = '<div class="wrap home"><section class="hero"><div class="hero-copy"><p class="eyebrow"><span class="rule"></span> Furniture, joinery &amp; objects</p><h1>The makers’<br><em>marketplace.</em></h1><p class="lead">Discover independent artisans and commission furniture and objects made to your specifications.</p><div class="hero-actions">' +
    cta("#/artisans", "Meet the artisans") + link("#/collection", "Explore collection", "text-link") +
    '</div></div><figure class="hero-image"><img src="/assets/workshop.jpg" alt="A woodworker planing an oak board by hand"><figcaption>Inside the workshop</figcaption></figure></section>' +
    '<section class="browse">' + section("Browse by craft", "#/collection", "View all 40 pieces") +
    '<div class="category-grid">' + groups.map(([group, i]) => link("#/collection?group=" + group,
      img(pieces[i].photo, "") + '<div><h3>' + collections[group] + '</h3><small>8 pieces</small></div><span aria-hidden="true">↗</span>', "category-tile")).join("") + '</div></section>' +
    '<section>' + section("Selected pieces", "#/collection", "Full collection") + '<div class="product-grid">' + featured.map(p => pieceCard(p)).join("") + '</div></section>' +
    '<section>' + section("Meet the makers", "#/artisans", "Artisan directory") + '<div class="maker-grid">' + [makers[0],makers[2],makers[4],makers[6]].map(makerCard).join("") + '</div></section></div>';
}
function pageTop(parentUrl, parent, title, desc = "") {
  return '<div class="page-top">' + link(parentUrl, '← ' + parent, 'back') + '<h1>' + esc(title) + '</h1>' + (desc ? '<p>' + esc(desc) + '</p>' : '') + '</div>';
}
function listing(params, maker) {
  const group = params.get("group");
  const all = pieces.filter(p => !maker || maker.crafts.includes(p.craft));
  let selected = collections[group] ? group : "";
  main.innerHTML = '<div class="wrap page">' + pageTop("#/", "Home", maker ? "Pieces by " + maker.name : "The collection", "Choose a reference piece to make your own.") +
    '<div class="filters"><label>Craft<select id="group"><option value="">All crafts</option>' +
    Object.entries(collections).filter(([g]) => all.some(p => p.group === g)).map(([g,v]) => '<option value="' + g + '">' + v + '</option>').join("") +
    '</select></label><label>Search pieces<input id="search" type="search" placeholder="Try a window or a sofa"></label></div><p class="result-count" role="status"></p><div class="product-grid" id="results"></div></div>';
  const select = main.querySelector("#group"), search = main.querySelector("#search");
  select.value = selected;
  function results() {
    const found = all.filter(p => (!select.value || select.value === p.group) && p.name.toLowerCase().includes(search.value.toLowerCase().trim()));
    main.querySelector(".result-count").textContent = found.length + (found.length === 1 ? " piece" : " pieces");
    main.querySelector("#results").innerHTML = found.map(p => pieceCard(p, maker)).join("") || '<p>No matching pieces. Try another search or craft.</p>';
  }
  select.onchange = results;
  search.oninput = results;
  results();
}
function directory(makers) {
  main.innerHTML = '<div class="wrap page">' + pageTop("#/", "Home", "The artisan directory", "Explore eight independent workshops and the pieces each maker can build.") +
  '<label class="directory-filter">Specialty<select><option value="">All specialties</option>' +
  [...new Set(makers.map(m => m.role))].map(role => '<option>' + role + '</option>').join("") + '</select></label><div class="maker-grid"></div><p class="note">Fictional profiles and reviews for this local demonstration.</p></div>';
  const filter = main.querySelector("select"), grid = main.querySelector(".maker-grid");
  function show() { grid.innerHTML = makers.filter(m => !filter.value || m.role === filter.value).map(makerCard).join(""); }
  filter.onchange = show;
  show();
}
function profile(m) {
  const examples = pieces.filter(p => m.crafts.includes(p.craft));
  main.innerHTML = '<div class="wrap page">' + link("#/artisans", "← Artisan directory", "back") +
  '<section class="profile">' + img(m.photo, m.name) + '<div><span class="eyebrow">' + m.role + '</span><h1>' + m.name + '</h1><p>' + m.city +
  ' · ★ ' + m.rating.toFixed(1) + ' (' + m.reviews + ' demo reviews)</p><p class="lead">' + m.bio + '</p>' + cta("#/collection?maker=" + m.id, "Explore this maker’s pieces") +
  '</div></section><h2>Available commissions</h2><div class="product-grid">' + examples.map(p => pieceCard(p, m)).join("") + '</div></div>';
}
function dimensions(s) { return axes.map(k => s[k]).join(" × ") + " cm"; }
function choices(label, name, options, value) {
  return '<label>' + label + '<select name="' + name + '">' + options.map(o => '<option' + (o === value ? " selected" : "") + '>' + o + '</option>').join("") + '</select></label>';
}
function pieceView(p, maker) {
  const s = draft(p), r = recipes[p.craft];
  const makerParam = maker ? "?maker=" + maker.id : "";
  main.innerHTML = '<div class="wrap page">' + link("#/collection" + makerParam, "← Collection", "back") +
    '<div class="detail"><figure class="workshop">' + previewMarkup() + img(p.photo, p.name, "piece-photo") + '<figcaption>Reference photograph</figcaption>' + fitMarkup() + '</figure>' +
    '<section><span class="eyebrow">' + collections[p.group] + '</span><h1>' + p.name + '</h1><p class="sub">Configure your piece</p><form id="spec"><fieldset><legend>Finished dimensions <small>cm</small></legend><div class="three">' +
    axes.map(k => { const [min,max] = limits(p[k]); return '<label>' + k + '<input type="number" required step="1" min="' + min + '" max="' + max + '" name="' + k + '" value="' + s[k] + '"></label>'; }).join("") +
    '</div></fieldset>' + choices("Model detail", "style", r.styles, s.style) + '<div class="two">' + choices("Material", "material", r.materials, s.material) + choices("Finish", "finish", r.finishes, s.finish) +
    '</div><div class="spec-preview"><small>Finished size · W × D × H</small><strong id="size"></strong><canvas id="size-drawing" width="640" height="175" aria-label="Front and side dimensions shown at the same scale"></canvas></div><div class="estimate"><span>Starting estimate</span><strong id="estimate"></strong></div><button class="button">Choose an artisan <span aria-hidden="true">→</span></button></form></section></div></div>';
  const form = main.querySelector("form");
  const refreshWorkshop = initWorkshop(main.querySelector(".workshop"), p, values => {
    for (const axis of axes) if (axis in values) form.elements[axis].value = values[axis];
    update();
  });
  function read() {
    const spec = Object.fromEntries(new FormData(form));
    for (const k of axes) spec[k] = Number(spec[k]);
    return spec;
  }
  function update() {
    const next = read(), valid = validSpec(p, next);
    main.querySelector("#estimate").textContent = valid ? usd(price(p, next)) : "—";
    main.querySelector("#size").textContent = valid ? dimensions(next) : "Enter dimensions within the allowed range.";
    const drawing = main.querySelector("#size-drawing");
    drawing.hidden = !valid;
    if (valid) { keep(p, next); drawSize(drawing, next); }
    refreshWorkshop(valid ? next : null);
  }
  form.oninput = update;
  form.onsubmit = e => { e.preventDefault(); update(); if (validSpec(p, read())) location.hash = "/commission/" + p.id + makerParam; };
  update();
}
function commission(p, makers, preferred) {
  const s = draft(p);
  const matches = makers.filter(m => m.crafts.includes(p.craft));
  const choice = matches.find(m => m.id === preferred?.id);
  main.innerHTML = '<div class="wrap page">' + pageTop(productLink(p, choice), "Edit configuration", "Choose your artisan") +
    '<div class="checkout"><aside class="summary-card">' + img(p.photo, p.name) + '<h2>' + p.name + '</h2><p>' + dimensions(s) + '</p><p>' + s.style + ' · ' + s.material + ' · ' + s.finish + '</p></aside><form id="commission"><fieldset><legend>Available makers</legend>' +
    matches.map(m => '<label class="maker-option"><input required type="radio" name="maker" value="' + m.id + '"' + (m === choice ? ' checked' : '') + '>' + img(m.photo, "") +
      '<span><b>' + m.name + '</b><small>' + m.role + ' · ' + m.city + '</small><small>★ ' + m.rating.toFixed(1) + ' · ' + m.reviews + ' reviews</small></span><strong>' + usd(price(p,s,m)) + '</strong></label>').join("") +
    '</fieldset><label>Name on the invoice<input name="customer" required maxlength="80" autocomplete="name" placeholder="Your name"></label><p class="note">This demo saves the commission on this device. No payment is collected.</p><button class="button">Confirm commission →</button><p role="alert" id="error"></p></form></div></div>';
  const form = main.querySelector("form");
  form.onsubmit = async e => {
    e.preventDefault();
    const button = form.querySelector("button");
    if (button.disabled) return;
    const data = new FormData(form), customer = data.get("customer").trim();
    if (!customer) { form.querySelector("#error").textContent = "Enter a name for the invoice."; return; }
    const maker = matches.find(m => m.id === data.get("maker"));
    button.disabled = true;
    const order = { id: crypto.randomUUID(), date: new Date().toISOString(), customer, piece: p, maker, spec: s, amount: price(p,s,maker), care: recipes[p.craft].care };
    try { await store.saveOrder(order); location.hash = "/orders/" + order.id; }
    catch { form.querySelector("#error").textContent = "Could not save this order. Check that browser storage is available and try again."; button.disabled = false; }
  };
}
function ordersView(orders, id) {
  const order = orders.find(o => o.id === id);
  if (id && !order) return missing();
  const list = order ? [order] : orders.sort((a,b) => b.date.localeCompare(a.date));
  main.innerHTML = '<div class="wrap page">' + pageTop(order ? "#/orders" : "#/", order ? "All orders" : "Home", order ? "Commission confirmed" : "My orders", order ? "Your invoice and final product specification are ready." : "Your commissions saved on this device.") +
    (!list.length ? '<div class="empty"><h2>No commissions yet</h2><p>Start with a reference piece and select the artisan you want to work with.</p>' + cta("#/collection", "Explore collection") + '</div>' : '') +
    list.map(o => '<article class="order">' + img(o.piece.photo, o.piece.name) + '<div><small class="card-meta">' + date(o.date) + '</small><h2>' + esc(o.piece.name) + '</h2><p>' + esc(dimensions(o.spec)) + ' · ' + esc(o.spec.style) + ' · ' + esc(o.spec.material) + ' · ' + esc(o.spec.finish) +
    '</p><p>' + esc(o.maker.name) + ' for ' + esc(o.customer) + '</p><strong>' + usd(o.amount) + ' USD</strong><div class="downloads"><button class="button" data-doc="invoice" data-order="' + esc(o.id) +
    '">Download invoice ↓</button><button class="outline" data-doc="product-sheet" data-order="' + esc(o.id) + '">Product sheet PDF ↓</button></div></div></article>').join("") + '<p id="file-error" role="alert"></p></div>';
  for (const btn of main.querySelectorAll("[data-doc]")) btn.onclick = async () => {
    btn.disabled = true;
    try { await downloadDocument(list.find(o => o.id === btn.dataset.order), btn.dataset.doc); }
    catch { main.querySelector("#file-error").textContent = "The document could not be generated. Reload the page and try again."; }
    finally { btn.disabled = false; }
  };
}
function missing() { main.innerHTML = '<div class="wrap page"><h1>Page unavailable</h1>' + cta("#/", "Return home") + '</div>'; }

let navigation = 0;
async function route() {
  const run = ++navigation;
  if (location.hash === "#creation-libre") { location.replace("/studio.html#creation-libre"); return; }
  const [path, query] = location.hash.slice(1).split("?");
  const [view, id] = (path || "").split("/").filter(Boolean);
  const params = new URLSearchParams(query);
  const p = pieces.find(p => p.id === id);
  try {
    const makers = await store.readAll("makers");
    if (run !== navigation) return;
    const maker = makers.find(m => m.id === params.get("maker"));
    if (!view || view === "content") home(makers);
    else if (view === "collection") listing(params, maker);
    else if (view === "artisans") directory(makers);
    else if (view === "artisan" && makers.some(m => m.id === id)) profile(makers.find(m => m.id === id));
    else if (view === "piece" && p) pieceView(p, maker);
    else if (view === "commission" && p) commission(p, makers, maker);
    else if (view === "orders") {
      const orders = await store.readAll("orders");
      if (run !== navigation) return;
      ordersView(orders, id);
    } else missing();
  } catch { main.innerHTML = '<div class="wrap page"><h1>Storage unavailable</h1><p>Enable local browser storage and reload to access the marketplace.</p></div>'; }
  document.title = (main.querySelector("h1")?.textContent || "Craft marketplace") + " | Form & Folk";
  for (const a of document.querySelectorAll("nav a")) {
    const active = view === "piece" || view === "commission" ? "collection" : view === "artisan" ? "artisans" : view;
    if (a.hash === "#/" + active) a.setAttribute("aria-current","page"); else a.removeAttribute("aria-current");
  }
  if (run > 1) main.focus({preventScroll: true});
  window.scrollTo(0, 0);
}
document.querySelector(".skip").onclick = e => { e.preventDefault(); main.focus(); };
window.addEventListener("hashchange", route);
route();
