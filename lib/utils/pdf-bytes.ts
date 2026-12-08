// ─── Égalité de deux PDF générés ─────────────────────────────────────────────
// @react-pdf/renderer écrit la date de création (`(D:20261208141040Z)`) et un `/ID` haché depuis
// cette date : deux générations d'un même contenu diffèrent donc toujours de quelques octets.
// On neutralise ces deux zones (sans changer leur longueur, la table xref reste valable) avant
// de comparer.

const PDF_DATE = /\(D:[0-9Z+\-']*\)/g;
const PDF_ID = /\/ID\s*\[\s*<[0-9a-fA-F]*>\s*<[0-9a-fA-F]*>\s*\]/g;

function maskVolatile(bytes: Uint8Array): string {
  // latin1 : un caractère par octet, la longueur et les positions sont conservées.
  let text = '';
  const CHUNK = 0x8000;
  for (let i = 0; i < bytes.length; i += CHUNK) {
    text += String.fromCharCode(...bytes.subarray(i, i + CHUNK));
  }
  const blank = (match: string) => ' '.repeat(match.length);
  return text.replace(PDF_DATE, blank).replace(PDF_ID, blank);
}

/** Vrai si les deux PDF ne diffèrent que par leur date de création et leur identifiant. */
export function pdfBytesEquivalent(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let identical = true;
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) {
      identical = false;
      break;
    }
  }
  if (identical) return true;
  return maskVolatile(a) === maskVolatile(b);
}
