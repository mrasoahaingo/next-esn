import { memo } from 'react';
import { User } from 'lucide-react';
import { ExtractedCV } from '@/lib/schema';
import { Input } from '@/components/ui/input';
import { Field, FieldLabel } from '@/components/ui/field';
import { cn } from '@/lib/utils';
import { CvSectionPanel, FIELD_LABEL_CLASS, type CvSectionStatus } from './CvSectionPanel';
import { CvTextAssist } from './AiTextAssist';

interface PersonalInfoProps {
  data: Partial<ExtractedCV['personalInfo']> | undefined;
  onChange: (data: Partial<ExtractedCV['personalInfo']>) => void;
  readOnly?: boolean;
  status?: CvSectionStatus;
  /** Dans le panneau « Dossier » à onglets : en-tête en simple ligne, sans contour. */
  embedded?: boolean;
}

type PersonalInfoKey = keyof ExtractedCV['personalInfo'];

const FIELDS: {
  key: PersonalInfoKey;
  label: string;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  placeholder?: string;
  full?: boolean;
  /** Texte rédigé : bouton spark corriger / reformuler. */
  assist?: boolean;
}[] = [
  { key: 'firstName', label: 'Prénom' },
  { key: 'lastName', label: 'Nom' },
  { key: 'title', label: 'Titre', full: true, assist: true, placeholder: 'Tech lead Java' },
  { key: 'email', label: 'E-mail', type: 'email', inputMode: 'email' },
  { key: 'phone', label: 'Téléphone', type: 'tel', inputMode: 'tel' },
  { key: 'location', label: 'Localisation', full: true, placeholder: 'Lyon' },
  { key: 'yearsOfExperience', label: 'Années d’expérience', placeholder: '8 ans' },
  { key: 'availability', label: 'Disponibilité', placeholder: 'Immédiate' },
];

export const PersonalInfo = memo(function PersonalInfo({
  data,
  onChange,
  readOnly,
  status,
  embedded,
}: PersonalInfoProps) {
  const handleChange = (field: PersonalInfoKey, value: string) => {
    onChange({ ...data, [field]: value });
  };

  return (
    <CvSectionPanel id="cv-section-identity" title="Identité" icon={User} status={status} embedded={embedded}>
      {/* Deux colonnes ; le titre et la localisation prennent toute la largeur */}
      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
        {FIELDS.map((field) => {
          const id = `pi-${field.key}`;
          const value = (data?.[field.key] as string | undefined) ?? '';
          const label = (
            <FieldLabel htmlFor={id} className={FIELD_LABEL_CLASS}>
              {field.label}
            </FieldLabel>
          );
          // Les coordonnées sont celles du candidat : jamais l'auto-remplissage du navigateur
          // (il proposerait celles du recruteur).
          const input = (className?: string, busy?: boolean) => (
            <Input
              id={id}
              type={field.type}
              inputMode={field.inputMode}
              autoComplete="off"
              value={value}
              onChange={(e) => handleChange(field.key, e.target.value)}
              disabled={readOnly}
              placeholder={field.placeholder}
              aria-busy={busy || undefined}
              className={className}
            />
          );

          if (!field.assist || readOnly) {
            return (
              <Field key={field.key} className={field.full ? 'sm:col-span-2' : undefined}>
                {label}
                {input()}
              </Field>
            );
          }

          return (
            <CvTextAssist
              key={field.key}
              fieldKey={`personalInfo.${field.key}`}
              kind="title"
              label={field.label}
              value={value}
              onChange={(v) => handleChange(field.key, v)}
            >
              {({ spark, status: assistStatus, controlClassName, busy }) => (
                <Field className={cn(field.full && 'sm:col-span-2')}>
                  <div className="flex items-center justify-between gap-2">
                    {label}
                    {spark ? <span className="-my-1 inline-flex">{spark}</span> : null}
                  </div>
                  {input(controlClassName, busy)}
                  {assistStatus}
                </Field>
              )}
            </CvTextAssist>
          );
        })}
      </div>
    </CvSectionPanel>
  );
});
