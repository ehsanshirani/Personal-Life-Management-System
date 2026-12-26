const button =
  "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50";

export const primaryButton = `${button} bg-primary text-on-primary hover:bg-primary-hover`;
export const secondaryButton = `${button} border border-border bg-surface hover:bg-muted`;
export const quietButton = `${button} px-3 text-subtle hover:bg-muted hover:text-foreground`;
export const dangerButton = `${button} bg-danger text-on-danger hover:opacity-90`;

export const control =
  "min-h-11 w-full rounded-lg border border-border bg-surface px-3 text-base aria-invalid:border-danger";

export const card = "rounded-xl border border-border bg-surface";
