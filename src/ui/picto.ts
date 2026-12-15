/** Pictogrammes de danger CLP, dessinés en SVG (losange rouge, symbole noir). */
import type { Pictogram } from "../data/types";
import { PICTOGRAMS } from "../domain/clp";

const SYMBOLS: Record<Pictogram, string> = {
  GHS01:
    '<circle cx="50" cy="56" r="11"/><path d="M50 30v9M50 73v-2M29 56h-6M77 56h-6M35 41l5 5M65 41l-5 5M35 71l5-5M65 71l-5-5" stroke="#000" stroke-width="4" stroke-linecap="round"/>',
  GHS02:
    '<path d="M50 24c3 10 15 15 15 30 0 9-6 15-15 15s-15-6-15-15c0-7 4-11 7-14 0 5 2 8 5 9-2-10 0-18 3-25z"/><path d="M30 74h40" stroke="#000" stroke-width="5"/>',
  GHS03:
    '<path d="M50 24c2 7 10 10 10 20 0 6-4 9-10 9s-10-3-10-9c0-5 3-7 5-9 0 3 1 5 3 6-1-7 0-12 2-17z"/><circle cx="50" cy="64" r="9" fill="none" stroke="#000" stroke-width="5"/><path d="M30 77h40" stroke="#000" stroke-width="5"/>',
  GHS04:
    '<g transform="rotate(-35 50 52)"><rect x="40" y="30" width="20" height="44" rx="9"/><rect x="45" y="23" width="10" height="8" rx="2"/></g>',
  GHS05:
    '<path d="M30 26l8 4-5 10-8-4zM62 26l8 4-5 10-8-4z"/><circle cx="33" cy="49" r="2.6"/><circle cx="64" cy="49" r="2.6"/><path d="M27 62h18v4H27zM56 60c4 0 8 2 12 2h4v6H58z"/><path d="M26 74h48" stroke="#000" stroke-width="4"/>',
  GHS06:
    '<path d="M50 26c-10 0-17 7-17 16 0 6 3 10 7 12v6h20v-6c4-2 7-6 7-12 0-9-7-16-17-16z"/><circle cx="43" cy="42" r="4" fill="#fff"/><circle cx="57" cy="42" r="4" fill="#fff"/><path d="M30 64l40 12M70 64L30 76" stroke="#000" stroke-width="5" stroke-linecap="round"/>',
  GHS07: '<path d="M45 26h10l-2 32h-6z"/><circle cx="50" cy="68" r="5"/>',
  GHS08:
    '<circle cx="50" cy="31" r="7"/><path d="M33 76c0-18 6-34 17-34s17 16 17 34z"/><path d="M50 50l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z" fill="#fff"/>',
  GHS09:
    '<path d="M34 40v34M34 50l-8-6M34 46l7-7M34 58l8-5" stroke="#000" stroke-width="3.5" stroke-linecap="round" fill="none"/><path d="M48 64c6-6 14-6 20 0-6 6-14 6-20 0zM48 64l-5-4v8z"/><path d="M26 76h48" stroke="#000" stroke-width="3"/>',
};

export function picto(p: Pictogram, size = 40): string {
  const label = `${p} : ${PICTOGRAMS[p]}`;
  return `<svg class="picto" viewBox="0 0 100 100" width="${size}" height="${size}" role="img" aria-label="${label}"><title>${label}</title><path d="M50 4 96 50 50 96 4 50z" fill="#fff" stroke="#D3201B" stroke-width="7" stroke-linejoin="round"/><g fill="#000">${SYMBOLS[p]}</g></svg>`;
}
