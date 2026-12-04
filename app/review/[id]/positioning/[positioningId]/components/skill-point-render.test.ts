import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SkillPoint } from './SkillPoint';

const skill = {
  skill: 'Kafka',
  relevance: 'partial' as const,
  comment: 'Une seule mention.',
  evidenceQuote: 'Bus d’événements Kafka (2019)',
};

describe('SkillPoint', () => {
  it('reste fermé par défaut, sans attribut ajouté (rendu de l’app inchangé)', () => {
    const html = renderToStaticMarkup(createElement(SkillPoint, { skill, cvFileName: 'CV_Camille_Durand.pdf' }));
    expect(html).toContain('aria-expanded="false"');
    expect(html).not.toContain('CV_Camille_Durand.pdf');
    expect(html).not.toContain('data-target');
  });

  it('ouvre la citation quand `open` est contrôlé', () => {
    const html = renderToStaticMarkup(
      createElement(SkillPoint, { skill, cvFileName: 'CV_Camille_Durand.pdf', open: true }),
    );
    expect(html).toContain('aria-expanded="true"');
    expect(html).toContain('CV_Camille_Durand.pdf');
  });

  it('pose les attributs `data-*` sur la ligne « Citation du CV »', () => {
    const html = renderToStaticMarkup(
      createElement(SkillPoint, { skill, lineData: { 'data-target': 'quote-kafka' } }),
    );
    expect(html).toMatch(/<button[^>]*data-target="quote-kafka"[^>]*>.*Citation du CV/);
  });
});
