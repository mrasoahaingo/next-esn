import { describe, expect, it } from 'vitest';
import { confidenceToPercent, gaugeArcPath, SCORE_GAUGE, scoreGaugeFill } from './score-gauge';

function lastPoint(path: string): [number, number] {
  const numbers = path.trim().split(/\s+/).slice(-2).map(Number);
  return [numbers[0], numbers[1]];
}

describe('gaugeArcPath', () => {
  const { radius, cx, cy } = SCORE_GAUGE;

  it('ne trace rien à 0 % ou en dessous', () => {
    expect(gaugeArcPath(0, radius, cx, cy)).toBe('');
    expect(gaugeArcPath(-5, radius, cx, cy)).toBe('');
  });

  it('va de la gauche à la droite à 100 %, et plafonne au-delà', () => {
    const full = gaugeArcPath(100, 48, 60, 60);
    expect(full.startsWith('M 12 60')).toBe(true);
    const [x, y] = lastPoint(full);
    expect(x).toBeCloseTo(108, 1);
    expect(y).toBeCloseTo(60, 1);
    expect(gaugeArcPath(150, 48, 60, 60)).toBe(full);
  });

  it('finit au sommet à 50 %', () => {
    const half = gaugeArcPath(50, 48, 60, 60);
    expect(half).toContain(' A 48 48 0 0 1 ');
    const [x, y] = lastPoint(half);
    expect(x).toBeCloseTo(60, 1);
    expect(y).toBeCloseTo(12, 1);
  });
});

describe('confidenceToPercent', () => {
  it('convertit la fiabilité en tiers d’arc', () => {
    expect(confidenceToPercent('low')).toBe(33);
    expect(confidenceToPercent('medium')).toBe(67);
    expect(confidenceToPercent('high')).toBe(100);
  });

  it('rend null sans fiabilité', () => {
    expect(confidenceToPercent(null)).toBeNull();
    expect(confidenceToPercent(undefined)).toBeNull();
  });
});

describe('scoreGaugeFill', () => {
  it('suit les seuils de scoreTone', () => {
    expect(scoreGaugeFill(84)).toBe('var(--success-vivid)');
    expect(scoreGaugeFill(50)).toBe('var(--warning-vivid)');
    expect(scoreGaugeFill(12)).toBe('var(--destructive-vivid)');
  });
});
