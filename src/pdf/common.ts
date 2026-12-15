/** Outils PDF partagés : nettoyage du texte, retour à la ligne, pictogrammes en PNG. */
import { PDFDocument, type PDFFont, type PDFImage } from "pdf-lib";
import type { Pictogram } from "../data/types";
import { picto } from "../ui/picto";

/** Les polices standard du PDF ne couvrent que le jeu WinAnsi */
export const clean = (s: string) =>
  s
    .replace(/[  ]/g, " ")
    .replace(/−/g, "-")
    .replace(/[^\u0000-ÿ€’‘“”…–—•ŒœŠšŸŽž]/g, "?");

export function wrap(text: string, font: PDFFont, size: number, width: number): string[] {
  const out: string[] = [];
  for (const para of clean(text).split("\n")) {
    let line = "";
    for (const word of para.split(/\s+/)) {
      const t = line ? `${line} ${word}` : word;
      if (font.widthOfTextAtSize(t, size) <= width || !line) line = t;
      else {
        out.push(line);
        line = word;
      }
    }
    out.push(line);
  }
  return out;
}

const cache = new Map<Pictogram, Uint8Array>();

async function pngOf(p: Pictogram): Promise<Uint8Array> {
  if (cache.has(p)) return cache.get(p)!;
  const svg = picto(p, 240).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const c = document.createElement("canvas");
  c.width = c.height = 240;
  c.getContext("2d")!.drawImage(img, 0, 0, 240, 240);
  const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), "image/png"));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  cache.set(p, bytes);
  return bytes;
}

export async function embedPictos(doc: PDFDocument, ps: Pictogram[]): Promise<Map<Pictogram, PDFImage>> {
  const m = new Map<Pictogram, PDFImage>();
  for (const p of ps) m.set(p, await doc.embedPng(await pngOf(p)));
  return m;
}

export const today = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" });
