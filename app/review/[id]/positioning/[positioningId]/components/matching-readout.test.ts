import { describe, expect, it } from 'vitest';
import {
  ALL_SKILLS_CATEGORY,
  BAR_LABEL_MAX,
  buildCategoryDots,
  buildExperienceBars,
  buildExperienceTimeline,
  computeCategoryCoverage,
  countStrongSkills,
  DEFAULT_SKILL_CATEGORY,
  groupSkillsByCategory,
  normalizeRelevance,
  parseExperiencePeriod,
  RADAR_LABEL_MAX,
  RADAR_MIN_SKILLS,
  RELEVANCE_FILL,
  relevanceToScore,
  selectRadarGroups,
  splitExperienceLabel,
  TIMELINE_MAX_TICKS,
  TIMELINE_MIN_WIDTH_PERCENT,
  truncateLabel,
} from './matching-readout';

describe('normalizeRelevance', () => {
  it('ramène les deux vocabulaires du schéma à trois niveaux', () => {
    expect(normalizeRelevance('strong')).toBe('strong');
    expect(normalizeRelevance('high')).toBe('strong');
    expect(normalizeRelevance('partial')).toBe('partial');
    expect(normalizeRelevance('medium')).toBe('partial');
    expect(normalizeRelevance('missing')).toBe('missing');
    expect(normalizeRelevance('low')).toBe('missing');
  });

  it('ignore les valeurs inconnues ou absentes', () => {
    expect(normalizeRelevance(undefined)).toBeNull();
    expect(normalizeRelevance('')).toBeNull();
    expect(normalizeRelevance('maybe')).toBeNull();
  });
});

describe('computeCategoryCoverage', () => {
  it('regroupe par catégorie et calcule la couverture (fort = 1, partiel = 0,5)', () => {
    const rows = computeCategoryCoverage([
      { skill: 'Java', category: 'Backend', relevance: 'strong' },
      { skill: 'Spring', category: 'Backend', relevance: 'partial' },
      { skill: 'Kafka', category: 'Backend', relevance: 'missing' },
      { skill: 'AWS', category: 'Cloud', relevance: 'strong' },
    ]);
    expect(rows).toEqual([
      { category: 'Backend', strong: 1, partial: 1, missing: 1, total: 3, coveragePercent: 50 },
      { category: 'Cloud', strong: 1, partial: 0, missing: 0, total: 1, coveragePercent: 100 },
    ]);
  });

  it('trie les catégories les plus fournies d’abord, puis par ordre alphabétique', () => {
    const rows = computeCategoryCoverage([
      { category: 'Zèbre', relevance: 'strong' },
      { category: 'Éléphant', relevance: 'strong' },
      { category: 'Data', relevance: 'strong' },
      { category: 'Data', relevance: 'partial' },
    ]);
    expect(rows.map((r) => r.category)).toEqual(['Data', 'Éléphant', 'Zèbre']);
  });

  it('place les compétences sans catégorie dans « Autres » et ignore les pertinences inconnues', () => {
    const rows = computeCategoryCoverage([
      { skill: 'Agile', relevance: 'partial' },
      { skill: '  ', category: '   ', relevance: 'strong' },
      { skill: 'Inconnu', category: 'Backend', relevance: 'maybe' },
    ]);
    expect(rows).toEqual([
      { category: DEFAULT_SKILL_CATEGORY, strong: 1, partial: 1, missing: 0, total: 2, coveragePercent: 75 },
    ]);
  });

  it('rend une liste vide sans compétence', () => {
    expect(computeCategoryCoverage([])).toEqual([]);
  });
});

describe('countStrongSkills', () => {
  it('compte les compétences fortes sur le total évalué', () => {
    expect(
      countStrongSkills([
        { relevance: 'strong' },
        { relevance: 'high' },
        { relevance: 'partial' },
        { relevance: 'nope' },
      ]),
    ).toEqual({ strong: 2, total: 3 });
  });
});

describe('relevanceToScore', () => {
  it('convertit les trois niveaux en score 0–100 pour les graphiques', () => {
    expect(relevanceToScore('strong')).toBe(100);
    expect(relevanceToScore('high')).toBe(100);
    expect(relevanceToScore('partial')).toBe(60);
    expect(relevanceToScore('medium')).toBe(60);
    expect(relevanceToScore('missing')).toBe(20);
    expect(relevanceToScore('low')).toBe(20);
  });

  it('vaut 0 pour une pertinence absente ou inconnue', () => {
    expect(relevanceToScore(undefined)).toBe(0);
    expect(relevanceToScore('')).toBe(0);
    expect(relevanceToScore('maybe')).toBe(0);
  });
});

describe('truncateLabel', () => {
  it('rend une chaîne vide sans libellé et retire les espaces autour', () => {
    expect(truncateLabel(undefined)).toBe('');
    expect(truncateLabel('  Java  ')).toBe('Java');
  });

  it('laisse intacte une chaîne qui tient dans la limite (25 par défaut)', () => {
    expect(BAR_LABEL_MAX).toBe(25);
    const exact = 'x'.repeat(25);
    expect(truncateLabel(exact)).toBe(exact);
  });

  it('coupe à la limite, ellipse comprise', () => {
    const long = 'x'.repeat(40);
    const result = truncateLabel(long);
    expect(result).toHaveLength(25);
    expect(result.endsWith('…')).toBe(true);
    expect(result).toBe(`${'x'.repeat(24)}…`);
  });

  it('accepte une limite explicite et retire l’espace final avant l’ellipse', () => {
    expect(truncateLabel('Kubernetes avancé', 10)).toBe('Kubernete…');
    expect(truncateLabel('Java et Kotlin', 9)).toBe('Java et…');
  });
});

describe('groupSkillsByCategory', () => {
  it('regroupe par catégorie dans le même ordre que les barres de couverture', () => {
    const skills = [
      { skill: 'AWS', category: 'Cloud', relevance: 'strong' },
      { skill: 'Java', category: 'Backend', relevance: 'strong' },
      { skill: 'Spring', category: 'Backend', relevance: 'partial' },
      { skill: 'Kafka', category: 'Backend', relevance: 'missing' },
    ];
    const groups = groupSkillsByCategory(skills);
    expect(groups.map((g) => g.category)).toEqual(
      computeCategoryCoverage(skills).map((r) => r.category),
    );
    expect(groups).toEqual([
      {
        category: 'Backend',
        strong: 1,
        total: 3,
        hasRadar: true,
        points: [
          { skill: 'Java', label: 'Java', score: 100, relevance: 'strong' },
          { skill: 'Spring', label: 'Spring', score: 60, relevance: 'partial' },
          { skill: 'Kafka', label: 'Kafka', score: 20, relevance: 'missing' },
        ],
      },
      {
        category: 'Cloud',
        strong: 1,
        total: 1,
        hasRadar: false,
        points: [{ skill: 'AWS', label: 'AWS', score: 100, relevance: 'strong' }],
      },
    ]);
  });

  it('trie les catégories les plus fournies d’abord, puis par ordre alphabétique', () => {
    const groups = groupSkillsByCategory([
      { skill: 'A', category: 'Zèbre', relevance: 'strong' },
      { skill: 'B', category: 'Éléphant', relevance: 'strong' },
      { skill: 'C', category: 'Data', relevance: 'strong' },
      { skill: 'D', category: 'Data', relevance: 'partial' },
    ]);
    expect(groups.map((g) => g.category)).toEqual(['Data', 'Éléphant', 'Zèbre']);
  });

  it('ne propose un radar qu’à partir de trois compétences', () => {
    expect(RADAR_MIN_SKILLS).toBe(3);
    const [two] = groupSkillsByCategory([
      { skill: 'Java', category: 'Backend', relevance: 'strong' },
      { skill: 'Spring', category: 'Backend', relevance: 'partial' },
    ]);
    expect(two.total).toBe(2);
    expect(two.hasRadar).toBe(false);
  });

  it('tronque le libellé du radar à 18 caractères en gardant le nom complet', () => {
    expect(RADAR_LABEL_MAX).toBe(18);
    const [group] = groupSkillsByCategory([
      { skill: 'Architecture microservices', category: 'Backend', relevance: 'strong' },
    ]);
    expect(group.points[0]).toEqual({
      skill: 'Architecture microservices',
      label: 'Architecture micr…',
      score: 100,
      relevance: 'strong',
    });
  });

  it('place les compétences sans catégorie dans « Autres » et ignore le reste', () => {
    const groups = groupSkillsByCategory([
      { skill: 'Agile', relevance: 'partial' },
      { skill: 'Scrum', category: '   ', relevance: 'strong' },
      { skill: '  ', category: 'Backend', relevance: 'strong' },
      { skill: 'Inconnu', category: 'Backend', relevance: 'maybe' },
    ]);
    expect(groups).toEqual([
      {
        category: DEFAULT_SKILL_CATEGORY,
        strong: 1,
        total: 2,
        hasRadar: false,
        points: [
          { skill: 'Agile', label: 'Agile', score: 60, relevance: 'partial' },
          { skill: 'Scrum', label: 'Scrum', score: 100, relevance: 'strong' },
        ],
      },
    ]);
  });

  it('rend une liste vide sans compétence', () => {
    expect(groupSkillsByCategory([])).toEqual([]);
  });
});

describe('buildExperienceBars', () => {
  it('construit une barre par expérience, colorée par statut, dans l’ordre d’entrée', () => {
    expect(
      buildExperienceBars([
        { experience: 'Tech lead Java chez Acme', relevance: 'high' },
        { experience: 'Développeur backend', relevance: 'medium' },
        { experience: 'Stage data', relevance: 'low' },
      ]),
    ).toMatchObject([
      {
        name: 'Tech lead Java chez Acme',
        experience: 'Tech lead Java chez Acme',
        score: 100,
        level: 'strong',
        fill: 'var(--success)',
      },
      {
        name: 'Développeur backend',
        experience: 'Développeur backend',
        score: 60,
        level: 'partial',
        fill: 'var(--warning)',
      },
      { name: 'Stage data', experience: 'Stage data', score: 20, level: 'missing', fill: 'var(--destructive)' },
    ]);
  });

  it('tronque le libellé à 25 caractères et garde le nom complet', () => {
    const experience = 'Responsable de la plateforme data et IA chez Globex';
    const [bar] = buildExperienceBars([{ experience, relevance: 'high' }]);
    expect(bar.experience).toBe(experience);
    expect(bar.name).toHaveLength(BAR_LABEL_MAX);
    expect(bar.name.endsWith('…')).toBe(true);
  });

  it('ignore les expériences sans pertinence reconnue ou sans nom', () => {
    expect(
      buildExperienceBars([
        { experience: 'Sans pertinence' },
        { experience: 'Pertinence inconnue', relevance: 'maybe' },
        { experience: '   ', relevance: 'high' },
        { relevance: 'high' },
      ]),
    ).toEqual([]);
  });

  it('rend une liste vide sans expérience', () => {
    expect(buildExperienceBars([])).toEqual([]);
  });
});

describe('selectRadarGroups', () => {
  const skill = (name: string, category: string, relevance = 'strong') => ({ skill: name, category, relevance });

  it('garde les groupes par catégorie dès que l’un d’eux a un radar', () => {
    const groups = groupSkillsByCategory([
      skill('Node.js', 'Backend'),
      skill('Java', 'Backend', 'partial'),
      skill('Go', 'Backend', 'missing'),
      skill('Angular', 'Frontend'),
    ]);
    expect(selectRadarGroups(groups)).toEqual(groups);
  });

  it('fusionne en un seul radar global quand aucune catégorie n’atteint le seuil mais le total oui', () => {
    const groups = groupSkillsByCategory([
      skill('Node.js', 'Backend'),
      skill('Java', 'Backend', 'partial'),
      skill('Angular', 'Frontend', 'missing'),
      skill('Docker', 'Cloud'),
    ]);
    const selected = selectRadarGroups(groups);
    expect(selected).toHaveLength(1);
    expect(selected[0]).toMatchObject({ category: ALL_SKILLS_CATEGORY, hasRadar: true, strong: 2, total: 4 });
    expect(selected[0].points.map((p) => p.skill)).toEqual(['Node.js', 'Java', 'Docker', 'Angular']);
  });

  it('laisse les listes quand il y a moins de trois compétences au total', () => {
    const groups = groupSkillsByCategory([skill('Node.js', 'Backend'), skill('Angular', 'Frontend')]);
    expect(selectRadarGroups(groups)).toEqual(groups);
    expect(selectRadarGroups([])).toEqual([]);
  });
});

describe('splitExperienceLabel', () => {
  it('sépare le rôle de l’entreprise et condense les dates en années', () => {
    expect(splitExperienceLabel('Développeur back-end @ Radio France (Octobre 2021 → Janvier 2023)')).toEqual({
      role: 'Développeur back-end',
      detail: 'Radio France · 2021 → 2023',
    });
  });

  it('garde « présent » comme borne de fin', () => {
    expect(splitExperienceLabel('Développeur back-end @ Radio France (Janvier 2023 → présent)').detail).toBe(
      'Radio France · 2023 → présent',
    );
  });

  it('tronque le rôle à 22 et le détail à 30 caractères', () => {
    const { role, detail } = splitExperienceLabel(
      'Ingénieur Études et Développement @ Société Générale Corporate (Août 2019 → Octobre 2021)',
    );
    expect(role).toBe('Ingénieur Études et D…');
    expect(role.length).toBeLessThanOrEqual(22);
    expect(detail.length).toBeLessThanOrEqual(30);
    expect(detail.endsWith('…')).toBe(true);
  });

  it('sans « @ » ni dates, tout le libellé est le rôle et le détail est vide', () => {
    expect(splitExperienceLabel('Freelance')).toEqual({ role: 'Freelance', detail: '' });
    expect(splitExperienceLabel('Consultant (2020)')).toEqual({ role: 'Consultant', detail: '2020' });
  });

  it('buildExperienceBars porte le libellé en deux lignes', () => {
    const [bar] = buildExperienceBars([{ experience: 'Dev @ Acme (2020 → 2021)', relevance: 'high' }]);
    expect(bar.label).toEqual({ role: 'Dev', detail: 'Acme · 2020 → 2021' });
  });
});

describe('parseExperiencePeriod', () => {
  const ref = new Date(Date.UTC(2026, 10, 1));
  const M = (year: number, month: number) => year * 12 + month;

  it('lit un mois de début et un mois de fin en français', () => {
    expect(parseExperiencePeriod('Dev @ Acme (Octobre 2021 → Janvier 2023)', ref)).toEqual({
      start: M(2021, 9),
      end: M(2023, 0),
    });
  });

  it('borne « présent », « aujourd’hui » et « en cours » au mois de référence', () => {
    expect(parseExperiencePeriod('Dev @ Acme (mars 2022 → présent)', ref)).toEqual({ start: M(2022, 2), end: M(2026, 10) });
    expect(parseExperiencePeriod('Dev @ Acme (Mars 2022 → aujourd’hui)', ref)).toEqual({
      start: M(2022, 2),
      end: M(2026, 10),
    });
    expect(parseExperiencePeriod('Dev @ Acme (2022 → en cours)', ref)).toEqual({ start: M(2022, 0), end: M(2026, 10) });
  });

  it('étend une année seule de janvier à décembre', () => {
    expect(parseExperiencePeriod('Dev @ Acme (2019 → 2021)', ref)).toEqual({ start: M(2019, 0), end: M(2021, 11) });
    expect(parseExperiencePeriod('Consultant (2020)', ref)).toEqual({ start: M(2020, 0), end: M(2020, 11) });
  });

  it('échange des bornes inversées, rend null sans date, finit en décembre avec un seul mois', () => {
    expect(parseExperiencePeriod('Dev @ Acme (janv. 2023 → nov. 2022)', ref)).toEqual({
      start: M(2022, 10),
      end: M(2023, 0),
    });
    expect(parseExperiencePeriod('Dev @ Acme', ref)).toBeNull();
    expect(parseExperiencePeriod('Dev @ Acme (Mars 2022)', ref)).toEqual({ start: M(2022, 2), end: M(2022, 11) });
  });
});

describe('buildExperienceTimeline', () => {
  const ref = new Date(Date.UTC(2026, 10, 1));

  it('rend null sans barre ou dès qu’une période ne se lit pas', () => {
    expect(buildExperienceTimeline([], ref)).toBeNull();
    const bars = buildExperienceBars([
      { experience: 'Dev @ Acme (2021 → 2022)', relevance: 'high' },
      { experience: 'Freelance', relevance: 'low' },
    ]);
    expect(buildExperienceTimeline(bars, ref)).toBeNull();
  });

  it('place chaque expérience sur la frise en pourcentages, dans l’ordre d’entrée', () => {
    const bars = buildExperienceBars([
      { experience: 'Dev @ Acme (2021 → 2022)', relevance: 'high' },
      { experience: 'Lead @ Globex (2023 → présent)', relevance: 'low' },
    ]);
    const timeline = buildExperienceTimeline(bars, ref);
    expect(timeline).not.toBeNull();
    if (!timeline) return;
    expect(timeline.from).toBe(2021 * 12);
    expect(timeline.to).toBe(2026 * 12 + 10);
    expect(timeline.rows).toHaveLength(2);
    expect(timeline.rows[0].leftPercent).toBe(0);
    expect(timeline.rows[0].widthPercent).toBeCloseTo((24 / 71) * 100, 1);
    expect(timeline.rows[1].leftPercent).toBeCloseTo((24 / 71) * 100, 1);
    expect(timeline.rows[0].fill).toBe('var(--success)');
    expect(timeline.rows[0].fill).toBe(RELEVANCE_FILL.strong);
    expect(timeline.rows[0].description).toBe('Dev, Acme, 2021 → 2022, pertinence forte');
    expect(timeline.rows[1].label).toEqual(splitExperienceLabel('Lead @ Globex (2023 → présent)'));
  });

  it('ne descend jamais sous la largeur minimale', () => {
    expect(TIMELINE_MIN_WIDTH_PERCENT).toBe(1.5);
    const bars = buildExperienceBars([
      { experience: 'Dev @ Acme (Janvier 2006 → Décembre 2025)', relevance: 'high' },
      { experience: 'Stage @ Globex (Mars 2010 → Mars 2010)', relevance: 'low' },
    ]);
    const timeline = buildExperienceTimeline(bars, ref);
    expect(timeline?.rows[1].widthPercent).toBe(TIMELINE_MIN_WIDTH_PERCENT);
  });

  it('pose un repère par année, au plus TIMELINE_MAX_TICKS', () => {
    expect(TIMELINE_MAX_TICKS).toBe(8);
    const six = buildExperienceTimeline(
      buildExperienceBars([
        { experience: 'Dev @ Acme (2021 → 2022)', relevance: 'high' },
        { experience: 'Lead @ Globex (2023 → présent)', relevance: 'low' },
      ]),
      ref,
    );
    expect(six?.yearTicks.map((t) => t.year)).toEqual([2021, 2022, 2023, 2024, 2025, 2026]);
    expect(six?.yearTicks[0]).toEqual({ year: 2021, percent: 0 });

    const long = buildExperienceTimeline(
      buildExperienceBars([{ experience: 'Dev @ Acme (2000 → présent)', relevance: 'high' }]),
      ref,
    );
    expect(long?.yearTicks.length).toBeLessThanOrEqual(TIMELINE_MAX_TICKS);
    expect(long?.yearTicks[0]).toEqual({ year: 2000, percent: 0 });
  });
});

describe('buildCategoryDots', () => {
  const skills = [
    { skill: 'Kafka', category: 'Backend', relevance: 'missing' },
    { skill: 'Java', category: 'Backend', relevance: 'strong' },
    { skill: 'Spring', category: 'Backend', relevance: 'partial' },
    { skill: 'Kotlin', category: 'Backend', relevance: 'strong' },
    { skill: 'AWS', category: 'Cloud', relevance: 'strong' },
    { skill: '  ', category: 'Cloud', relevance: 'partial' },
    { skill: 'Inconnu', category: 'Cloud', relevance: 'maybe' },
  ];

  it('garde l’ordre et les compteurs de computeCategoryCoverage', () => {
    const rows = buildCategoryDots(skills);
    const coverage = computeCategoryCoverage(skills);
    expect(rows).toHaveLength(coverage.length);
    expect(rows).toMatchObject(coverage);
  });

  it('trie les pastilles fort → partiel → manquant en gardant l’ordre d’entrée à niveau égal', () => {
    const [backend, cloud] = buildCategoryDots(skills);
    expect(backend.dots).toEqual([
      { skill: 'Java', relevance: 'strong' },
      { skill: 'Kotlin', relevance: 'strong' },
      { skill: 'Spring', relevance: 'partial' },
      { skill: 'Kafka', relevance: 'missing' },
    ]);
    expect(cloud.dots).toEqual([
      { skill: 'AWS', relevance: 'strong' },
      { skill: 'Compétence sans nom', relevance: 'partial' },
    ]);
  });

  it('rend une liste vide sans compétence', () => {
    expect(buildCategoryDots([])).toEqual([]);
  });
});
