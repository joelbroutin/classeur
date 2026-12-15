/** Modèle de données de Classeur. */

export type Pictogram = "GHS01" | "GHS02" | "GHS03" | "GHS04" | "GHS05" | "GHS06" | "GHS07" | "GHS08" | "GHS09";

/** Nature d'un produit corrosif, pour séparer acides et bases au stockage */
export type Nature = "acide" | "base" | "autre";

export type Frequency = "occasionnelle" | "intermittente" | "frequente" | "permanente";

export type StorageKind = "armoire-inflammables" | "armoire-ventilee" | "armoire-fermee" | "etagere" | "bac-retention" | "exterieur";

export interface Company {
  name: string;
  activity: string;
  address: string;
  city: string;
  manager: string;
  staff: number;
}

export interface Place {
  id: string;
  name: string;
  /** Local (atelier, cabine, réserve…) */
  room: string;
  kind: StorageKind;
  /** Fermé à clé */
  locked: boolean;
}

export interface Action {
  text: string;
  owner: string;
  /** Échéance AAAA-MM-JJ */
  due: string;
  done: boolean;
}

export interface Product {
  id: string;
  name: string;
  supplier: string;
  /** Référence fournisseur */
  ref: string;
  use: string;
  /** Postes ou personnes qui l'utilisent */
  users: string;
  placeId: string;
  /** Conditionnement, en litres ou kilos */
  size: number;
  unit: "L" | "kg";
  /** Nombre de contenants en stock */
  count: number;
  /** Quantité consommée par an, en litres ou kilos */
  yearly: number;
  frequency: Frequency;
  hazards: string[];
  nature: Nature;
  /** Date de révision de la FDS (AAAA-MM-JJ), null si pas de FDS */
  sdsDate: string | null;
  /** Nom du fichier de FDS joint (le fichier est dans IndexedDB) */
  sdsFile: string | null;
  /** Date limite d'utilisation, AAAA-MM-JJ */
  expiry: string | null;
  opened: string | null;
  ppe: string[];
  actions: Action[];
  notes: string;
  archived: boolean;
}

export interface Db {
  version: 1;
  company: Company;
  places: Place[];
  products: Product[];
}

export const STORAGE_KINDS: Record<StorageKind, string> = {
  "armoire-inflammables": "Armoire pour inflammables",
  "armoire-ventilee": "Armoire ventilée",
  "armoire-fermee": "Armoire fermée à clé",
  etagere: "Étagère ouverte",
  "bac-retention": "Bac de rétention",
  exterieur: "Abri extérieur",
};

export const FREQUENCIES: Record<Frequency, string> = {
  occasionnelle: "Occasionnelle (quelques fois par an)",
  intermittente: "Intermittente (quelques fois par mois)",
  frequente: "Fréquente (chaque semaine)",
  permanente: "Permanente (chaque jour)",
};

export const PPE = ["Gants", "Lunettes", "Visière", "Masque à cartouche", "Masque anti-poussière", "Combinaison", "Tablier", "Chaussures de sécurité"];
