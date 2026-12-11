"use client";

import { Plus, Trash2, X } from "lucide-react";
import type { ConditionalCondition, ConditionalOperator } from "@/lib/engine/conditional";
import type { Column } from "@/lib/engine/types";
import { Button, Select } from "@/components/ui/primitives";

export interface ConditionalRuleValue {
  readonly match?: "all" | "any";
  readonly conditions: readonly ConditionalCondition[];
  readonly result: string;
}

const OPERATORS: readonly { readonly id: ConditionalOperator; readonly label: string }[] = [
  { id: "eq", label: "equals" },
  { id: "ne", label: "does not equal" },
  { id: "contains", label: "contains" },
  { id: "notContains", label: "does not contain" },
  { id: "gt", label: "greater than" },
  { id: "gte", label: "at least" },
  { id: "lt", label: "less than" },
  { id: "lte", label: "at most" },
  { id: "isMissing", label: "is missing" },
  { id: "isNotMissing", label: "is not missing" },
];

const NO_VALUE: readonly ConditionalOperator[] = ["isMissing", "isNotMissing"];

export function ConditionalRulesEditor({
  columns,
  value,
  onChange,
}: {
  readonly columns: readonly Column[];
  readonly value: readonly ConditionalRuleValue[];
  readonly onChange: (rules: ConditionalRuleValue[]) => void;
}) {
  const updateRule = (index: number, patch: Partial<ConditionalRuleValue>): void => {
    onChange(value.map((rule, position) => (position === index ? { ...rule, ...patch } : rule)));
  };

  return (
    <div className="conditional-editor">
      <span className="field-label">IF rules</span>
      {value.length === 0 ? <p className="muted small">Add a rule to describe when a value should apply.</p> : null}
      {value.map((rule, ruleIndex) => (
        <div className="conditional-rule" key={ruleIndex}>
          <div className="conditional-rule-head">
            <strong>Rule {ruleIndex + 1}</strong>
            <Select
              aria-label={`Match mode for rule ${ruleIndex + 1}`}
              value={rule.match ?? "all"}
              onChange={(event) => updateRule(ruleIndex, { match: event.target.value as "all" | "any" })}
            >
              <option value="all">Match all conditions</option>
              <option value="any">Match any condition</option>
            </Select>
            <Button variant="ghost" size="icon" aria-label={`Remove rule ${ruleIndex + 1}`} onClick={() => onChange(value.filter((_, position) => position !== ruleIndex))}>
              <Trash2 size={14} aria-hidden />
            </Button>
          </div>
          {rule.conditions.map((condition, conditionIndex) => {
            const noValue = NO_VALUE.includes(condition.op);
            return (
              <div className="condition-row" key={conditionIndex}>
                <Select
                  aria-label={`Column for rule ${ruleIndex + 1} condition ${conditionIndex + 1}`}
                  value={condition.column}
                  onChange={(event) =>
                    updateRule(ruleIndex, {
                      conditions: rule.conditions.map((item, position) =>
                        position === conditionIndex ? { ...item, column: event.target.value } : item,
                      ),
                    })
                  }
                >
                  {columns.map((column) => <option key={column.id} value={column.id}>{column.name}</option>)}
                </Select>
                <Select
                  aria-label={`Operator for rule ${ruleIndex + 1} condition ${conditionIndex + 1}`}
                  value={condition.op}
                  onChange={(event) =>
                    updateRule(ruleIndex, {
                      conditions: rule.conditions.map((item, position) =>
                        position === conditionIndex ? { ...item, op: event.target.value as ConditionalOperator } : item,
                      ),
                    })
                  }
                >
                  {OPERATORS.map((operator) => <option key={operator.id} value={operator.id}>{operator.label}</option>)}
                </Select>
                {!noValue ? (
                  <input
                    className="input"
                    aria-label={`Value for rule ${ruleIndex + 1} condition ${conditionIndex + 1}`}
                    placeholder="Value"
                    value={condition.value ?? ""}
                    onChange={(event) =>
                      updateRule(ruleIndex, {
                        conditions: rule.conditions.map((item, position) =>
                          position === conditionIndex ? { ...item, value: event.target.value } : item,
                        ),
                      })
                    }
                  />
                ) : null}
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove condition ${conditionIndex + 1}`}
                  onClick={() =>
                    updateRule(ruleIndex, {
                      conditions: rule.conditions.filter((_, position) => position !== conditionIndex),
                    })
                  }
                  disabled={rule.conditions.length <= 1}
                >
                  <X size={14} aria-hidden />
                </Button>
              </div>
            );
          })}
          <div className="condition-row">
            <Button
              size="sm"
              onClick={() =>
                updateRule(ruleIndex, {
                  conditions: [...rule.conditions, { column: columns[0]?.id ?? "", op: "eq", value: "" }],
                })
              }
            >
              <Plus size={13} aria-hidden /> Condition
            </Button>
            <input
              className="input"
              aria-label={`Result for rule ${ruleIndex + 1}`}
              placeholder="Then value…"
              value={rule.result}
              onChange={(event) => updateRule(ruleIndex, { result: event.target.value })}
            />
          </div>
        </div>
      ))}
      <Button
        size="sm"
        onClick={() => onChange([...value, { match: "all", conditions: [{ column: columns[0]?.id ?? "", op: "eq", value: "" }], result: "" }])}
        disabled={!columns.length}
      >
        <Plus size={14} aria-hidden /> Add rule
      </Button>
    </div>
  );
}
