import { describe, expect, it } from 'vitest';
import { hasPersistedJobAnalysis } from '@/lib/utils/mission-positioning-gate';
import { toCandidateListItem, toMissionListItem, toPositioningListItem } from './list-payloads';

describe('toCandidateListItem', () => {
  it('rend extracted_data réduit à personalInfo', () => {
    const item = toCandidateListItem({ id: 'c1', status: 'ready', personal_info: { firstName: 'Ada', title: 'Dev' } });
    expect(item).toEqual({ id: 'c1', status: 'ready', extracted_data: { personalInfo: { firstName: 'Ada', title: 'Dev' } } });
    expect('personal_info' in item).toBe(false);
  });

  it('rend null sans personalInfo (CV pas encore extrait)', () => {
    expect(toCandidateListItem({ id: 'c2', personal_info: null }).extracted_data).toBeNull();
    expect(toCandidateListItem({ id: 'c3', personal_info: undefined }).extracted_data).toBeNull();
  });
});

describe('toPositioningListItem', () => {
  it('garde le score et l’état civil du candidat', () => {
    const item = toPositioningListItem({
      id: 'p1',
      match_score: 72,
      candidates: { id: 'c1', personal_info: { lastName: 'Lovelace' } },
    });
    expect(item.analysis).toEqual({ matchScore: 72 });
    expect(item.candidates).toEqual({ id: 'c1', extracted_data: { personalInfo: { lastName: 'Lovelace' } } });
  });

  it('rend analysis null sans score et candidates null sans candidat', () => {
    const item = toPositioningListItem({ id: 'p2', match_score: null, candidates: null });
    expect(item.analysis).toBeNull();
    expect(item.candidates).toBeNull();
  });
});

describe('toMissionListItem', () => {
  it('compte les positionnements et garde de quoi dire si la fiche est analysée', () => {
    const item = toMissionListItem({
      id: 'm1',
      ja_level: 'senior',
      ja_summary: 'Résumé',
      ja_key_points: ['a'],
      positionings: [{ id: 'p1' }, { id: 'p2' }],
    });
    expect(item.positioning_count).toBe(2);
    expect(item.job_analysis).toEqual({ expectedExpertiseLevel: 'senior', executiveSummary: 'Résumé', keyPoints: ['a'] });
    expect(hasPersistedJobAnalysis(item.job_analysis)).toBe(true);
    expect('positionings' in item).toBe(false);
  });

  it('rend job_analysis null sans analyse', () => {
    const item = toMissionListItem({ id: 'm2', ja_level: null, ja_summary: null, ja_key_points: null, positionings: null });
    expect(item.job_analysis).toBeNull();
    expect(item.positioning_count).toBe(0);
    expect(hasPersistedJobAnalysis(item.job_analysis)).toBe(false);
  });
});
