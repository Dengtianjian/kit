/** 输入掩码：`#` 数字、`A` 字母、`N` 字母或数字、`X` 任意字符；`\` 转义、`?` 标记下一令牌可选 */
export type KMaskPattern = string | string[];

export interface KMaskResult {
  /** 格式化后的展示值 */
  value: string;
  /** 有效字符（不含分隔符），`unmask` 模式下作为 v-model */
  chars: string;
  /** 建议光标位置（按输入前光标所在的有效字符数换算） */
  caret: number;
  /** 逐字符标记：true = 掩码字面量（分隔符） */
  literalFlags: boolean[];
}

interface MaskUnit {
  literal?: string;
  test?: RegExp;
  optional?: boolean;
}

interface MaskState {
  filled: (string | undefined)[];
  chars: string[];
  positions: number[];
  lastFilled: number;
}

const TOKEN_TESTS: Record<string, RegExp> = {
  '#': /[0-9]/,
  A: /[A-Za-z]/,
  N: /[A-Za-z0-9]/,
  X: /[\s\S]/,
};

const compileCache = new Map<string, MaskUnit[]>();

function compile(pattern: string): MaskUnit[] {
  const cached = compileCache.get(pattern);
  if (cached) return cached;
  const units: MaskUnit[] = [];
  let optional = false;
  for (let i = 0; i < pattern.length; i++) {
    const ch = pattern[i];
    if (ch === '\\' && i + 1 < pattern.length) {
      units.push({ literal: pattern[++i] });
      optional = false;
      continue;
    }
    if (ch === '?') {
      optional = true;
      continue;
    }
    const test = TOKEN_TESTS[ch];
    units.push(test ? { test, optional } : { literal: ch });
    optional = false;
  }
  compileCache.set(pattern, units);
  return units;
}

function normalizeMask(pattern?: KMaskPattern | null): MaskUnit[][] {
  if (!pattern) return [];
  const list = Array.isArray(pattern) ? pattern : [pattern];
  return list.filter(p => typeof p === 'string' && p.length > 0).map(compile);
}

/** 数组掩码按有效字符数择短：选第一个容量足够的模式，否则用最长的一个 */
function chooseUnits(patterns: MaskUnit[][], input: string): MaskUnit[] {
  for (const units of patterns) {
    const literals = new Set<string>();
    let capacity = 0;
    for (const unit of units) {
      if (unit.literal !== undefined) literals.add(unit.literal);
      else capacity += 1;
    }
    let significant = 0;
    for (let i = 0; i < input.length; i++) {
      if (!literals.has(input[i])) significant += 1;
    }
    if (significant <= capacity) return units;
  }
  return patterns[patterns.length - 1];
}

/** 顺序走查：跳过自动填充的字面量，按令牌收集有效字符及其在输入中的下标 */
function fit(input: string, units: MaskUnit[]): MaskState {
  const filled = new Array<string | undefined>(units.length).fill(undefined);
  const chars: string[] = [];
  const positions: number[] = [];
  let u = 0;
  let lastFilled = -1;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    while (u < units.length) {
      const unit = units[u];
      if (unit.literal !== undefined) {
        if (unit.literal === ch) {
          u += 1;
          break;
        }
        u += 1;
        continue;
      }
      if (unit.test!.test(ch)) {
        filled[u] = ch;
        chars.push(ch);
        positions.push(i);
        lastFilled = u;
        u += 1;
        break;
      }
      if (unit.optional) {
        u += 1;
        continue;
      }
      break;
    }
  }
  return { filled, chars, positions, lastFilled };
}

/** 渲染：字面量自动补齐；空缺（未填的可选令牌）不留洞，尾部连续字面量按 eager 追加 */
function renderMask(units: MaskUnit[], state: MaskState) {
  let value = '';
  const literalFlags: boolean[] = [];
  const ends: number[] = [0];
  if (state.lastFilled < 0) return { value, literalFlags, ends };
  for (let i = 0; i <= state.lastFilled; i++) {
    const ch = state.filled[i];
    if (ch !== undefined) {
      value += ch;
      literalFlags.push(false);
      ends.push(value.length);
      continue;
    }
    const literal = units[i].literal;
    if (literal !== undefined) {
      value += literal;
      for (let k = 0; k < literal.length; k++) literalFlags.push(true);
    }
  }
  let i = state.lastFilled + 1;
  while (i < units.length && units[i].literal !== undefined) {
    const literal = units[i].literal!;
    value += literal;
    for (let k = 0; k < literal.length; k++) literalFlags.push(true);
    i += 1;
  }
  return { value, literalFlags, ends };
}

/** 计算光标：先定位到第 N 个有效字符之后，再跳过紧随其后的分隔符 */
function resolveCaret(value: string, literalFlags: boolean[], ends: number[], acceptedBefore: number) {
  const index = Math.min(Math.max(acceptedBefore, 0), ends.length - 1);
  let pos = ends[index];
  while (pos < value.length && literalFlags[pos]) pos += 1;
  return pos;
}

/**
 * 以掩码格式化任意输入（模型值 / 用户键入值皆可，幂等）。
 * `caret` 为输入原文中的光标位置，返回值按有效字符数换算到展示值。
 */
export function applyMask(input: string, pattern: KMaskPattern, caret = input.length): KMaskResult {
  const patterns = normalizeMask(pattern);
  if (!patterns.length) return { value: input, chars: input, caret, literalFlags: [] };
  const units = chooseUnits(patterns, input);
  const state = fit(input, units);
  const { value, literalFlags, ends } = renderMask(units, state);
  const acceptedBefore = fit(input.slice(0, caret), units).chars.length;
  return {
    value,
    chars: state.chars.join(''),
    caret: resolveCaret(value, literalFlags, ends, acceptedBefore),
    literalFlags,
  };
}

/**
 * 退格删除的是分隔符时，连带删掉它前面的有效字符（否则分隔符会被立即补回、表现为删不掉）。
 * 返回修正后的输入与光标；不是「单删一个分隔符」时返回 null。
 */
export function adjustMaskBackspace(
  prev: string,
  next: string,
  pattern: KMaskPattern,
  prevLiteralFlags: boolean[],
): { input: string; caret: number } | null {
  if (next.length !== prev.length - 1) return null;
  let i = 0;
  while (i < next.length && prev[i] === next[i]) i += 1;
  if (prev.slice(i + 1) !== next.slice(i)) return null;
  if (!prevLiteralFlags[i]) return null;
  const patterns = normalizeMask(pattern);
  if (!patterns.length) return null;
  const state = fit(next.slice(0, i), chooseUnits(patterns, prev));
  const last = state.positions[state.positions.length - 1];
  if (last === undefined) return null;
  return { input: next.slice(0, last) + next.slice(last + 1), caret: i };
}