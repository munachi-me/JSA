"use client";

import type { AggregationOp, Dataset, KpiPart } from "@/lib/engine/types";
import { Select } from "@/components/ui/primitives";
import { ConditionEditor } from "@/components/clean/ConditionEditor";

const OPS: readonly { readonly id: AggregationOp; readonly label: string }[] = [
  { id: "count", label: "Count rows" },
  { id: "countNonMissing", label: "Count non-missing" },
  { id: "distinct", label: "Distinct values" },
  { id: "sum", label: "Sum" },
  { id: "avg", label: "Average" },
  { id: "min", label: "Minimum" },
  { id: "max", label: "Maximum" },
  { id: "median", label: "Median" },
];

export function PartEditor({
  dataset,
  title,
  part,
  onChange,
}: {
  readonly dataset: Dataset;
  readonly title: string;
  readonly part: KpiPart;
  readonly onChange: (part: KpiPart) => void;
}) {
  return (
    <div className="part-editor">
      <div className="row-between">
        <strong>{title}</strong>
      </div>
      <div className="form-grid">
        <label className="field">
          <span className="field-label">Aggregation</span>
          <Select
            aria-label={`${title} aggregation`}
            value={part.op}
            onChange={(event) => onChange({ ...part, op: event.target.value as AggregationOp })}
          >
            {OPS.map((operation) => <option key={operation.id} value={operation.id}>{operation.label}</option>)}
          </Select>
        </label>
        {part.op !== "count" ? (
          <label className="field">
            <span className="field-label">Column</span>
            <Select
              aria-label={`${title} column`}
              value={part.column ?? ""}
              onChange={(event) => onChange({ ...part, column: event.target.value })}
            >
              <option value="">Choose a column</option>
              {dataset.columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
            </Select>
          </label>
        ) : null}
        <label className="field">
          <span className="field-label">Match</span>
          <Select
            aria-label={`${title} filter mode`}
            value={part.mode ?? "all"}
            onChange={(event) => onChange({ ...part, mode: event.target.value as "all" | "any" })}
          >
            <option value="all">All conditions</option>
            <option value="any">Any condition</option>
          </Select>
        </label>
      </div>
      <ConditionEditor
        columns={dataset.columns}
        value={part.filters}
        onChange={(filters) => onChange({ ...part, filters })}
        label={`${title} filters`}
      />
    </div>
  );
}
