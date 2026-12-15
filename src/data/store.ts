/** Données enregistrées dans le navigateur (localStorage), fichiers de FDS dans IndexedDB. */
import { seed } from "./seed";
import type { Db, Product } from "./types";

const KEY = "classeur-db-v1";
let db: Db | null = null;

export function getDb(): Db {
  if (db) return db;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Db;
      if (d.version === 1 && Array.isArray(d.products)) return (db = d);
    }
  } catch {
    /* stockage indisponible : on repart de la démo */
  }
  db = seed();
  save();
  return db;
}

export function save() {
  try {
    localStorage.setItem(KEY, JSON.stringify(db));
  } catch {
    /* quota dépassé ou navigation privée : les changements restent en mémoire */
  }
}

export function setDb(next: Db) {
  db = next;
  save();
}

export function resetDemo() {
  db = seed();
  save();
}

export const newId = (prefix: string) => `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export function blankProduct(placeId: string): Product {
  return {
    id: newId("p"),
    name: "",
    supplier: "",
    ref: "",
    use: "",
    users: "",
    placeId,
    size: 1,
    unit: "L",
    count: 1,
    yearly: 1,
    frequency: "intermittente",
    hazards: [],
    nature: "autre",
    sdsDate: null,
    sdsFile: null,
    expiry: null,
    opened: null,
    ppe: [],
    actions: [],
    notes: "",
    archived: false,
  };
}

/* ---------- Fichiers de FDS (IndexedDB) ---------- */

function idb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open("classeur-fds", 1);
    r.onupgradeneeded = () => r.result.createObjectStore("files");
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}

export async function putFile(productId: string, file: Blob) {
  const d = await idb();
  await new Promise<void>((resolve, reject) => {
    const t = d.transaction("files", "readwrite");
    t.objectStore("files").put(file, productId);
    t.oncomplete = () => resolve();
    t.onerror = () => reject(t.error);
  });
}

export async function getFile(productId: string): Promise<Blob | null> {
  const d = await idb();
  return new Promise((resolve, reject) => {
    const r = d.transaction("files").objectStore("files").get(productId);
    r.onsuccess = () => resolve((r.result as Blob) ?? null);
    r.onerror = () => reject(r.error);
  });
}

export async function deleteFile(productId: string) {
  const d = await idb();
  d.transaction("files", "readwrite").objectStore("files").delete(productId);
}
