/** Petits éléments réutilisés : pictogrammes, priorité, état de la FDS. */
import type { Product } from "../data/types";
import { pictogramsOf, signalWord } from "../domain/clp";
import { DAY, parseDate, type Priority } from "../domain/risk";
import { picto } from "./picto";
import { h } from "./dom";

export function pictoRow(codes: string[], size = 26) {
  const ps = pictogramsOf(codes);
  return h("span", { class: "pictos", html: ps.length ? ps.map((p) => picto(p, size)).join("") : '<span class="muted small">Non classé</span>' });
}

export function signal(codes: string[]) {
  const s = signalWord(codes);
  return s ? h("span", { class: `signal signal-${s === "Danger" ? "danger" : "attention"}` }, s) : null;
}

export const priorityPill = (p: Priority) => h("span", { class: `prio prio-${p}` }, p === "forte" ? "Forte" : p === "moyenne" ? "Moyenne" : "Faible");

export function sdsState(p: Product, now = Date.now()): { label: string; cls: "ok" | "warn" | "bad" } {
  if (!p.sdsDate) return { label: "Manquante", cls: "bad" };
  const years = (now - parseDate(p.sdsDate)) / (365 * DAY);
  if (years > 3) return { label: `${Math.floor(years)} ans`, cls: "warn" };
  return { label: new Date(`${p.sdsDate}T12:00:00`).toLocaleDateString("fr-FR", { month: "short", year: "numeric" }), cls: "ok" };
}

export const qty = (p: Product) => {
  const total = p.size * p.count;
  const n = (x: number) => x.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
  return `${p.count} × ${n(p.size)} ${p.unit}${p.count > 1 ? ` (${n(total)} ${p.unit})` : ""}`;
};
