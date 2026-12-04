import { describe, expect, it } from 'vitest';
import { formatFileSize } from './format';

describe('formatFileSize', () => {
  it('arrondit en Ko sous 1 Mo, jamais à 0', () => {
    expect(formatFileSize(0)).toBe('1 Ko');
    expect(formatFileSize(412 * 1024)).toBe('412 Ko');
    expect(formatFileSize(1023 * 1024)).toBe('1023 Ko');
  });

  it('passe en Mo avec une décimale et la virgule', () => {
    expect(formatFileSize(1024 * 1024)).toBe('1,0 Mo');
    expect(formatFileSize(2.35 * 1024 * 1024)).toBe('2,4 Mo');
  });

  it('refuse les valeurs sans sens', () => {
    expect(formatFileSize(-1)).toBe('—');
    expect(formatFileSize(Number.NaN)).toBe('—');
  });
});
