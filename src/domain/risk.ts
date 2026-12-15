/**
 * Évaluation simplifiée du risque chimique, inspirée de la méthode de hiérarchisation
 * des risques potentiels de l'INRS (ND 2233) : classe de danger × classe d'exposition.
 * C'est un outil d'aide au classement des priorités, pas une évaluation réglementaire complète.
 */
import type { Db, Frequency, Place, Product } from "../data/types";
import { dangerLevel, isCmr, isCorrosive, isFlammable, isOxidizer, isToxic } from "./clp";

export type Priority = "forte" | "moyenne" | "faible";

const FREQ: Record<Frequency, number> = { occasionnelle: 1, intermittente: 2, frequente: 3, permanente: 4 };

/** Classe d'exposition [fréquence][quantité], de 1 à 5 */
const EXPO = [
  [1, 1, 2, 2, 3],
  [1, 2, 2, 3, 4],
  [2, 2, 3, 4, 5],
  [2, 3, 4, 5, 5],
];
const DANGER_SCORE = [1, 10, 100, 1000, 10000];
const EXPO_SCORE = [1, 3, 10, 30, 100];

/** Classe de quantité : part de la consommation annuelle par rapport au produit le plus utilisé */
export function quantityClass(yearly: number, maxYearly: number): number {
  if (maxYearly <= 0 || yearly <= 0) return 1;
  const r = yearly / maxYearly;
  if (r < 0.01) return 1;
  if (r < 0.05) return 2;
  if (r < 0.12) return 3;
  if (r < 0.33) return 4;
  return 5;
}

export interface Risk {
  danger: number;
  quantity: number;
  frequency: number;
  exposure: number;
  score: number;
  priority: Priority;
}

export function risk(p: Product, maxYearly: number): Risk {
  const danger = dangerLevel(p.hazards);
  const quantity = quantityClass(p.yearly, maxYearly);
  const frequency = FREQ[p.frequency];
  const exposure = EXPO[frequency - 1][quantity - 1];
  const score = DANGER_SCORE[danger - 1] * EXPO_SCORE[exposure - 1];
  const priority: Priority = score >= 10000 ? "forte" : score >= 100 ? "moyenne" : "faible";
  return { danger, quantity, frequency, exposure, score, priority };
}

export const PRIORITY_LABEL: Record<Priority, string> = { forte: "Priorité forte", moyenne: "Priorité moyenne", faible: "Priorité faible" };

export const active = (db: Db) => db.products.filter((p) => !p.archived);
export const maxYearly = (db: Db) => Math.max(0, ...active(db).map((p) => p.yearly));

/* ---------- Stockage ---------- */

export interface StorageIssue {
  placeId: string;
  level: "incompatible" | "a-revoir";
  title: string;
  detail: string;
  products: string[];
}

export function storageIssues(db: Db): StorageIssue[] {
  const out: StorageIssue[] = [];
  const list = active(db);
  for (const place of db.places) {
    const here = list.filter((p) => p.placeId === place.id);
    const names = (ps: Product[]) => ps.map((p) => p.id);
    const flam = here.filter((p) => isFlammable(p.hazards));
    const ox = here.filter((p) => isOxidizer(p.hazards));
    if (flam.length && ox.length)
      out.push({
        placeId: place.id,
        level: "incompatible",
        title: "Inflammables et comburants ensemble",
        detail: "Un comburant entretient et aggrave un feu : rangez-le à l'écart des produits inflammables.",
        products: names([...flam, ...ox]),
      });
    const acids = here.filter((p) => isCorrosive(p.hazards) && p.nature === "acide");
    const bases = here.filter((p) => isCorrosive(p.hazards) && p.nature === "base");
    if (acids.length && bases.length)
      out.push({
        placeId: place.id,
        level: "incompatible",
        title: "Acides et bases ensemble",
        detail: "En cas de fuite, un acide et une base réagissent violemment : séparez-les, chacun sur son bac de rétention.",
        products: names([...acids, ...bases]),
      });
    const tox = here.filter((p) => isToxic(p.hazards));
    if (tox.length && !place.locked)
      out.push({
        placeId: place.id,
        level: "a-revoir",
        title: "Produits toxiques ou CMR hors armoire fermée",
        detail: "Ces produits doivent être rangés sous clé, accessibles aux seules personnes qui les utilisent.",
        products: names(tox),
      });
    const flamLiquids = flam.filter((p) => p.hazards.some((h) => ["H224", "H225", "H226"].includes(h)));
    if (flamLiquids.length && place.kind !== "armoire-inflammables" && place.kind !== "exterieur")
      out.push({
        placeId: place.id,
        level: "a-revoir",
        title: "Liquides inflammables hors armoire adaptée",
        detail: "Rangez-les dans une armoire pour produits inflammables, loin des sources de chaleur et d'étincelles.",
        products: names(flamLiquids),
      });
    const corrLiquids = here.filter((p) => isCorrosive(p.hazards) && p.unit === "L");
    if (corrLiquids.length && place.kind === "etagere")
      out.push({
        placeId: place.id,
        level: "a-revoir",
        title: "Corrosifs liquides sans rétention",
        detail: "Posez-les sur un bac de rétention, en bas de l'étagère, jamais au-dessus des yeux.",
        products: names(corrLiquids),
      });
  }
  return out;
}

/* ---------- Alertes ---------- */

export type AlertKind = "fds-manquante" | "fds-ancienne" | "perime" | "peremption-proche" | "stockage" | "cmr" | "plan-action";

export interface Alert {
  kind: AlertKind;
  level: "rouge" | "orange";
  title: string;
  detail: string;
  productId?: string;
  placeId?: string;
}

export const DAY = 86400000;
export const parseDate = (s: string) => new Date(`${s}T12:00:00`).getTime();
export const fmtDate = (s: string | null) => (s ? new Date(`${s}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }) : "—");

export function alerts(db: Db, now = Date.now()): Alert[] {
  const out: Alert[] = [];
  const max = maxYearly(db);
  for (const p of active(db)) {
    if (!p.sdsDate)
      out.push({ kind: "fds-manquante", level: "rouge", title: `Pas de FDS pour ${p.name}`, detail: "Demandez la fiche de données de sécurité au fournisseur : il doit vous la remettre gratuitement.", productId: p.id });
    else if (now - parseDate(p.sdsDate) > 3 * 365 * DAY)
      out.push({ kind: "fds-ancienne", level: "orange", title: `FDS de ${p.name} révisée il y a plus de 3 ans`, detail: "Vérifiez auprès du fournisseur qu'il n'existe pas de version plus récente.", productId: p.id });
    if (p.expiry) {
      const d = parseDate(p.expiry) - now;
      if (d < 0) out.push({ kind: "perime", level: "rouge", title: `${p.name} est périmé`, detail: `Date limite dépassée le ${fmtDate(p.expiry)}. À faire reprendre ou éliminer par une filière agréée.`, productId: p.id });
      else if (d < 60 * DAY) out.push({ kind: "peremption-proche", level: "orange", title: `${p.name} périme bientôt`, detail: `Date limite : ${fmtDate(p.expiry)}.`, productId: p.id });
    }
    if (isCmr(p.hazards))
      out.push({
        kind: "cmr",
        level: "rouge",
        title: `${p.name} est un produit CMR`,
        detail: "Le Code du travail impose d'étudier sa substitution par un produit moins dangereux, et de tracer les expositions.",
        productId: p.id,
      });
    const r = risk(p, max);
    if (r.priority === "forte" && !p.actions.some((a) => !a.done))
      out.push({ kind: "plan-action", level: "orange", title: `Aucune action prévue pour ${p.name}`, detail: "Priorité forte : notez au moins une mesure de prévention, son responsable et son échéance.", productId: p.id });
  }
  for (const s of storageIssues(db))
    out.push({ kind: "stockage", level: s.level === "incompatible" ? "rouge" : "orange", title: s.title, detail: `${db.places.find((x) => x.id === s.placeId)?.name ?? ""} : ${s.detail}`, placeId: s.placeId });
  const rank = (a: Alert) => (a.level === "rouge" ? 0 : 1);
  return out.sort((a, b) => rank(a) - rank(b));
}

export function placeName(places: Place[], id: string) {
  const p = places.find((x) => x.id === id);
  return p ? `${p.room} · ${p.name}` : "Non rangé";
}
