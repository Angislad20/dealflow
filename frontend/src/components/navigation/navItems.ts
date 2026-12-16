import {
  Building2,
  Database,
  Filter,
  Kanban,
  LayoutDashboard,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from "lucide-solid";
import type { Component } from "solid-js";

import { t, type TranslationKey } from "../../i18n/translations";

export interface NavItem {
  labelKey: TranslationKey;
  href: string;
  icon: Component<{ size?: number; class?: string }>;
  section: "workspace" | "settings";
}

export const NAV_ITEMS: NavItem[] = [
  { labelKey: "nav.dashboard", href: "/dashboard", icon: LayoutDashboard, section: "workspace" },
  { labelKey: "nav.companies", href: "/companies", icon: Building2, section: "workspace" },
  { labelKey: "nav.screening", href: "/screening", icon: Filter, section: "workspace" },
  { labelKey: "nav.rankings", href: "/rankings", icon: Trophy, section: "workspace" },
  { labelKey: "nav.intelligence", href: "/intelligence", icon: Sparkles, section: "workspace" },
  { labelKey: "nav.pipeline", href: "/pipeline", icon: Kanban, section: "workspace" },
  { labelKey: "nav.theses", href: "/settings/theses", icon: Scale, section: "settings" },
  {
    labelKey: "nav.dataSources",
    href: "/settings/data-sources",
    icon: Database,
    section: "settings",
  },
  {
    labelKey: "nav.preferences",
    href: "/settings/preferences",
    icon: SlidersHorizontal,
    section: "settings",
  },
];

export function getRouteTitle(pathname: string): string {
  const match = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return match ? t(match.labelKey) : "DEALFLOW";
}
