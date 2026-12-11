import { STEPS } from "./steps";
import type { Dataset, PipelineRun, PipelineStep, StepRunResult } from "./types";

let counter = 0;

export const newStepId = (): string => `s${Date.now().toString(36)}${(counter++).toString(36)}`;

export const makeStep = (type: string, params: Readonly<Record<string, unknown>> = {}): PipelineStep => ({
  id: newStepId(),
  type,
  params,
});

export function runPipeline(source: Dataset, steps: readonly PipelineStep[] = []): PipelineRun {
  let dataset = source;
  const results: StepRunResult[] = steps.map((step) => {
    const definition = STEPS[step.type];
    if (!definition) {
      return { stepId: step.id, ok: false, error: `Unknown step type “${step.type}”.` };
    }
    try {
      const rowsBefore = dataset.rowCount;
      const output = definition.apply(dataset, step.params ?? {});
      dataset = output.dataset;
      return {
        stepId: step.id,
        ok: true,
        summary: output.summary,
        rowsBefore,
        rowsAfter: dataset.rowCount,
      };
    } catch (error) {
      return {
        stepId: step.id,
        ok: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  });

  const history = steps.map((step, index) => ({
    id: step.id,
    type: step.type,
    params: step.params,
    ok: results[index]?.ok ?? false,
  }));

  return { dataset: { ...dataset, history }, results };
}

export function reorderSteps(
  steps: readonly PipelineStep[] = [],
  stepId: string,
  direction: -1 | 1,
): readonly PipelineStep[] {
  if (direction !== -1 && direction !== 1) return steps;
  const index = steps.findIndex((step) => step.id === stepId);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= steps.length) return steps;
  const next = [...steps];
  const current = next[index];
  const other = next[target];
  if (!current || !other) return steps;
  next[index] = other;
  next[target] = current;
  return next;
}
