import { isNumericType } from "./dataTypes";
import type { Dataset } from "./types";

interface Token {
  readonly type: "number" | "column" | "operator" | "open" | "close";
  readonly value?: string | number;
}

type Node =
  | { readonly kind: "number"; readonly value: number }
  | { readonly kind: "column"; readonly name: string }
  | { readonly kind: "negate"; readonly operand: Node }
  | { readonly kind: "binary"; readonly operator: "+" | "-" | "*" | "/"; readonly left: Node; readonly right: Node };

function tokenize(source: string): Token[] {
  const tokens: Token[] = [];
  let index = 0;
  while (index < source.length) {
    const character = source[index];
    if (character === undefined) break;
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }
    if ("+-*/".includes(character)) {
      tokens.push({ type: "operator", value: character });
      index += 1;
      continue;
    }
    if (character === "(") {
      tokens.push({ type: "open" });
      index += 1;
      continue;
    }
    if (character === ")") {
      tokens.push({ type: "close" });
      index += 1;
      continue;
    }
    if (character === "[") {
      const end = source.indexOf("]", index);
      if (end < 0) throw new Error("Missing closing ] in expression.");
      tokens.push({ type: "column", value: source.slice(index + 1, end) });
      index = end + 1;
      continue;
    }
    const match = /^(\d+\.?\d*|\.\d+)/.exec(source.slice(index));
    if (match?.[1]) {
      tokens.push({ type: "number", value: Number(match[1]) });
      index += match[1].length;
      continue;
    }
    throw new Error(`Unexpected character “${character}” in expression.`);
  }
  return tokens;
}

function parse(tokens: readonly Token[]): Node {
  let position = 0;
  const peek = (): Token | undefined => tokens[position];

  const expression = (): Node => {
    let node = term();
    while (peek()?.type === "operator" && (peek()?.value === "+" || peek()?.value === "-")) {
      const operator = tokens[position++]?.value as "+" | "-";
      node = { kind: "binary", operator, left: node, right: term() };
    }
    return node;
  };

  const term = (): Node => {
    let node = factor();
    while (peek()?.type === "operator" && (peek()?.value === "*" || peek()?.value === "/")) {
      const operator = tokens[position++]?.value as "*" | "/";
      node = { kind: "binary", operator, left: node, right: factor() };
    }
    return node;
  };

  const factor = (): Node => {
    const token = tokens[position];
    if (!token) throw new Error("Expression ended unexpectedly.");
    if (token.type === "operator" && token.value === "-") {
      position += 1;
      return { kind: "negate", operand: factor() };
    }
    if (token.type === "number") {
      position += 1;
      return { kind: "number", value: Number(token.value) };
    }
    if (token.type === "column") {
      position += 1;
      return { kind: "column", name: String(token.value) };
    }
    if (token.type === "open") {
      position += 1;
      const node = expression();
      if (peek()?.type !== "close") throw new Error("Missing closing ) in expression.");
      position += 1;
      return node;
    }
    throw new Error(`Unexpected token in expression.`);
  };

  const ast = expression();
  if (position < tokens.length) throw new Error("Unexpected token in expression.");
  return ast;
}

export interface CompiledExpression {
  evaluate(index: number): number | null;
}

export function compileExpression(source: string, dataset: Dataset): CompiledExpression {
  if (!source.trim()) throw new Error("Enter an expression, for example [units] * [unit_price].");
  const ast = parse(tokenize(source));
  const columnIds = new Map<string, string>();

  const resolve = (node: Node): void => {
    if (node.kind === "column") {
      const column = dataset.columns.find((candidate) => candidate.name === node.name);
      if (!column) throw new Error(`Unknown column [${node.name}].`);
      if (!isNumericType(column.type)) throw new Error(`Column [${node.name}] is ${column.type}, not numeric.`);
      columnIds.set(node.name, column.id);
    }
    if (node.kind === "negate") resolve(node.operand);
    if (node.kind === "binary") {
      resolve(node.left);
      resolve(node.right);
    }
  };
  resolve(ast);

  const evaluateNode = (node: Node, index: number): number | null => {
    if (node.kind === "number") return node.value;
    if (node.kind === "column") {
      const id = columnIds.get(node.name);
      const value = id ? dataset.data[id]?.[index] : null;
      return typeof value === "number" ? value : value === null || value === undefined ? null : Number(value);
    }
    if (node.kind === "negate") {
      const value = evaluateNode(node.operand, index);
      return value === null ? null : -value;
    }
    const left = evaluateNode(node.left, index);
    const right = evaluateNode(node.right, index);
    if (left === null || right === null) return null;
    switch (node.operator) {
      case "+":
        return left + right;
      case "-":
        return left - right;
      case "*":
        return left * right;
      case "/":
        return right === 0 ? null : left / right;
    }
  };

  return {
    evaluate(index: number): number | null {
      const value = evaluateNode(ast, index);
      return value !== null && Number.isFinite(value) ? value : null;
    },
  };
}
