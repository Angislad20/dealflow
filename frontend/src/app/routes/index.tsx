import { Navigate, type RouteDefinition } from "@solidjs/router";

import { CompaniesPage } from "../../features/companies/CompaniesPage";
import { CompanyDetailPage } from "../../features/companies/CompanyDetailPage";
import { DashboardPage } from "../../features/dashboard/DashboardPage";
import { IntelligencePage } from "../../features/intelligence/IntelligencePage";
import { PipelinePage } from "../../features/pipeline/PipelinePage";
import { RankingsComparePage } from "../../features/rankings/RankingsComparePage";
import { RankingsPage } from "../../features/rankings/RankingsPage";
import { ScreeningDetailPage } from "../../features/screening/ScreeningDetailPage";
import { ScreeningHistoryPage } from "../../features/screening/ScreeningHistoryPage";
import { ScreeningPage } from "../../features/screening/ScreeningPage";
import { DataSourcesPage } from "../../features/settings/DataSourcesPage";
import { PreferencesPage } from "../../features/settings/SettingsPages";
import { ThesesPage } from "../../features/settings/ThesesPage";

export const appRoutes: RouteDefinition[] = [
  {
    path: "/",
    component: () => <Navigate href="/dashboard" />,
  },
  {
    path: "/dashboard",
    component: DashboardPage,
  },
  {
    path: "/companies",
    component: CompaniesPage,
  },
  {
    path: "/companies/:id",
    component: CompanyDetailPage,
  },
  {
    path: "/screening",
    component: ScreeningPage,
  },
  {
    path: "/screening/history",
    component: ScreeningHistoryPage,
  },
  {
    path: "/screening/:id",
    component: ScreeningDetailPage,
  },
  {
    path: "/rankings",
    component: RankingsPage,
  },
  {
    path: "/rankings/compare",
    component: RankingsComparePage,
  },
  {
    path: "/intelligence",
    component: IntelligencePage,
  },
  {
    path: "/pipeline",
    component: PipelinePage,
  },
  {
    path: "/settings/theses",
    component: ThesesPage,
  },
  {
    path: "/settings/data-sources",
    component: DataSourcesPage,
  },
  {
    path: "/settings/preferences",
    component: PreferencesPage,
  },
  {
    path: "*404",
    component: () => <Navigate href="/dashboard" />,
  },
];
