/** Étiquettes de transvasement : quatre étiquettes A6 identiques sur une page A4, à découper. */
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import type { Product } from "../data/types";
import { HAZARD_BY_CODE, pictogramsOf, signalWord } from "../domain/clp";
import { download, toast } from "../ui/dom";
import { clean, embedPictos, wrap } from "./common";

export async function labelPdf(p: Product, company: string) {
  const doc = await PDFDocument.create();
  doc.setTitle(`Étiquette ${p.name}`);
  const page = doc.addPage([595.28, 841.89]);
  const reg = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const ps = pictogramsOf(p.hazards);
  const imgs = await embedPictos(doc, ps);
  const sw = signalWord(p.hazards);
  const statements = p.hazards.map((c) => HAZARD_BY_CODE.get(c)).filter(Boolean).map((x) => `${x!.code} ${x!.text}`);
  const W = 595.28 / 2;
  const H = 841.89 / 2;
  const ink = rgb(0.08, 0.08, 0.08);
  const grey = rgb(0.45, 0.45, 0.45);

  for (let i = 0; i < 4; i++) {
    const x0 = (i % 2) * W;
    const y0 = H - Math.floor(i / 2) * H;
    const pad = 22;
    let y = y0 + H - pad - 18;
    page.drawRectangle({ x: x0 + 10, y: y0 - H + 10 + H, width: W - 20, height: H - 20, borderColor: rgb(0.8, 0.8, 0.8), borderWidth: 0.6, borderDashArray: [3, 3] });
    const name = wrap(p.name, bold, 17, W - 2 * pad);
    name.slice(0, 2).forEach((l) => {
      page.drawText(l, { x: x0 + pad, y, size: 17, font: bold, color: ink });
      y -= 21;
    });
    if (p.supplier) {
      page.drawText(clean(`Fournisseur : ${p.supplier}${p.ref ? ` (réf. ${p.ref})` : ""}`), { x: x0 + pad, y, size: 8.5, font: reg, color: grey });
      y -= 16;
    }
    // Pictogrammes
    const size = ps.length > 3 ? 50 : 62;
    ps.forEach((pp, k) => page.drawImage(imgs.get(pp)!, { x: x0 + pad + k * (size + 6), y: y - size, width: size, height: size }));
    if (ps.length) y -= size + 12;
    if (sw) {
      page.drawText(sw.toUpperCase(), { x: x0 + pad, y, size: 15, font: bold, color: sw === "Danger" ? rgb(0.75, 0.1, 0.08) : ink });
      y -= 18;
    }
    const lines = statements.flatMap((s) => wrap(s, reg, 8, W - 2 * pad));
    const fit = Math.floor((y - (y0 - H + 10 + H) - 40) / 10);
    lines.slice(0, fit).forEach((l) => {
      page.drawText(l, { x: x0 + pad, y, size: 8, font: reg, color: ink });
      y -= 10;
    });
    if (lines.length > fit) page.drawText("… voir la FDS", { x: x0 + pad, y, size: 8, font: reg, color: grey });
    const by = y0 - H + 10 + H + 14;
    page.drawText(clean(`Avant usage, lire la FDS. ${company}`), { x: x0 + pad, y: by + 10, size: 7.5, font: reg, color: grey });
    page.drawText(clean(p.ppe.length ? `Protection : ${p.ppe.join(", ").toLowerCase()}` : ""), { x: x0 + pad, y: by, size: 7.5, font: reg, color: grey });
  }
  download(`etiquette-${p.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.pdf`, (await doc.save()) as BlobPart, "application/pdf");
  toast("Étiquettes téléchargées : quatre par page A4, à découper.");
}
