import { Router } from "@solidjs/router";
import type { Component } from "solid-js";

import { AppLayout } from "./app/layouts/AppLayout";
import { appRoutes } from "./app/routes";

export const App: Component = () => {
  return <Router root={AppLayout}>{appRoutes}</Router>;
};

export default App;
