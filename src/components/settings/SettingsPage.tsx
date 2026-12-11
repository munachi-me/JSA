"use client";

import Link from "next/link";
import { ArrowRight, BarChart3, Database, LayoutDashboard, Monitor, Moon, Rows3, ShieldCheck, Sun } from "lucide-react";
import { Card, PageHeader, SectionHeader, StatCard } from "@/components/ui/primitives";
import { useTheme, type ThemeMode } from "@/lib/providers/ThemeProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { cn } from "@/lib/utils";

const THEME_OPTIONS: readonly { readonly mode: ThemeMode; readonly label: string; readonly icon: typeof Sun }[] = [
  { mode: "light", label: "Light", icon: Sun },
  { mode: "dark", label: "Dark", icon: Moon },
  { mode: "system", label: "System", icon: Monitor },
];

export function SettingsPage() {
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { datasets, ready, persistent, storageError, error } = useWorkspace();
  const totals = datasets.reduce(
    (sum, dataset) => ({
      rows: sum.rows + dataset.rowCount,
      columns: sum.columns + dataset.columns.length,
      analyses: sum.analyses + dataset.analyses.length,
      charts: sum.charts + dataset.visualizations.length,
      reports: sum.reports + dataset.dashboards.length,
      insights: sum.insights + dataset.insights.length,
    }),
    { rows: 0, columns: 0, analyses: 0, charts: 0, reports: 0, insights: 0 },
  );

  return (
    <div className="page">
      <PageHeader
        breadcrumb={["Workspace", "Settings"]}
        eyebrow="Workspace"
        title="Settings"
        description="Appearance and local workspace information. JSA has no account, cloud sync or server-side profile to configure."
      />

      <Card>
        <SectionHeader eyebrow="Appearance" title="Theme" description={`Currently showing the ${resolvedTheme} theme. The preference is saved in this browser.`} />
        <div className="settings-theme-options" role="group" aria-label="Theme preference">
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon;
            const active = theme === option.mode;
            return (
              <button key={option.mode} type="button" className={cn("settings-theme-option", active && "is-active")} aria-pressed={active} onClick={() => setTheme(option.mode)}>
                <Icon size={18} aria-hidden />
                <span>{option.label}</span>
                {active ? <small>Active</small> : null}
              </button>
            );
          })}
        </div>
      </Card>

      <div className="stat-grid">
        <StatCard label="Datasets" value={ready ? datasets.length.toLocaleString() : "…"} hint={persistent ? "Persisted in this browser" : "In this session"} icon={<Database size={17} aria-hidden />} />
        <StatCard label="Rows" value={ready ? totals.rows.toLocaleString() : "…"} hint="Across all datasets" icon={<Rows3 size={17} aria-hidden />} tone="success" />
        <StatCard label="Saved charts" value={ready ? totals.charts.toLocaleString() : "…"} hint="Numviz specifications" icon={<BarChart3 size={17} aria-hidden />} tone="warning" />
        <StatCard label="Reports" value={ready ? totals.reports.toLocaleString() : "…"} hint="Report documents" icon={<LayoutDashboard size={17} aria-hidden />} tone="neutral" />
      </div>

      <Card>
        <SectionHeader eyebrow="Local workspace" title="Storage and privacy" description="JSA stores workspace data in IndexedDB in this browser profile. Nothing is uploaded to a JSA server." />
        <div className="settings-storage-grid">
          <div><span>Persistence</span><strong>{persistent ? "IndexedDB available" : "Session only"}</strong></div>
          <div><span>Datasets</span><strong>{ready ? datasets.length.toLocaleString() : "Loading"}</strong></div>
          <div><span>Analyses</span><strong>{ready ? totals.analyses.toLocaleString() : "Loading"}</strong></div>
          <div><span>Saved insights</span><strong>{ready ? totals.insights.toLocaleString() : "Loading"}</strong></div>
        </div>
        {storageError ? <p className="settings-error" role="alert">{storageError}</p> : null}
        {error ? <p className="settings-error" role="alert">{error}</p> : null}
        <div className="settings-actions">
          <Link href="/app/datasets" className="btn btn-secondary btn-md">Open datasets <ArrowRight size={14} aria-hidden /></Link>
          <span className="settings-privacy"><ShieldCheck size={14} aria-hidden /> Data stays in this browser.</span>
        </div>
      </Card>
    </div>
  );
}
