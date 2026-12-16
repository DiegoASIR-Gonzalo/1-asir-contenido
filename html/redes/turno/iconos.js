'use strict';

const $ = (id) => document.getElementById(id);
const icons = {
  book: '<path fill="#f49642" d="M3 1h13v16H3z"/><path fill="#ffe997" d="M5 2h10v12H5z"/><path fill="#fff5da" d="M5 14h10v2H5z"/><path fill="#75434c" d="M7 5h6v1H7zm0 3h4v1H7z"/><path fill="#70ead0" d="M1 4h4v2H1zm0 6h4v2H1z"/>',
  notebook:
    '<path fill="#191932" d="M4 1h12v16H4z"/><path fill="#b9c9ed" d="M5 2h10v14H5z"/><path fill="#fff" d="M7 3h7v10H7z"/><path fill="#838dbb" d="M8 5h5v1H8zm0 3h5v1H8zm0 3h3v1H8z"/><path fill="#464369" d="M2 3h4v2H2zm0 5h4v2H2zm0 5h4v2H2z"/>',
  center: '<path d="M1 1h6v2H3v4H1zm10 0h6v6h-2V3h-4zM1 11h2v4h4v2H1zm14 0h2v6h-6v-2h4zM7 7h4v4H7z"/>',
  eye: '<path d="M0 7h2V5h3V3h8v2h3v2h2v4h-2v2h-3v2H5v-2H2v-2H0z"/><path fill="#222443" d="M5 6h2V5h4v1h2v6h-2v1H7v-1H5z"/><path fill="#6efddd" d="M7 7h3v3H7z"/>',
  fold: '<path fill="#191932" d="M0 4h2V3h3V2h2v1h3v1h2V3h3V2h3v13h-2v1h-3v1h-2v-1H8v-1H6v1H3v1H0z"/><path fill="#fff1ba" d="M1 5h2V4h3v10H3v1H1zM12 5h3V4h2v10h-2v1h-3z"/><path fill="#e1af66" d="M6 4h2v1h3v10H9v-1H6z"/><path fill="#4a985c" d="M2 6h3v2H4v1H2zm11 5h3v2h-3zM7 11h2v2H7z"/><path fill="#348bce" d="M2 12h2v-2h3V9h3v1h2V9h2v2h-3v1H9v-1H6v1H5v2H2z"/><path fill="#8f263b" d="M11 1h5v1h1v4h-1v1h-1v1h-1v1h-1V8h-1V7h-1V6h-1V2h1z"/><path fill="#ff5341" d="M11 2h5v3h-1v1h-1v1h-1V6h-1V5h-1z"/><path fill="#fff4c4" d="M13 3h2v2h-2z"/>',
  pc: '<path fill="#d0d6ed" d="M1 1h16v13H1zM6 14h6v2h3v1H3v-1h3z"/><path fill="#8589ae" d="M1 12h16v2H1z"/><path fill="#191c37" d="M3 3h12v8H3z"/><path fill="#67ebd4" d="M4 4h10v6H4z"/><path fill="#1d5e80" d="M6 5h1v1h1v2H7v1H6V8h1V6H6zm3 3h3v1H9z"/><path fill="#60ff93" d="M13 12h2v1h-2z"/>',
  sun: '<path fill="#ffbf35" d="M6 4h6v2h2v6h-2v2H6v-2H4V6h2zM8 0h2v3H8zm0 15h2v3H8zM0 8h3v2H0zm15 0h3v2h-3zM2 2h2v2H2zm12 0h2v2h-2zM2 14h2v2H2zm12 0h2v2h-2z"/><path fill="#fff279" d="M6 5h5v2h2v3h-2v2H6z"/>',
  expand:
    '<path d="M2 7V2h5m4 0h5v5M2 11v5h5m4 0h5v-5" fill="none" stroke="currentColor" stroke-width="2.4"/>',
  menu: '<path d="M2 3h14v2H2zm0 5h14v2H2zm0 5h14v2H2z"/>',
  mute: '<path d="M1 6h3l5-4v14l-5-4H1zM11 6h2v2h2V6h2v2h-2v2h2v2h-2v-2h-2v2h-2v-2h2V8h-2z"/>',
  audio: '<path d="M1 6h3l5-4v14l-5-4H1zm10-1h2v2h1v4h-1v2h-2zm3-3h2v2h1v2h1v6h-1v2h-1v2h-2v-3h1V5h-1z"/>',
  bash:
    '<path fill="#f3c1d9" d="M1 1h16v16H1z"/><path fill="#22162d" d="M2 3h14v13H2z"/><path fill="#80faca" d="M6 4h1v1h2v2H5v1h4v1h1v3H9v1H7v1H6v-1H4v-2h4v-1H4V9H3V6h1V5h2z"/><path fill="#fff6d5" d="M11 12h4v2h-4z"/>',
  exam:
    '<path fill="#fff3d4" d="M3 1h8v4h4v12H3z"/><path fill="#d2a976" d="M11 1h1v1h1v1h1v1h1v1h-4z"/><path fill="#287c72" d="M5 6h2v2H5zm0 4h2v2H5z"/><path fill="#6a5978" d="M8 6h5v1H8zm0 4h5v1H8zm-3 4h8v1H5z"/>',
  terminal:
    '<path fill="#5bace8" d="M0 2h18v14H0z"/><path d="m4 5 4 4-4 4m5-1h5" stroke="white" fill="none" stroke-width="2"/>',
  arrow: '<path d="M4 1h3v2h3v2h3v2h3v4h-3v2h-3v2H7v2H4z"/>',
  trophy:
    '<path fill="#322044" d="M3 1h12v2h3v6h-2v2h-4v1h-2v2h4v3H4v-3h4v-2H6v-1H2V9H0V3h3z"/><path fill="#f3a12f" d="M1 4h16v5h-2v1h-3V8h3V6H3v2h3v2H3V9H1zM5 15h8v1H5zm3-4h2v4H8z"/><path fill="#ffd146" d="M4 2h10v7h-2v2H6V9H4z"/><path fill="#fff59a" d="M5 3h2v5H5z"/>',
};
function icon(key) {
  return (
    '<svg class="ico" aria-hidden="true" viewBox="0 0 18 18" fill="currentColor" shape-rendering="crispEdges">' +
    icons[key] +
    '</svg>'
  );
}
document
  .querySelectorAll('[data-icon]')
  .forEach((el) => el.replaceWith(document.createRange().createContextualFragment(icon(el.dataset.icon))));
