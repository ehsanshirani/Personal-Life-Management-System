/** The web preview has no native alert. */
export function confirmDelete(
  title: string,
  body: string,
  onConfirm: () => void,
): void {
  if (window.confirm(`${title}\n\n${body}`)) onConfirm();
}
