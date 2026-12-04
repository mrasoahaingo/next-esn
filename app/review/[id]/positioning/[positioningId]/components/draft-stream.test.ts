import { describe, expect, it } from 'vitest';
import { draftParagraphs, draftWordCount } from './draft-stream';

describe('draftParagraphs', () => {
  it('découpe le HTML en paragraphes de mots et décode les entités', () => {
    const out = draftParagraphs('<p>Bonjour Camille,</p><p>une mission &amp; une question&nbsp;?</p>');
    expect(out).toEqual([
      { words: ['Bonjour', 'Camille,'], bullet: false },
      { words: ['une', 'mission', '&', 'une', 'question ?'], bullet: false },
    ]);
    expect(draftWordCount(out)).toBe(7);
  });

  it('garde la place des éléments de liste et des retours à la ligne', () => {
    const out = draftParagraphs('<p>Points :</p><ul><li>Java</li><li><strong>Kafka</strong> apprécié</li></ul>Fin<br>Suite');
    expect(out.map((p) => [p.bullet, p.words.join(' ')])).toEqual([
      [false, 'Points :'],
      [true, 'Java'],
      [true, 'Kafka apprécié'],
      [false, 'Fin'],
      [false, 'Suite'],
    ]);
  });

  it('tolère un flux coupé au milieu d’une balise ou d’un mot', () => {
    expect(draftParagraphs('<p>Bonjour Cam')).toEqual([{ words: ['Bonjour', 'Cam'], bullet: false }]);
    expect(draftParagraphs('<p>Bonjour <stro')).toEqual([{ words: ['Bonjour'], bullet: false }]);
    expect(draftParagraphs('')).toEqual([]);
    expect(draftParagraphs(null)).toEqual([]);
  });
});
