import { getDb } from "../data/store";
import { HAZARD_BY_CODE, pictogramsOf, signalWord } from "../domain/clp";
import { active, maxYearly, placeName, risk } from "../domain/risk";
import { download, h, icon, toast } from "../ui/dom";
import { sdsState } from "../ui/parts";

export function renderReports(): HTMLElement {
  document.title = "Documents";
  const db = getDb();

  const csv = () => {
    const max = maxYearly(db);
    const q = (s: string | number) => `"${String(s).replace(/"/g, '""')}"`;
    const head = ["Produit", "Fournisseur", "Référence", "Usage", "Utilisé par", "Emplacement", "Contenant", "Unité", "Stock", "Consommation annuelle", "Mentions H", "Pictogrammes", "Mention", "FDS (révision)", "Péremption", "EPI", "Priorité"];
    const rows = active(db).map((p) => [
      p.name,
      p.supplier,
      p.ref,
      p.use,
      p.users,
      placeName(db.places, p.placeId),
      String(p.size).replace(".", ","),
      p.unit,
      p.count,
      String(p.yearly).replace(".", ","),
      p.hazards.join(" "),
      pictogramsOf(p.hazards).join(" "),
      signalWord(p.hazards) ?? "",
      p.sdsDate ?? "manquante",
      p.expiry ?? "",
      p.ppe.join(", "),
      risk(p, max).priority,
    ]);
    download("registre-produits-chimiques.csv", "﻿" + [head, ...rows].map((r) => r.map(q).join(";")).join("\r\n"), "text/csv;charset=utf-8");
    toast("Registre exporté au format CSV.");
  };

  const missing = active(db).filter((p) => sdsState(p).cls === "bad");
  const unknownH = active(db).flatMap((p) => p.hazards).filter((c) => !HAZARD_BY_CODE.has(c)).length;

  const doc = (title: string, text: string, btn: HTMLElement) => h("article", { class: "card doc-card" }, icon("doc", 26), h("div", null, h("h2", null, title), h("p", { class: "muted" }, text)), btn);

  return h(
    "div",
    { class: "page" },
    h("div", { class: "page-head" }, h("div", null, h("h1", null, "Documents"), h("p", { class: "muted" }, "À imprimer ou à transmettre : inspection du travail, médecin du travail, assureur, comptable."))),
    h(
      "div",
      { class: "docs" },
      doc(
        "Évaluation du risque chimique",
        "Le rapport à joindre au document unique : inventaire classé par priorité, dangers, stockage, plan d'action et signature.",
        h("button", { class: "btn btn-primary", onclick: () => import("../pdf/report").then((m) => m.reportPdf(db)) }, icon("download", 16), "Télécharger le PDF"),
      ),
      doc(
        "Registre des produits",
        "La liste complète au format tableur, pour la tenir à jour dans Excel ou LibreOffice, ou la transmettre.",
        h("button", { class: "btn btn-ghost", onclick: csv }, icon("download", 16), "Exporter en CSV"),
      ),
      doc(
        "Étiquettes de transvasement",
        "Quand un produit est reconditionné (pulvérisateur, bidon), le nouveau contenant doit porter le nom et les dangers. L'étiquette se télécharge depuis la fiche de chaque produit.",
        h("a", { class: "btn btn-ghost", href: "#/produits" }, "Choisir un produit"),
      ),
    ),
    missing.length
      ? h(
          "div",
          { class: "note note-orange" },
          icon("warn", 16),
          h("span", null, `${missing.length} produit${missing.length > 1 ? "s n'ont" : " n'a"} pas de FDS : `, missing.map((p, i) => [i ? ", " : "", h("a", { href: `#/produits/${p.id}` }, p.name)]), ". Ils figureront dans le rapport comme « FDS à obtenir »."),
        )
      : null,
    unknownH ? h("p", { class: "muted small" }, `${unknownH} mention(s) importée(s) non reconnue(s).`) : null,
  );
}
