"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Calculator,
  ChevronDown,
  Database,
  Download,
  Eraser,
  FileJson,
  FileSpreadsheet,
  Home,
  LayoutDashboard,
  Lightbulb,
  Menu,
  Settings2,
  ShieldCheck,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandLockup, LogoMark } from "@/components/brand/Logo";
import { datasetToCsv, datasetToJson } from "@/lib/analytics/numiq";
import { useToast } from "@/lib/providers/ToastProvider";
import { useWorkspace } from "@/lib/providers/WorkspaceProvider";
import { cn, downloadText } from "@/lib/utils";
import { Button } from "@/components/ui/primitives";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

const NAV_ITEMS = [
  { href: "/app", label: "Overview", icon: Home },
  { href: "/app/datasets", label: "Datasets", icon: Database },
  { href: "/app/clean", label: "Clean data", icon: Eraser },
  { href: "/app/analysis", label: "Analysis", icon: Calculator },
  { href: "/app/visualizations", label: "Visualizations", icon: BarChart3 },
  { href: "/app/insights", label: "Insights", icon: Lightbulb },
  { href: "/app/reports", label: "Reports", icon: LayoutDashboard },
  { href: "/app/settings", label: "Settings", icon: Settings2 },
] as const;

function isActive(pathname: string, href: string): boolean {
  if (href === "/app") return pathname === "/app";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function sectionFor(pathname: string): string {
  const segments = pathname.split("/").filter(Boolean);
  return segments[1] ?? "overview";
}

function pathDatasetId(pathname: string): string | null {
  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] !== "app") return null;
  return segments[1] === "visualizations" && segments[2] === "builder" ? segments[3] ?? null : segments[2] ?? null;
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
  const [mobileOpen, setMobileOpen] = useState(false);

  const currentSection = sectionFor(pathname);
  const pathId = pathDatasetId(pathname);
  const activeId = pathId ?? datasets[0]?.id ?? null;

  const changeDataset = (id: string): void => {
    if (currentSection === "datasets") router.push(`/app/datasets/${id}`);
    else if (["clean", "analysis", "insights"].includes(currentSection)) router.push(`/app/${currentSection}/${id}`);
    else if (currentSection === "visualizations") {
      router.push(pathname.includes("/builder") ? `/app/visualizations/builder/${id}` : `/app/visualizations/${id}`);
    } else if (currentSection === "reports") router.push(`/app/reports/${id}`);
    else router.push(`/app/datasets/${id}`);
  };

  return (
    <div className="app-shell">
      <a className="skip-link" href="#app-content">Skip to content</a>
      <aside className={cn("sidebar", mobileOpen && "is-open")} aria-label="Primary navigation">
        <div className="sidebar-brand-row">
          <BrandLockup href="/app" onClick={() => setMobileOpen(false)} />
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
          <span>JSA 2.1</span>
          <Link href="/" className="sidebar-site-link">Public site</Link>
        </div>
      </aside>

      {mobileOpen ? <button type="button" className="sidebar-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} /> : null}

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-left">
            <button type="button" className="icon-btn mobile-menu-button" aria-label="Open navigation" onClick={() => setMobileOpen(true)}>
              <Menu size={19} aria-hidden />
            </button>
            <Link href="/app" className="mobile-brand" aria-label="JSA workspace home">
              <span className="brand-mark"><LogoMark /></span>
            </Link>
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
            <ThemeToggle />
          </div>
        </header>

        {storageError ? <div className="storage-banner" role="alert">{storageError}</div> : null}
        <main id="app-content" className="content" tabIndex={-1}>{children}</main>
      </div>
    </div>
  );
}
