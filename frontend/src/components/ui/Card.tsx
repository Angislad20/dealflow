import { Show, splitProps, type JSX } from "solid-js";

export interface CardProps extends JSX.HTMLAttributes<HTMLElement> {
  title?: string;
  subtitle?: string;
  actions?: JSX.Element;
  padded?: boolean;
}

export function Card(props: CardProps) {
  const [local, rest] = splitProps(props, [
    "title",
    "subtitle",
    "actions",
    "padded",
    "class",
    "children",
  ]);

  const hasHeader = () => Boolean(local.title || local.subtitle || local.actions);
  const isPadded = () => local.padded ?? true;

  return (
    <section class={`rounded-sm border border-border bg-surface ${local.class ?? ""}`} {...rest}>
      <Show when={hasHeader()}>
        <header class="flex items-start justify-between gap-4 border-b border-border px-5 py-3.5">
          <div>
            <Show when={local.title}>
              <h2 class="text-sm font-semibold tracking-tight text-text">{local.title}</h2>
            </Show>
            <Show when={local.subtitle}>
              <p class="mt-0.5 text-xs text-text-muted">{local.subtitle}</p>
            </Show>
          </div>
          <Show when={local.actions}>
            <div class="flex shrink-0 items-center gap-2">{local.actions}</div>
          </Show>
        </header>
      </Show>
      <div class={isPadded() ? "p-5" : ""}>{local.children}</div>
    </section>
  );
}
