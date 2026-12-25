// Inline SVG icons: 24px grid, 2px ink outline, one fill colour each.
import { PAL } from './ink.js';

// [fill, shapes]. Shapes take the fill and outline from the group.
const ICONS = {
  coin: [PAL.gold, '<circle cx="12" cy="12" r="9"/><path d="M12 8v8M9.6 10h4" fill="none"/>'],
  star: [PAL.gold, '<path d="M12 3l2.7 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.6 19.6l1.1-6L3.3 9.4l6-.8z"/>'],
  paw: [PAL.rose, '<ellipse cx="12" cy="16" rx="5.2" ry="4.4"/><circle cx="5.2" cy="11" r="2.2"/><circle cx="9.2" cy="6" r="2.2"/><circle cx="14.8" cy="6" r="2.2"/><circle cx="18.8" cy="11" r="2.2"/>'],
  heart: [PAL.rose, '<path d="M12 20C2 13 3 4.500 8 4.500c2 0 3.300 1.200 4 2.600.7-1.400 2-2.600 4-2.600 5 0 6 8.500-4 15.500z"/>'],
  cup: [PAL.cream, '<path d="M4 9h13v5a6 6 0 0 1-6 6h-1a6 6 0 0 1-6-6z"/><path d="M17 11h1.500a2.500 2.500 0 0 1 0 5H16M8 3v3M12.500 3v3" fill="none"/>'],
  chair: [PAL.walnut, '<path d="M6 3h12v9H6z"/><path d="M5 12h14v3H5zM7 15v6M17 15v6" />'],
  table: [PAL.walnut, '<ellipse cx="12" cy="8" rx="9.5" ry="3.5"/><path d="M12 11.500V20M7.500 20.500h9" fill="none"/>'],
  barista: [PAL.honey, '<circle cx="12" cy="7" r="4"/><path d="M4.500 21c0-5 3.300-8 7.500-8s7.500 3 7.500 8z"/><path d="M9 15v6M15 15v6" fill="none"/>'],
  server: [PAL.paper, '<path d="M3 15h18M5 15a7 7 0 0 1 14 0z"/><path d="M12 8V5.500M4 19h16" fill="none"/>'],
  mouse: ['#c4aeaa', '<path d="M5 15c-4 0-3 5 1 5" fill="none"/><path d="M5 17c0-5 4-8 8-8s9 5 9 8z"/><circle cx="13" cy="8" r="3"/><path d="M18 14.500v.200" fill="none"/>'],
  feather: [PAL.gold, '<path d="M8 16C8 8 14 3 21 3c0 7-5 13-13 13z"/><path d="M3 21 16 8" fill="none"/>'],
  fish: [PAL.sky, '<path d="M3 12c3-6 10-7 14 0-4 7-11 6-14 0z"/><path d="M17 12l5-4v8z"/><path d="M7 11v.200" fill="none"/>'],
  yarn: [PAL.rose, '<circle cx="11" cy="12" r="8"/><path d="M5 8c5 0 11 4 12 10M4 13c4 0 8 2 10 7M9 4.500c4 1 8 5 10 9M17 18c1 3 3 3 5 2" fill="none"/>'],
  plant: [PAL.leaf, '<path d="M12 13C6 13 4 9 4 5c5 0 8 2 8 8zM12 13c0-6 3-9 8-9 0 5-3 9-8 9z"/><path d="M7 14h10l-1.500 7h-7z" fill="' + PAL.terracotta + '"/>'],
  fish: [PAL.cream, '<path d="M3 12c3-5 10-6 14 0-4 6-11 5-14 0z"/><path d="M17 12l4-4v8z"/><circle cx="7.500" cy="11" r="1" fill="' + PAL.ink + '" stroke="none"/>'],
  espresso: [PAL.honey, '<path d="M4 3h16v6H4zM6 9h12v12H6z"/><path d="M10 9v3h4V9M9.500 17h5v2.500h-5z" fill="' + PAL.paper + '"/>'],
  menu: [PAL.paper, '<path d="M5 3h14v18H5z"/><path d="M8.500 8h7M8.500 12h7M8.500 16h4" fill="none"/>'],
  help: [PAL.paper, '<circle cx="12" cy="12" r="9"/><path d="M9.300 9.500a2.700 2.700 0 1 1 3.700 2.500c-.8.4-1 .9-1 1.800" fill="none"/><circle cx="12" cy="17" r=".6" fill="' + PAL.ink + '"/>'],
  'sound-on': [PAL.gold, '<path d="M4 9h4l5-5v16l-5-5H4z"/><path d="M16 9c1.500 1.500 1.500 4.500 0 6M18.500 6c3.500 3.500 3.500 8.500 0 12" fill="none"/>'],
  'sound-off': [PAL.paper, '<path d="M4 9h4l5-5v16l-5-5H4z"/><path d="M16 9.500l5 5M21 9.500l-5 5" fill="none"/>'],
  pause: [PAL.gold, '<path d="M6 4h4v16H6zM14 4h4v16h-4z"/>'],
  play: [PAL.gold, '<path d="M7 4l12 8-12 8z"/>'],
  home: [PAL.paper, '<path d="M3 11l9-8 9 8h-3v10H6V11z"/><path d="M10 21v-6h4v6" fill="none"/>'],
  restart: [PAL.paper, '<path d="M5 12a7 7 0 1 0 2.300-5.200" fill="none"/><path d="M4 3l1 6 6-1" fill="none"/>'],
  close: [PAL.paper, '<path d="M6 6l12 12M18 6L6 18" fill="none"/>'],
  lock: [PAL.gold, '<path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none"/><path d="M5 11h14v10H5z"/>'],
  check: [PAL.leafPale, '<circle cx="12" cy="12" r="9"/><path d="M7.500 12.500l3 3 6-6.500" fill="none"/>'],
  arrow: [PAL.gold, '<path d="M3 9h9V4l9 8-9 8v-5H3z"/>'],
};

export function icon(name, size = 24) {
  const [fill, shapes] = ICONS[name] || ICONS.paw;
  return `<svg class="icon icon-${name}" viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false"><g fill="${fill}" stroke="${PAL.ink}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${shapes}</g></svg>`;
}
