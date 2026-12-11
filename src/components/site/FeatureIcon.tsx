import {
  BarChart3,
  Calculator,
  Database,
  Download,
  Gauge,
  LayoutDashboard,
  Lightbulb,
  ShieldCheck,
  SlidersHorizontal,
  Table2,
  type LucideIcon,
} from "lucide-react";
import type { FeatureIcon as FeatureIconName } from "@/lib/site/content";

const ICONS: Record<FeatureIconName, LucideIcon> = {
  database: Database,
  sliders: SlidersHorizontal,
  calculator: Calculator,
  chart: BarChart3,
  lightbulb: Lightbulb,
  layout: LayoutDashboard,
  download: Download,
  shield: ShieldCheck,
  table: Table2,
  gauge: Gauge,
};

export function FeatureIcon({ name, size = 20 }: { readonly name: FeatureIconName; readonly size?: number }) {
  const Icon = ICONS[name];
  return <Icon size={size} aria-hidden />;
}
