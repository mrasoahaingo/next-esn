import { describe, expect, it } from 'vitest';
import { pdfBytesEquivalent } from './pdf-bytes';

const encode = (text: string) => Uint8Array.from(text, (c) => c.charCodeAt(0));

function fakePdf({ date, id, body }: { date: string; id: string; body: string }): Uint8Array {
  return encode(
    `%PDF-1.3\n1 0 obj\n${body}\nendobj\n21 0 obj\n(D:${date})\nendobj\n` +
      `trailer\n<< /Size 22 /ID [<${id}> <${id}>] >>\n%%EOF`,
  );
}

describe('pdfBytesEquivalent', () => {
  it('ignore la date de création et l’identifiant', () => {
    const a = fakePdf({ date: '20261208141040Z', id: '6bb3763dedefde35cf45552f3a5a9573', body: 'BT (Jean) ET' });
    const b = fakePdf({ date: '20261208141041Z', id: '0f1e2d3c4b5a69788796a5b4c3d2e1f0', body: 'BT (Jean) ET' });
    expect(pdfBytesEquivalent(a, b)).toBe(true);
  });

  it('voit un changement de contenu de même longueur', () => {
    const a = fakePdf({ date: '20261208141040Z', id: 'aa', body: 'BT (Jean) ET' });
    const b = fakePdf({ date: '20261208141040Z', id: 'aa', body: 'BT (Joan) ET' });
    expect(pdfBytesEquivalent(a, b)).toBe(false);
  });

  it('voit un changement de longueur', () => {
    const a = fakePdf({ date: '20261208141040Z', id: 'aa', body: 'BT (Jean) ET' });
    const b = fakePdf({ date: '20261208141040Z', id: 'aa', body: 'BT (Jeanne) ET' });
    expect(pdfBytesEquivalent(a, b)).toBe(false);
  });

  it('accepte deux fichiers identiques', () => {
    const a = fakePdf({ date: '20261208141040Z', id: 'aa', body: 'x' });
    expect(pdfBytesEquivalent(a, a.slice())).toBe(true);
  });
});
