import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg" | "icon";

export function Button({
  variant = "secondary",
  size = "md",
  className,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { readonly variant?: ButtonVariant; readonly size?: ButtonSize }) {
  return <button type={type} className={cn("btn", `btn-${variant}`, `btn-${size}`, className)} {...props} />;
}

export function Card({ children, className, id }: { readonly children: ReactNode; readonly className?: string; readonly id?: string }) {
  return <section id={id} className={cn("card", className)}>{children}</section>;
}

export function Badge({ children, tone = "neutral", className }: { readonly children: ReactNode; readonly tone?: "neutral" | "accent" | "success" | "warning" | "danger"; readonly className?: string }) {
  return <span className={cn("badge", `badge-${tone}`, className)}>{children}</span>;
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  breadcrumb,
}: {
  readonly eyebrow?: string;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
  readonly breadcrumb?: readonly string[];
}) {
  return (
    <header className="page-header">
      <div className="page-header-copy">
        {breadcrumb?.length ? (
          <nav className="breadcrumb" aria-label="Breadcrumb">
            {breadcrumb.map((item, index) => (
              <span key={`${item}-${index}`}>
                {index > 0 ? <span className="breadcrumb-separator">/</span> : null}
                {item}
              </span>
            ))}
          </nav>
        ) : null}
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h1>{title}</h1>
        {description ? <p className="page-header-description">{description}</p> : null}
      </div>
      {actions ? <div className="page-header-actions">{actions}</div> : null}
    </header>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "accent",
}: {
  readonly label: string;
  readonly value: ReactNode;
  readonly hint?: ReactNode;
  readonly icon?: ReactNode;
  readonly tone?: "accent" | "success" | "warning" | "danger" | "neutral";
}) {
  return (
    <article className="stat-card">
      {icon ? <span className={cn("stat-card-icon", `tone-${tone}`)}>{icon}</span> : null}
      <div className="stat-card-copy">
        <span className="stat-card-label">{label}</span>
        <strong className="stat-card-value">{value}</strong>
        {hint ? <span className="stat-card-hint">{hint}</span> : null}
      </div>
    </article>
  );
}

export function SectionHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  readonly eyebrow?: string;
  readonly title: ReactNode;
  readonly description?: ReactNode;
  readonly actions?: ReactNode;
}) {
  return (
    <div className="section-header">
      <div>
        {eyebrow ? <span className="eyebrow">{eyebrow}</span> : null}
        <h2>{title}</h2>
        {description ? <p className="section-description">{description}</p> : null}
      </div>
      {actions ? <div className="section-actions">{actions}</div> : null}
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  readonly icon?: ReactNode;
  readonly title: string;
  readonly description?: ReactNode;
  readonly action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon ? <span className="empty-state-icon">{icon}</span> : null}
      <strong>{title}</strong>
      {description ? <p>{description}</p> : null}
      {action ? <div className="empty-state-action">{action}</div> : null}
    </div>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  optional,
  children,
  className,
}: {
  readonly label: string;
  readonly htmlFor?: string;
  readonly hint?: ReactNode;
  readonly optional?: boolean;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div className={cn("field", className)}>
      <label htmlFor={htmlFor} className="field-label">
        {label}
        {optional ? <em>Optional</em> : null}
      </label>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </div>
  );
}

export function Input(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn("input", props.className)} />;
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn("input", "select", props.className)} />;
}

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={cn("input", "textarea", props.className)} />;
}

export function Tabs({
  tabs,
  value,
  onChange,
  label = "View",
}: {
  readonly tabs: readonly { readonly id: string; readonly label: string; readonly count?: number }[];
  readonly value: string;
  readonly onChange: (id: string) => void;
  readonly label?: string;
}) {
  return (
    <div className="tabs" role="tablist" aria-label={label}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={value === tab.id}
          className={cn("tab", value === tab.id && "is-active")}
          onClick={() => onChange(tab.id)}
        >
          {tab.label}
          {tab.count !== undefined ? <span className="tab-count">{tab.count.toLocaleString()}</span> : null}
        </button>
      ))}
    </div>
  );
}

export function Skeleton({ className }: { readonly className?: string }) {
  return <span className={cn("skeleton", className)} aria-hidden />;
}

export function InlineAlert({
  tone = "info",
  children,
  title,
}: {
  readonly tone?: "info" | "warning" | "error" | "success";
  readonly children: ReactNode;
  readonly title?: string;
}) {
  return (
    <div className={cn("inline-alert", `inline-alert-${tone}`)} role={tone === "error" ? "alert" : "status"}>
      {title ? <strong>{title}</strong> : null}
      <div>{children}</div>
    </div>
  );
}
