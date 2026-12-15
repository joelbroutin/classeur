import { getDb } from "../data/store";
import { STORAGE_KINDS } from "../data/types";
import { active, storageIssues } from "../domain/risk";
import { h, icon } from "../ui/dom";
import { pictoRow } from "../ui/parts";

export function renderStorage(): HTMLElement {
  document.title = "Stockage";
  const db = getDb();
  const list = active(db);
  const issues = storageIssues(db);
  const rooms = [...new Set(db.places.map((p) => p.room))];
  const bad = issues.filter((i) => i.level === "incompatible").length;

  return h(
    "div",
    { class: "page" },
    h(
      "div",
      { class: "page-head" },
      h(
        "div",
        null,
        h("h1", null, "Stockage"),
        h("p", { class: "muted" }, issues.length ? `${bad} incompatibilité${bad > 1 ? "s" : ""} et ${issues.length - bad} point${issues.length - bad > 1 ? "s" : ""} à revoir. Chaque emplacement est vérifié d'après les pictogrammes des produits qu'il contient.` : "Aucun problème de rangement détecté."),
      ),
      h("a", { href: "#/reglages", class: "btn btn-ghost" }, icon("edit", 16), "Gérer les emplacements"),
    ),
    h(
      "div",
      { class: "places" },
      rooms.flatMap((room) =>
          db.places
            .filter((p) => p.room === room)
            .map((pl) => {
              const here = list.filter((p) => p.placeId === pl.id);
              const iss = issues.filter((i) => i.placeId === pl.id);
              const state = iss.some((i) => i.level === "incompatible") ? "bad" : iss.length ? "warn" : "ok";
              return h(
                "article",
                { class: `place place-${state}` },
                h(
                  "header",
                  null,
                  h("div", null, h("p", { class: "place-room" }, room), h("h3", null, pl.name), h("p", { class: "muted small" }, `${STORAGE_KINDS[pl.kind]}${pl.locked ? ", fermé à clé" : ""}`)),
                  h("span", { class: `state state-${state}` }, state === "ok" ? "Conforme" : state === "bad" ? "Incompatibilité" : "À revoir"),
                ),
                iss.map((i) =>
                  h(
                    "div",
                    { class: `issue issue-${i.level}` },
                    icon("warn", 16),
                    h("div", null, h("strong", null, i.title), h("p", null, i.detail), h("p", { class: "small" }, "Concerne : ", i.products.map((id) => list.find((p) => p.id === id)?.name).join(", "))),
                  ),
                ),
                here.length
                  ? h(
                      "ul",
                      { class: "place-list" },
                      here.map((p) => h("li", { class: iss.some((i) => i.products.includes(p.id)) ? "flag" : "" }, h("a", { href: `#/produits/${p.id}` }, pictoRow(p.hazards, 22), h("span", null, p.name)))),
                    )
                  : h("p", { class: "empty small" }, "Emplacement vide."),
                h("a", { href: `#/produits?lieu=${pl.id}`, class: "link small" }, `${here.length} produit${here.length > 1 ? "s" : ""}`, icon("chevR", 14)),
              );
            }),
      ),
    ),
  );
}
