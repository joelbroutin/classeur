import { describe, expect, it } from "vitest";
import { dangerLevel, isCmr, pictogramsOf, signalWord } from "../src/domain/clp";
import { alerts, quantityClass, risk, storageIssues } from "../src/domain/risk";
import { seed } from "../src/data/seed";

describe("étiquetage CLP", () => {
  it("déduit pictogrammes et mention d'avertissement", () => {
    expect(pictogramsOf(["H225", "H319"])).toEqual(["GHS02", "GHS07"]);
    expect(signalWord(["H225", "H319"])).toBe("Danger");
    expect(signalWord(["H226", "H315"])).toBe("Attention");
    expect(signalWord([])).toBeNull();
  });
  it("applique les règles de priorité des pictogrammes", () => {
    // corrosif : pas de point d'exclamation pour la seule irritation des yeux
    expect(pictogramsOf(["H314", "H319"])).toEqual(["GHS05"]);
    // toxique : le point d'exclamation disparaît
    expect(pictogramsOf(["H301", "H302", "H335"])).toEqual(["GHS06"]);
    // mais il reste pour une autre mention (somnolence)
    expect(pictogramsOf(["H314", "H336"])).toEqual(["GHS05", "GHS07"]);
  });
  it("classe le danger pour la santé et repère les CMR", () => {
    expect(dangerLevel(["H225"])).toBe(1);
    expect(dangerLevel(["H319", "H302"])).toBe(3);
    expect(dangerLevel(["H350"])).toBe(5);
    expect(isCmr(["H361"])).toBe(true);
    expect(isCmr(["H373"])).toBe(false);
  });
});

describe("évaluation du risque", () => {
  it("classe les quantités par rapport au produit le plus utilisé", () => {
    expect(quantityClass(0.5, 100)).toBe(1);
    expect(quantityClass(3, 100)).toBe(2);
    expect(quantityClass(10, 100)).toBe(3);
    expect(quantityClass(20, 100)).toBe(4);
    expect(quantityClass(50, 100)).toBe(5);
  });
  it("donne une priorité forte à un CMR, faible à un produit peu dangereux et rare", () => {
    const db = seed();
    const max = Math.max(...db.products.map((p) => p.yearly));
    const oil = db.products.find((p) => p.name === "Huiles usagées")!;
    const glue = db.products.find((p) => p.name === "Colle cyanoacrylate")!;
    expect(risk(oil, max).priority).toBe("forte");
    expect(risk(glue, max).priority).toBe("faible");
  });
});

describe("stockage et alertes", () => {
  it("détecte les incompatibilités du garage de démo", () => {
    const issues = storageIssues(seed());
    const titles = issues.map((i) => `${i.placeId} ${i.title}`);
    expect(titles).toContain("pl1 Acides et bases ensemble");
    expect(titles).toContain("pl7 Acides et bases ensemble");
    expect(titles).toContain("pl5 Inflammables et comburants ensemble");
    expect(titles).toContain("pl6 Produits toxiques ou CMR hors armoire fermée");
    expect(titles).toContain("pl3 Liquides inflammables hors armoire adaptée");
    // l'armoire pour inflammables fermée n'a rien à signaler
    expect(issues.some((i) => i.placeId === "pl2")).toBe(false);
  });
  it("signale FDS manquantes, anciennes et produits périmés", () => {
    const a = alerts(seed());
    const kinds = (k: string) => a.filter((x) => x.kind === k).length;
    expect(kinds("fds-manquante")).toBe(2);
    expect(kinds("fds-ancienne")).toBe(3);
    expect(kinds("perime")).toBe(1);
    expect(kinds("peremption-proche")).toBe(1);
    expect(kinds("cmr")).toBe(2);
    expect(a[0].level).toBe("rouge");
  });
});
