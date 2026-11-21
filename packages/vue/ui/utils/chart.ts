export interface KNiceDomain {
  min: number;
  max: number;
  step: number;
  ticks: number[];
}

export interface KChartPoint {
  x: number;
  y: number;
}

export interface KPieArc {
  index: number;
  path: string;
  startAngle: number;
  endAngle: number;
  percent: number;
}

function finite(values: number[]) {
  return values.filter(value => Number.isFinite(value));
}

function niceStep(raw: number) {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const exponent = Math.floor(Math.log10(raw));
  const base = Math.pow(10, exponent);
  const fraction = raw / base;
  const nice = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 2.5 ? 2.5 : fraction <= 5 ? 5 : 10;
  return nice * base;
}

/** 取整到易读刻度；includeZero 用于柱状图保证 0 基线。 */
export function niceDomain(
  values: number[],
  options: { includeZero?: boolean; tickCount?: number } = {},
): KNiceDomain {
  const valid = finite(values);
  const tickCount = Math.max(options.tickCount ?? 5, 2);
  if (!valid.length) return { min: 0, max: 1, step: 1, ticks: [0, 1] };

  let min = Math.min(...valid);
  let max = Math.max(...valid);
  if (options.includeZero) {
    min = Math.min(min, 0);
    max = Math.max(max, 0);
  }
  if (min === max) {
    if (min === 0) max = 1;
    else {
      const pad = Math.abs(min) * 0.1 || 1;
      min -= pad;
      max += pad;
    }
  }

  const step = niceStep((max - min) / tickCount);
  const niceMin = Math.floor(min / step) * step;
  const niceMax = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  const precision = Math.max(0, -Math.floor(Math.log10(step)) + 2);
  for (let value = niceMin; value <= niceMax + step * 0.5; value += step) {
    const rounded = Number(value.toFixed(precision));
    if (!ticks.length || Math.abs(rounded - ticks[ticks.length - 1]) > step * 0.01) ticks.push(rounded);
  }
  if (ticks.length < 2) ticks.push(niceMax);
  return { min: niceMin, max: niceMax, step, ticks };
}

function catmullRom(points: KChartPoint[], index: number, offset: number) {
  const point = points[index + offset] ?? points[index];
  return point ?? { x: 0, y: 0 };
}

/** 折线路径；smooth = Catmull-Rom 转三次贝塞尔。 */
export function linePath(points: KChartPoint[], smooth = false) {
  if (!points.length) return '';
  if (!smooth || points.length < 3) {
    return points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' ');
  }
  let path = `M${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = catmullRom(points, i, -1);
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = catmullRom(points, i + 1, 1);
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    path += ` C${c1x} ${c1y} ${c2x} ${c2y} ${p2.x} ${p2.y}`;
  }
  return path;
}

/** 闭合面积路径：折线 + 基线。 */
export function areaPath(points: KChartPoint[], baselineY: number, smooth = false) {
  if (!points.length) return '';
  const line = linePath(points, smooth);
  const last = points[points.length - 1];
  return `${line} L${last.x} ${baselineY} L${points[0].x} ${baselineY} Z`;
}

export function polarPoint(cx: number, cy: number, radius: number, angle: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    x: cx + radius * Math.cos(rad),
    y: cy + radius * Math.sin(rad),
  };
}

/** 饼图/环图弧段；单值 = 整圆。 */
export function pieArcs(
  values: number[],
  cx: number,
  cy: number,
  radius: number,
  innerRadius = 0,
): KPieArc[] {
  const valid = values.map(value => (Number.isFinite(value) && value > 0 ? value : 0));
  const total = valid.reduce((sum, value) => sum + value, 0);
  if (!total) return [];
  let start = 0;
  return valid.map((value, index) => {
    const percent = value / total;
    const end = start + percent * 360;
    const startAngle = start;
    const endAngle = end;
    const outerStart = polarPoint(cx, cy, radius, startAngle);
    const outerEnd = polarPoint(cx, cy, radius, endAngle);
    const largeArc = endAngle - startAngle > 180 ? 1 : 0;
    let path = '';
    if (percent >= 0.9999) {
      path = innerRadius > 0
        ? `M${cx - radius} ${cy} A${radius} ${radius} 0 1 1 ${cx + radius} ${cy} A${radius} ${radius} 0 1 1 ${cx - radius} ${cy} Z M${cx - innerRadius} ${cy} A${innerRadius} ${innerRadius} 0 1 0 ${cx + innerRadius} ${cy} A${innerRadius} ${innerRadius} 0 1 0 ${cx - innerRadius} ${cy} Z`
        : `M${cx - radius} ${cy} A${radius} ${radius} 0 1 1 ${cx + radius} ${cy} A${radius} ${radius} 0 1 1 ${cx - radius} ${cy} Z`;
    } else if (innerRadius > 0) {
      const innerStart = polarPoint(cx, cy, innerRadius, endAngle);
      const innerEnd = polarPoint(cx, cy, innerRadius, startAngle);
      path = [
        `M${outerStart.x} ${outerStart.y}`,
        `A${radius} ${radius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y}`,
        `L${innerStart.x} ${innerStart.y}`,
        `A${innerRadius} ${innerRadius} 0 ${largeArc} 0 ${innerEnd.x} ${innerEnd.y}`,
        'Z',
      ].join(' ');
    } else {
      path = `M${cx} ${cy} L${outerStart.x} ${outerStart.y} A${radius} ${radius} 0 ${largeArc} 1 ${outerEnd.x} ${outerEnd.y} Z`;
    }
    start = end;
    return { index, path, startAngle, endAngle, percent };
  });
}