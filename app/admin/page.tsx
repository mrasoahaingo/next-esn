'use client'

/* Hallmark · genre: modern-minimal · macrostructure: Workbench · design-system: DESIGN.md · designed-as-app · r39 */

import { useState } from 'react'
import { useAdminStats, useSetOrgDefaultTemplate } from '@/lib/queries'
import { useSuperAdmin } from '@/lib/hooks/useSuperAdmin'
import { redirect } from 'next/navigation'
import {
  Building2,
  FileText,
  Target,
  Cpu,
  DollarSign,
  Loader2,
  TrendingUp,
  History,
  LayoutTemplate,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app/page-header'
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel'
import { KpiCard } from '@/components/app/kpi-card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { LlmSettingsTabs } from '@/components/admin/llm-settings-tabs'
import { LlmUsageHistoryTab } from '@/components/admin/llm-usage-history'

function formatTokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}k`
  return String(n)
}

function formatUsd(n: number): string {
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n)
}

export default function AdminPage() {
  const [adminTab, setAdminTab] = useState('overview')
  const { isSuperAdmin, isLoaded } = useSuperAdmin()
  const { data, isLoading } = useAdminStats()
  const setOrgDefaultTemplate = useSetOrgDefaultTemplate()

  if (isLoaded && !isSuperAdmin) {
    redirect('/dashboard')
  }

  if (!isLoaded || isLoading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Chargement" />
      </div>
    )
  }

  if (!data) return null

  const { totals, organizations, globalTemplates = [] } = data
  const sortedOrgs = [...organizations].sort(
    (a, b) => b.candidates + b.positionings - (a.candidates + a.positionings)
  )

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-6 py-6">
        <PageHeader title="Administration" description="Vue de la plateforme : toutes les organisations." />

        <Tabs value={adminTab} onValueChange={setAdminTab} className="w-full gap-6">
          <TabsList variant="segmented" className="grid w-full max-w-2xl grid-cols-3">
            <TabsTrigger value="overview">Vue d&apos;ensemble</TabsTrigger>
            <TabsTrigger value="llm">Modèles &amp; tâches LLM</TabsTrigger>
            <TabsTrigger value="llm-history" className="gap-1.5">
              <History className="size-3.5" aria-hidden />
              Historique LLM
            </TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <KpiCard icon={Building2} label="Organisations" value={totals.organizations} />
          <KpiCard icon={FileText} label="CV" value={totals.candidates} />
          <KpiCard icon={Target} label="Positionnements" value={totals.positionings} />
          <KpiCard icon={TrendingUp} label="Tokens en entrée" value={formatTokens(totals.inputTokens)} />
          <KpiCard icon={Cpu} label="Tokens en sortie" value={formatTokens(totals.outputTokens)} />
          <KpiCard icon={DollarSign} label="Coût estimé" value={formatUsd(totals.estimatedCostUsd)} />
        </div>
        {totals.pricingUnknownModels.length > 0 ? (
          <p className="text-xs text-warning">
            Modèles sans tarif dans <span className="font-mono">llm_models</span> ni dans{' '}
            <span className="font-mono">lib/pricing.ts</span>, leur coût n&apos;est pas compté :{' '}
            <span className="font-mono">{totals.pricingUnknownModels.join(', ')}</span>
          </p>
        ) : (
          <p className="text-xs text-muted-foreground">
            Coût estimé à partir de <span className="font-mono">llm_models</span>, puis de{' '}
            <span className="font-mono">lib/pricing.ts</span> en repli.
          </p>
        )}

        <Panel aria-labelledby="admin-orgs">
          <PanelHeader id="admin-orgs" icon={Building2} title="Organisations" count={sortedOrgs.length || undefined} />
          <PanelBody padded={false}>
            {sortedOrgs.length > 0 ? (
              <Table>
                <TableHeader>
                  <TableRow className="hover:bg-transparent">
                    <TableHead className="pl-4">Organisation</TableHead>
                    <TableHead className="text-right">CVs</TableHead>
                    <TableHead className="text-right">
                      Positionnements
                    </TableHead>
                    <TableHead className="text-right">
                      Tokens entrée
                    </TableHead>
                    <TableHead className="text-right">
                      Tokens sortie
                    </TableHead>
                    <TableHead className="text-right">Coût estimé</TableHead>
                    <TableHead className="min-w-[220px]">Gabarit PDF par défaut</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sortedOrgs.map((org) => (
                    <TableRow key={org.orgId}>
                      <TableCell className="pl-4">
                        <div>
                          <p className="text-sm font-medium text-foreground">
                            {org.name ?? '—'}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {org.orgId?.slice(0, 20) ?? '—'}…
                          </p>
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {org.candidates}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums">
                        {org.positionings}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                        {formatTokens(org.inputTokens)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                        {formatTokens(org.outputTokens)}
                      </TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-foreground">
                        {formatUsd(org.estimatedCostUsd)}
                      </TableCell>
                      <TableCell>
                        {globalTemplates.length === 0 ? (
                          <span className="text-xs text-muted-foreground">Aucun gabarit</span>
                        ) : (
                          <Select
                            value={
                              org.defaultTemplateId ??
                              (globalTemplates.length === 1 ? globalTemplates[0].id : null) ??
                              '__choose__'
                            }
                            onValueChange={(templateId) => {
                              if (!templateId || templateId === '__choose__') return
                              setOrgDefaultTemplate.mutate(
                                { orgId: org.orgId, templateId },
                                {
                                  onSuccess: () =>
                                    toast.success('Gabarit par défaut mis à jour'),
                                  onError: (e) =>
                                    toast.error(
                                      e instanceof Error ? e.message : 'Erreur',
                                    ),
                                },
                              )
                            }}
                            disabled={setOrgDefaultTemplate.isPending}
                          >
                            <SelectTrigger className="h-8 max-w-[260px] text-xs">
                              <LayoutTemplate className="mr-1.5 h-3.5 w-3.5 shrink-0 opacity-70" />
                              <SelectValue placeholder="Choisir" />
                            </SelectTrigger>
                            <SelectContent>
                              {globalTemplates.length > 1 && !org.defaultTemplateId ? (
                                <SelectItem value="__choose__" disabled>
                                  Choisir le gabarit par défaut
                                </SelectItem>
                              ) : null}
                              {globalTemplates.map((t) => (
                                <SelectItem key={t.id} value={t.id}>
                                  {t.name}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            ) : (
              <p className="px-4 py-6 text-sm text-muted-foreground">Aucune organisation pour l&apos;instant.</p>
            )}
          </PanelBody>
        </Panel>
          </TabsContent>

          <TabsContent value="llm">
            <LlmSettingsTabs />
          </TabsContent>

          <TabsContent value="llm-history">
            <LlmUsageHistoryTab
              enabled={adminTab === 'llm-history'}
              orgs={sortedOrgs.map((o) => ({ orgId: o.orgId, name: o.name ?? '' }))}
            />
          </TabsContent>
        </Tabs>
    </div>
  )
}
