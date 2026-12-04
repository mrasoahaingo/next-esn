'use client';

/* Hallmark · genre: modern-minimal · macrostructure: Workbench · design-system: DESIGN.md · designed-as-app · r39 */

import { useMemo } from 'react';
import { useAuth } from '@clerk/nextjs';
import { redirect } from 'next/navigation';
import Link from 'next/link';
import { BarChart3, Loader2, Users } from 'lucide-react';
import { useOrgRole } from '@/lib/hooks/useOrgRole';
import { useSuperAdmin } from '@/lib/hooks/useSuperAdmin';
import { useMembers, useOrgRecruiterSkills } from '@/lib/queries';
import { formatSkillKeyLabel } from '@/lib/utils/skill-key';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import { PageHeader } from '@/components/app/page-header';
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel';
import { InitialsAvatar } from '@/components/app/initials-avatar';
import { PanelEmpty } from '@/components/dashboard/panel-empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

function memberName(members: { userId: string; firstName: string | null; lastName: string | null; identifier: string }[], userId: string) {
  const m = members.find((x) => x.userId === userId);
  if (!m) return userId.slice(0, 8) + '…';
  const n = [m.firstName, m.lastName].filter(Boolean).join(' ').trim();
  return n || m.identifier;
}

export default function TeamRecruiterSkillsPage() {
  const { userId, isLoaded } = useAuth();
  const { isOrgAdmin, isLoaded: roleLoaded } = useOrgRole();
  const { isSuperAdmin } = useSuperAdmin();
  const canManage = isOrgAdmin || isSuperAdmin;
  const { data: members = [] } = useMembers();
  const { data: aggregates, isLoading } = useOrgRecruiterSkills(canManage && roleLoaded);

  const byUser = aggregates?.byUser;
  const byUserWithNames = useMemo(() => {
    if (!byUser) return [];
    return byUser.map((row) => ({
      ...row,
      name: memberName(members, row.user_id),
    }));
  }, [byUser, members]);

  if (!isLoaded || !roleLoaded) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Chargement" />
      </div>
    );
  }

  if (!userId) {
    redirect('/sign-in');
  }

  if (!canManage) {
    redirect('/settings/team');
  }

  const bySkill = aggregates?.bySkill ?? [];

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-6 py-6">
      <PageHeader
        title="Technos assimilées de l’équipe"
        description="Combien de membres ont marqué chaque techno comme « comprise », et combien chacun en a marqué. Les données viennent des fiches de poste analysées."
        actions={
          <Link href="/settings/team" className={buttonVariants({ variant: 'outline' })}>
            <Users aria-hidden />
            Membres
          </Link>
        }
      />

      {isLoading ? (
        <div className="flex justify-center py-16" aria-busy="true">
          <Loader2 className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Chargement" />
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-12 lg:items-start">
          <Panel aria-labelledby="team-skills-by-skill" className="lg:col-span-7">
            <PanelHeader id="team-skills-by-skill" icon={BarChart3} title="Par technologie" count={bySkill.length || undefined} />
            <PanelBody padded={false}>
              {bySkill.length === 0 ? (
                <PanelEmpty
                  icon={BarChart3}
                  title="Aucune techno assimilée."
                  description="Les technos apparaissent ici dès qu’un membre en marque une « comprise » sur une analyse de fiche de poste."
                  action={{ label: 'Voir les missions', href: '/positions' }}
                />
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="h-9 pl-4 text-xs text-muted-foreground">Technologie</TableHead>
                      <TableHead className="h-9 pr-4 text-right text-xs text-muted-foreground">Membres</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {bySkill.map((row) => (
                      <TableRow key={row.skill_key}>
                        <TableCell className="py-2.5 pl-4">
                          <Badge variant="secondary" className="font-normal">
                            {formatSkillKeyLabel(row.skill_key)}
                          </Badge>
                        </TableCell>
                        <TableCell className="py-2.5 pr-4 text-right font-mono text-sm tabular-nums">{row.member_count}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
            </PanelBody>
          </Panel>

          <Panel aria-labelledby="team-skills-by-member" className="lg:col-span-5">
            <PanelHeader id="team-skills-by-member" icon={Users} title="Par membre" count={byUserWithNames.length || undefined} />
            <PanelBody padded={false}>
              {byUserWithNames.length === 0 ? (
                <p className="px-4 py-6 text-sm text-muted-foreground">Aucun membre n’a encore marqué de techno.</p>
              ) : (
                <ul className="divide-y divide-(--glass-line)">
                  {byUserWithNames.map((row) => (
                    <li key={row.user_id} className="flex items-center gap-3 px-4 py-2.5">
                      <InitialsAvatar name={row.name} size="sm" />
                      <span className="min-w-0 flex-1 truncate text-sm text-foreground">{row.name}</span>
                      <span className="font-mono text-sm tabular-nums text-foreground">{row.skill_count}</span>
                    </li>
                  ))}
                </ul>
              )}
            </PanelBody>
          </Panel>
        </div>
      )}
    </div>
  );
}
