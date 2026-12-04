import { describe, expect, it } from 'vitest';
import { scoreConfidenceLabel, scoreTone, scoreToneText } from './score-tone';

describe('scoreTone', () => {
  it('coupe à 70 et 40', () => {
    expect(scoreTone(84)).toBe('strong');
    expect(scoreTone(70)).toBe('strong');
    expect(scoreTone(69)).toBe('partial');
    expect(scoreTone(40)).toBe('partial');
    expect(scoreTone(39)).toBe('weak');
    expect(scoreToneText(84)).toBe('text-success');
  });
});

describe('scoreConfidenceLabel', () => {
  it('dit la fiabilité en français, et rien quand elle manque', () => {
    expect(scoreConfidenceLabel('high')).toBe('fiabilité élevée');
    expect(scoreConfidenceLabel('medium')).toBe('fiabilité moyenne');
    expect(scoreConfidenceLabel('low')).toBe('fiabilité faible');
    expect(scoreConfidenceLabel(undefined)).toBeNull();
    expect(scoreConfidenceLabel('mystère')).toBeNull();
  });
});
