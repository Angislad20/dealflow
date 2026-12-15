import { splitProps, type JSX } from "solid-js";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

export interface ButtonProps extends JSX.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "bg-[#242424] text-[#F4F1EB] hover:bg-[#383633] dark:bg-accent dark:text-[#242424] dark:hover:bg-accent-hover border border-transparent",
  secondary: "bg-surface text-text border border-border-strong hover:bg-surface-subtle",
  ghost:
    "bg-transparent text-text-muted hover:text-text hover:bg-surface-subtle border border-transparent",
  danger: "bg-danger text-white hover:opacity-90 border border-transparent",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "h-8 px-3 text-xs gap-1.5",
  md: "h-9 px-4 text-sm gap-2",
  lg: "h-10 px-5 text-sm gap-2",
};

export function Button(props: ButtonProps) {
  const [local, rest] = splitProps(props, ["variant", "size", "class", "type"]);

  const variant = () => local.variant ?? "primary";
  const size = () => local.size ?? "md";

  return (
    <button
      type={local.type ?? "button"}
      class={`inline-flex cursor-pointer items-center justify-center rounded-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant()]} ${SIZE_CLASSES[size()]} ${local.class ?? ""}`}
      {...rest}
    />
  );
}
