import { Show, createUniqueId, splitProps, type JSX } from "solid-js";

export interface InputProps extends JSX.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function Input(props: InputProps) {
  const [local, rest] = splitProps(props, ["label", "error", "id", "class"]);
  const generatedId = createUniqueId();
  const inputId = () => local.id ?? generatedId;

  return (
    <div class="flex flex-col gap-1.5">
      <Show when={local.label}>
        <label for={inputId()} class="text-xs font-medium text-text">
          {local.label}
        </label>
      </Show>
      <input
        id={inputId()}
        class={`h-9 w-full rounded-sm border bg-surface px-3 text-sm text-text placeholder:text-text-muted/70 transition-colors focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-50 ${local.error ? "border-danger" : "border-border-strong"} ${local.class ?? ""}`}
        aria-invalid={local.error ? "true" : undefined}
        {...rest}
      />
      <Show when={local.error}>
        <p class="text-xs text-danger">{local.error}</p>
      </Show>
    </div>
  );
}
