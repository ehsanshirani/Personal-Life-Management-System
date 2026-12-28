/**
 * Opens a page with a full load instead of a client navigation. That drops
 * the rendered pages and the state that belong to the previous session.
 */
export function reloadTo(path: string): void {
  window.location.assign(path);
}
