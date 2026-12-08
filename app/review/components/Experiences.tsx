import { ExtractedCV, Skill } from '@/lib/schema';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, FieldLabel } from '@/components/ui/field';
import { Switch } from '@/components/ui/switch';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { Trash2, Plus, ChevronDown, X, Briefcase } from 'lucide-react';
import { memo, useState, useRef, useEffect } from 'react';
import { cn } from '@/lib/utils';
import { CvSectionPanel, FIELD_LABEL_CLASS, type CvSectionStatus } from './CvSectionPanel';
import { SpacingSlider } from './SpacingSlider';
import { CvTextAssist } from './AiTextAssist';
import { focusFieldSoon } from './focus-field-soon';
import { useCvTextOriginalsStore } from '@/lib/stores/cv-text-originals.store';

type ExperienceItem = ExtractedCV['experiences'][number];
type SkillsData = ExtractedCV['skills'];

interface ExperiencesProps {
  data: Partial<ExperienceItem>[] | undefined;
  onChange: (data: Partial<ExperienceItem>[]) => void;
  skills?: Partial<SkillsData>;
  onSkillsChange?: (skills: Partial<SkillsData>) => void;
  readOnly?: boolean;
  status?: CvSectionStatus;
  /** Dans le panneau « Dossier » à onglets : en-tête en simple ligne, sans contour. */
  embedded?: boolean;
}

function getAllSkillNames(skills: Partial<SkillsData> | undefined): string[] {
  if (!skills) return [];
  const all: string[] = [];
  for (const cat of ['technologies', 'softSkills', 'expertises', 'methodologies'] as const) {
    const items = skills[cat];
    if (Array.isArray(items)) {
      for (const s of items) {
        const name = typeof s === 'string' ? s : s.name;
        if (name) all.push(name);
      }
    }
  }
  return all;
}

function ExperienceSkills({
  expIndex,
  expSkills,
  globalSkills,
  onAdd,
  onRemove,
}: {
  expIndex: number;
  expSkills: string[];
  globalSkills: Partial<SkillsData> | undefined;
  onAdd: (name: string) => void;
  onRemove: (name: string) => void;
}) {
  const [input, setInput] = useState('');
  const [showSuggestions, setShowSuggestions] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const allNames = getAllSkillNames(globalSkills);
  const suggestions = input.trim()
    ? allNames.filter(
        (n) => n.toLowerCase().includes(input.toLowerCase()) && !expSkills.includes(n)
      )
    : [];

  const handleAdd = (name: string) => {
    const trimmed = name.trim();
    if (!trimmed || expSkills.includes(trimmed)) return;
    onAdd(trimmed);
    setInput('');
    setShowSuggestions(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAdd(input);
    } else if (e.key === 'Escape') {
      setShowSuggestions(false);
    }
  };

  // Fermer les suggestions au clic à l'extérieur
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <div className="space-y-2">
      <p className={FIELD_LABEL_CLASS}>Compétences mobilisées</p>
      {expSkills.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {expSkills.map((name) => (
            <Badge key={name} variant="outline" className="gap-1 border-border bg-field pr-1 text-foreground">
              {name}
              <button
                type="button"
                onClick={() => onRemove(name)}
                aria-label={`Retirer ${name}`}
                className="rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
              >
                <X className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <div ref={containerRef} className="relative">
        <Field orientation="horizontal" className="flex-row items-end gap-2">
          <div className="min-w-0 flex-1">
            <FieldLabel htmlFor={`exp-skill-add-${expIndex}`} className="sr-only">
              Ajouter une compétence à cette expérience
            </FieldLabel>
            <Input
              id={`exp-skill-add-${expIndex}`}
              type="text"
              placeholder="Compétence mobilisée"
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
            />
          </div>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={() => handleAdd(input)}
            aria-label="Ajouter cette compétence"
          >
            <Plus />
          </Button>
        </Field>
        {showSuggestions && suggestions.length > 0 && (
          <ul className="absolute z-10 mt-1 max-h-48 w-full overflow-y-auto rounded-lg border-0 bg-popover py-1 shadow-(--panel-shadow-sm)">
            {suggestions.map((name) => (
              <li key={name}>
                <button
                  type="button"
                  className="w-full px-3 py-1.5 text-left text-sm transition-colors hover:bg-muted focus-visible:bg-muted focus-visible:outline-none"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    handleAdd(name);
                  }}
                >
                  {name}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Période d'une expérience, en mono : « 01/2022 – Aujourd’hui ». */
function formatPeriod(exp: Partial<ExperienceItem>): string {
  const start = exp.startDate?.trim();
  const end = exp.endDate?.trim() || 'Aujourd’hui';
  if (!start) return '';
  return `${start} – ${end}`;
}

export const Experiences = memo(function Experiences({
  data,
  onChange,
  skills,
  onSkillsChange,
  readOnly,
  status,
  embedded,
}: ExperiencesProps) {
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const handleUpdate = (index: number, field: keyof ExperienceItem, value: string | string[] | number | number[]) => {
    const newData = [...(data || [])];
    newData[index] = { ...newData[index], [field]: value };
    onChange(newData);
  };

  // Les originaux du bouton spark sont indexés par position : une insertion ou une
  // suppression décale les index, on les oublie plutôt que d'en restaurer un faux.
  const forgetOriginals = (prefix: string) => useCvTextOriginalsStore.getState().forgetPrefix(prefix);

  const handleRemove = (index: number) => {
    const newData = [...(data || [])];
    newData.splice(index, 1);
    onChange(newData);
    forgetOriginals('experiences');
  };

  const handleAdd = () => {
    forgetOriginals('experiences');
    onChange([
      {
        role: '',
        company: '',
        startDate: '',
        isCurrent: true,
        description: [],
      },
      ...(data || []),
    ]);
    setExpandedIndex(0);
    focusFieldSoon('exp-role-0');
  };

  /** « Poste actuel » : la fin est aujourd'hui, la date de fin saisie est retirée (le PDF affiche « Present »). */
  const handleCurrentChange = (index: number, isCurrent: boolean) => {
    const newData = [...(data || [])];
    newData[index] = { ...newData[index], isCurrent, endDate: isCurrent ? undefined : newData[index].endDate };
    onChange(newData);
    if (!isCurrent) focusFieldSoon(`exp-end-${index}`);
  };

  const handleDescriptionChange = (expIndex: number, descIndex: number, value: string) => {
    const newData = [...(data || [])];
    const newDesc = [...(newData[expIndex].description || [])];
    newDesc[descIndex] = value;
    newData[expIndex] = { ...newData[expIndex], description: newDesc };
    onChange(newData);
  };

  const handleAddDescription = (expIndex: number) => {
    const newData = [...(data || [])];
    const newDesc = [...(newData[expIndex].description || []), ''];
    newData[expIndex] = { ...newData[expIndex], description: newDesc };
    onChange(newData);
    focusFieldSoon(`exp-desc-${expIndex}-${newDesc.length - 1}`);
  };

  const handleRemoveDescription = (expIndex: number, descIndex: number) => {
    const newData = [...(data || [])];
    const newDesc = [...(newData[expIndex].description || [])];
    newDesc.splice(descIndex, 1);
    newData[expIndex] = { ...newData[expIndex], description: newDesc };
    onChange(newData);
    forgetOriginals(`experiences.${expIndex}.description`);
  };

  const handleAddSkill = (expIndex: number, name: string) => {
    const newData = [...(data || [])];
    const current = newData[expIndex].skills ?? [];
    newData[expIndex] = { ...newData[expIndex], skills: [...current, name] };
    onChange(newData);

    // Ajout au référentiel global s'il n'y est pas déjà
    if (onSkillsChange && skills) {
      const allNames = getAllSkillNames(skills);
      if (!allNames.includes(name)) {
        const currentTech = (skills.technologies ?? []) as Skill[];
        const newSkill: Skill = { name, source: 'extracted', starred: false, added: true };
        onSkillsChange({ ...skills, technologies: [...currentTech, newSkill] });
      }
    }
  };

  const handleRemoveSkill = (expIndex: number, name: string) => {
    const newData = [...(data || [])];
    const current = newData[expIndex].skills ?? [];
    newData[expIndex] = { ...newData[expIndex], skills: current.filter((s) => s !== name) };
    onChange(newData);
  };

  const items = Array.isArray(data) ? data : [];
  const addButton = (
    <Button type="button" variant="ghost" size="sm" onClick={handleAdd}>
      <Plus data-icon="inline-start" />
      Ajouter
    </Button>
  );



  return (
    <CvSectionPanel
      id="cv-section-experiences"
      title="Expériences"
      icon={Briefcase}
      count={items.length > 0 ? items.length : undefined}
      status={status}
      embedded={embedded}
      flush
      actions={!readOnly && items.length > 0 ? addButton : undefined}
    >
      {items.length === 0 ? (
        readOnly ? (
          <p className="px-4 py-3 text-sm text-muted-foreground">Les expériences apparaîtront ici.</p>
        ) : (
          <Empty className="py-6">
            <EmptyHeader>
              <EmptyMedia variant="icon" className="rounded-full">
                <Briefcase className="size-5" />
              </EmptyMedia>
              <EmptyTitle>Aucune expérience</EmptyTitle>
              <EmptyDescription>Le CV n’en mentionne pas. Vous pouvez en saisir une.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button type="button" variant="outline" size="sm" onClick={handleAdd}>
                <Plus data-icon="inline-start" />
                Ajouter une expérience
              </Button>
            </EmptyContent>
          </Empty>
        )
      ) : (
        <ul className="divide-y divide-border">
          {items.map((exp, i) => {
            if (!exp) return null;
            const expanded = readOnly || expandedIndex === i;
            const period = formatPeriod(exp);
            const role = exp.role?.trim();
            const company = exp.company?.trim();
            const missionCount = Array.isArray(exp.description)
              ? exp.description.filter((d) => d != null).length
              : 0;
            const endDateTyped = !!exp.endDate?.trim();

            const headerText = (
              <span className="min-w-0 flex-1">
                <span
                  className={cn(
                    'block truncate text-sm font-medium',
                    role ? 'text-foreground' : 'text-muted-foreground',
                  )}
                >
                  {role || (readOnly ? '—' : 'Nouvelle expérience')}
                </span>
                <span className="block truncate text-sm font-normal text-muted-foreground">
                  {company || (readOnly ? '' : 'Entreprise à renseigner')}
                  {company && exp.location ? ` · ${exp.location}` : ''}
                </span>
              </span>
            );
            const periodText = period ? (
              <span className="hidden whitespace-nowrap pt-0.5 font-mono text-xs font-normal tabular-nums text-muted-foreground sm:inline">
                {period}
              </span>
            ) : null;

            return (
              <li key={i} className="px-4 py-3">
                {/* En-tête : poste, entreprise · lieu, dates en mono. Éditable, toute la ligne déplie. */}
                <div className="flex items-start gap-1">
                  {readOnly ? (
                    <h3 className="flex min-w-0 flex-1 items-start gap-3">
                      {headerText}
                      {periodText}
                    </h3>
                  ) : (
                    <h3 className="min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => setExpandedIndex(expanded ? null : i)}
                        aria-expanded={expanded}
                        aria-controls={`exp-details-${i}`}
                        className="-mx-2 -my-1 flex w-[calc(100%+1rem)] items-start gap-3 rounded-md px-2 py-1 text-left transition-colors duration-150 outline-none hover:bg-muted/50 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
                      >
                        {headerText}
                        {periodText}
                        <ChevronDown
                          aria-hidden
                          className={cn(
                            'mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none',
                            expanded && 'rotate-180',
                          )}
                        />
                      </button>
                    </h3>
                  )}
                  {!readOnly && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleRemove(i)}
                      className="text-muted-foreground hover:text-destructive"
                      aria-label={`Supprimer l’expérience ${role || i + 1}`}
                    >
                      <Trash2 />
                    </Button>
                  )}
                </div>
                {period ? (
                  <p className="mt-0.5 font-mono text-xs tabular-nums text-muted-foreground sm:hidden">{period}</p>
                ) : null}
                {!readOnly && !expanded && missionCount > 0 ? (
                  <p className="mt-1 text-xs text-muted-foreground">
                    {missionCount} mission{missionCount > 1 ? 's' : ''}
                    {exp.skills?.length ? ` · ${exp.skills.length} compétence${exp.skills.length > 1 ? 's' : ''}` : ''}
                  </p>
                ) : null}

                {/* Dépliant : tous les champs ; en lecture, les missions seulement. Monté une fois
                    ouvert : un curseur mesuré dans un parent masqué afficherait une piste fausse. */}
                {expanded ? (
                  <div id={`exp-details-${i}`} className="mt-3 space-y-5">
                    {!readOnly && (
                      <div className="grid grid-cols-1 gap-x-4 gap-y-3 sm:grid-cols-2">
                        <CvTextAssist
                          fieldKey={`experiences.${i}.role`}
                          kind="role"
                          label="Poste"
                          value={exp.role}
                          onChange={(value) => handleUpdate(i, 'role', value)}
                        >
                          {({ spark, status: assistStatus, controlClassName, busy }) => (
                            <Field>
                              <div className="flex items-center justify-between gap-2">
                                <FieldLabel htmlFor={`exp-role-${i}`} className={FIELD_LABEL_CLASS}>
                                  Poste
                                </FieldLabel>
                                {spark ? <span className="-my-1 inline-flex">{spark}</span> : null}
                              </div>
                              <Input
                                id={`exp-role-${i}`}
                                autoComplete="off"
                                value={exp.role ?? ''}
                                onChange={(e) => handleUpdate(i, 'role', e.target.value)}
                                placeholder="Tech lead Java"
                                aria-busy={busy || undefined}
                                className={controlClassName}
                              />
                              {assistStatus}
                            </Field>
                          )}
                        </CvTextAssist>
                        <Field>
                          <FieldLabel htmlFor={`exp-company-${i}`} className={FIELD_LABEL_CLASS}>
                            Entreprise
                          </FieldLabel>
                          <Input
                            id={`exp-company-${i}`}
                            autoComplete="off"
                            value={exp.company ?? ''}
                            onChange={(e) => handleUpdate(i, 'company', e.target.value)}
                            placeholder="Nom du client"
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor={`exp-start-${i}`} className={FIELD_LABEL_CLASS}>
                            Début
                          </FieldLabel>
                          <Input
                            id={`exp-start-${i}`}
                            autoComplete="off"
                            value={exp.startDate ?? ''}
                            onChange={(e) => handleUpdate(i, 'startDate', e.target.value)}
                            placeholder="01/2022"
                            className="font-mono tabular-nums"
                          />
                        </Field>
                        <Field>
                          <FieldLabel htmlFor={`exp-end-${i}`} className={FIELD_LABEL_CLASS}>
                            Fin
                          </FieldLabel>
                          <Input
                            id={`exp-end-${i}`}
                            autoComplete="off"
                            value={exp.endDate ?? ''}
                            onChange={(e) => handleUpdate(i, 'endDate', e.target.value)}
                            placeholder={exp.isCurrent ? 'Aujourd’hui' : '12/2023'}
                            disabled={!!exp.isCurrent && !endDateTyped}
                            className="font-mono tabular-nums"
                          />
                        </Field>
                        <Field orientation="horizontal" className="items-center gap-2.5 sm:col-span-2">
                          <Switch
                            id={`exp-current-${i}`}
                            checked={!!exp.isCurrent}
                            onCheckedChange={(checked) => handleCurrentChange(i, checked)}
                          />
                          <FieldLabel htmlFor={`exp-current-${i}`} className="text-sm font-normal text-foreground">
                            Poste actuel
                          </FieldLabel>
                        </Field>
                        {exp.isCurrent && endDateTyped ? (
                          <p className="-mt-1 text-xs text-warning sm:col-span-2">
                            Une date de fin est saisie alors que le poste est marqué actuel : l’expérience est comptée
                            jusqu’à aujourd’hui. Videz la date ou désactivez « Poste actuel ».
                          </p>
                      ) : null}
                      <Field className="sm:col-span-2">
                        <FieldLabel htmlFor={`exp-domain-${i}`} className={FIELD_LABEL_CLASS}>
                          Domaine de l&apos;entreprise
                        </FieldLabel>
                        <Input
                          id={`exp-domain-${i}`}
                          autoComplete="off"
                          inputMode="url"
                          value={exp.companyDomain ?? ''}
                          onChange={(e) => handleUpdate(i, 'companyDomain', e.target.value)}
                          placeholder="client.fr"
                          className="font-mono"
                        />
                      </Field>
                    </div>
                  )}

                  <div className="space-y-2">
                    {!readOnly && (
                      <p className={FIELD_LABEL_CLASS}>
                        Missions
                        {missionCount > 0 ? (
                          <span className="ml-1.5 font-mono font-normal tabular-nums">{missionCount}</span>
                        ) : null}
                      </p>
                    )}
                    <ul className="space-y-2.5">
                      {Array.isArray(exp.description) &&
                        exp.description.map((desc, j) =>
                          desc != null ? (
                            <li key={j} className="flex items-start gap-2 text-sm text-foreground">
                              {readOnly ? (
                                <>
                                  <span className="mt-px select-none text-muted-foreground" aria-hidden="true">
                                    •
                                  </span>
                                  <span>{desc}</span>
                                </>
                              ) : (
                                <CvTextAssist
                                  fieldKey={`experiences.${i}.description.${j}`}
                                  kind="mission"
                                  label={`Mission ${j + 1}`}
                                  value={desc}
                                  onChange={(value) => handleDescriptionChange(i, j, value)}
                                  sparkSize="sm"
                                >
                                  {({ spark, status: assistStatus, controlClassName, busy }) => (
                                    <>
                                      <Field className="min-w-0 flex-1 gap-1.5">
                                        <FieldLabel htmlFor={`exp-desc-${i}-${j}`} className="sr-only">
                                          Mission {j + 1}
                                        </FieldLabel>
                                        <Textarea
                                          id={`exp-desc-${i}-${j}`}
                                          value={desc}
                                          onChange={(e) => handleDescriptionChange(i, j, e.target.value)}
                                          placeholder="Une réalisation : verbe d’action, contexte, résultat"
                                          aria-busy={busy || undefined}
                                          className={cn('min-h-16 text-sm', controlClassName)}
                                        />
                                        {assistStatus}
                                      </Field>
                                      <div className="flex shrink-0 flex-col items-center gap-0.5 pt-0.5">
                                        {spark}
                                        <Button
                                          type="button"
                                          variant="ghost"
                                          size="icon-sm"
                                          onClick={() => handleRemoveDescription(i, j)}
                                          className="text-muted-foreground hover:text-destructive"
                                          aria-label={`Supprimer la mission ${j + 1}`}
                                        >
                                          <X />
                                        </Button>
                                      </div>
                                    </>
                                  )}
                                </CvTextAssist>
                              )}
                            </li>
                          ) : null,
                        )}
                    </ul>
                    {!readOnly && (
                      <Button type="button" variant="ghost" size="sm" onClick={() => handleAddDescription(i)}>
                        <Plus data-icon="inline-start" />
                        Ajouter une mission
                      </Button>
                    )}
                  </div>

                  {!readOnly && (
                    <ExperienceSkills
                      expIndex={i}
                      expSkills={exp.skills ?? []}
                      globalSkills={skills}
                      onAdd={(name) => handleAddSkill(i, name)}
                      onRemove={(name) => handleRemoveSkill(i, name)}
                    />
                  )}

                  {!readOnly && (
                    <SpacingSlider
                      id={`exp-spacing-${i}`}
                      value={exp.spacingAfter}
                      onChange={(v) => handleUpdate(i, 'spacingAfter', v)}
                    />
                  )}
                </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}
    </CvSectionPanel>
  );
});
