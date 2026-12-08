import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@clerk/nextjs';
import type { WorkflowLastError } from '@/lib/types/workflow-last-error';
import type { CvTextRewriteRequest } from '@/lib/services/cv-text-rewrite.service';
import { queryKeys } from './keys';

/** Champs diagnostic workflow renvoyés par l'API candidat (phase 2 / ERR-03). */
export type CandidateWorkflowDiagnostics = {
  workflow_last_error: WorkflowLastError | null;
};

const ACTIVE_CV_STATUSES = ['extracting'];

export function useCandidates() {
  const { orgId } = useAuth();

  return useQuery({
    queryKey: queryKeys.candidates.list(orgId ?? ''),
    queryFn: async () => {
      const res = await fetch('/api/candidates');
      if (!res.ok) throw new Error('Failed to fetch candidates');
      return res.json();
    },
    enabled: !!orgId,
    refetchInterval: (query) => {
      const data = query.state.data as { status: string }[] | undefined;
      if (data?.some((c) => ACTIVE_CV_STATUSES.includes(c.status))) return 3000;
      return 60_000;
    },
  });
}

export function useCandidate(id: string) {
  const { orgId } = useAuth();

  return useQuery({
    queryKey: queryKeys.candidates.detail(orgId ?? '', id),
    queryFn: async () => {
      const res = await fetch(`/api/candidates/${id}`);
      if (!res.ok) throw new Error('Failed to fetch candidate');
      return res.json();
    },
    enabled: !!id && !!orgId,
    refetchInterval: (query) => {
      const data = query.state.data as { status: string } | undefined;
      if (data?.status && ACTIVE_CV_STATUSES.includes(data.status)) return 3000;
      return false;
    },
  });
}

/** Bouton spark de la relecture : corrige ou reformule un texte, sans rien écrire sur le candidat. */
export function useRewriteCvText(candidateId: string) {
  return useMutation({
    mutationFn: async (request: CvTextRewriteRequest): Promise<string> => {
      const res = await fetch(`/api/candidates/${candidateId}/rewrite-text`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });
      const body = (await res.json().catch(() => null)) as { text?: string; error?: string } | null;
      if (res.ok && typeof body?.text === 'string') return body.text;
      // Message lu dans la bande sous le champ : « Correction impossible : <cause> ».
      if (body?.error) throw new Error(body.error);
      if (res.status === 401 || res.status === 403 || res.redirected) {
        throw new Error('session expirée, rechargez la page');
      }
      throw new Error(res.ok ? 'réponse illisible du serveur' : `erreur ${res.status} du serveur`);
    },
  });
}

export function useUpdateCandidate() {
  const queryClient = useQueryClient();
  const { orgId } = useAuth();

  return useMutation({
    mutationFn: async ({ id, ...data }: { id: string; [key: string]: unknown }) => {
      const res = await fetch(`/api/candidates/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error('Failed to update candidate');
      return res.json();
    },
    onSuccess: (_data, variables) => {
      const oid = orgId ?? '';
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.detail(oid, variables.id) });
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.list(oid) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all(oid) });
    },
  });
}

export function useDeleteCandidate() {
  const queryClient = useQueryClient();
  const { orgId } = useAuth();

  return useMutation({
    mutationFn: async (id: string) => {
      const res = await fetch(`/api/candidates/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        // La route explique l'échec (fichiers non effacés, fiche introuvable) : on le remonte tel quel.
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        throw new Error(body?.error ?? 'La suppression du candidat a échoué.');
      }
      return res.json();
    },
    onSuccess: () => {
      const oid = orgId ?? '';
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.list(oid) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all(oid) });
    },
  });
}

/**
 * Envoi d'un fichier avec sa progression (r34, la jauge de la zone de dépôt) :
 * `XMLHttpRequest`, le seul à exposer `upload.onprogress` ; `fetch` ne le fait
 * pas. Le rapport va de 0 à 1 ; à 1 le corps est parti et le serveur crée la
 * fiche (stockage, insertion, démarrage du workflow).
 */
/** Réponse de `/api/upload` : la fiche créée. */
type UploadCvResponse = { id: string; [key: string]: unknown };

function uploadWithProgress(url: string, file: File, onProgress: (ratio: number) => void): Promise<UploadCvResponse> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', url);
    xhr.responseType = 'json';
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable && e.total > 0) onProgress(Math.min(1, e.loaded / e.total));
    };
    xhr.upload.onload = () => onProgress(1);
    xhr.onload = () => {
      if (xhr.status >= 200 && xhr.status < 300) resolve(xhr.response as UploadCvResponse);
      else reject(new Error('Upload failed'));
    };
    xhr.onerror = () => reject(new Error('Upload failed'));
    xhr.onabort = () => reject(new Error('Upload aborted'));
    const formData = new FormData();
    formData.append('file', file);
    xhr.send(formData);
  });
}

/**
 * Import d'un CV. En plus de la mutation, `progress` : la progression réelle
 * de l'envoi (0–1), `null` au repos ou après un échec ; elle reste à 1 après
 * le succès, le temps que la page de la fiche s'ouvre.
 */
export function useUploadCv() {
  const queryClient = useQueryClient();
  const { orgId } = useAuth();
  const [progress, setProgress] = useState<number | null>(null);

  const mutation = useMutation({
    mutationFn: (file: File) => uploadWithProgress('/api/upload', file, setProgress),
    onMutate: () => setProgress(0),
    onError: () => setProgress(null),
    onSuccess: () => {
      const oid = orgId ?? '';
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.list(oid) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all(oid) });
    },
  });

  return { ...mutation, progress };
}

/**
 * Relance l'extraction d'un CV depuis une liste (r31, colonne d'état) : le
 * même `/api/extract` que la fiche, sans lire le flux (la liste se rafraîchit
 * tant qu'un CV est en extraction) ; le corps de la réponse est vidé en arrière-plan
 * pour ne pas couper le flux côté serveur.
 */
export function useRetryExtraction() {
  const queryClient = useQueryClient();
  const { orgId } = useAuth();

  return useMutation({
    mutationFn: async (candidateId: string) => {
      const res = await fetch('/api/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ candidateId }),
      });
      if (!res.ok) throw new Error('Impossible de relancer l’extraction');
      void res.text().catch(() => undefined);
      return res.headers.get('x-workflow-run-id');
    },
    onSettled: (_data, _error, candidateId) => {
      const oid = orgId ?? '';
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.detail(oid, candidateId) });
      queryClient.invalidateQueries({ queryKey: queryKeys.candidates.list(oid) });
      queryClient.invalidateQueries({ queryKey: queryKeys.dashboard.all(oid) });
    },
  });
}
