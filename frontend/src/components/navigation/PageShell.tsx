import { Show, type JSX } from "solid-js";

export interface PageShellProps {
  title: string;
  description: string;
  actions?: JSX.Element;
  children?: JSX.Element;
}

export function PageShell(props: PageShellProps) {
  return (
    <div class="mx-auto max-w-7xl space-y-6">
      <div class="flex flex-col justify-between gap-4 border-b border-border pb-4 sm:flex-row sm:items-end">
        <div>
          <h2 class="text-xl font-semibold tracking-tight text-text">{props.title}</h2>
          <p class="mt-1 text-sm text-text-muted">{props.description}</p>
        </div>
        <Show when={props.actions}>
          <div class="flex shrink-0 items-center gap-2">{props.actions}</div>
        </Show>
      </div>
      {props.children}
    </div>
  );
}
