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

export interface NavItem {
  label: string;
  href: string;
  icon: Component<{ size?: number; class?: string }>;
  section: "workspace" | "settings";
}

export const NAV_ITEMS: NavItem[] = [
  { label: "Tableau de bord", href: "/dashboard", icon: LayoutDashboard, section: "workspace" },
  { label: "Entreprises", href: "/companies", icon: Building2, section: "workspace" },
  { label: "Screening", href: "/screening", icon: Filter, section: "workspace" },
  { label: "Classements", href: "/rankings", icon: Trophy, section: "workspace" },
  { label: "Intelligence IA", href: "/intelligence", icon: Sparkles, section: "workspace" },
  { label: "Deal Pipeline", href: "/pipeline", icon: Kanban, section: "workspace" },
  {
    label: "Thèses d'investissement",
    href: "/settings/theses",
    icon: Scale,
    section: "settings",
  },
  {
    label: "Sources de données",
    href: "/settings/data-sources",
    icon: Database,
    section: "settings",
  },
  {
    label: "Préférences",
    href: "/settings/preferences",
    icon: SlidersHorizontal,
    section: "settings",
  },
];

export function getRouteTitle(pathname: string): string {
  const match = NAV_ITEMS.find(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );
  return match ? match.label : "DEALFLOW";
}
