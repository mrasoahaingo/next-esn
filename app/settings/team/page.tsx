'use client'

/* Hallmark · genre: modern-minimal · macrostructure: Workbench · design-system: DESIGN.md · designed-as-app · r39 */

import { useState } from 'react'
import { useAuth } from '@clerk/nextjs'
import { useOrgRole } from '@/lib/hooks/useOrgRole'
import { useSuperAdmin } from '@/lib/hooks/useSuperAdmin'
import {
  useMembers,
  useInvitations,
  useInviteMember,
  useRevokeInvitation,
  useUpdateMemberRole,
  useRemoveMember,
} from '@/lib/queries'
import type { OrgMember, OrgInvitation } from '@/lib/queries'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Field, FieldLabel } from '@/components/ui/field'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import {
  Users,
  UserPlus,
  Mail,
  Loader2,
  Trash2,
  Clock,
  ShieldCheck,
  User,
  Crown,
  Link2,
  Check,
} from 'lucide-react'
import { toast } from 'sonner'
import { PageHeader } from '@/components/app/page-header'
import { Panel, PanelBody, PanelHeader } from '@/components/app/panel'
import { InitialsAvatar } from '@/components/app/initials-avatar'
import { redirect } from 'next/navigation'

function RoleBadge({
  role,
  isSuperAdmin = false,
}: {
  role: string
  isSuperAdmin?: boolean
}) {
  if (isSuperAdmin) {
    return (
      <Badge variant="outline" className="gap-1 border-primary/30 bg-primary/10 text-primary">
        <ShieldCheck aria-hidden />
        Support
      </Badge>
    )
  }
  if (role === 'org:admin') {
    return (
      <Badge variant="outline" className="gap-1 border-border bg-panel-soft text-foreground">
        <Crown aria-hidden />
        Admin
      </Badge>
    )
  }
  return (
    <Badge variant="outline" className="gap-1 text-muted-foreground">
      <User aria-hidden />
      Membre
    </Badge>
  )
}

function MemberAvatar({
  member,
}: {
  member: Pick<OrgMember, 'firstName' | 'lastName' | 'imageUrl' | 'identifier'>
}) {
  const initials =
    [member.firstName?.[0], member.lastName?.[0]].filter(Boolean).join('') ||
    member.identifier[0].toUpperCase()

  if (member.imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- External Clerk avatar URL, not optimizable via next/image
      <img
        src={member.imageUrl}
        alt={initials}
        className="h-8 w-8 rounded-full object-cover"
      />
    )
  }
  const name = [member.firstName, member.lastName].filter(Boolean).join(' ') || member.identifier
  return <InitialsAvatar name={name} />
}

export default function TeamSettingsPage() {
  const { userId } = useAuth()
  const { isOrgAdmin, isLoaded: roleLoaded } = useOrgRole()
  const { isSuperAdmin } = useSuperAdmin()
  const canManage = isOrgAdmin || isSuperAdmin

  const { data: members = [], isLoading: membersLoading } = useMembers()
  const { data: invitations = [], isLoading: invitationsLoading } =
    useInvitations()

  const inviteMember = useInviteMember()
  const revokeInvitation = useRevokeInvitation()
  const updateRole = useUpdateMemberRole()
  const removeMember = useRemoveMember()

  const [email, setEmail] = useState('')
  const [role, setRole] = useState<'org:admin' | 'org:member'>('org:member')
  const [copiedId, setCopiedId] = useState<string | null>(null)
  const [lastInviteUrl, setLastInviteUrl] = useState<string | null>(null)
  const [lastInviteEmail, setLastInviteEmail] = useState<string | null>(null)

  function copyInviteLink(inv: OrgInvitation) {
    if (!inv.url) return
    navigator.clipboard.writeText(inv.url).then(() => {
      setCopiedId(inv.id)
      setTimeout(() => setCopiedId(null), 2000)
    })
  }

  function copyLastInviteUrl() {
    if (!lastInviteUrl) return
    navigator.clipboard.writeText(lastInviteUrl).then(() => {
      setCopiedId('last')
      setTimeout(() => setCopiedId(null), 2000)
    })
  }

  if (roleLoaded && !canManage) {
    redirect('/dashboard')
  }

  async function handleInvite(e: React.FormEvent) {
    e.preventDefault()
    if (!email.trim()) return

    try {
      const result = await inviteMember.mutateAsync({ emailAddress: email.trim(), role })
      toast.success(`Invitation envoyée à ${email.trim()}`)
      if (result?.url) {
        setLastInviteUrl(result.url)
        setLastInviteEmail(email.trim())
      }
      setEmail('')
      setRole('org:member')
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  async function handleRevoke(invitation: OrgInvitation) {
    try {
      await revokeInvitation.mutateAsync(invitation.id)
      toast.success(`Invitation révoquée pour ${invitation.emailAddress}`)
    } catch {
      toast.error("Impossible de révoquer l'invitation")
    }
  }

  async function handleRoleChange(
    member: OrgMember,
    newRole: 'org:admin' | 'org:member'
  ) {
    try {
      await updateRole.mutateAsync({ userId: member.userId, role: newRole })
      toast.success(`Rôle mis à jour pour ${member.identifier}`)
    } catch {
      toast.error('Impossible de changer le rôle')
    }
  }

  async function handleRemove(member: OrgMember) {
    try {
      await removeMember.mutateAsync(member.userId)
      toast.success(`${member.identifier} a été retiré de l'organisation`)
    } catch (err) {
      toast.error((err as Error).message)
    }
  }

  const isLoading = membersLoading || invitationsLoading

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-6 py-6">
        <PageHeader
          title="Équipe"
          description="Les membres de l’organisation, leurs rôles et les invitations en cours."
        />

        {/* Invite form */}
        <Panel aria-labelledby="team-invite">
          <PanelHeader id="team-invite" icon={UserPlus} title="Inviter un membre" />
          <PanelBody>
          {lastInviteUrl && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-primary/20 bg-primary/5 px-3 py-2.5">
              <Link2 className="size-3.5 shrink-0 text-primary" aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="text-xs text-muted-foreground">
                  Lien pour <span className="text-foreground font-medium">{lastInviteEmail}</span>
                </p>
                <p className="mt-0.5 truncate font-mono text-xs text-muted-foreground">
                  {lastInviteUrl}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-7 shrink-0 gap-1.5 text-xs"
                onClick={copyLastInviteUrl}
              >
                {copiedId === 'last' ? (
                  <>
                    <Check className="size-3 text-success" aria-hidden />
                    Copié
                  </>
                ) : (
                  <>
                    <Link2 className="h-3 w-3" />
                    Copier
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon-xs"
                className="ml-1 shrink-0 text-muted-foreground"
                onClick={() => { setLastInviteUrl(null); setLastInviteEmail(null) }}
                aria-label="Fermer"
              >
                ✕
              </Button>
            </div>
          )}
          <form onSubmit={handleInvite} className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <Field className="min-w-0 flex-1">
              <FieldLabel htmlFor="invite-email" className="text-xs text-muted-foreground">
                Adresse email
              </FieldLabel>
              <Input
                id="invite-email"
                type="email"
                placeholder="prenom.nom@esneo.fr"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="h-9 text-sm"
              />
            </Field>
            <Field className="w-full sm:w-36">
              <FieldLabel htmlFor="invite-role" className="text-xs text-muted-foreground">Rôle</FieldLabel>
              <Select
                value={role}
                onValueChange={(v: string | null) => {
                  if (v) setRole(v as 'org:admin' | 'org:member')
                }}
              >
                <SelectTrigger id="invite-role" className="h-9 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="org:member">Membre</SelectItem>
                  <SelectItem value="org:admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Button
              type="submit"
              size="lg"
              disabled={inviteMember.isPending || !email.trim()}
            >
              {inviteMember.isPending ? (
                <Loader2 className="animate-spin motion-reduce:animate-none" aria-hidden />
              ) : (
                <Mail aria-hidden />
              )}
              {inviteMember.isPending ? 'Envoi…' : 'Inviter'}
            </Button>
          </form>
          </PanelBody>
        </Panel>

        {isLoading ? (
          <div className="flex items-center justify-center py-16" aria-busy="true">
            <Loader2 className="size-5 animate-spin text-muted-foreground motion-reduce:animate-none" aria-label="Chargement" />
          </div>
        ) : (
          <>
            {/* Members list */}
            <Panel aria-labelledby="team-members">
              <PanelHeader id="team-members" icon={Users} title="Membres" count={members.length} />
              <PanelBody padded={false}>
              {members.length === 0 ? (
                <p className="px-4 py-6 text-sm text-muted-foreground">Aucun membre pour l’instant : invitez-en un ci-dessus.</p>
              ) : (
                <ul className="divide-y divide-(--glass-line)">
                  {members.map((member) => {
                    const isCurrentUser = member.userId === userId
                    return (
                      <li
                        key={member.id}
                        className="flex items-center gap-3 px-4 py-3"
                      >
                        <MemberAvatar member={member} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-foreground">
                            {member.firstName && member.lastName
                              ? `${member.firstName} ${member.lastName}`
                              : member.identifier}
                          </p>
                          {(member.firstName || member.lastName) && (
                            <p className="truncate text-xs text-muted-foreground">
                              {member.identifier}
                            </p>
                          )}
                        </div>
                        {isCurrentUser ? (
                          <div className="flex items-center gap-2">
                            <RoleBadge
                              role={member.role}
                              isSuperAdmin={member.isSuperAdmin}
                            />
                            <Badge variant="outline" className="text-muted-foreground">
                              Vous
                            </Badge>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {member.isSuperAdmin ? (
                              <RoleBadge
                                role={member.role}
                                isSuperAdmin
                              />
                            ) : (
              <Select
                value={member.role}
                onValueChange={(v: string | null) => {
                  if (v) handleRoleChange(member, v as 'org:admin' | 'org:member')
                }}
                disabled={updateRole.isPending}
              >
                              <SelectTrigger className="h-7 w-28 text-xs">
                                <SelectValue />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="org:member">Membre</SelectItem>
                                <SelectItem value="org:admin">Admin</SelectItem>
                              </SelectContent>
                            </Select>
                            )}

                            <AlertDialog>
                              <AlertDialogTrigger
                                render={
                                  <Button
                                    variant="ghost"
                                    size="icon"
                                    className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                    aria-label={`Retirer ${member.identifier}`}
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </Button>
                                }
                              />
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>
                                    Retirer ce membre ?
                                  </AlertDialogTitle>
                                  <AlertDialogDescription>
                                    <strong>{member.identifier}</strong> n&apos;aura
                                    plus accès à l&apos;organisation. Cette action
                                    est réversible via une nouvelle invitation.
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => handleRemove(member)}
                                    variant="danger"
                                  >
                                    Retirer
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
              </PanelBody>
            </Panel>

            {/* Pending invitations */}
            {invitations.length > 0 && (
              <Panel aria-labelledby="team-invitations">
                <PanelHeader id="team-invitations" icon={Clock} title="Invitations en attente" count={invitations.length} />
                <PanelBody padded={false}>
                <ul className="divide-y divide-(--glass-line)">
                  {invitations.map((inv) => (
                    <li
                      key={inv.id}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-warning/10" aria-hidden>
                        <Mail className="size-3.5 text-warning" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-foreground">
                          {inv.emailAddress}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Invité le{' '}
                          {new Date(inv.createdAt).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <RoleBadge role={inv.role} />
                        {inv.url && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-muted-foreground hover:text-foreground"
                            onClick={() => copyInviteLink(inv)}
                            title="Copier le lien d'invitation"
                            aria-label={`Copier le lien d'invitation de ${inv.emailAddress}`}
                          >
                            {copiedId === inv.id ? (
                              <Check className="h-3.5 w-3.5 text-success" />
                            ) : (
                              <Link2 className="h-3.5 w-3.5" />
                            )}
                          </Button>
                        )}
                        <AlertDialog>
                          <AlertDialogTrigger
                            render={
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-7 w-7 text-muted-foreground hover:text-destructive"
                                disabled={revokeInvitation.isPending}
                                aria-label={`Révoquer l'invitation de ${inv.emailAddress}`}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            }
                          />
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>
                                Révoquer cette invitation ?
                              </AlertDialogTitle>
                              <AlertDialogDescription>
                                L&apos;invitation envoyée à{' '}
                                <strong>{inv.emailAddress}</strong> sera
                                annulée. Le lien reçu par email ne fonctionnera
                                plus.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => handleRevoke(inv)}
                                variant="danger"
                              >
                                Révoquer
                              </AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </li>
                  ))}
                </ul>
                </PanelBody>
              </Panel>
            )}

            {/* Info banner */}
            <div className="flex items-start gap-3 rounded-xl bg-panel-soft px-4 py-3.5">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
              <p className="text-xs text-muted-foreground leading-relaxed">
                Les membres invités recevront un email avec un lien pour
                rejoindre l&apos;organisation. Ils devront créer un compte s&apos;ils
                n&apos;en ont pas encore. Seuls les <strong className="text-foreground">admins</strong> peuvent inviter, changer les rôles ou retirer des membres.
              </p>
            </div>
          </>
        )}
    </div>
  )
}
