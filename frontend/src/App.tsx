import type { Component } from "solid-js";

export const App: Component = () => {
  return (
    <main class="flex min-h-screen items-center justify-center bg-bg px-6 text-text">
      <div class="max-w-md rounded-sm border border-border bg-surface p-8">
        <p class="text-xs font-semibold tracking-[0.2em] text-accent uppercase">
          Private Equity Intelligence
        </p>
        <h1 class="mt-2 text-2xl font-semibold tracking-tight">DEALFLOW</h1>
        <p class="mt-2 text-sm text-text-muted">
          Investment Screening &amp; Opportunity Intelligence Platform.
        </p>
      </div>
    </main>
  );
};

export default App;
