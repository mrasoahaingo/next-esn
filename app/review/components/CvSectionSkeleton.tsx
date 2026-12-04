import type { CSSProperties } from 'react';
import { AlignLeft, Briefcase, GraduationCap, User, Wrench } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { CvSectionPanel, FIELD_LABEL_CLASS } from './CvSectionPanel';

export type CvSectionKey = 'personalInfo' | 'summary' | 'skills' | 'education' | 'experiences';

/** Une barre à la place d'un mot : largeur en pixels (bornée à la cellule), hauteur du texte qu'elle remplace. */
function Bar({ w, h = 'h-3.5', className }: { w: number | string; h?: string; className?: string }): React.JSX.Element {
  const style: CSSProperties = { width: typeof w === 'number' ? `min(${w}px, 100%)` : w };
  return <Skeleton className={cn(h, 'motion-reduce:animate-none', className)} style={style} />;
}

/** Les champs de l'identité, avec leurs vrais libellés (`PersonalInfo`). */
const IDENTITY_FIELDS: ReadonlyArray<{ label: string; w: number; full?: boolean }> = [
  { label: 'Prénom', w: 96 },
  { label: 'Nom', w: 112 },
  { label: 'Titre', w: 220, full: true },
  { label: 'E-mail', w: 180 },
  { label: 'Téléphone', w: 120 },
  { label: 'Localisation', w: 140, full: true },
  { label: 'Années d’expérience', w: 56 },
  { label: 'Disponibilité', w: 88 },
];

/** Les catégories de compétences, avec leurs vrais libellés (`Skills`), et la largeur de leurs pastilles. */
const SKILL_ROWS: ReadonlyArray<{ label: string; chips: number[] }> = [
  { label: 'Technologies', chips: [72, 56, 88, 64, 48, 76] },
  { label: 'Savoir-être', chips: [84, 68, 96] },
  { label: 'Expertises', chips: [96, 68, 84] },
];

/** Les entrées des formations : diplôme, école, année. */
const EDUCATION_ROWS: ReadonlyArray<{ a: number; b: number }> = [
  { a: 188, b: 132 },
  { a: 156, b: 120 },
];

/** Les entrées des expériences : poste, entreprise · lieu, dates. */
const EXPERIENCE_ROWS: ReadonlyArray<{ a: number; b: number }> = [
  { a: 208, b: 148 },
  { a: 176, b: 132 },
  { a: 192, b: 112 },
];

/**
 * Le squelette d'une section du dossier, à la géométrie de son contenu (r34,
 * la visite 01 de la landing dans l'établi, gold « loading ») : l'en-tête et
 * les libellés sont vrais, seules les valeurs sont des barres, à la hauteur
 * du texte ou du champ qu'elles remplacent. La section résolue prend la place
 * du squelette sans que rien se remette en page.
 */
export function CvSectionSkeleton({ section, label }: { section: CvSectionKey; label: string }): React.JSX.Element {
  return (
    <div aria-busy="true" aria-label={label}>
      {section === 'personalInfo' ? (
        <CvSectionPanel id="cv-skeleton-identity" title="Identité" icon={User} embedded>
          <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
            {IDENTITY_FIELDS.map((f) => (
              <div key={f.label} className={cn('flex flex-col gap-2', f.full && 'sm:col-span-2')}>
                <span className={FIELD_LABEL_CLASS}>{f.label}</span>
                <span className="flex h-8 items-center rounded-lg border border-input px-2.5 dark:bg-input/30">
                  <Bar w={f.w} h="h-3" />
                </span>
              </div>
            ))}
          </div>
        </CvSectionPanel>
      ) : null}

      {section === 'summary' ? (
        <CvSectionPanel id="cv-skeleton-summary" title="Résumé" icon={AlignLeft} embedded>
          <div className="space-y-2.5 py-0.5">
            <Bar w="94%" />
            <Bar w="100%" />
            <Bar w="82%" />
            <Bar w="58%" />
          </div>
        </CvSectionPanel>
      ) : null}

      {section === 'skills' ? (
        <CvSectionPanel id="cv-skeleton-skills" title="Compétences" icon={Wrench} embedded flush>
          <div className="divide-y divide-border">
            {SKILL_ROWS.map((row) => (
              <div key={row.label} className="space-y-2.5 px-4 py-3">
                <p className={FIELD_LABEL_CLASS}>{row.label}</p>
                <div className="flex flex-wrap gap-1.5">
                  {row.chips.map((w, i) => (
                    <Bar key={i} w={w} h="h-6" className="rounded-full" />
                  ))}
                </div>
              </div>
            ))}
          </div>
        </CvSectionPanel>
      ) : null}

      {section === 'education' ? (
        <CvSectionPanel id="cv-skeleton-education" title="Formations" icon={GraduationCap} embedded flush>
          <ul className="divide-y divide-border">
            {EDUCATION_ROWS.map((row, i) => (
              <li key={i} className="flex items-center justify-between gap-4 px-4 py-3">
                <span className="flex min-w-0 flex-1 flex-col gap-2 py-0.5">
                  <Bar w={row.a} />
                  <Bar w={row.b} h="h-3" />
                </span>
                <Bar w={32} h="h-3" className="shrink-0" />
              </li>
            ))}
          </ul>
        </CvSectionPanel>
      ) : null}

      {section === 'experiences' ? (
        <CvSectionPanel id="cv-skeleton-experiences" title="Expériences" icon={Briefcase} embedded flush>
          <ul className="divide-y divide-border">
            {EXPERIENCE_ROWS.map((row, i) => (
              <li key={i} className="flex items-start justify-between gap-4 px-4 py-3">
                <span className="flex min-w-0 flex-1 flex-col gap-2 py-0.5">
                  <Bar w={row.a} />
                  <Bar w={row.b} h="h-3" />
                </span>
                <Bar w={88} h="h-3" className="mt-0.5 hidden shrink-0 sm:block" />
              </li>
            ))}
          </ul>
        </CvSectionPanel>
      ) : null}
    </div>
  );
}
