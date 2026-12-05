/**
 * Tema claro/oscuro. La preferencia se guarda en localStorage solo como comodidad:
 * si el navegador lo bloquea, la web sigue funcionando con el tema del sistema.
 * El script inicial (sin parpadeo) vive en public/tema-inicial.js de cada cliente.
 */
export type Tema = 'light' | 'dark';
export const CLAVE_TEMA = 'tema';

export function temaActual(): Tema {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

export function aplicarTema(tema: Tema): void {
  document.documentElement.dataset.theme = tema;
  try {
    localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    /* almacenamiento bloqueado: no pasa nada */
  }
}
