"use client";

import { Plus, X } from "lucide-react";
import { FILTER_OPS } from "@/lib/engine/filters";
import type { Column, FilterCondition, FilterOperator } from "@/lib/engine/types";
import { Button, Select } from "@/components/ui/primitives";

export function ConditionEditor({
  columns,
  value,
  onChange,
  label = "Conditions",
}: {
  readonly columns: readonly Column[];
  readonly value: readonly FilterCondition[];
  readonly onChange: (conditions: FilterCondition[]) => void;
  readonly label?: string;
}) {
  const update = (index: number, patch: Partial<FilterCondition>): void => {
    onChange(value.map((condition, position) => (position === index ? { ...condition, ...patch } : condition)));
  };

  return (
    <div className="condition-editor">
      <span className="field-label">{label}</span>
      {value.length === 0 ? <p className="muted small">No conditions yet. Add one to define which rows match.</p> : null}
      {value.map((condition, index) => {
        const definition = FILTER_OPS.find((operator) => operator.id === condition.op);
        const column = columns.find((item) => item.id === condition.column);
        const needsValue = !definition?.noValue;
        return (
          <div className="condition-row" key={`${condition.column}-${index}`}>
            <Select aria-label={`Column for condition ${index + 1}`} value={condition.column} onChange={(event) => update(index, { column: event.target.value })}>
              {columns.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </Select>
            <Select aria-label={`Operator for condition ${index + 1}`} value={condition.op} onChange={(event) => update(index, { op: event.target.value as FilterOperator })}>
              {FILTER_OPS.map((operator) => <option key={operator.id} value={operator.id}>{operator.label}</option>)}
            </Select>
            {needsValue ? (
              <input
                className="input"
                aria-label={`Value for condition ${index + 1}`}
                placeholder={column?.type === "date" ? "2024-01-31" : "Value"}
                value={condition.value ?? ""}
                onChange={(event) => update(index, { value: event.target.value })}
              />
            ) : null}
            {definition?.second ? (
              <input
                className="input"
                aria-label={`Upper bound for condition ${index + 1}`}
                placeholder="Upper bound"
                value={condition.value2 ?? ""}
                onChange={(event) => update(index, { value2: event.target.value })}
              />
            ) : null}
            <Button variant="ghost" size="icon" aria-label={`Remove condition ${index + 1}`} onClick={() => onChange(value.filter((_, position) => position !== index))}>
              <X size={14} aria-hidden />
            </Button>
          </div>
        );
      })}
      <Button
        size="sm"
        onClick={() => onChange([...value, { column: columns[0]?.id ?? "", op: "eq", value: "" }])}
        disabled={!columns.length}
      >
        <Plus size={14} aria-hidden /> Add condition
      </Button>
    </div>
  );
}
