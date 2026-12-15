import { getDb } from "../data/store";
import type { Pictogram } from "../data/types";
import { isCmr, pictogramsOf, PICTOGRAMS, signalWord } from "../domain/clp";
import { active, alerts, fmtDate, maxYearly, parseDate, risk, type Priority } from "../domain/risk";
import { h, icon } from "../ui/dom";
import { picto } from "../ui/picto";

export function renderDashboard(): HTMLElement {
  document.title = "Tableau de bord";
  const db = getDb();
  const list = active(db);
  const max = maxYearly(db);
  const al = alerts(db);
  const reds = al.filter((a) => a.level === "rouge");
  const dangerous = list.filter((p) => signalWord(p.hazards));
  const prios: Record<Priority, number> = { forte: 0, moyenne: 0, faible: 0 };
  list.forEach((p) => prios[risk(p, max).priority]++);
  const byPicto = new Map<Pictogram, number>();
  list.forEach((p) => pictogramsOf(p.hazards).forEach((x) => byPicto.set(x, (byPicto.get(x) ?? 0) + 1)));
  const actions = list
    .flatMap((p) => p.actions.filter((a) => !a.done).map((a) => ({ ...a, product: p })))
    .sort((a, b) => a.due.localeCompare(b.due));
  const sdsOk = list.filter((p) => p.sdsDate).length;

  const kpi = (value: string | number, label: string, sub: string, tone = "") => h("div", { class: `kpi ${tone}` }, h("p", { class: "kpi-v" }, String(value)), h("p", { class: "kpi-l" }, label), h("p", { class: "kpi-s" }, sub));

  return h(
    "div",
    { class: "page" },
    h(
      "div",
      { class: "page-head" },
      h("div", null, h("h1", null, db.company.name), h("p", { class: "muted" }, `${db.company.activity}, ${db.company.staff} salariés · ${list.length} produits répartis dans ${db.places.length} emplacements`)),
      h("a", { href: "#/produits/nouveau", class: "btn btn-primary" }, icon("plus", 17), "Ajouter un produit"),
    ),
    h(
      "div",
      { class: "kpis" },
      kpi(list.length, "Produits en stock", `${dangerous.length} étiquetés dangereux`),
      kpi(reds.length, "Alertes à traiter", `${al.length - reds.length} autres points à revoir`, reds.length ? "tone-red" : ""),
      kpi(`${sdsOk}/${list.length}`, "Fiches de sécurité", `${list.length - sdsOk} manquante${list.length - sdsOk > 1 ? "s" : ""}`, sdsOk < list.length ? "tone-orange" : ""),
      kpi(list.filter((p) => isCmr(p.hazards)).length, "Produits CMR", "cancérogènes, mutagènes ou reprotoxiques"),
    ),
    h(
      "div",
      { class: "grid-2" },
      h(
        "section",
        { class: "card" },
        h("div", { class: "card-head" }, h("h2", null, "À traiter"), h("span", { class: "muted small" }, `${al.length} point${al.length > 1 ? "s" : ""}`)),
        al.length
          ? h(
              "ul",
              { class: "alerts" },
              al.slice(0, 9).map((a) =>
                h(
                  "li",
                  { class: `alert alert-${a.level}` },
                  h(
                    "a",
                    { href: a.productId ? `#/produits/${a.productId}` : "#/stockage" },
                    icon("warn", 17),
                    h("span", null, h("strong", null, a.title), h("small", null, a.detail)),
                  ),
                ),
              ),
            )
          : h("p", { class: "empty" }, "Rien à signaler. Le registre est à jour."),
        al.length > 9 ? h("p", { class: "small muted more" }, `Et ${al.length - 9} autres, visibles sur les fiches produits et la page Stockage.`) : null,
      ),
      h(
        "div",
        { class: "stack" },
        h(
          "section",
          { class: "card" },
          h("div", { class: "card-head" }, h("h2", null, "Priorités de prévention"), h("a", { href: "#/evaluation", class: "link" }, "Évaluation", icon("chevR", 15))),
          h(
            "div",
            { class: "prio-bar", role: "img", "aria-label": `${prios.forte} produits en priorité forte, ${prios.moyenne} moyenne, ${prios.faible} faible` },
            (["forte", "moyenne", "faible"] as Priority[]).map((k) => (prios[k] ? h("span", { class: `pb-${k}`, style: `flex:${prios[k]}` }) : null)),
          ),
          h(
            "ul",
            { class: "prio-legend" },
            (["forte", "moyenne", "faible"] as Priority[]).map((k) => h("li", null, h("i", { class: `pb-${k}` }), h("span", null, k === "forte" ? "Forte" : k === "moyenne" ? "Moyenne" : "Faible"), h("strong", null, String(prios[k])))),
          ),
        ),
        h(
          "section",
          { class: "card" },
          h("h2", null, "Dangers présents"),
          h(
            "ul",
            { class: "picto-count" },
            [...byPicto.entries()]
              .sort((a, b) => b[1] - a[1])
              .map(([p, n]) => h("li", null, h("a", { href: `#/produits?picto=${p}`, title: `Voir les produits : ${PICTOGRAMS[p]}` }, h("span", { html: picto(p, 38) }), h("span", null, h("strong", null, String(n)), h("small", null, PICTOGRAMS[p]))))),
          ),
        ),
        h(
          "section",
          { class: "card" },
          h("h2", null, "Plan d'action"),
          actions.length
            ? h(
                "ul",
                { class: "todo" },
                actions.slice(0, 5).map((a) =>
                  h(
                    "li",
                    { class: parseDate(a.due) < Date.now() ? "late" : "" },
                    h("a", { href: `#/produits/${a.product.id}` }, h("strong", null, a.text), h("small", null, `${a.product.name} · ${a.owner} · ${parseDate(a.due) < Date.now() ? "en retard depuis le" : "pour le"} ${fmtDate(a.due)}`)),
                  ),
                ),
              )
            : h("p", { class: "empty" }, "Aucune action en cours."),
        ),
      ),
    ),
  );
}
