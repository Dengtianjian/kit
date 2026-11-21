<template>
  <div
    data-part="root"
    class="k-chart"
    :class="[`k-chart--${size}`, `k-chart--${type}`, { 'is-loading': loading }, classNames?.root]"
    :style="styles?.root"
    role="img"
    :aria-label="ariaLabel || `${type} 图表`"
  >
    <div
      v-if="loading"
      data-part="skeleton"
      class="k-chart__skeleton"
      :class="classNames?.skeleton"
      :style="styles?.skeleton"
    />
    <div
      v-else-if="!hasData"
      data-part="empty"
      class="k-chart__empty"
      :class="classNames?.empty"
      :style="styles?.empty"
    >
      <slot name="empty">{{ emptyText }}</slot>
    </div>

    <slot
      v-else
      name="chart"
      :series="normalizedSeries"
      :categories="categoryList"
      :width="WIDTH"
      :height="height"
      :palette="palette"
    >
      <div data-part="body" class="k-chart__body" :class="classNames?.body" :style="styles?.body">
        <svg
          data-part="canvas"
          class="k-chart__canvas"
          :class="classNames?.canvas"
          :style="styles?.canvas"
          :viewBox="`0 0 ${WIDTH} ${height}`"
          preserveAspectRatio="xMidYMid meet"
          @pointermove="onPointerMove"
          @pointerleave="hovered = null"
        >
          <g v-if="isCartesian" data-part="grid" class="k-chart__grid" :class="classNames?.grid" :style="styles?.grid">
            <line
              v-for="tick in domain.ticks"
              :key="`grid-${tick}`"
              :x1="pad.left"
              :x2="WIDTH - pad.right"
              :y1="yScale(tick)"
              :y2="yScale(tick)"
            />
          </g>

          <g v-if="isCartesian" data-part="axis" class="k-chart__axis" :class="classNames?.axis" :style="styles?.axis">
            <text
              v-for="tick in domain.ticks"
              :key="`tick-${tick}`"
              :x="pad.left - 8"
              :y="yScale(tick) + 4"
              text-anchor="end"
            >{{ formatValue(tick) }}</text>
            <text
              v-for="(label, index) in visibleCategories"
              :key="`label-${index}`"
              :x="xLabel(index)"
              :y="height - 8"
              text-anchor="middle"
            >{{ label }}</text>
          </g>

          <g v-if="type === 'pie' || type === 'donut'" data-part="pie" class="k-chart__pie">
            <path
              v-for="(arc, index) in arcs"
              :key="`arc-${index}`"
              :d="arc.path"
              :fill="colorAt(index)"
              :class="['k-chart__arc', { 'is-active': hovered === index }]"
              @pointerenter="onPieEnter(index)"
              @pointerleave="hovered = null"
              @click="onPointClick(index)"
            />
            <template v-if="type === 'donut'">
              <text class="k-chart__donut-value" :x="WIDTH / 2" :y="height / 2 - 4" text-anchor="middle">
                {{ formatValue(totalValue) }}
              </text>
              <text class="k-chart__donut-label" :x="WIDTH / 2" :y="height / 2 + 18" text-anchor="middle">合计</text>
            </template>
          </g>

          <g v-if="type === 'bar'" data-part="bars" class="k-chart__bars">
            <g v-for="(series, sIndex) in normalizedSeries" :key="`bar-${series.name}-${sIndex}`">
              <rect
                v-for="(value, index) in series.data"
                :key="`bar-${sIndex}-${index}`"
                :x="barX(index, sIndex)"
                :y="yScale(Math.max(domain.min, value))"
                :width="barWidth"
                :height="Math.max(0, yScale(domain.min) - yScale(Math.max(domain.min, value)))"
                :rx="barRadius"
                :fill="seriesColor(sIndex)"
                :class="['k-chart__bar', { 'is-active': hovered === index }]"
                @click="onPointClick(index)"
              />
            </g>
          </g>

          <g v-if="type === 'line' || type === 'area'" data-part="lines" class="k-chart__lines">
            <template v-for="(series, sIndex) in normalizedSeries" :key="`line-${series.name}-${sIndex}`">
              <path
                v-if="type === 'area'"
                :d="areaPathFor(series)"
                :fill="seriesColor(sIndex)"
                fill-opacity="0.12"
                stroke="none"
              />
              <path
                :d="linePathFor(series)"
                fill="none"
                :stroke="seriesColor(sIndex)"
                :stroke-width="hovered === null ? 2 : 2"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
              <circle
                v-for="(point, index) in pointsFor(series)"
                :key="`dot-${sIndex}-${index}`"
                :cx="point[0]"
                :cy="point[1]"
                :r="hovered === index ? 4.5 : 2.5"
                :fill="seriesColor(sIndex)"
                class="k-chart__dot"
                @click="onPointClick(index)"
              />
            </template>
          </g>

          <line
            v-if="isCartesian && hovered !== null"
            class="k-chart__guide"
            :x1="xLabel(hovered)"
            :x2="xLabel(hovered)"
            :y1="pad.top"
            :y2="height - pad.bottom"
          />
        </svg>

        <div
          v-if="tooltip"
          data-part="tooltip"
          class="k-chart__tooltip"
          :class="classNames?.tooltip"
          :style="[tooltipStyle, styles?.tooltip]"
          role="status"
        >
          <div class="k-chart__tooltip-title">{{ tooltip.title }}</div>
          <div
            v-for="row in tooltip.rows"
            :key="row.name"
            class="k-chart__tooltip-row"
          >
            <span class="k-chart__swatch" :style="{ background: row.color }" />
            <span class="k-chart__tooltip-name">{{ row.name }}</span>
            <strong class="k-chart__tooltip-value">{{ row.value }}</strong>
          </div>
        </div>
      </div>
    </slot>

    <div
      v-if="showLegend && hasData && !loading"
      data-part="legend"
      class="k-chart__legend"
      :class="classNames?.legend"
      :style="styles?.legend"
    >
      <span
        v-for="(item, index) in legendItems"
        :key="`legend-${item.name}-${index}`"
        class="k-chart__legend-item"
      >
        <span class="k-chart__swatch" :style="{ background: item.color }" aria-hidden="true" />
        {{ item.name }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CSSProperties } from 'vue';
import { areaPath, linePath, niceDomain, pieArcs, formatChartValue } from '../../utils/chart';
import type { KChartPoint, KChartSeries } from '../../utils/chart';

defineOptions({ name: 'KChart' });

export type KChartType = 'line' | 'bar' | 'area' | 'pie' | 'donut';
export type KChartSize = 'sm' | 'md' | 'lg';

type ChartPart = 'root' | 'body' | 'canvas' | 'axis' | 'grid' | 'legend' | 'tooltip' | 'empty' | 'skeleton';

interface KChartProps {
  type?: KChartType;
  data?: number[];
  series?: KChartSeries[];
  categories?: string[];
  colors?: string[];
  width?: number;
  height?: number;
  min?: number;
  max?: number;
  showAxis?: boolean;
  showGrid?: boolean;
  showLegend?: boolean;
  smooth?: boolean;
  donut?: boolean;
  gapDegree?: number;
  valueFormatter?: (value: number) => string;
  emptyText?: string;
  loading?: boolean;
  size?: KChartSize;
  ariaLabel?: string;
  classNames?: Partial<Record<ChartPart, string>>;
  styles?: Partial<Record<ChartPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KChartProps>(), {
  type: 'line',
  data: () => [],
  series: () => [],
  categories: () => [],
  colors: undefined,
  width: 640,
  height: 280,
  min: undefined,
  max: undefined,
  showAxis: true,
  showGrid: true,
  showLegend: true,
  smooth: true,
  donut: false,
  gapDegree: 2,
  valueFormatter: undefined,
  emptyText: '暂无数据',
  loading: false,
  size: 'md',
  ariaLabel: undefined,
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{
  pointClick: [index: number, item: { category: string; value: number; series: string }];
}>();

const DEFAULT_COLORS = [
  'var(--k-color-primary)',
  'var(--k-color-success)',
  'var(--k-color-warning)',
  'var(--k-color-error)',
  'var(--k-color-info)',
  'var(--k-color-text-tertiary)',
];

const WIDTH = computed(() => Math.max(240, props.width || 640));
const isPie = computed(() => props.type === 'pie' || props.type === 'donut');
const isDonut = computed(() => props.type === 'donut' || props.donut);
const isCartesian = computed(() => !isPie.value);
const hovered = ref<number | null>(null);

const normalizedSeries = computed<KChartSeries[]>(() => {
  const source = props.series.length
    ? props.series
    : [{ name: '系列 1', data: props.data }];
  return source.map((item) => ({
    ...item,
    data: (item.data ?? []).map((value) => (Number.isFinite(value) ? value : 0)),
  }));
});

const palette = computed(() => (props.colors?.length ? props.colors : DEFAULT_COLORS));

const categoryList = computed(() => {
  const maxLength = Math.max(0, ...normalizedSeries.value.map((item) => item.data.length));
  return Array.from({ length: maxLength }, (_, index) => props.categories[index] ?? String(index + 1));
});

const flatValues = computed(() => normalizedSeries.value.flatMap((item) => item.data));
const totalValue = computed(() => flatValues.value.reduce((sum, value) => sum + value, 0));
const hasData = computed(() => flatValues.value.some((value) => value > 0) || flatValues.value.some((value) => value < 0));

const domain = computed(() =>
  niceDomain(flatValues.value, {
    min: props.min,
    max: props.max,
    count: props.size === 'sm' ? 4 : 5,
    zeroBase: props.type !== 'line' && props.type !== 'area',
  }),
);

const pad = computed(() =>
  isPie.value
    ? { top: 8, right: 8, bottom: 8, left: 8 }
    : {
        top: 16,
        right: 16,
        bottom: props.showAxis ? 30 : 12,
        left: props.showAxis ? 46 : 12,
      },
);

const plotWidth = computed(() => WIDTH.value - pad.value.left - pad.value.right);
const plotHeight = computed(() => props.height - pad.value.top - pad.value.bottom);

function yScale(value: number): number {
  const span = domain.value.max - domain.value.min || 1;
  return pad.value.top + plotHeight.value * (1 - (value - domain.value.min) / span);
}

function xScale(index: number): number {
  const count = categoryList.value.length;
  if (count <= 1) return pad.value.left + plotWidth.value / 2;
  return pad.value.left + (index / (count - 1)) * plotWidth.value;
}

function xLabel(index: number): number {
  return xScale(index);
}

const bandWidth = computed(() => plotWidth.value / Math.max(1, categoryList.value.length));
const groupWidth = computed(() => bandWidth.value * 0.62);
const barWidth = computed(() => groupWidth.value / Math.max(1, normalizedSeries.value.length));
const barRadius = computed(() => Math.min(4, barWidth.value / 2));

function barX(index: number, seriesIndex: number): number {
  const center = pad.value.left + bandWidth.value * (index + 0.5);
  return center - groupWidth.value / 2 + seriesIndex * barWidth.value;
}

function seriesColor(index: number): string {
  return normalizedSeries.value[index]?.color ?? palette.value[index % palette.value.length];
}

function colorAt(index: number): string {
  return palette.value[index % palette.value.length];
}

function pointsFor(series: KChartSeries): KChartPoint[] {
  return series.data.map((value, index) => [xScale(index), yScale(value)] as KChartPoint);
}

function linePathFor(series: KChartSeries): string {
  return linePath(pointsFor(series), props.smooth);
}

function areaPathFor(series: KChartSeries): string {
  return areaPath(pointsFor(series), yScale(Math.max(domain.value.min, 0)), props.smooth);
}

const arcs = computed(() =>
  pieArcs(
    normalizedSeries.value[0]?.data ?? [],
    {
      cx: WIDTH.value / 2,
      cy: props.height / 2,
      radius: Math.max(24, Math.min(plotWidth.value, plotHeight.value) / 2 - 6),
      innerRadius: isDonut.value ? Math.max(16, Math.min(plotWidth.value, plotHeight.value) / 2 * 0.62) : 0,
      gapDegree: props.gapDegree,
    },
  ),
);

const visibleCategories = computed(() => {
  const list = categoryList.value;
  const step = Math.ceil(list.length / 8);
  return list.map((label, index) => (index % step === 0 ? label : ''));
});

const legendItems = computed(() => {
  if (isPie.value) {
    return (normalizedSeries.value[0]?.data ?? []).map((_, index) => ({
      name: categoryList.value[index] ?? String(index + 1),
      color: colorAt(index),
    }));
  }
  return normalizedSeries.value.map((item, index) => ({
    name: item.name,
    color: seriesColor(index),
  }));
});

function formatValue(value: number): string {
  return formatChartValue(value, props.valueFormatter);
}

interface ChartTooltip {
  title: string;
  rows: { name: string; value: string; color: string }[];
  x: number;
  y: number;
}
const tooltipAnchor = ref<{ x: number; y: number } | null>(null);
const tooltip = computed<ChartTooltip | null>(() => {
  if (hovered.value === null) return null;
  const index = hovered.value;
  if (isPie.value) {
    const value = normalizedSeries.value[0]?.data[index] ?? 0;
    const total = totalValue.value || 1;
    return {
      title: categoryList.value[index] ?? String(index + 1),
      rows: [{ name: '占比', value: `${((value / total) * 100).toFixed(1)}%`, color: colorAt(index) }],
      x: tooltipAnchor.value?.x ?? 50,
      y: tooltipAnchor.value?.y ?? 20,
    };
  }
  return {
    title: categoryList.value[index] ?? String(index + 1),
    rows: normalizedSeries.value.map((series, seriesIndex) => ({
      name: series.name,
      value: formatValue(series.data[index] ?? 0),
      color: seriesColor(seriesIndex),
    })),
    x: tooltipAnchor.value?.x ?? 50,
    y: tooltipAnchor.value?.y ?? 20,
  };
});

const tooltipStyle = computed<CSSProperties>(() => {
  if (!tooltip.value) return {};
  const x = Math.min(88, Math.max(8, (tooltip.value.x / WIDTH.value) * 100));
  const y = Math.min(86, Math.max(4, (tooltip.value.y / props.height) * 100));
  return {
    left: `${x}%`,
    top: `${y}%`,
  };
});

function onPointerMove(event: PointerEvent) {
  if (!isCartesian.value) return;
  const svg = event.currentTarget as SVGSVGElement;
  const rect = svg.getBoundingClientRect();
  if (!rect.width) return;
  const localX = ((event.clientX - rect.left) / rect.width) * WIDTH.value;
  const count = categoryList.value.length;
  if (!count) return;
  let index: number;
  if (props.type === 'bar') {
    index = Math.floor((localX - pad.value.left) / bandWidth.value);
  } else {
    index = Math.round(((localX - pad.value.left) / Math.max(1, plotWidth.value)) * Math.max(1, count - 1));
  }
  index = Math.min(count - 1, Math.max(0, index));
  hovered.value = index;
  const x = props.type === 'bar' ? pad.value.left + bandWidth.value * (index + 0.5) : xScale(index);
  const topValue = Math.max(...normalizedSeries.value.map((series) => series.data[index] ?? domain.value.min));
  tooltipAnchor.value = { x, y: yScale(topValue) };
}

function onPointClick(index: number) {
  hovered.value = index;
  const item = normalizedSeries.value[0];
  emit('pointClick', index, {
    category: categoryList.value[index] ?? String(index + 1),
    value: item?.data[index] ?? 0,
    series: item?.name ?? '',
  });
}

function onPieEnter(index: number) {
  hovered.value = index;
  const arc = arcs.value[index];
  if (arc) tooltipAnchor.value = { x: arc.labelX, y: arc.labelY };
}
</script>

<style>
.k-chart {
  --k-chart-height: 280px;
  --k-chart-axis-color: var(--k-color-text-tertiary);
  --k-chart-grid-color: var(--k-color-border-secondary);
  --k-chart-font-size: var(--k-font-size-sm);
  --k-chart-tooltip-bg: var(--k-color-bg-elevated);

  position: relative;
  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  color: var(--k-color-text);
  font-size: var(--k-chart-font-size);
}
.k-chart--sm { --k-chart-font-size: var(--k-font-size-sm); }
.k-chart--lg { --k-chart-font-size: var(--k-font-size); }
.k-chart__body {
  position: relative;
  width: 100%;
  min-width: 0;
}
.k-chart__canvas {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
  font-family: var(--k-font-family);
}
.k-chart__grid line {
  stroke: var(--k-chart-grid-color);
  stroke-width: 1;
  stroke-dasharray: 3 4;
}
.k-chart__axis text {
  fill: var(--k-chart-axis-color);
  font-size: 11px;
}
.k-chart__bar {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
  cursor: pointer;
}
.k-chart__bar.is-active,
.k-chart__arc.is-active {
  opacity: 0.82;
}
.k-chart__arc {
  stroke: var(--k-color-bg-container);
  stroke-width: 1;
  cursor: pointer;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-chart__dot {
  cursor: pointer;
  transition: r var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-chart__guide {
  stroke: var(--k-color-border);
  stroke-width: 1;
  stroke-dasharray: 3 3;
}
.k-chart__donut-value {
  fill: var(--k-color-text);
  font-size: 20px;
  font-weight: var(--k-font-weight-strong);
}
.k-chart__donut-label {
  fill: var(--k-color-text-tertiary);
  font-size: 11px;
}
.k-chart__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 6px 16px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
.k-chart__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}
.k-chart__swatch {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 2px;
}
.k-chart__tooltip {
  position: absolute;
  z-index: var(--k-z-index-popover);
  min-width: 120px;
  transform: translate(-50%, -100%);
  padding: 8px 10px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-chart-tooltip-bg);
  box-shadow: var(--k-box-shadow-secondary);
  color: var(--k-color-text);
  font-size: var(--k-font-size-sm);
  pointer-events: none;
}
.k-chart__tooltip-title {
  margin-bottom: 4px;
  color: var(--k-color-text-secondary);
}
.k-chart__tooltip-row {
  display: flex;
  align-items: center;
  gap: 6px;
  line-height: 20px;
}
.k-chart__tooltip-name {
  flex: auto;
  color: var(--k-color-text-secondary);
}
.k-chart__tooltip-value {
  font-weight: var(--k-font-weight-strong);
  font-variant-numeric: tabular-nums;
}
.k-chart__empty {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 160px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-chart__skeleton {
  height: var(--k-chart-height);
  border-radius: var(--k-border-radius);
  background: linear-gradient(
    90deg,
    var(--k-color-fill-secondary),
    var(--k-color-fill),
    var(--k-color-fill-secondary)
  );
  background-size: 200% 100%;
  animation: k-chart-shimmer 1.2s linear infinite;
}
@keyframes k-chart-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .k-chart__skeleton { animation: none; }
  .k-chart__bar,
  .k-chart__arc,
  .k-chart__dot { transition: none; }
}
</style>
