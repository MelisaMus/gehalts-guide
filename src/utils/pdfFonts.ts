import type jsPDF from "jspdf";

export const PDF_FONT = "Roboto";
let cache: Promise<{ regular: string; bold: string }> | null = null;

const toBase64 = async (url: string) => {
  const buf = new Uint8Array(await (await fetch(url)).arrayBuffer());
  let bin = "";
  for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(bin);
};

/** Bettet Roboto (Unicode, inkl. Umlaute) ins PDF ein und setzt sie als Standardschrift. */
export const registerPdfFont = async (doc: jsPDF) => {
  cache ??= Promise.all([toBase64("/fonts/Roboto-Regular.ttf"), toBase64("/fonts/Roboto-Bold.ttf")]).then(
    ([regular, bold]) => ({ regular, bold }),
  );
  const { regular, bold } = await cache;
  doc.addFileToVFS("Roboto-Regular.ttf", regular);
  doc.addFont("Roboto-Regular.ttf", PDF_FONT, "normal");
  doc.addFileToVFS("Roboto-Bold.ttf", bold);
  doc.addFont("Roboto-Bold.ttf", PDF_FONT, "bold");
  doc.setFont(PDF_FONT, "normal");
};

const fmt = (n: number, d = 2) =>
  new Intl.NumberFormat("de-DE", { minimumFractionDigits: d, maximumFractionDigits: d }).format(n);
export const pct = (rate: number) => `${fmt(rate * 100)} %`;
export const eur = (n: number) => `${fmt(n)} €`;
export const deDate = (iso: string) => {
  const [y, m, d] = iso.split("-");
  return d && m && y ? `${d}.${m}.${y}` : iso;
};
