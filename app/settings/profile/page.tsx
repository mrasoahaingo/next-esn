'use client';

/* Hallmark · genre: modern-minimal · macrostructure: Workbench · design-system: DESIGN.md · designed-as-app · r39 */

import { useMemo, useState } from 'react';
import { useAuth } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import { GraduationCap, Loader2, Search } from 'lucide-react';
import { useRecruiterSkills } from '@/lib/queries';
import { formatSkillKeyLabel } from '@/lib/utils/skill-key';
import { Badge } from '@/components/ui/badge';
import { PageHeader } from '@/components/app/page-header';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { PanelEmpty } from '@/components/dashboard/panel-empty';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

export default function RecruiterProfilePage() {
  const { userId, isLoaded } = useAuth();
  const { data, isLoading } = useRecruiterSkills();
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const skills = data?.skills ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return skills;
    return skills.filter(
      (s) =>
        s.skill_key.toLowerCase().includes(q) ||
        formatSkillKeyLabel(s.skill_key).toLowerCase().includes(q),
    );
  }, [data?.skills, query]);

  if (!isLoaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Chargement" />
      </div>
    );
  }

  if (!userId) {
    redirect('/sign-in');
  }

  const total = data?.skills?.length ?? 0;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-6">
      <PageHeader
        title="Mes technos assimilées"
        description="Les technologies que vous avez marquées « comprises » sur les analyses de fiches de poste. Ces repères valent pour toutes les missions de l’organisation : la même techno ne vous est plus expliquée deux fois."
      />

      <Panel aria-labelledby="recruiter-skills-title">
        <PanelHeader
          id="recruiter-skills-title"
          icon={GraduationCap}
          title="Technologies"
          count={isLoading ? undefined : total}
          actions={
            total > 0 ? (
              <div className="relative w-44 sm:w-56">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" aria-hidden />
                <Input
                  type="search"
                  placeholder="Filtrer…"
                  aria-label="Filtrer les technologies"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  className="h-8 pl-8 text-sm"
                />
              </div>
            ) : undefined
          }
        />
        <PanelBody padded={false}>
          {isLoading ? (
            <div className="flex justify-center py-12" aria-busy="true">
              <Loader2 className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Chargement" />
            </div>
          ) : total === 0 ? (
            <PanelEmpty
              icon={GraduationCap}
              title="Aucune techno assimilée pour l’instant."
              description="Ouvrez une mission, lancez l’analyse de la fiche de poste et marquez les points que vous avez compris."
              action={{ label: 'Voir les missions', href: '/positions' }}
            />
          ) : filtered.length === 0 ? (
            <p className="px-4 py-6 text-center text-sm text-muted-foreground">Aucun résultat pour ce filtre.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="h-9 pl-4 text-xs text-muted-foreground">Technologie</TableHead>
                  <TableHead className="h-9 pr-4 text-right text-xs text-muted-foreground">Depuis le</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.map((s) => (
                  <TableRow key={s.skill_key}>
                    <TableCell className="py-2.5 pl-4">
                      <span className="flex min-w-0 items-center gap-2">
                        <Badge variant="secondary" className="font-normal">
                          {formatSkillKeyLabel(s.skill_key)}
                        </Badge>
                        <span className="truncate font-mono text-xs text-muted-foreground">{s.skill_key}</span>
                      </span>
                    </TableCell>
                    <TableCell className="py-2.5 pr-4 text-right font-mono text-xs tabular-nums text-muted-foreground">
                      {new Date(s.understood_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                      })}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </PanelBody>
      </Panel>
    </div>
  );
}
