const paths = {
  spark:
    '<path d="m10 3 2.3 6.7L19 12l-6.7 2.3L10 21l-2.3-6.7L1 12l6.7-2.3zM19 2v5m-2.5-2.5h5"/>',
  brand:
    '<path d="m2.5 9 9.5-5 9.5 5-9.5 5zM3 12.6l9 4.9 9-4.9M3 16l9 5 9-5"/>',
  layout:
    '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  folder: '<path d="M3 7V5h6l2 2h10v12a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  save: '<path d="M4 3h13l4 4v14H3V3zM7 3v6h9V3M7 21v-8h10v8"/>',
  printer: '<path d="M6 9V3h12v6M6 17H3V9h18v8h-3M6 14h12v7H6zM17 11h1"/>',
  sliders:
    '<path d="M3 6h5m5 0h8M3 17h10m5 0h3"/><circle cx="10" cy="6" r="2.5"/><circle cx="16" cy="17" r="2.5"/>',
  layers: '<path d="m2 8 10-5 10 5-10 5zM3 12l9 5 9-5M3 16l9 5 9-5"/>',
  cube: '<path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5M12 12v10"/>',
  ruler: '<path d="m3 15 12-12 6 6L9 21zM7 11l2 2m1-5 3 3m0-6 2 2"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  orbit:
    '<ellipse cx="12" cy="12" rx="10" ry="5" transform="rotate(-23 12 12)"/><circle cx="12" cy="12" r="2"/>',
  list: '<path d="M9 6h12M9 12h12M9 18h12M3 6h1M3 12h1M3 18h1"/>',
};
export function loadIcons() {
  for (const element of document.querySelectorAll("[data-icon]")) {
    element.innerHTML =
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      paths[element.dataset.icon] +
      "</svg>";
  }
}
