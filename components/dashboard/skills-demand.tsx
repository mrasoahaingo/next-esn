'use client';

import Link from 'next/link';
import { Tags } from 'lucide-react';
import { Measure } from '@/components/app/measure';
import { Panel, PanelBody, PanelFooter, PanelHeader } from '@/components/app/panel';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { plural } from './dashboard-format';
import type { DashboardData, SkillCoverage, SkillDemand } from './dashboard-stats';
import { PanelEmpty } from './panel-empty';

/** Une teinte, trois clartés : fort plein, partiel à mi-clarté, manquant en gris de piste. */
const SEGMENTS = [
  { key: 'strong', label: 'Fort', swatch: 'bg-primary' },
  { key: 'partial', label: 'Partiel', swatch: 'bg-primary/45' },
  { key: 'missing', label: 'Manquant', swatch: 'bg-muted-foreground/20' },
] as const;

const FOOTER_LINK =
  'shrink-0 whitespace-nowrap rounded-sm text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring';

/**
 * Compétences demandées, dans un panneau, triées par fréquence : le nom et le
 * taux sur une ligne, une barre à trois segments dessous. La couverture globale
 * en compteur et la légende dans l'en-tête. En pied, les technologies
 * assimilées sur le profil.
 */
export function SkillsDemand({
  skills,
  coverage,
  analyzedCount,
  recruiterSkills,
}: {
  skills: SkillDemand[];
  coverage: SkillCoverage;
  analyzedCount: number;
  recruiterSkills: DashboardData['recruiter_skills'];
}): React.JSX.Element {
  return (
    <Panel aria-labelledby="skills-demand-title">
      <PanelHeader
        id="skills-demand-title"
        icon={Tags}
        title="Compétences demandées"
        count={coverage.rate == null ? undefined : <Measure text={`Couverture ${coverage.rate} %`} />}
        description={
          skills.length > 0 ? `Sur ${analyzedCount} ${plural(analyzedCount, 'analyse')} de positionnement` : undefined
        }
        actions={
          skills.length > 0 ? (
            <ul className="hidden items-center gap-3 text-xs text-muted-foreground sm:flex" aria-label="Légende">
              {SEGMENTS.map((l) => (
                <li key={l.key} className="flex items-center gap-1.5">
                  <span className={`inline-block size-2 rounded-sm ${l.swatch}`} aria-hidden="true" />
                  {l.label}
                </li>
              ))}
            </ul>
          ) : undefined
        }
      />
      <PanelBody padded={skills.length > 0}>
        {skills.length === 0 ? (
          <PanelEmpty
            icon={Tags}
            title="Aucune compétence évaluée."
            description="Les compétences demandées apparaissent après la première analyse de positionnement."
            action={{ label: 'Créer un positionnement', href: '/cvs' }}
          />
        ) : (
          <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2">
            {skills.map((s) => (
              <li key={s.skill} className="min-w-0">
                {/* Le nom d'abord, entier tant qu'il tient : c'est lui qu'on lit. La barre passe dessous. */}
                <div className="flex items-baseline justify-between gap-3">
                  <span className="min-w-0 truncate text-sm text-foreground" title={s.skill}>
                    {s.skill}
                  </span>
                  <Tooltip>
                    <TooltipTrigger className="shrink-0 cursor-help rounded-sm text-xs font-medium text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                      <Measure text={`${s.matchRate} %`} unitClassName="text-muted-foreground" />
                    </TooltipTrigger>
                    <TooltipContent side="left">
                      <p>
                        {s.strong} fort · {s.partial} partiel · {s.missing} manquant. Évalué dans {s.total}{' '}
                        {plural(s.total, 'positionnement')}.
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </div>
                {/* Trois segments séparés, à la part de chaque évaluation : on lit la composition, pas une jauge. */}
                <span className="mt-1.5 flex h-1.5 gap-0.5 overflow-hidden rounded-full" aria-hidden="true">
                  {SEGMENTS.map((segment) =>
                    s[segment.key] > 0 ? (
                      <span
                        key={segment.key}
                        className={`h-full ${segment.swatch}`}
                        style={{ flexGrow: s[segment.key], flexBasis: 0 }}
                      />
                    ) : null,
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </PanelBody>
      {recruiterSkills ? (
        <PanelFooter>
          {recruiterSkills.total > 0 ? (
            <p>
              <span className="font-mono tabular-nums text-foreground">{recruiterSkills.total}</span>{' '}
              {plural(recruiterSkills.total, 'technologie assimilée')} sur votre profil
            </p>
          ) : (
            <p>Aucune technologie assimilée pour l&rsquo;instant : marquez-les depuis l&rsquo;analyse d&rsquo;une fiche de poste.</p>
          )}
          <Link href="/settings/profile" className={FOOTER_LINK}>
            {recruiterSkills.total > 0 ? 'Voir tout' : 'Voir le profil'}
          </Link>
        </PanelFooter>
      ) : null}
    </Panel>
  );
}
