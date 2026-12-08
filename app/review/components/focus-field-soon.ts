/**
 * Place le curseur dans un champ qui vient d'être ajouté (nouvelle expérience, mission,
 * formation) : le champ n'existe qu'après le rendu qui suit le `onChange`, on le cherche
 * sur quelques images au plus.
 */
export function focusFieldSoon(id: string, framesLeft = 3): void {
  if (typeof window === 'undefined') return;
  window.requestAnimationFrame(() => {
    const el = document.getElementById(id);
    if (el instanceof HTMLElement) {
      el.focus();
    } else if (framesLeft > 1) {
      focusFieldSoon(id, framesLeft - 1);
    }
  });
}
