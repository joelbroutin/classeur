/** Rapport d'évaluation du risque chimique, en A4, à joindre au document unique. */
import { PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import type { Db, Pictogram } from "../data/types";
import { isCmr, pictogramsOf, signalWord } from "../domain/clp";
import { active, alerts, fmtDate, maxYearly, placeName, risk, storageIssues, type Priority } from "../domain/risk";
import { download, toast } from "../ui/dom";
import { clean, embedPictos, today, wrap } from "./common";

const A4: [number, number] = [595.28, 841.89];
const M = 42;
const ink = rgb(0.1, 0.11, 0.12);
const grey = rgb(0.42, 0.43, 0.45);
const line = rgb(0.84, 0.83, 0.8);
const PRIO_COLOR: Record<Priority, [number, number, number]> = { forte: [0.75, 0.13, 0.1], moyenne: [0.8, 0.45, 0.05], faible: [0.25, 0.5, 0.33] };

export async function reportPdf(db: Db) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Évaluation du risque chimique · ${db.company.name}`);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const max = maxYearly(db);
  const list = active(db)
    .map((p) => ({ p, r: risk(p, max) }))
    .sort((a, b) => b.r.score - a.r.score || a.p.name.localeCompare(b.p.name));
  const allPictos = [...new Set(list.flatMap(({ p }) => pictogramsOf(p.hazards)))] as Pictogram[];
  const imgs = await embedPictos(doc, allPictos);

  let page: PDFPage = doc.addPage(A4);
  let y = A4[1] - M;
  const pages: PDFPage[] = [page];
  const newPage = () => {
    page = doc.addPage(A4);
    pages.push(page);
    y = A4[1] - M;
  };
  const need = (h: number) => {
    if (y - h < M + 20) newPage();
  };
  const text = (s: string, x: number, size = 9, font: PDFFont = reg, color = ink) => page.drawText(clean(s), { x, y, size, font, color });
  const para = (s: string, size = 9, width = A4[0] - 2 * M, font: PDFFont = reg, color = ink) => {
    for (const l of wrap(s, font, size, width)) {
      need(size + 4);
      text(l, M, size, font, color);
      y -= size + 4;
    }
  };
  const title = (s: string) => {
    need(40);
    y -= 10;
    text(s, M, 13, bold);
    y -= 8;
    page.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 0.8, color: line });
    y -= 16;
  };

  /* ----- En-tête ----- */
  text("ÉVALUATION DU RISQUE CHIMIQUE", M, 9, bold, grey);
  y -= 26;
  text(db.company.name, M, 22, bold);
  y -= 18;
  text(`${db.company.activity} · ${db.company.address}, ${db.company.city} · ${db.company.staff} salariés`, M, 9.5, reg, grey);
  y -= 14;
  text(`Établi le ${today()} par ${db.company.manager}. Annexe au document unique d'évaluation des risques.`, M, 9.5, reg, grey);
  y -= 26;

  const counts: Record<Priority, number> = { forte: 0, moyenne: 0, faible: 0 };
  list.forEach(({ r }) => counts[r.priority]++);
  const al = alerts(db);
  const boxes: [string, string][] = [
    [String(list.length), "produits inventoriés"],
    [String(list.filter(({ p }) => signalWord(p.hazards)).length), "étiquetés dangereux"],
    [String(list.filter(({ p }) => isCmr(p.hazards)).length), "produits CMR"],
    [String(counts.forte), "en priorité forte"],
    [String(al.filter((a) => a.level === "rouge").length), "points urgents"],
  ];
  const bw = (A4[0] - 2 * M - 4 * 8) / 5;
  boxes.forEach(([v, l], i) => {
    const x = M + i * (bw + 8);
    page.drawRectangle({ x, y: y - 46, width: bw, height: 52, color: rgb(0.96, 0.95, 0.93) });
    page.drawText(v, { x: x + 10, y: y - 18, size: 18, font: bold, color: ink });
    page.drawText(clean(l), { x: x + 10, y: y - 36, size: 7.5, font: reg, color: grey });
  });
  y -= 70;

  title("Méthode");
  para(
    "Inventaire de tous les produits chimiques présents dans l'entreprise, avec leurs mentions de danger relevées sur la fiche de données de sécurité. Chaque produit reçoit une classe de danger pour la santé (1 à 5) et une classe d'exposition (1 à 5) qui croise la quantité utilisée par an et la fréquence d'utilisation. Leur combinaison donne une priorité forte, moyenne ou faible. Méthode simplifiée inspirée de la hiérarchisation des risques potentiels de l'INRS : elle classe les priorités, l'évaluation au poste de travail reste à mener pour les produits en priorité forte.",
    9,
  );

  /* ----- Tableau ----- */
  title("Inventaire classé par priorité");
  const cols = [M, M + 92, M + 262, M + 340, M + 385, M + 425];
  const head = ["Dangers", "Produit, emplacement", "Mentions H", "Danger", "Expo.", "Priorité"];
  const drawHead = () => {
    head.forEach((t, i) => text(t.toUpperCase(), cols[i], 7, bold, grey));
    y -= 6;
    page.drawLine({ start: { x: M, y }, end: { x: A4[0] - M, y }, thickness: 0.6, color: line });
    y -= 12;
  };
  drawHead();
  for (const { p, r } of list) {
    const ps = pictogramsOf(p.hazards);
    const nameLines = wrap(p.name, bold, 8.5, 160);
    const placeLines = wrap(placeName(db.places, p.placeId), reg, 7.5, 160);
    const hLines = wrap(p.hazards.join(" ") || "aucune", reg, 7.5, 72);
    const rowH = Math.max(26, (nameLines.length + placeLines.length) * 10 + 6, hLines.length * 10 + 6, ps.length > 3 ? 40 : 26);
    if (y - rowH < M + 20) {
      newPage();
      drawHead();
    }
    const top = y;
    ps.forEach((pp, k) => page.drawImage(imgs.get(pp)!, { x: cols[0] + (k % 4) * 21, y: top - 14 - Math.floor(k / 4) * 20, width: 19, height: 19 }));
    let yy = top;
    nameLines.forEach((l) => {
      page.drawText(l, { x: cols[1], y: yy, size: 8.5, font: bold, color: ink });
      yy -= 10;
    });
    placeLines.forEach((l) => {
      page.drawText(l, { x: cols[1], y: yy, size: 7.5, font: reg, color: grey });
      yy -= 10;
    });
    yy = top;
    hLines.forEach((l) => {
      page.drawText(l, { x: cols[2], y: yy, size: 7.5, font: reg, color: ink });
      yy -= 10;
    });
    page.drawText(`${r.danger}/5`, { x: cols[3], y: top, size: 8.5, font: reg, color: ink });
    page.drawText(`${r.exposure}/5`, { x: cols[4], y: top, size: 8.5, font: reg, color: ink });
    const [cr, cg, cb] = PRIO_COLOR[r.priority];
    page.drawText(r.priority === "forte" ? "Forte" : r.priority === "moyenne" ? "Moyenne" : "Faible", { x: cols[5], y: top, size: 8.5, font: bold, color: rgb(cr, cg, cb) });
    const sds = p.sdsDate ? `FDS du ${new Date(`${p.sdsDate}T12:00:00`).toLocaleDateString("fr-FR")}` : "FDS à obtenir";
    page.drawText(clean(sds), { x: cols[5], y: top - 10, size: 7, font: reg, color: p.sdsDate ? grey : rgb(0.75, 0.13, 0.1) });
    y = top - rowH;
    page.drawLine({ start: { x: M, y: y + 8 }, end: { x: A4[0] - M, y: y + 8 }, thickness: 0.3, color: line });
    y -= 4;
  }

  /* ----- Stockage ----- */
  const issues = storageIssues(db);
  title("Stockage");
  if (!issues.length) para("Aucune incompatibilité de rangement relevée.");
  for (const i of issues) {
    const pl = db.places.find((x) => x.id === i.placeId);
    para(`${pl ? `${pl.room}, ${pl.name}` : ""} : ${i.title}${i.level === "incompatible" ? " (incompatibilité)" : ""}`, 9, A4[0] - 2 * M, bold);
    para(`${i.detail} Produits : ${i.products.map((id) => db.products.find((p) => p.id === id)?.name).join(", ")}.`, 8.5, A4[0] - 2 * M, reg, grey);
    y -= 4;
  }

  /* ----- Plan d'action ----- */
  title("Plan d'action");
  const acts = list.flatMap(({ p }) => p.actions.map((a) => ({ a, p }))).sort((x, z) => Number(x.a.done) - Number(z.a.done) || x.a.due.localeCompare(z.a.due));
  if (!acts.length) para("Aucune mesure enregistrée.");
  for (const { a, p } of acts) {
    para(`${a.done ? "[fait] " : "[ ] "}${a.text}`, 9, A4[0] - 2 * M, a.done ? reg : bold);
    para(`${p.name} · responsable : ${a.owner} · échéance : ${fmtDate(a.due)}`, 8, A4[0] - 2 * M, reg, grey);
    y -= 3;
  }
  const missingActions = list.filter(({ p, r }) => r.priority === "forte" && !p.actions.some((a) => !a.done));
  if (missingActions.length) {
    y -= 4;
    para(`Sans mesure en cours malgré une priorité forte : ${missingActions.map(({ p }) => p.name).join(", ")}.`, 8.5, A4[0] - 2 * M, bold, rgb(0.75, 0.13, 0.1));
  }

  /* ----- Signature ----- */
  need(90);
  y -= 20;
  text("Évaluation réalisée par", M, 9, bold);
  text("Date de la prochaine mise à jour", M + 260, 9, bold);
  y -= 14;
  text(db.company.manager, M, 9);
  text("Au plus tard dans un an, ou dès qu'un produit change.", M + 260, 9, reg, grey);
  y -= 40;
  page.drawLine({ start: { x: M, y }, end: { x: M + 180, y }, thickness: 0.6, color: line });
  y -= 10;
  text("Signature", M, 7.5, reg, grey);

  pages.forEach((pg, i) =>
    pg.drawText(clean(`${db.company.name} · évaluation du risque chimique · page ${i + 1} sur ${pages.length} · générée avec Classeur`), { x: M, y: 22, size: 7, font: reg, color: grey }),
  );
  download(`evaluation-risque-chimique-${new Date().toISOString().slice(0, 10)}.pdf`, (await doc.save()) as BlobPart, "application/pdf");
  toast("Rapport téléchargé.");
}
