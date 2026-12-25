// Inline SVG icons. Placeholder: a ring for every name until the real set is drawn.
export function icon(name, size = 24) {
  return `<svg class="icon icon-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true"><circle cx="12" cy="12" r="8" fill="currentColor" stroke="#3b2a24" stroke-width="2"/></svg>`;
}
