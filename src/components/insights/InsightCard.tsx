"use client";

import type { ReactNode } from "react";
import { Badge } from "@/components/ui/primitives";
import type { Insight } from "@/lib/engine/types";
import { formatValue } from "@/lib/analytics/format";

const KIND_LABEL: Record<Insight["kind"], string> = {
  fact: "Observed",
  association: "Association",
  quality: "Data quality",
};

export function InsightCard({
  insight,
  actions,
  note,
  chartPreview,
}: {
  readonly insight: Insight;
  readonly actions?: ReactNode;
  readonly note?: string | null;
  readonly chartPreview?: ReactNode;
}) {
  return (
    <article className="insight-card">
      <div className="insight-card-header">
        <div>
          <div className="row">
            <Badge tone={insight.kind === "quality" ? "warning" : insight.kind === "association" ? "accent" : "neutral"}>{KIND_LABEL[insight.kind]}</Badge>
            <span className="suggestion-type">{insight.subject}</span>
          </div>
          <h3 className="insight-card-title">{insight.title}</h3>
        </div>
        <span className="badge">{Math.round(insight.score)}</span>
      </div>
      <p className="insight-card-description">{insight.description}</p>
      {note ? <p className="muted small">{note}</p> : null}
      {insight.evidence.length ? (
        <div className="insight-evidence">
          {insight.evidence.map((item) => (
            <div className="insight-evidence-item" key={item.label}>
              <span>{item.label}</span>
              <strong>{formatValue(item.value)}</strong>
            </div>
          ))}
        </div>
      ) : null}
      {chartPreview ? <div className="insight-chart-preview">{chartPreview}</div> : null}
      <details>
        <summary>How this was calculated</summary>
        <p>{insight.calculation}</p>
        {insight.limitations.length ? (
          <ul className="plain-list">
            {insight.limitations.map((limitation) => <li key={limitation}>{limitation}</li>)}
          </ul>
        ) : null}
      </details>
      {insight.followUp ? <p className="muted small">{insight.followUp}</p> : null}
      {actions ? <div className="insight-card-footer">{actions}</div> : null}
    </article>
  );
}
