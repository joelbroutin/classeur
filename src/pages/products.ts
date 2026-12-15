import { getDb } from "../data/store";
import type { Pictogram } from "../data/types";
import { pictogramsOf, PICTOGRAMS } from "../domain/clp";
import { active, maxYearly, placeName, risk } from "../domain/risk";
import { h, icon } from "../ui/dom";
import { pictoRow, priorityPill, qty, sdsState, signal } from "../ui/parts";

const norm = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase();

export function renderProducts(params: URLSearchParams): HTMLElement {
  document.title = "Produits";
  const db = getDb();
  const max = maxYearly(db);
  const f = { q: "", place: params.get("lieu") ?? "", picto: (params.get("picto") ?? "") as Pictogram | "", archived: false };
  const body = h("tbody");
  const count = h("p", { class: "muted" });

  function paint() {
    const q = norm(f.q);
    const list = (f.archived ? db.products.filter((p) => p.archived) : active(db)).filter(
      (p) =>
        (!f.place || p.placeId === f.place) &&
        (!f.picto || pictogramsOf(p.hazards).includes(f.picto)) &&
        (!q || norm(`${p.name} ${p.supplier} ${p.use} ${p.ref} ${p.hazards.join(" ")}`).includes(q)),
    );
    count.textContent = `${list.length} produit${list.length > 1 ? "s" : ""}${f.archived ? " archivés" : ""}`;
    body.replaceChildren(
      ...list.map((p) => {
        const r = risk(p, max);
        const s = sdsState(p);
        return h(
          "tr",
          { class: "row-link", onclick: () => (location.hash = `#/produits/${p.id}`) },
          h("td", { class: "td-picto" }, pictoRow(p.hazards, 30)),
          h("td", null, h("a", { href: `#/produits/${p.id}`, class: "strong" }, p.name), h("small", { class: "block muted hide-sm" }, `${p.supplier} · ${p.use}`)),
          h("td", { class: "hide-sm" }, signal(p.hazards) ?? h("span", { class: "muted small" }, "—")),
          h("td", { class: "hide-sm" }, placeName(db.places, p.placeId)),
          h("td", { class: "hide-sm nowrap" }, qty(p)),
          h("td", { class: "nowrap hide-sm" }, h("span", { class: `sds sds-${s.cls}` }, s.label)),
          h("td", null, priorityPill(r.priority)),
        );
      }),
    );
    if (!list.length) body.append(h("tr", null, h("td", { colspan: 7, class: "empty" }, "Aucun produit ne correspond à ces filtres.")));
  }

  const search = h("input", { type: "search", placeholder: "Nom, fournisseur, usage, mention H…", "aria-label": "Rechercher" });
  search.addEventListener("input", () => ((f.q = search.value), paint()));
  const place = h("select", { "aria-label": "Emplacement" }, h("option", { value: "" }, "Tous les emplacements"), db.places.map((p) => h("option", { value: p.id, selected: p.id === f.place }, `${p.room} · ${p.name}`)));
  place.addEventListener("change", () => ((f.place = place.value), paint()));
  const pic = h("select", { "aria-label": "Danger" }, h("option", { value: "" }, "Tous les dangers"), (Object.keys(PICTOGRAMS) as Pictogram[]).map((p) => h("option", { value: p, selected: p === f.picto }, PICTOGRAMS[p])));
  pic.addEventListener("change", () => ((f.picto = pic.value as Pictogram | ""), paint()));
  const arch = h("input", { type: "checkbox" });
  arch.addEventListener("change", () => ((f.archived = arch.checked), paint()));
  paint();

  return h(
    "div",
    { class: "page" },
    h("div", { class: "page-head" }, h("div", null, h("h1", null, "Produits"), count), h("a", { href: "#/produits/nouveau", class: "btn btn-primary" }, icon("plus", 17), "Ajouter un produit")),
    h("div", { class: "toolbar" }, h("div", { class: "search" }, icon("search", 16), search), place, pic, h("label", { class: "check" }, arch, "Archivés")),
    h(
      "div",
      { class: "card card-flush scroll-x" },
      h(
        "table",
        { class: "table" },
        h(
          "thead",
          null,
          h("tr", null, h("th", null, "Dangers"), h("th", null, "Produit"), h("th", { class: "hide-sm" }, "Mention"), h("th", { class: "hide-sm" }, "Emplacement"), h("th", { class: "hide-sm" }, "Stock"), h("th", { class: "hide-sm" }, "FDS"), h("th", null, "Priorité")),
        ),
        body,
      ),
    ),
  );
}
