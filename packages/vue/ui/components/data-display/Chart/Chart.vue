<template>
  <div
    data-part="root"
    class="k-chart"
    :class="[`k-chart--${type}`, `k-chart--${size}`, classNames?.root]"
    :style="styles?.root"
  >
    <slot
      v-if="$slots.chart"
      name="chart"
      :type="type"
      :categories="categories"
      :series="normalizedSeries"
      :data="pieValues"
      :domain="domain"
      :width="WIDTH"
      :height="HEIGHT"
    />

    <div v-else-if="empty" data-part="empty" class="k-chart__empty" :class="classNames?.empty" :style="styles?.empty">
      <slot name="empty">{{ emptyText }}</slot>
    </div>

    <template v-else>
      <svg
        data-part="svg"
        class="k-chart__svg"
        :class="classNames?.svg"
        :style="[svgStyle, styles?.svg]"
        :viewBox="`0 0 ${WIDTH} ${HEIGHT}`"
        :aria-label="ariaLabel"
        role="img"
      >
        <template v-if="type !== 'pie'">
          <g v-if="showGrid" data-part="grid" class="k-chart__grid" :class="classNames?.grid" :style="styles?.grid">
            <template v-for="tick in domain.ticks" :key="tick">
              <line
                :x1="PAD.left"
                :x2="WIDTH - PAD.right"
                :y1="yFor(tick)"
                :y2="yFor(tick)"
                class="k-chart__grid-line"
              />
              <text
                :x="PAD.left - 8"
                :y="yFor(tick) + 4"
                class="k-chart__axis-label"
                text-anchor="end"
              >{{ formatTick(tick) }}</text>
            </template>
          </g>

          <g data-part="axis" class="k-chart__axis" :class="classNames?.axis" :style="styles?.axis">
            <template v-for="(category, index) in categories" :key="category">
              <text
                v-if="showLabels && isLabelVisible(index)"
                :x="xForLabel(index)"
                :y="HEIGHT - 12"
                class="k-chart__x-label"
                text-anchor="middle"
              >{{ category }}</text>
            </template>
          </g>

          <g v-if="type === 'line'" data-part="line" class="k-chart__lines" :class="classNames?.lines" :style="styles?.lines">
            <template v-for="(item, seriesIndex) in lineSeries" :key="item.name ?? seriesIndex">
              <path
                v-if="area && item.points.length"
                :d="areaPath(item.points, yFor(Math.max(domain.min, 0)), smooth)"
                class="k-chart__area"
                :style="{ fill: item.color, opacity: 0.12 }"
              />
              <path
                :d="linePath(item.points, smooth)"
                class="k-chart__line"
                :style="{ stroke: item.color }"
              />
              <circle
                v-for="(point, pointIndex) in item.points"
                :key="`${seriesIndex}-${pointIndex}`"
                class="k-chart__dot"
                :cx="point.x"
                :cy="point.y"
                r="3.5"
                :style="{ fill: item.color }"
                tabindex="0"
                role="button"
                :aria-label="`${item.name ?? '数据'} ${categories[pointIndex]}：${point.value}`"
                @click="emitPoint(seriesIndex, pointIndex, point.value)"
                @keydown.enter.prevent="emitPoint(seriesIndex, pointIndex, point.value)"
                @keydown.space.prevent="emitPoint(seriesIndex, pointIndex, point.value)"
              />
            </template>
          </g>

          <g v-else-if="type === 'bar'" data-part="bars" class="k-chart__bars" :class="classNames?.bars" :style="styles?.bars">
            <template v-for="(item, seriesIndex) in normalizedSeries" :key="item.name ?? seriesIndex">
              <rect
                v-for="(value, index) in item.data"
                :key="`${seriesIndex}-${index}`"
                class="k-chart__bar"
                :class="{ 'is-negative': value < 0 }"
                :x="barGeometry(seriesIndex, index).x"
                :y="barGeometry(seriesIndex, index).y"
                :width="barGeometry(seriesIndex, index).width"
                :height="barGeometry(seriesIndex, index).height"
                :rx="2"
                :style="{ fill: item.color }"
                tabindex="0"
                role="button"
                :aria-label="`${item.name ?? '数据'} ${categories[index]}：${value}`"
                @click="emitPoint(seriesIndex, index, value)"
                @keydown.enter.prevent="emitPoint(seriesIndex, index, value)"
                @keydown.space.prevent="emitPoint(seriesIndex, index, value)"
              />
            </template>
          </g>
        </template>

        <g v-else data-part="pie" class="k-chart__pie" :class="classNames?.pie" :style="styles?.pie">
          <path
            v-for="(arc, index) in arcs"
            :key="index"
            class="k-chart__arc"
            :d="arc.path"
            :style="{ fill: colorAt(index) }"
            tabindex="0"
            role="button"
            :aria-label="`${categories[index] ?? `第 ${index + 1} 项`}：${pieValues[index]}`"
            @click="emitPoint(0, index, pieValues[index])"
            @keydown.enter.prevent="emitPoint(0, index, pieValues[index])"
            @keydown.space.prevent="emitPoint(0, index, pieValues[index])"
          />
        </g>
      </svg>

      <div v-if="showLegend && legendItems.length" data-part="legend" class="k-chart__legend" :class="classNames?.legend" :style="styles?.legend">
        <slot name="legend" :items="legendItems">
          <span v-for="item in legendItems" :key="item.label" class="k-chart__legend-item">
            <span class="k-chart__legend-dot" :style="{ background: item.color }" />
            {{ item.label }}
          </span>
        </slot>
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';
import { areaPath, linePath, niceDomain, pieArcs } from '../../../utils/chart';

defineOptions({ name: 'KChart' });

export type KChartType = 'line' | 'bar' | 'pie';
export type KChartSize = 'sm' | 'md' | 'lg';
export interface KChartSeries {
  name?: string;
  data: number[];
  color?: string;
}

type ChartPart =
  | 'root' | 'svg' | 'grid' | 'axis' | 'lines' | 'bars' | 'pie'
  | 'legend' | 'empty';

interface KChartProps {
  type?: KChartType;
  size?: KChartSize;
  categories?: string[];
  series?: KChartSeries[];
  data?: number[];
  colors?: string[];
  height?: number;
  smooth?: boolean;
  area?: boolean;
  showGrid?: boolean;
  showLegend?: boolean;
  showLabels?: boolean;
  innerRadius?: number;
  emptyText?: string;
  ariaLabel?: string;
  classNames?: Partial<Record<ChartPart, string>>;
  styles?: Partial<Record<ChartPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KChartProps>(), {
  type: 'line',
  size: 'md',
  categories: () => [],
  series: () => [],
  data: () => [],
  colors: () => [
    'var(--k-color-primary)',
    'var(--k-color-success)',
    'var(--k-color-warning)',
    'var(--k-color-error)',
    '#8b5cf6',
    '#14b8a6',
    '#f97316',
    '#64748b',
  ],
  height: 280,
  smooth: false,
  area: false,
  showGrid: true,
  showLegend: true,
  showLabels: true,
  innerRadius: 0.55,
  emptyText: '暂无数据',
  ariaLabel: '图表',
});

const emit = defineEmits<{
  pointClick: [payload: {
    seriesIndex: number;
    pointIndex: number;
    category: string;
    value: number;
    seriesName?: string;
  }];
}>();

const WIDTH = 640;
const HEIGHT = 320;
const PAD = { top: 20, right: 20, bottom: 36, left: 48 };
const INNER_WIDTH = WIDTH - PAD.left - PAD.right;
const INNER_HEIGHT = HEIGHT - PAD.top - PAD.bottom;

const categories = computed(() => {
  if (props.categories.length) return props.categories;
  const length = props.type === 'pie'
    ? Math.max(props.data.length, 0)
    : Math.max(props.series[0]?.data.length ?? 0, props.data.length, 0);
  return Array.from({ length }, (_, index) => String(index + 1));
});

const normalizedSeries = computed<KChartSeries[]>(() => {
  if (props.type === 'pie') return [];
  const source = props.series.length
    ? props.series
    : props.data.length
      ? [{ name: '数据', data: props.data }]
      : [];
  return source.map((item, index) => ({
    ...item,
    color: item.color ?? colorAt(index),
  }));
});

const pieValues = computed(() => {
  if (props.type !== 'pie') return [];
  if (props.data.length) return props.data;
  return props.series[0]?.data ?? [];
});

const domain = computed(() =>
  niceDomain(
    props.type === 'pie' ? [] : normalizedSeries.value.flatMap(item => item.data),
    { includeZero: props.type === 'bar', tickCount: 5 },
  ),
);

const empty = computed(() => {
  if (props.type === 'pie') return !pieValues.value.some(value => Number.isFinite(value) && value > 0);
  return !categories.value.length || !normalizedSeries.value.length
    || !normalizedSeries.value.some(item => item.data.some(value => Number.isFinite(value)));
});

const lineSeries = computed(() =>
  normalizedSeries.value.map(item => ({
    ...item,
    points: categories.value.map((category, index) => {
      const value = Number.isFinite(item.data[index]) ? item.data[index] : 0;
      return { x: xForLine(index), y: yFor(value), value, category };
    }),
  })),
);

const arcs = computed(() => pieArcs(pieValues.value, WIDTH / 2, HEIGHT / 2, Math.min(WIDTH, HEIGHT) * 0.34, Math.min(WIDTH, HEIGHT) * 0.34 * props.innerRadius));

const legendItems = computed(() => {
  if (props.type === 'pie') {
    return categories.value.map((label, index) => ({ label, color: colorAt(index) })).filter((_, index) => pieValues.value[index] > 0);
  }
  return normalizedSeries.value.map((item, index) => ({
    label: item.name || `系列 ${index + 1}`,
    color: item.color ?? colorAt(index),
  }));
});

const svgStyle = computed<CSSProperties>(() => ({ height: `${Math.max(props.height, 120)}px` }));

function colorAt(index: number) {
  return props.colors[index % props.colors.length];
}

function yFor(value: number) {
  const { min, max } = domain.value;
  if (max === min) return PAD.top + INNER_HEIGHT / 2;
  return PAD.top + ((max - value) / (max - min)) * INNER_HEIGHT;
}

function xForLine(index: number) {
  if (categories.value.length <= 1) return PAD.left + INNER_WIDTH / 2;
  return PAD.left + (index / (categories.value.length - 1)) * INNER_WIDTH;
}

function xForLabel(index: number) {
  return props.type === 'line' ? xForLine(index) : xForBar(index);
}

function xForBar(index: number) {
  return PAD.left + ((index + 0.5) / Math.max(categories.value.length, 1)) * INNER_WIDTH;
}

function barGeometry(seriesIndex: number, index: number) {
  const count = Math.max(categories.value.length, 1);
  const band = INNER_WIDTH / count;
  const group = band * 0.66;
  const seriesCount = Math.max(normalizedSeries.value.length, 1);
  const width = Math.max(group / seriesCount - 2, 1);
  const x = PAD.left + index * band + (band - group) / 2 + seriesIndex * (group / seriesCount);
  const value = normalizedSeries.value[seriesIndex]?.data[index] ?? 0;
  const zeroY = yFor(0);
  const valueY = yFor(value);
  return {
    x,
    width,
    y: Math.min(zeroY, valueY),
    height: Math.max(Math.abs(zeroY - valueY), 1),
  };
}

function isLabelVisible(index: number) {
  const step = Math.ceil(categories.value.length / 8);
  return index % Math.max(step, 1) === 0;
}

function formatTick(value: number) {
  if (Math.abs(value) >= 10000) return `${Number((value / 10000).toFixed(1))}万`;
  return String(value);
}

function emitPoint(seriesIndex: number, pointIndex: number, value: number) {
  const series = normalizedSeries.value[seriesIndex];
  emit('pointClick', {
    seriesIndex,
    pointIndex,
    category: categories.value[pointIndex] ?? '',
    value,
    seriesName: series?.name,
  });
}
</script>

<style>
.k-chart {
  --k-chart-font-size: 11px;

  display: flex;
  width: 100%;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
  color: var(--k-color-text);
  font-family: var(--k-font-family);
}
.k-chart--sm { --k-chart-font-size: 10px; }
.k-chart--lg { --k-chart-font-size: 12px; }
.k-chart__svg {
  display: block;
  width: 100%;
  overflow: visible;
}
.k-chart__grid-line {
  stroke: var(--k-color-border-secondary);
  stroke-dasharray: 3 3;
  stroke-width: 1;
}
.k-chart__axis-label,
.k-chart__x-label {
  fill: var(--k-color-text-tertiary);
  font-family: var(--k-font-family);
  font-size: var(--k-chart-font-size);
}
.k-chart__line {
  fill: none;
  stroke-width: 2.2;
  stroke-linecap: round;
  stroke-linejoin: round;
}
.k-chart__dot {
  stroke: var(--k-color-bg-container);
  stroke-width: 1.5;
  cursor: pointer;
  outline: none;
}
.k-chart__dot:hover,
.k-chart__dot:focus {
  stroke: var(--k-color-text);
  stroke-width: 2;
}
.k-chart__bar {
  cursor: pointer;
  outline: none;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-chart__bar:hover,
.k-chart__bar:focus {
  opacity: 0.8;
}
.k-chart__arc {
  stroke: var(--k-color-bg-container);
  stroke-width: 2;
  cursor: pointer;
  outline: none;
}
.k-chart__arc:hover,
.k-chart__arc:focus {
  opacity: 0.86;
}
.k-chart__legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 6px 14px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
.k-chart__legend-item {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}
.k-chart__legend-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
}
.k-chart__empty {
  display: flex;
  min-height: 180px;
  align-items: center;
  justify-content: center;
  border: 1px dashed var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
</style>