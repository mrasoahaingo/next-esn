export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
}

export function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return remainingSeconds > 0 ? `${minutes}m ${remainingSeconds}s` : `${minutes}m`;
}

/**
 * Taille d'un fichier en français (r34, la ligne du fichier de la zone de
 * dépôt) : en Ko jusqu'à 1 Mo, puis en Mo avec une décimale et la virgule.
 */
export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) return '—';
  const MO = 1024 * 1024;
  if (bytes < MO) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  return `${(bytes / MO).toFixed(1).replace('.', ',')} Mo`;
}
