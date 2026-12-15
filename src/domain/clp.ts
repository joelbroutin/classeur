/**
 * Étiquetage CLP : mentions de danger courantes, pictogrammes et mention d'avertissement.
 * Libellés tirés du règlement (CE) n° 1272/2008, version française.
 */
import type { Pictogram } from "../data/types";

export interface Hazard {
  code: string;
  text: string;
  pictogram: Pictogram | null;
  /** Mention « Danger » (sinon « Attention ») */
  danger: boolean;
  /** Classe de danger pour la hiérarchisation des risques, de 1 (faible) à 5 (très élevé) */
  level: number;
  /** Cancérogène, mutagène ou toxique pour la reproduction */
  cmr?: boolean;
  group: "physique" | "sante" | "environnement";
}

const H = (code: string, text: string, pictogram: Pictogram | null, danger: boolean, level: number, group: Hazard["group"], cmr = false): Hazard => ({
  code,
  text,
  pictogram,
  danger,
  level,
  group,
  cmr,
});

export const HAZARDS: Hazard[] = [
  H("H220", "Gaz extrêmement inflammable.", "GHS02", true, 1, "physique"),
  H("H222", "Aérosol extrêmement inflammable.", "GHS02", true, 1, "physique"),
  H("H223", "Aérosol inflammable.", "GHS02", false, 1, "physique"),
  H("H224", "Liquide et vapeurs extrêmement inflammables.", "GHS02", true, 1, "physique"),
  H("H225", "Liquide et vapeurs très inflammables.", "GHS02", true, 1, "physique"),
  H("H226", "Liquide et vapeurs inflammables.", "GHS02", false, 1, "physique"),
  H("H228", "Matière solide inflammable.", "GHS02", false, 1, "physique"),
  H("H229", "Récipient sous pression : peut éclater sous l'effet de la chaleur.", null, false, 1, "physique"),
  H("H270", "Peut provoquer ou aggraver un incendie ; comburant.", "GHS03", true, 1, "physique"),
  H("H272", "Peut aggraver un incendie ; comburant.", "GHS03", false, 1, "physique"),
  H("H280", "Contient un gaz sous pression ; peut exploser sous l'effet de la chaleur.", "GHS04", false, 1, "physique"),
  H("H290", "Peut être corrosif pour les métaux.", "GHS05", false, 1, "physique"),
  H("H301", "Toxique en cas d'ingestion.", "GHS06", true, 4, "sante"),
  H("H302", "Nocif en cas d'ingestion.", "GHS07", false, 3, "sante"),
  H("H304", "Peut être mortel en cas d'ingestion et de pénétration dans les voies respiratoires.", "GHS08", true, 3, "sante"),
  H("H311", "Toxique par contact cutané.", "GHS06", true, 4, "sante"),
  H("H312", "Nocif par contact cutané.", "GHS07", false, 3, "sante"),
  H("H314", "Provoque des brûlures de la peau et des lésions oculaires graves.", "GHS05", true, 4, "sante"),
  H("H315", "Provoque une irritation cutanée.", "GHS07", false, 2, "sante"),
  H("H317", "Peut provoquer une allergie cutanée.", "GHS07", false, 4, "sante"),
  H("H318", "Provoque des lésions oculaires graves.", "GHS05", true, 3, "sante"),
  H("H319", "Provoque une sévère irritation des yeux.", "GHS07", false, 2, "sante"),
  H("H331", "Toxique par inhalation.", "GHS06", true, 4, "sante"),
  H("H332", "Nocif par inhalation.", "GHS07", false, 3, "sante"),
  H("H334", "Peut provoquer des symptômes allergiques ou d'asthme ou des difficultés respiratoires par inhalation.", "GHS08", true, 4, "sante"),
  H("H335", "Peut irriter les voies respiratoires.", "GHS07", false, 2, "sante"),
  H("H336", "Peut provoquer somnolence ou vertiges.", "GHS07", false, 2, "sante"),
  H("H340", "Peut induire des anomalies génétiques.", "GHS08", true, 5, "sante", true),
  H("H341", "Susceptible d'induire des anomalies génétiques.", "GHS08", false, 4, "sante", true),
  H("H350", "Peut provoquer le cancer.", "GHS08", true, 5, "sante", true),
  H("H351", "Susceptible de provoquer le cancer.", "GHS08", false, 4, "sante", true),
  H("H360", "Peut nuire à la fertilité ou au fœtus.", "GHS08", true, 5, "sante", true),
  H("H361", "Susceptible de nuire à la fertilité ou au fœtus.", "GHS08", false, 4, "sante", true),
  H("H370", "Risque avéré d'effets graves pour les organes.", "GHS08", true, 4, "sante"),
  H("H371", "Risque présumé d'effets graves pour les organes.", "GHS08", false, 3, "sante"),
  H("H372", "Risque avéré d'effets graves pour les organes à la suite d'expositions répétées ou d'une exposition prolongée.", "GHS08", true, 4, "sante"),
  H("H373", "Risque présumé d'effets graves pour les organes à la suite d'expositions répétées ou d'une exposition prolongée.", "GHS08", false, 3, "sante"),
  H("H400", "Très toxique pour les organismes aquatiques.", "GHS09", false, 1, "environnement"),
  H("H410", "Très toxique pour les organismes aquatiques, entraîne des effets néfastes à long terme.", "GHS09", false, 1, "environnement"),
  H("H411", "Toxique pour les organismes aquatiques, entraîne des effets néfastes à long terme.", "GHS09", false, 1, "environnement"),
  H("H412", "Nocif pour les organismes aquatiques, entraîne des effets néfastes à long terme.", null, false, 1, "environnement"),
  H("EUH066", "L'exposition répétée peut provoquer dessèchement ou gerçures de la peau.", null, false, 2, "sante"),
];

export const HAZARD_BY_CODE = new Map(HAZARDS.map((h) => [h.code, h]));

export const PICTOGRAMS: Record<Pictogram, string> = {
  GHS01: "Explosif",
  GHS02: "Inflammable",
  GHS03: "Comburant",
  GHS04: "Gaz sous pression",
  GHS05: "Corrosif",
  GHS06: "Toxique",
  GHS07: "Nocif, irritant",
  GHS08: "Danger pour la santé",
  GHS09: "Dangereux pour l'environnement",
};

const known = (codes: string[]) => codes.map((c) => HAZARD_BY_CODE.get(c)).filter((h): h is Hazard => !!h);

/** Pictogrammes à faire figurer, selon les règles de priorité du CLP (art. 26) */
export function pictogramsOf(codes: string[]): Pictogram[] {
  const set = new Set(known(codes).map((h) => h.pictogram).filter((p): p is Pictogram => !!p));
  // Le pictogramme toxique (GHS06) rend le point d'exclamation (GHS07) inutile ;
  // le corrosif (GHS05) aussi, pour l'irritation de la peau et des yeux.
  if (set.has("GHS06")) set.delete("GHS07");
  if (set.has("GHS05")) {
    const others = known(codes).filter((h) => h.pictogram === "GHS07" && !["H315", "H319"].includes(h.code));
    if (!others.length) set.delete("GHS07");
  }
  if (set.has("GHS08") && known(codes).some((h) => h.code === "H334")) {
    const others = known(codes).filter((h) => h.pictogram === "GHS07" && !["H317", "H315", "H319"].includes(h.code));
    if (!others.length) set.delete("GHS07");
  }
  return [...set].sort();
}

export function signalWord(codes: string[]): "Danger" | "Attention" | null {
  const hs = known(codes);
  if (!hs.length) return null;
  return hs.some((h) => h.danger) ? "Danger" : "Attention";
}

/** Classe de danger du produit pour la santé : la plus élevée de ses mentions, 1 si aucune */
export function dangerLevel(codes: string[]): number {
  return Math.max(1, ...known(codes).filter((h) => h.group === "sante").map((h) => h.level));
}

export const isCmr = (codes: string[]) => known(codes).some((h) => h.cmr);
export const isFlammable = (codes: string[]) => pictogramsOf(codes).includes("GHS02");
export const isOxidizer = (codes: string[]) => pictogramsOf(codes).includes("GHS03");
export const isToxic = (codes: string[]) => pictogramsOf(codes).includes("GHS06") || isCmr(codes);
export const isCorrosive = (codes: string[]) => known(codes).some((h) => h.code === "H314");
