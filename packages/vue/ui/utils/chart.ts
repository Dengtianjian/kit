/**
 * KChart 几何计算（纯函数，无 vue/第三方图表库依赖）。
 * 坐标系：viewBox 内像素坐标；折线/柱状共享 nice 刻度，饼图按比例分弧。
 */

export interface KChartSeries {
  name: string;
  data: number[];
  color?: string;
}

export interface KNiceDomain {
  min: number;
  max: number;
  ticks: number[];
}

function niceStep(raw: number): number {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const exponent = Math.floor(Math.log10(raw));
  const fraction = raw / 10 ** exponent;
  const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  return niceFraction * 10 ** exponent;
}

export function niceDomain(
  values: number[],
  options: { min?: number; max?: number; count?: number; zeroBase?: boolean } = {},
): KNiceDomain {
  const count = Math.max(2, options.count ?? 5);
  const finite = values.filter((value) => Number.isFinite(value));
  const zeroBase = options.zeroBase ?? true;
  let rawMin = options.min ?? (zeroBase ? Math.min(0, ...finite) : Math.min(...finite));
  let rawMax = options.max ?? Math.max(...finite);
  if (!Number.isFinite(rawMin)) rawMin = 0;
  if (!Number.isFinite(rawMax)) rawMax = rawMin + count;
  if (rawMin === rawMax) {
    if (rawMax === 0) rawMax = 1;
    else rawMax = rawMin + Math.abs(rawMin) * 0.5;
  }
  if (options.min === undefined || options.max === undefined) {
    const step = niceStep((rawMax - rawMin) / (count - 1));
    if (options.min === undefined) rawMin = Math.floor(rawMin / step) * step;
    if (options.max === undefined) rawMax = Math.ceil(rawMax / step) * step;
  }
  const span = rawMax - rawMin || 1;
  const step = niceStep(span / (count - 1));
  const ticks: number[] = [];
  for (let value = rawMin; value <= rawMax + step * 0.001; value += step) {
    ticks.push(Number(value.toFixed(10)));
  }
  return { min: rawMin, max: rawMax, ticks };
}

export type KChartPoint = [number, number];

export function linePath(points: KChartPoint[], smooth = false): string {
  if (!points.length) return '';
  if (points.length === 1) return `M${points[0][0]},${points[0][1]}`;
  if (!smooth) return points.map(([x, y], i) => `${i ? 'L' : 'M'}${x},${y}`).join(' ');
  let d = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[i - 1] ?? points[i];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`;
  }
  return d;
}

export function areaPath(points: KChartPoint[], baseline: number, smooth = false): string {
  if (!points.length) return '';
  const path = linePath(points, smooth);
  const last = points[points.length - 1];
  const first = points[0];
  return `${path} L${last[0]},${baseline} L${first[0]},${baseline} Z`;
}

export interface KPieArc {
  path: string;
  percent: number;
  startAngle: number;
  endAngle: number;
  midAngle: number;
  labelX: number;
  labelY: number;
}

export function pieArcs(
  values: number[],
  options: { cx: number; cy: number; radius: number; innerRadius?: number; gapDegree?: number; startAngle?: number },
): KPieArc[] {
  const total = values.reduce((sum, value) => sum + Math.max(0, value), 0);
  if (!total) return [];
  const { cx, cy, radius } = options;
  const innerRadius = options.innerRadius ?? 0;
  const gap = Math.max(0, Math.min(20, options.gapDegree ?? 0));
  const start = options.startAngle ?? -90;
  const result: KPieArc[] = [];
  let angle = start;

  const polar = (deg: number, r: number): KChartPoint => {
    const rad = (deg * Math.PI) / 180;
    return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
  };

  values.forEach((value) => {
    const safe = Math.max(0, value);
    const sweep = (safe / total) * 360;
    const ownGap = values.filter((v) => v > 0).length > 1 ? gap / 2 : 0;
    const a0 = angle + ownGap;
    const a1 = angle + sweep - ownGap;
    const end = angle + sweep;
    if (sweep <= 0) {
      angle = end;
      return;
    }
    const large = a1 - a0 > 180 ? 1 : 0;
    const [x0, y0] = polar(a0, radius);
    const [x1, y1] = polar(a1, radius);
    let path: string;
    if (innerRadius > 0) {
      const [ix1, iy1] = polar(a1, innerRadius);
      const [ix0, iy0] = polar(a0, innerRadius);
      path = `M${x0},${y0} A${radius},${radius} 0 ${large} 1 ${x1},${y1} L${ix1},${iy1} A${innerRadius},${innerRadius} 0 ${large} 0 ${ix0},${iy0} Z`;
    } else {
      path = `M${cx},${cy} L${x0},${y0} A${radius},${radius} 0 ${large} 1 ${x1},${y1} Z`;
    }
    const mid = (a0 + a1) / 2;
    const labelR = innerRadius > 0 ? (radius + innerRadius) / 2 : radius * 0.62;
    const [labelX, labelY] = polar(mid, labelR);
    result.push({
      path,
      percent: safe / total,
      startAngle: a0,
      endAngle: a1,
      midAngle: mid,
      labelX,
      labelY,
    });
    angle = end;
  });
  return result;
}

export function formatChartValue(value: number, formatter?: (value: number) => string): string {
  if (formatter) return formatter(value);
  if (!Number.isFinite(value)) return '—';
  if (Math.abs(value) >= 10000) return new Intl.NumberFormat('zh-CN', { notation: 'compact', maximumFractionDigits: 1 }).format(value);
  return new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 2 }).format(value);
}
