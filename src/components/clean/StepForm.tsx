"use client";

import { Check, Eye } from "lucide-react";
import { useState } from "react";
import { isNumericType, TYPES } from "@/lib/engine/dataTypes";
import { STEPS } from "@/lib/engine/steps";
import type { Column, Dataset, StepField } from "@/lib/engine/types";
import { Button, InlineAlert, Select } from "@/components/ui/primitives";
import { ConditionEditor } from "./ConditionEditor";
import { ConditionalRulesEditor, type ConditionalRuleValue } from "./ConditionalRulesEditor";

type Params = Record<string, unknown>;

function accepts(kind: StepField["types"], column: Column): boolean {
  if (kind === "numeric") return isNumericType(column.type);
  if (kind === "text") return ["text", "categorical", "identifier"].includes(column.type);
  if (kind === "date") return ["date", "time", "datetime"].includes(column.type);
  return true;
}

function defaults(fields: readonly StepField[], dataset: Dataset): Params {
  const params: Params = {};
  for (const field of fields) {
    if (field.default !== undefined) params[field.name] = field.default;
    else if (field.kind === "column") params[field.name] = dataset.columns.find((column) => accepts(field.types, column))?.id ?? "";
    else if (field.kind === "columns" || field.kind === "conditions") params[field.name] = [];
    else if (field.kind === "conditionalRules") {
      params[field.name] = [{ match: "all", conditions: [{ column: dataset.columns[0]?.id ?? "", op: "eq", value: "" }], result: "" }];
    } else if (field.kind === "splitNames") {
      const source = dataset.columns.find((column) => column.id === params.column);
      params[field.name] = Array.from({ length: Number(params.parts) || 2 }, (_, index) => `${source?.name ?? "Column"} part ${index + 1}`);
    } else if (field.kind === "type") params[field.name] = "text";
    else params[field.name] = "";
  }
  return params;
}

export function StepForm({
  dataset,
  type,
  onApply,
}: {
  readonly dataset: Dataset;
  readonly type: string;
  readonly onApply: (type: string, params: Params) => void;
}) {
  const definition = STEPS[type];
  const [params, setParams] = useState<Params>(() => (definition ? defaults(definition.params, dataset) : {}));
  const [preview, setPreview] = useState<{ readonly ok: boolean; readonly text: string; readonly dataset?: Dataset } | null>(null);

  if (!definition) return <InlineAlert tone="error">Unknown transformation “{type}”.</InlineAlert>;

  const set = (name: string, value: unknown): void => {
    setParams((current) => ({ ...current, [name]: value }));
    setPreview(null);
  };

  const runPreview = (): void => {
    try {
      const output = definition.apply(dataset, params);
      setPreview({ ok: true, text: `${output.summary} (Preview only; nothing has changed yet.)`, dataset: output.dataset });
    } catch (error) {
      setPreview({ ok: false, text: error instanceof Error ? error.message : "This transformation could not be previewed." });
    }
  };

  const applyStep = (): void => {
    try {
      const output = definition.apply(dataset, params);
      onApply(type, params);
      setPreview({ ok: true, text: `Added to pipeline: ${output.summary}` });
    } catch (error) {
      setPreview({ ok: false, text: error instanceof Error ? error.message : "Check the settings and try again." });
    }
  };

  return (
    <div className="step-form">
      {definition.params.map((field) => {
        const id = `${type}-${field.name}`;
        const columns = dataset.columns.filter((column) => accepts(field.types, column));
        const value = params[field.name];
        return (
          <div className="field" key={field.name}>
            {field.kind !== "conditions" ? <label htmlFor={id} className="field-label">{field.label}</label> : null}
            {field.kind === "column" ? (
              <Select id={id} value={String(value ?? "")} onChange={(event) => set(field.name, event.target.value)}>
                {columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
              </Select>
            ) : null}
            {field.kind === "columns" ? (
              <div className="check-grid" id={id}>
                {dataset.columns.map((column) => {
                  const selected = Array.isArray(value) ? value.includes(column.id) : false;
                  return (
                    <label key={column.id} className="check">
                      <input
                        type="checkbox"
                        checked={selected}
                        onChange={(event) => {
                          const current = Array.isArray(value) ? value.filter((item): item is string => typeof item === "string") : [];
                          set(field.name, event.target.checked ? [...current, column.id] : current.filter((item) => item !== column.id));
                        }}
                      />
                      {column.name}
                    </label>
                  );
                })}
              </div>
            ) : null}
            {field.kind === "select" ? (
              type === "extractDate" && field.name === "nameStyle" && !["monthName", "weekday"].includes(String(params.part)) ? (
                <p className="muted small">Only used when extracting a month name or weekday name.</p>
              ) : (
                <Select id={id} value={String(value ?? "")} onChange={(event) => set(field.name, event.target.value)}>
                  {(field.options ?? []).map(([optionValue, label]) => <option key={optionValue} value={optionValue}>{label}</option>)}
                </Select>
              )
            ) : null}
            {field.kind === "type" ? (
              <Select id={id} value={String(value ?? "text")} onChange={(event) => set(field.name, event.target.value)}>
                {TYPES.map((columnType) => <option key={columnType} value={columnType}>{columnType}</option>)}
              </Select>
            ) : null}
            {field.kind === "text" ? (
              <input id={id} className="input" value={String(value ?? "")} onChange={(event) => set(field.name, event.target.value)} />
            ) : null}
            {field.kind === "number" ? (
              <input
                id={id}
                className="input"
                type="number"
                step="any"
                value={String(value ?? "")}
                onChange={(event) => {
                  const next = event.target.value;
                  if (type === "splitColumn" && field.name === "parts") {
                    const count = Math.max(2, Math.min(10, Number(next) || 2));
                    const source = dataset.columns.find((column) => column.id === params.column);
                    const existing = Array.isArray(params.outputNames) ? params.outputNames : [];
                    setParams((current) => ({
                      ...current,
                      [field.name]: next,
                      outputNames: Array.from({ length: count }, (_, index) => existing[index] ?? `${source?.name ?? "Column"} part ${index + 1}`),
                    }));
                    setPreview(null);
                  } else {
                    set(field.name, next);
                  }
                }}
              />
            ) : null}
            {field.kind === "splitNames" ? (
              <div className="split-name-grid">
                {Array.from({ length: Math.max(2, Math.min(10, Number(params.parts) || 2)) }, (_, index) => {
                  const source = dataset.columns.find((column) => column.id === params.column);
                  const fallback = `${source?.name ?? "Column"} part ${index + 1}`;
                  const names = Array.isArray(value) ? value : [];
                  return (
                    <label key={index} className="split-name-field">
                      <span>Output {index + 1}</span>
                      <input
                        className="input"
                        value={String(names[index] ?? fallback)}
                        onChange={(event) => {
                          const next = Array.from(
                            { length: Math.max(2, Math.min(10, Number(params.parts) || 2)) },
                            (_, position) => String(names[position] ?? `${source?.name ?? "Column"} part ${position + 1}`),
                          );
                          next[index] = event.target.value;
                          set(field.name, next);
                        }}
                      />
                    </label>
                  );
                })}
              </div>
            ) : null}
            {field.kind === "conditions" ? (
              <ConditionEditor
                columns={dataset.columns}
                value={Array.isArray(value) ? (value as never) : []}
                onChange={(conditions) => set(field.name, conditions)}
              />
            ) : null}
            {field.kind === "conditionalRules" ? (
              <ConditionalRulesEditor
                columns={dataset.columns}
                value={Array.isArray(value) ? (value as ConditionalRuleValue[]) : []}
                onChange={(rules) => set(field.name, rules)}
              />
            ) : null}
          </div>
        );
      })}

      <div className="row">
        <Button onClick={runPreview}><Eye size={14} aria-hidden /> Preview change</Button>
        <Button variant="primary" onClick={applyStep}><Check size={14} aria-hidden /> Add step</Button>
      </div>

      {preview ? <InlineAlert tone={preview.ok ? "success" : "error"}>{preview.text}</InlineAlert> : null}

      {preview?.ok && preview.dataset ? (
        <div className="preview-table">
          <div className="row-between">
            <strong>Preview output</strong>
            <span className="muted small">{preview.dataset.rowCount.toLocaleString()} rows · {preview.dataset.columns.length} columns</span>
          </div>
          <div className="table-shell">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  {preview.dataset.columns.map((column) => <th key={column.id}>{column.name}</th>)}
                </tr>
              </thead>
              <tbody>
                {Array.from({ length: Math.min(8, preview.dataset.rowCount) }, (_, index) => (
                  <tr key={index}>
                    <td>{index + 1}</td>
                    {preview.dataset?.columns.map((column) => {
                      const cell = preview.dataset?.data[column.id]?.[index] ?? null;
                      return <td key={column.id}>{cell === null ? <span className="muted">null</span> : String(cell)}</td>;
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
