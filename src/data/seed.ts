/**
 * Garage fictif de démonstration. Les produits et leurs marques sont inventés ;
 * les mentions de danger sont plausibles pour ce type de produit, à titre d'exemple.
 */
import type { Action, Db, Frequency, Nature, Place, Product } from "./types";

const DAY = 86400000;
const iso = (days: number, from = Date.now()) => new Date(from + days * DAY).toISOString().slice(0, 10);

const places: Place[] = [
  { id: "pl1", room: "Atelier mécanique", name: "Étagère murale", kind: "etagere", locked: false },
  { id: "pl2", room: "Atelier mécanique", name: "Armoire inflammables", kind: "armoire-inflammables", locked: true },
  { id: "pl3", room: "Cabine de peinture", name: "Armoire ventilée", kind: "armoire-ventilee", locked: false },
  { id: "pl4", room: "Réserve", name: "Rayonnage", kind: "etagere", locked: false },
  { id: "pl5", room: "Cour", name: "Abri des bouteilles de gaz", kind: "exterieur", locked: true },
  { id: "pl6", room: "Cour", name: "Cuve de récupération", kind: "exterieur", locked: false },
  { id: "pl7", room: "Bureau", name: "Placard d'entretien", kind: "armoire-fermee", locked: true },
];

type Row = [
  name: string,
  supplier: string,
  use: string,
  users: string,
  place: string,
  size: number,
  unit: "L" | "kg",
  count: number,
  yearly: number,
  freq: Frequency,
  hazards: string[],
  nature: Nature,
  /** âge de la FDS en jours, null si absente */
  sdsAge: number | null,
  /** péremption dans N jours, null si aucune */
  expiry: number | null,
  ppe: string[],
  actions?: Action[],
];

const act = (text: string, owner: string, dueDays: number, done = false): Action => ({ text, owner, due: iso(dueDays), done });

const rows: Row[] = [
  ["Nettoyant freins Frein Net 500", "Autoprim", "Nettoyage des freins et des pièces", "Mécaniciens", "pl1", 0.5, "L", 24, 120, "permanente", ["H222", "H229", "H315", "H336", "H411"], "autre", 220, null, ["Gants", "Lunettes"], [act("Installer une aspiration au poste de nettoyage des freins", "Thomas Lefebvre", 75)]],
  ["Dégraissant moteur Solvex D", "Autoprim", "Dégraissage moteur avant intervention", "Mécaniciens", "pl2", 5, "L", 2, 40, "frequente", ["H226", "H304", "H336", "EUH066", "H411"], "autre", 400, null, ["Gants", "Lunettes"]],
  ["Liquide de refroidissement −35 °C", "Distrimeca", "Vidange et appoint du circuit de refroidissement", "Mécaniciens", "pl4", 5, "L", 12, 150, "intermittente", ["H302", "H373"], "autre", 300, null, ["Gants"]],
  ["Huile moteur 5W30 Longlife", "Distrimeca", "Vidanges", "Mécaniciens", "pl4", 208, "L", 1, 1600, "permanente", ["H412"], "autre", 500, null, ["Gants"]],
  ["Huiles usagées", "Collecte Côte d'Opale", "Récupération des huiles de vidange", "Mécaniciens", "pl6", 600, "L", 1, 1300, "permanente", ["H350", "H411"], "autre", 150, null, ["Gants", "Lunettes"], [act("Gants nitrile manchettes longues pour les vidanges", "Thomas Lefebvre", -20, true), act("Faire enlever la cuve tous les deux mois par la filière agréée", "Sandrine Lefebvre", 30)]],
  ["Liquide de frein DOT 4", "Autoprim", "Purge et remplacement du liquide de frein", "Mécaniciens", "pl4", 1, "L", 10, 30, "intermittente", ["H319"], "autre", 640, 400, ["Gants", "Lunettes"]],
  ["Lave-glace concentré hiver", "Distrimeca", "Appoint lave-glace", "Mécaniciens, accueil", "pl4", 5, "L", 8, 120, "frequente", ["H225", "H319"], "autre", 180, null, ["Gants"]],
  ["Électrolyte pour batterie", "Batteries du Nord", "Remise à niveau des batteries", "Mécaniciens", "pl1", 1, "L", 6, 6, "occasionnelle", ["H290", "H314"], "acide", 820, null, ["Gants", "Lunettes", "Visière", "Tablier"]],
  ["Nettoyant jantes Brillor", "Lavauto Pro", "Nettoyage des jantes avant restitution", "Préparateur", "pl1", 5, "L", 3, 45, "frequente", ["H290", "H314"], "base", 260, null, ["Gants", "Lunettes"]],
  ["Diluant peinture Dilu 2K", "Carrosserie Service", "Dilution des peintures et nettoyage du pistolet", "Peintre", "pl3", 5, "L", 4, 90, "permanente", ["H225", "H304", "H315", "H336", "H373", "H411"], "autre", 330, null, ["Gants", "Masque à cartouche", "Combinaison"]],
  ["Durcisseur 2K HS", "Carrosserie Service", "Catalyse des vernis et apprêts", "Peintre", "pl3", 1, "L", 6, 40, "permanente", ["H226", "H317", "H332", "H334", "H335"], "autre", 210, 40, ["Gants", "Masque à cartouche", "Combinaison"], [act("Équiper le peintre d'un masque à adduction d'air pour la pulvérisation des produits 2K", "Thomas Lefebvre", 20)]],
  ["Vernis 2K brillant", "Carrosserie Service", "Vernis de finition", "Peintre", "pl3", 5, "L", 2, 60, "frequente", ["H226", "H317", "H336"], "autre", 210, -20, ["Gants", "Masque à cartouche", "Combinaison"]],
  ["Base peinture hydro", "Carrosserie Service", "Teintes de carrosserie", "Peintre", "pl3", 1, "L", 30, 80, "permanente", ["H412"], "autre", 190, null, ["Gants", "Combinaison"]],
  ["Mastic polyester Fibro", "Carrosserie Service", "Rebouchage carrosserie", "Carrossier", "pl3", 1.8, "kg", 5, 25, "permanente", ["H226", "H315", "H319", "H332", "H361", "H372"], "autre", 1300, null, ["Gants", "Masque anti-poussière"]],
  ["Durcisseur pour mastic", "Carrosserie Service", "Catalyse du mastic", "Carrossier", "pl3", 0.05, "kg", 10, 1, "frequente", ["H317", "H319", "H410"], "autre", null, null, ["Gants", "Lunettes"]],
  ["Acétylène", "Gaz Littoral", "Soudure et chauffe", "Carrossier", "pl5", 7, "kg", 1, 14, "occasionnelle", ["H220", "H280"], "autre", 700, null, ["Lunettes"]],
  ["Oxygène", "Gaz Littoral", "Soudure et chauffe", "Carrossier", "pl5", 10, "L", 1, 20, "occasionnelle", ["H270", "H280"], "autre", 700, null, ["Lunettes"]],
  ["Dégrippant multifonction", "Autoprim", "Déblocage des vis et écrous", "Mécaniciens", "pl1", 0.4, "L", 18, 30, "permanente", ["H222", "H229", "H336", "H411"], "autre", 1250, null, ["Gants"]],
  ["Graisse lithium", "Distrimeca", "Graissage des rotules et cardans", "Mécaniciens", "pl4", 1, "kg", 4, 8, "intermittente", [], "autre", 1500, null, ["Gants"]],
  ["AdBlue", "Distrimeca", "Appoint des véhicules diesel", "Mécaniciens", "pl4", 10, "L", 6, 200, "frequente", [], "autre", 420, null, []],
  ["Savon d'atelier micro-billes", "Lavauto Pro", "Lavage des mains", "Tout le personnel", "pl1", 4, "L", 3, 36, "permanente", [], "autre", 520, null, []],
  ["Colle cyanoacrylate", "Autoprim", "Petites réparations d'habillage", "Mécaniciens", "pl7", 0.02, "kg", 6, 0.1, "occasionnelle", ["H315", "H319", "H335"], "autre", null, null, ["Gants"]],
  ["Eau de Javel 9,6 %", "Hygiène Opale", "Désinfection des sanitaires", "Entretien", "pl7", 1, "L", 4, 12, "intermittente", ["H290", "H314", "H400"], "base", 360, null, ["Gants", "Lunettes"]],
  ["Détartrant sanitaires", "Hygiène Opale", "Entretien des sanitaires", "Entretien", "pl7", 0.75, "L", 3, 6, "intermittente", ["H290", "H314"], "acide", 360, null, ["Gants", "Lunettes"]],
];

export function seed(now = Date.now()): Db {
  const products: Product[] = rows.map((r, i) => ({
    id: `p${String(i + 1).padStart(2, "0")}`,
    name: r[0],
    supplier: r[1],
    ref: `${r[1].slice(0, 3).toUpperCase()}-${1000 + i * 37}`,
    use: r[2],
    users: r[3],
    placeId: r[4],
    size: r[5],
    unit: r[6],
    count: r[7],
    yearly: r[8],
    frequency: r[9],
    hazards: r[10],
    nature: r[11],
    sdsDate: r[12] === null ? null : iso(-r[12], now),
    sdsFile: null,
    expiry: r[13] === null ? null : iso(r[13], now),
    opened: null,
    ppe: r[14],
    actions: r[15] ?? [],
    notes: "",
    archived: false,
  }));
  return {
    version: 1,
    company: {
      name: "Garage des Dunes",
      activity: "Mécanique et carrosserie",
      address: "8 rue des Garennes",
      city: "62200 Boulogne-sur-Mer",
      manager: "Thomas Lefebvre",
      staff: 6,
    },
    places,
    products,
  };
}
