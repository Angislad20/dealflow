import { splitProps, type JSX } from "solid-js";

export type BadgeVariant = "neutral" | "accent" | "success" | "warning" | "danger";

export interface BadgeProps extends JSX.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-surface-subtle text-text-muted border-border",
  accent: "bg-accent/15 text-text border-accent/40",
  success: "bg-success-soft text-success border-success/25",
  warning: "bg-warning-soft text-warning border-warning/25",
  danger: "bg-danger-soft text-danger border-danger/25",
};

export function Badge(props: BadgeProps) {
  const [local, rest] = splitProps(props, ["variant", "class"]);
  const variant = () => local.variant ?? "neutral";

  return (
    <span
      class={`inline-flex items-center rounded-sm border px-2 py-0.5 text-xs font-medium ${VARIANT_CLASSES[variant()]} ${local.class ?? ""}`}
      {...rest}
    />
  );
}
