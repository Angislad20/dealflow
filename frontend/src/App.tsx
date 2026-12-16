import { Router } from "@solidjs/router";
import type { Component } from "solid-js";

import { AppLayout } from "./app/layouts/AppLayout";
import { QueryProvider } from "./app/providers/QueryProvider";
import { appRoutes } from "./app/routes";

export const App: Component = () => {
  return (
    <QueryProvider>
      <Router root={AppLayout}>{appRoutes}</Router>
    </QueryProvider>
  );
};

export default App;
