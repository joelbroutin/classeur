import { getDb, save } from "../data/store";
import { FREQUENCIES } from "../data/types";
import { active, fmtDate, maxYearly, parseDate, risk, type Priority } from "../domain/risk";
import { h, icon, toast } from "../ui/dom";
import { pictoRow, priorityPill } from "../ui/parts";

export function renderRisk(): HTMLElement {
  document.title = "Évaluation";
  const db = getDb();
  const max = maxYearly(db);
  const rows = active(db)
    .map((p) => ({ p, r: risk(p, max) }))
    .sort((a, b) => b.r.score - a.r.score || a.p.name.localeCompare(b.p.name));
  const n = (k: Priority) => rows.filter((x) => x.r.priority === k).length;
  const actions = rows.flatMap(({ p, r }) => p.actions.map((a) => ({ a, p, r })));
  const open = actions.filter((x) => !x.a.done).sort((x, y) => x.a.due.localeCompare(y.a.due));
  const done = actions.filter((x) => x.a.done);

  return h(
    "div",
    { class: "page" },
    h(
      "div",
      { class: "page-head" },
      h(
        "div",
        null,
        h("h1", null, "Évaluation du risque chimique"),
        h("p", { class: "muted" }, `${n("forte")} produit${n("forte") > 1 ? "s" : ""} en priorité forte, ${n("moyenne")} en priorité moyenne, ${n("faible")} en priorité faible. À reporter dans votre document unique.`),
      ),
      h("a", { href: "#/documents", class: "btn btn-ghost" }, icon("download", 16), "Rapport PDF"),
    ),
    h(
      "details",
      { class: "card method" },
      h("summary", null, "Comment la priorité est calculée"),
      h(
        "div",
        { class: "method-body" },
        h("p", null, "Chaque produit reçoit une classe de danger de 1 à 5, d'après ses mentions H les plus graves pour la santé (5 pour les CMR avérés), et une classe d'exposition de 1 à 5, qui croise la quantité utilisée par an (comparée au produit le plus consommé) et la fréquence d'utilisation."),
        h("p", null, "Le score combine les deux : au-delà de 10 000 la priorité est forte, entre 100 et 10 000 elle est moyenne, en dessous elle est faible. C'est la logique de la méthode de hiérarchisation des risques potentiels de l'INRS, en version simplifiée : elle aide à choisir par où commencer, elle ne remplace pas l'évaluation au poste de travail."),
      ),
    ),
    h(
      "div",
      { class: "card card-flush scroll-x" },
      h(
        "table",
        { class: "table" },
        h(
          "thead",
          null,
          h(
            "tr",
            null,
            h("th", null, "Produit"),
            h("th", { class: "num", title: "Classe de danger pour la santé" }, "Danger"),
            h("th", { class: "num hide-sm", title: "Classe de quantité" }, "Quantité"),
            h("th", { class: "hide-sm" }, "Fréquence"),
            h("th", { class: "num", title: "Classe d'exposition" }, "Exposition"),
            h("th", null, "Priorité"),
            h("th", { class: "num hide-sm" }, "Actions"),
          ),
        ),
        h(
          "tbody",
          null,
          rows.map(({ p, r }) =>
            h(
              "tr",
              { class: "row-link", onclick: () => (location.hash = `#/produits/${p.id}`) },
              h("td", null, h("span", { class: "with-picto" }, pictoRow(p.hazards, 22), h("a", { href: `#/produits/${p.id}`, class: "strong" }, p.name))),
              h("td", { class: "num" }, h("span", { class: `lvl lvl-${r.danger}` }, String(r.danger))),
              h("td", { class: "num hide-sm" }, String(r.quantity)),
              h("td", { class: "hide-sm muted" }, FREQUENCIES[p.frequency].split(" (")[0]),
              h("td", { class: "num" }, h("span", { class: `lvl lvl-${r.exposure}` }, String(r.exposure))),
              h("td", null, priorityPill(r.priority)),
              h("td", { class: "num hide-sm" }, p.actions.length ? `${p.actions.filter((a) => a.done).length}/${p.actions.length}` : r.priority === "forte" ? h("span", { class: "missing" }, "aucune") : "—"),
            ),
          ),
        ),
      ),
    ),
    h(
      "section",
      { class: "card" },
      h("div", { class: "card-head" }, h("h2", null, "Plan d'action"), h("span", { class: "muted small" }, `${open.length} en cours, ${done.length} réalisée${done.length > 1 ? "s" : ""}`)),
      open.length || done.length
        ? h(
            "ul",
            { class: "plan" },
            [...open, ...done].map(({ a, p }) => {
              const cb = h("input", { type: "checkbox", checked: a.done, "aria-label": `Marquer « ${a.text} » comme réalisée` });
              cb.addEventListener("change", () => {
                a.done = cb.checked;
                save();
                toast(a.done ? "Action réalisée." : "Action remise en cours.");
                li.classList.toggle("is-done", a.done);
              });
              const late = !a.done && parseDate(a.due) < Date.now();
              const li = h(
                "li",
                { class: `${a.done ? "is-done" : ""}${late ? " late" : ""}` },
                cb,
                h("div", null, h("strong", null, a.text), h("small", null, h("a", { href: `#/produits/${p.id}` }, p.name), ` · ${a.owner} · ${late ? "en retard, prévu le" : "échéance"} ${fmtDate(a.due)}`)),
              );
              return li;
            }),
          )
        : h("p", { class: "empty" }, "Aucune action. Ajoutez des mesures depuis la fiche de chaque produit."),
    ),
  );
}
