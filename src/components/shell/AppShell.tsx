"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Calculator,
  ChevronDown,
  Command,
  Database,
  Download,
  Eraser,
  FileJson,
  FileSpreadsheet,
  Home,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Moon,
  ShieldCheck,
  Sun,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { datasetToCsv, datasetToJson } from "@/lib/analytics/numiq";
import { useTheme } from "@/lib/providers/ThemeProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { cn, downloadText } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/dataset", label: "Datasets", icon: Database },
  { href: "/clean", label: "Clean data", icon: Eraser },
  { href: "/analysis", label: "Analysis", icon: Calculator },
  { href: "/charts", label: "Charts", icon: BarChart3 },
  { href: "/insights", label: "Insights", icon: Lightbulb },
  { href: "/dashboards", label: "Dashboards", icon: LayoutDashboard },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/charts") return pathname.startsWith("/charts") || pathname.startsWith("/chart-builder");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function sectionFor(pathname: string): string {
  if (pathname.startsWith("/chart-builder") || pathname.startsWith("/charts")) return "charts";
  const first = pathname.split("/").filter(Boolean)[0];
  return first ?? "dataset";
}

function ExportMenu({ datasetId }: { readonly datasetId: string | null }) {
  const { datasets } = useWorkspace();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const dataset = datasets.find((item) => item.id === datasetId) ?? datasets[0] ?? null;

  useEffect(() => {
    if (!open) return undefined;
    const onPointer = (event: PointerEvent): void => {
      if (root.current?.contains(event.target as Node)) return;
      setOpen(false);
    };
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const exportDataset = (kind: "cleaned" | "original", format: "csv" | "json"): void => {
    if (!dataset) return;
    const source = kind === "original" ? dataset.originalDataset : dataset;
    const name = `${dataset.name.replace(/[^\w.-]+/g, "-")}-${kind}`;
    if (format === "csv") downloadText(datasetToCsv(source), `${name}.csv`, "text/csv;charset=utf-8;");
    else downloadText(datasetToJson(source), `${name}.json`, "application/json;charset=utf-8;");
    setOpen(false);
    toast(`Exported ${dataset.name} (${kind}) as ${format.toUpperCase()}.`, "success");
  };

  return (
    <div className="export-menu" ref={root}>
      <Button
        variant="secondary"
        size="sm"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        disabled={!dataset}
      >
        <Download size={15} aria-hidden />
        <span className="export-label">Export</span>
        <ChevronDown size={13} aria-hidden />
      </Button>
      {open && dataset ? (
        <div className="export-dropdown" role="menu" aria-label="Export dataset">
          <div className="export-dropdown-heading">
            <span>Export data</span>
            <span>{dataset.name}</span>
          </div>
          <button type="button" role="menuitem" className="export-option" onClick={() => exportDataset("cleaned", "csv")}>
            <FileSpreadsheet size={16} aria-hidden />
            <span><strong>Cleaned dataset</strong><small>Current rows after the cleaning pipeline (CSV)</small></span>
          </button>
          <button type="button" role="menuitem" className="export-option" onClick={() => exportDataset("cleaned", "json")}>
            <FileJson size={16} aria-hidden />
            <span><strong>Cleaned dataset</strong><small>Re-importable row objects (JSON)</small></span>
          </button>
          <button type="button" role="menuitem" className="export-option" onClick={() => exportDataset("original", "csv")}>
            <FileSpreadsheet size={16} aria-hidden />
            <span><strong>Original dataset</strong><small>Untouched imported rows (CSV)</small></span>
          </button>
          <button type="button" role="menuitem" className="export-option" onClick={() => exportDataset("original", "json")}>
            <FileJson size={16} aria-hidden />
            <span><strong>Original dataset</strong><small>Untouched imported rows (JSON)</small></span>
          </button>
        </div>
      ) : null}
    </div>
  );
}

export function AppShell({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { datasets, ready, storageError } = useWorkspace();
  const { resolvedTheme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentSection = sectionFor(pathname);
  const pathId = pathname.split("/").filter(Boolean)[1] ?? null;
  const activeId = pathId ?? datasets[0]?.id ?? null;

  const changeDataset = (id: string): void => {
    if (currentSection === "dataset") router.push(`/dataset/${id}`);
    else if (["clean", "analysis", "insights"].includes(currentSection)) router.push(`/${currentSection}/${id}`);
    else if (currentSection === "charts") router.push(`/charts/${id}`);
    else if (currentSection === "dashboards") router.push(`/dashboards/${id}`);
    else router.push(`/dataset/${id}`);
  };

  return (
    <div className="app-shell">
      <aside className={cn("sidebar", mobileOpen && "is-open")} aria-label="Primary navigation">
        <div className="sidebar-brand-row">
          <Link href="/" className="brand-lockup" aria-label="JSA home" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark"><Command size={19} strokeWidth={2.4} aria-hidden /></span>
            <span className="brand-copy">
              <strong>JSA</strong>
              <small>JavaScript Analytics</small>
            </span>
          </Link>
          <button type="button" className="icon-btn sidebar-close" aria-label="Close navigation" onClick={() => setMobileOpen(false)}>
            <X size={18} aria-hidden />
          </button>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(pathname, item.href);
            return (
              <Link key={item.href} href={item.href} className={cn("nav-link", active && "is-active")} aria-current={active ? "page" : undefined} onClick={() => setMobileOpen(false)}>
                <Icon size={17} aria-hidden />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-workspace-card">
          <span className="sidebar-workspace-icon"><ShieldCheck size={16} aria-hidden /></span>
          <div>
            <strong>Local workspace</strong>
            <span>{ready ? `${datasets.length.toLocaleString()} dataset${datasets.length === 1 ? "" : "s"} saved in this browser` : "Loading saved work…"}</span>
          </div>
        </div>
        <div className="sidebar-footer">
          <span>JSA 2.0</span>
          <span>Numiq · Numviz</span>
        </div>
      </aside>

      {mobileOpen ? <button type="button" className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /> : null}

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn mobile-menu-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
              <Menu size={19} aria-hidden />
            </button>
            <div className="dataset-switcher">
              <span className="dataset-switcher-label">Dataset</span>
              <div className="dataset-switcher-control">
                <select
                  aria-label="Active dataset"
                  value={activeId ?? ""}
                  onChange={(event) => changeDataset(event.target.value)}
                  disabled={!datasets.length}
                >
                  {!datasets.length ? <option value="">No datasets yet</option> : null}
                  {datasets.map((dataset) => (
                    <option key={dataset.id} value={dataset.id}>{dataset.name}</option>
                  ))}
                </select>
                <ChevronDown size={14} aria-hidden />
              </div>
            </div>
          </div>
          <div className="topbar-actions">
            <ExportMenu datasetId={activeId} />
            <Button variant="ghost" size="icon" aria-label={`Switch to ${resolvedTheme === "dark" ? "light" : "dark"} theme`} onClick={toggleTheme}>
              {resolvedTheme === "dark" ? <Sun size={17} aria-hidden /> : <Moon size={17} aria-hidden />}
            </Button>
          </div>
        </header>

        {storageError ? <div className="storage-banner" role="alert">{storageError}</div> : null}
        <main className="content">{children}</main>
      </div>
    </div>
  );
}
