import type { Component } from "solid-js";

export const App: Component = () => {
  return (
    <main class="flex min-h-screen items-center justify-center bg-[#F4F1EB] px-6 text-[#242424]">
      <div class="max-w-md border border-[#242424]/15 bg-white p-8">
        <p class="text-xs font-semibold tracking-[0.2em] text-[#B8A17E] uppercase">
          Private Equity Intelligence
        </p>
        <h1 class="mt-2 text-2xl font-semibold tracking-tight">DEALFLOW</h1>
        <p class="mt-2 text-sm text-[#77736D]">
          Investment Screening &amp; Opportunity Intelligence Platform.
        </p>
      </div>
    </main>
  );
};

export default App;
