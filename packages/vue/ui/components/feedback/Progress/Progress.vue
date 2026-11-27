<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <div
    v-else
    v-bind="rootAttrs"
    class="k-progress"
    :class="[
      `k-progress--${type}`,
      `k-progress--${size}`,
      `k-progress--${effectiveStatus}`,
      `is-cap-${strokeLinecap}`,
      {
        'is-active': effectiveStatus === 'active',
        'is-with-info': showInfo,
        'is-no-track': !showTrack,
        'is-with-items': hasDefinedItems,
        'is-stack-end': hasItems && itemsStack === 'end',
        'is-info-left': lineInfoPosition === 'left',
        'is-info-inside': showInfo && lineInfoPosition === 'inside',
        'is-info-top': lineInfoPosition === 'top',
      },
      classNames?.root,
    ]"
    :style="[rootStyle, styles?.root]"
    role="progressbar"
    aria-valuemin="0"
    aria-valuemax="100"
    :aria-valuenow="percent"
    :aria-label="ariaLabel"
  >
    <div v-if="type === 'line'" data-part="track" class="k-progress__track" :class="classNames?.track" :style="styles?.track">
      <div
        data-part="bar"
        class="k-progress__bar"
        :class="classNames?.bar"
        :style="[{ width: `${percent}%` }, styles?.bar]"
      />
      <template v-if="hasDefinedItems">
        <div
          v-for="entry in itemLineEntries"
          :key="`item-${entry.index}`"
          class="k-progress__item"
          :class="{
            'is-first': entry.index === 0,
            'is-last': entry.index === itemLineEntries.length - 1,
            'has-next': entry.visible > 0 && entry.hasNext,
            'is-hidden': entry.visible <= 0,
          }"
          :style="{
            left: `${entry.start}%`,
            zIndex: itemsStack === 'end' ? entry.index + 1 : itemLineEntries.length - entry.index,
            '--k-progress-item-w': `${entry.visible}%`,
            background: paintOf(entry.stops) ?? entry.stops[0],
          }"
        />
      </template>
      <div
        v-if="!hasDefinedItems && visibleSuccessPercent > 0"
        data-part="success"
        class="k-progress__success"
        :class="classNames?.success"
        :style="[{ width: `${visibleSuccessPercent}%` }, styles?.success]"
      />
      <span
        v-if="showInfo && lineInfoPosition === 'inside'"
        data-part="info"
        class="k-progress__info k-progress__info--inside"
        :class="classNames?.info"
        :style="styles?.info"
      >
        <component :is="KProgressInfo" />
      </span>
    </div>

    <div
      v-else-if="type === 'steps'"
      data-part="steps"
      class="k-progress__steps"
      :class="classNames?.steps"
      :style="[{ gap: `${resolvedStepsGap}px` }, styles?.steps]"
    >
      <span
        v-for="i in stepCount"
        :key="i"
        class="k-progress__step"
        :class="[
          {
            'is-filled': i <= filledSteps,
            'is-success': !hasDefinedItems && i <= successSteps,
          },
          classNames?.step,
        ]"
        :style="[stepItemStyle(i), styles?.step]"
      />
    </div>

    <div
      v-else
      data-part="circle"
      class="k-progress__circle"
      :class="classNames?.circle"
      :style="styles?.circle"
    >
      <svg viewBox="0 0 100 100" class="k-progress__svg" aria-hidden="true">
        <defs v-if="barIsGradient || trailGradientStops || hasGradientItems">
          <linearGradient v-if="barIsGradient" :id="gradientId" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop
              v-for="(color, index) in barStops"
              :key="index"
              :offset="barStopOffset(index)"
              :stop-color="color"
            />
          </linearGradient>
          <linearGradient
            v-if="trailGradientStops"
            :id="trailGradientId"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="100%"
          >
            <stop
              v-for="(color, index) in trailGradientStops"
              :key="index"
              :offset="trailStopOffset(index)"
              :stop-color="color"
            />
          </linearGradient>
          <template v-for="entry in gradientEntries" :key="`item-gradient-${entry.index}`">
            <linearGradient
              v-if="entry.stops.length > 1"
              :id="itemGradientId(entry.index)"
              gradientUnits="userSpaceOnUse"
              x1="0"
              y1="0"
              x2="100"
              y2="100"
            >
              <stop
                v-for="(color, stopIndex) in entry.stops"
                :key="stopIndex"
                :offset="stopOffset(stopIndex, entry.stops.length)"
                :stop-color="color"
              />
            </linearGradient>
          </template>
        </defs>
        <template v-if="segmentCount > 0">
          <circle
            v-for="(seg, i) in segmentList"
            :key="i"
            class="k-progress__circle-segment"
            :class="{ 'is-filled': seg.filled, 'is-success': seg.success }"
            cx="50"
            cy="50"
            :r="radius"
            fill="none"
            :stroke-linecap="strokeLinecap"
            :stroke-dasharray="`${segmentArc} ${circumference}`"
            :transform="`rotate(${seg.angle} 50 50)`"
            :style="segmentPaint(seg)"
          />
        </template>
        <template v-else>
          <circle
            class="k-progress__circle-track"
            cx="50"
            cy="50"
            :r="radius"
            fill="none"
            :stroke-linecap="strokeLinecap"
            :stroke-dasharray="`${arcLength} ${circumference}`"
            :transform="circleTransform"
            :style="trailStrokeStyle"
          />
          <circle
            class="k-progress__circle-bar"
            cx="50"
            cy="50"
            :r="radius"
            fill="none"
            :stroke-linecap="strokeLinecap"
            :stroke-dasharray="`${arcLength} ${circumference}`"
            :stroke-dashoffset="dashOffset"
            :transform="circleTransform"
            :style="circleStrokeStyle"
          />
          <template v-if="hasItems">
            <circle
              v-for="entry in reversedItemArcEntries"
              :key="`item-${entry.index}`"
              class="k-progress__circle-item"
              cx="50"
              cy="50"
              :r="radius"
              fill="none"
              :stroke-linecap="strokeLinecap"
              :stroke-dasharray="`${itemArcFullLength(entry)} ${circumference}`"
              :stroke-dashoffset="itemArcDashOffset(entry)"
              :transform="itemArcEntryTransform(entry)"
              :class="{ 'is-hidden': entry.visible <= 0 }"
              :style="itemArcEntryStroke(entry)"
            />
          </template>
          <circle
            v-if="!hasDefinedItems && visibleSuccessPercent > 0"
            class="k-progress__circle-success"
            cx="50"
            cy="50"
            :r="radius"
            fill="none"
            :stroke-linecap="strokeLinecap"
            :stroke-dasharray="`${successArc} ${circumference}`"
            :stroke-dashoffset="0"
            :transform="circleTransform"
          />
        </template>
      </svg>
      <KTooltip v-if="showInfo && infoTooltip" :content="infoText" :distance="16">
        <template #trigger>
          <span data-part="info" class="k-progress__info" :class="classNames?.info" :style="styles?.info">
            <component :is="KProgressInfo" />
          </span>
        </template>
      </KTooltip>
      <span
        v-else-if="showInfo"
        data-part="info"
        class="k-progress__info"
        :class="classNames?.info"
        :style="styles?.info"
      >
        <component :is="KProgressInfo" />
      </span>
    </div>

    <span
      v-if="showInfo && type !== 'circle' && type !== 'dashboard' && lineInfoPosition !== 'inside'"
      data-part="info"
      class="k-progress__info"
      :class="classNames?.info"
      :style="styles?.info"
    >
      <component :is="KProgressInfo" />
    </span>
  </div>
</template>

<script setup lang="ts">
import { computed, h, useId, useSlots } from 'vue';
import type { CSSProperties, VNode, VNodeChild } from 'vue';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn } from '../../../composables/useCustomRender';
import KTooltip from '../../overlay/Tooltip/Tooltip.vue';

defineOptions({ name: 'KProgress' });

export type KProgressType = 'line' | 'circle' | 'dashboard' | 'steps';
export type KProgressStatus = 'normal' | 'active' | 'success' | 'exception' | 'warning';
export type KProgressSize = 'xs' | 'sm' | 'md' | 'lg';
export type KProgressInfoPosition = 'right' | 'left' | 'inside' | 'top';
export type KProgressLinecap = 'butt' | 'round' | 'square';
export type KProgressGapPosition = 'top' | 'right' | 'bottom' | 'left';
/** 单值单色；数组按顺序均匀分布为渐变（≥2 个颜色） */
export type KProgressColor = string | string[];
/** items 叠放方向：start = 前段压后段，end = 后段压前段 */
export type KProgressItemsStack = 'start' | 'end';
export interface KProgressItem {
  /** 该段宽度（百分比，按数组顺序累加） */
  percent: number;
  /** 段颜色：单值单色，数组为渐变，缺省使用内置色板 */
  color?: KProgressColor;
}
export type KProgressStrokeColor = KProgressColor;
type ProgressPart = 'root' | 'track' | 'bar' | 'success' | 'info' | 'circle' | 'steps' | 'step';

export interface KProgressRenderScope {
  percent: number;
  successPercent: number;
  type: KProgressType;
  status: KProgressStatus;
  size: KProgressSize;
  showInfo: boolean;
  infoText: string;
  strokeColor: KProgressStrokeColor | undefined;
  rootAttrs: Record<string, unknown>;
  slots: ReturnType<typeof useSlots>;
}

interface KProgressProps {
  percent?: number;
  successPercent?: number;
  type?: KProgressType;
  status?: KProgressStatus;
  size?: KProgressSize;
  showInfo?: boolean;
  /** 是否显示轨道（未填充部分） */
  showTrack?: boolean;
  infoPosition?: KProgressInfoPosition;
  infoTooltip?: boolean;
  strokeWidth?: number;
  /** 统一颜色：进度条与轨道（轨道自动浅色）；strokeColor / trailColor 优先 */
  color?: KProgressColor;
  /** 进度色：单值为单色，数组为渐变；优先于 color */
  strokeColor?: KProgressStrokeColor;
  strokeLinecap?: KProgressLinecap;
  /** 轨道色：单值为单色，数组为渐变；优先于 color 派生的轨道 */
  trailColor?: KProgressColor;
  /** items 叠放方向，默认前段压后段 */
  itemsStack?: KProgressItemsStack;
  /** 多进度叠加：按顺序累加的段数组，总和不超过 percent */
  items?: KProgressItem[];
  steps?: number;
  stepsGap?: number;
  /** 环形分段数（仅 circle，>=2 生效） */
  segments?: number;
  /** 环形分段可见间距（度） */
  segmentGap?: number;
  gapDegree?: number;
  gapPosition?: KProgressGapPosition;
  format?: (percent: number) => string;
  ariaLabel?: string;
  render?: KRenderFn<KProgressRenderScope>;
  classNames?: Partial<Record<ProgressPart, string>>;
  styles?: Partial<Record<ProgressPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KProgressProps>(), {
  percent: 0,
  successPercent: 0,
  type: 'line',
  status: 'normal',
  size: 'md',
  showInfo: true,
  showTrack: true,
  infoPosition: 'right',
  infoTooltip: false,
  strokeLinecap: 'round',
  steps: 5,
  stepsGap: 2,
  segments: 0,
  segmentGap: 6,
  itemsStack: 'start',
  ariaLabel: '进度',
});

const slots = useSlots();
const percent = computed(() => Math.min(100, Math.max(0, Number(props.percent) || 0)));
const successPercent = computed(() =>
  Math.min(100, Math.max(0, Number(props.successPercent) || 0)),
);
/* 成功段叠在主进度上，超过当前进度时按进度封顶 */
const visibleSuccessPercent = computed(() => Math.min(successPercent.value, percent.value));

interface KProgressItemSegment {
  start: number;
  end: number;
  color: string;
  stops: string[];
  /** 后面还有定义段（用于预加搭接长度） */
  hasNext: boolean;
}
const ITEM_COLORS = [
  'var(--k-color-primary)',
  'var(--k-color-success)',
  'var(--k-color-warning)',
  'var(--k-color-error)',
];
const itemSegments = computed<KProgressItemSegment[]>(() => {
  const raw = props.items ?? [];
  if (!raw.length) return [];
  const out: KProgressItemSegment[] = [];
  /* items 为显式多段：从 0 开始，percent 只负责截断 */
  let cursor = 0;
  raw.forEach((item, index) => {
    const width = Math.min(100, Math.max(0, Number(item?.percent) || 0));
    const start = cursor;
    const end = Math.min(percent.value, start + width);
    cursor = end;
    if (end > start) {
      const stops = normalizeStops(item?.color) ?? [ITEM_COLORS[index % ITEM_COLORS.length]];
      out.push({ start, end, color: stops[0], stops, hasNext: index < raw.length - 1 });
    }
  });
  return out;
});
const hasItems = computed(() => itemSegments.value.length > 0);
const hasDefinedItems = computed(() => (props.items?.length ?? 0) > 0);
/* 渐变按定义段生成，隐藏段也保留，收缩动画时颜色不丢 */
const gradientEntries = computed(() => {
  const raw = props.items ?? [];
  return raw
    .map((item, index) => ({
      index,
      stops: normalizeStops(item?.color) ?? [ITEM_COLORS[index % ITEM_COLORS.length]],
    }))
    .filter(entry => (Number(raw[entry.index]?.percent) || 0) > 0);
});
const hasGradientItems = computed(() => gradientEntries.value.some(entry => entry.stops.length > 1));
const itemEntryAt = (position: number) => {
  const index = itemSegments.value.findIndex(
    seg => position > seg.start && position <= seg.end,
  );
  return index >= 0 ? { index, seg: itemSegments.value[index] } : undefined;
};
/* start：反序绘制（前段在上）；end：顺序绘制（后段在上） */
const reversedItemSegments = computed(() => {
  const entries = itemSegments.value.map((seg, index) => ({ seg, index }));
  return props.itemsStack === 'end' ? entries : entries.reverse();
});

/* 环形 items 始终全部渲染，用 dashoffset 过渡实现增长动画 */
interface KProgressItemArcEntry {
  index: number;
  start: number;
  width: number;
  visible: number;
  stops: string[];
}
interface KProgressItemLineEntry extends KProgressItemArcEntry {
  hasNext: boolean;
}
const itemLineEntries = computed<KProgressItemLineEntry[]>(() => {
  const raw = props.items ?? [];
  const out: KProgressItemLineEntry[] = [];
  let cursor = 0;
  raw.forEach((item, index) => {
    const width = Math.min(100, Math.max(0, Number(item?.percent) || 0));
    const start = cursor;
    const end = Math.min(percent.value, start + width);
    cursor = start + width;
    if (width <= 0) return;
    out.push({
      index,
      start,
      width,
      visible: Math.max(0, end - start),
      stops: normalizeStops(item?.color) ?? [ITEM_COLORS[index % ITEM_COLORS.length]],
      hasNext: index < raw.length - 1,
    });
  });
  return out;
});
const itemArcEntries = computed<KProgressItemArcEntry[]>(() => {
  const raw = props.items ?? [];
  const out: KProgressItemArcEntry[] = [];
  let cursor = 0;
  raw.forEach((item, index) => {
    const width = Math.min(100, Math.max(0, Number(item?.percent) || 0));
    const start = cursor;
    const end = Math.min(percent.value, start + width);
    cursor = start + width;
    if (width <= 0) return;
    out.push({
      index,
      start,
      width,
      visible: Math.max(0, end - start),
      stops: normalizeStops(item?.color) ?? [ITEM_COLORS[index % ITEM_COLORS.length]],
    });
  });
  return out;
});
const reversedItemArcEntries = computed(() =>
  props.itemsStack === 'end' ? itemArcEntries.value : [...itemArcEntries.value].reverse(),
);
function itemArcFullLength(entry: KProgressItemArcEntry) {
  return arcLength.value * (entry.width / 100) + itemArcPad.value;
}
function itemArcDashOffset(entry: KProgressItemArcEntry) {
  const visible =
    entry.visible > 0 ? arcLength.value * (entry.visible / 100) + itemArcPad.value : 0;
  return itemArcFullLength(entry) - visible;
}
function itemArcEntryTransform(entry: KProgressItemArcEntry) {
  const padDeg = (itemArcPad.value / circumference.value) * 360;
  return `rotate(${startAngle.value + (360 - gap.value) * (entry.start / 100) - padDeg} 50 50)`;
}
function itemArcEntryStroke(entry: KProgressItemArcEntry): CSSProperties {
  return {
    stroke: entry.stops.length > 1 ? `url(#${itemGradientId(entry.index)})` : entry.stops[0],
  };
}
/* 圆头靠搭接实现：每段向左多画半线高，上层圆头压在下层上 */
const itemArcPad = computed(() => (props.strokeLinecap === 'round' ? strokeWidth.value / 2 : 0));
const effectiveStatus = computed<KProgressStatus>(() => {
  if (props.status !== 'normal') return props.status;
  return percent.value >= 100 ? 'success' : 'normal';
});
const infoText = computed(() => props.format?.(percent.value) ?? `${Math.round(percent.value)}%`);
const statusIcon = computed(() => {
  if (props.format) return null;
  if (effectiveStatus.value === 'success') return 'M3.5 8.4l2.9 2.9 6.1-6.1';
  if (effectiveStatus.value === 'exception') return 'M4.5 4.5l7 7M11.5 4.5l-7 7';
  return null;
});
const stepCount = computed(() => Math.max(1, Math.round(props.steps) || 1));
const filledSteps = computed(() => Math.round((percent.value / 100) * stepCount.value));
const successSteps = computed(() =>
  Math.min(filledSteps.value, Math.round((visibleSuccessPercent.value / 100) * stepCount.value)),
);
function stepItemStyle(index: number) {
  if (!hasItems.value) return undefined;
  const mid = ((index - 0.5) / stepCount.value) * 100;
  const entry = itemEntryAt(mid);
  return entry ? { background: paintOf(entry.seg.stops) ?? entry.seg.color } : undefined;
}
const resolvedStepsGap = computed(() => Math.max(0, Number(props.stepsGap) || 0));

const strokeWidth = computed(() => Math.min(Math.max(props.strokeWidth ?? 8, 0), 40));
const radius = computed(() => 50 - strokeWidth.value / 2);
const circumference = computed(() => 2 * Math.PI * radius.value);
const gap = computed(() => {
  if (props.type !== 'circle' && props.type !== 'dashboard') return 0;
  const raw = props.gapDegree ?? (props.type === 'dashboard' ? 75 : 0);
  return Math.min(360, Math.max(0, raw));
});
const arcLength = computed(() => circumference.value * (1 - gap.value / 360));
const dashOffset = computed(() => arcLength.value * (1 - percent.value / 100));
const successArc = computed(() => arcLength.value * (visibleSuccessPercent.value / 100));
const GAP_START: Record<KProgressGapPosition, number> = { top: -90, right: 0, bottom: 90, left: 180 };
const gapPosition = computed<KProgressGapPosition>(
  () => props.gapPosition ?? (props.type === 'dashboard' ? 'bottom' : 'top'),
);
const startAngle = computed(() => {
  if (!gap.value) return -90;
  return GAP_START[gapPosition.value] + gap.value / 2;
});
const circleTransform = computed(() => `rotate(${startAngle.value} 50 50)`);

function normalizeStops(value?: KProgressColor | null): string[] | null {
  if (!value) return null;
  const list = Array.isArray(value) ? value : [value];
  const stops = list.filter(color => typeof color === 'string' && color.trim().length > 0);
  return stops.length ? stops : null;
}
const colorStops = computed(() => normalizeStops(props.color));
const strokeStops = computed(() => normalizeStops(props.strokeColor));
const customTrailStops = computed(() => normalizeStops(props.trailColor));
/* 进度色：strokeColor > color；未显式传色时走状态 / 主色 token */
const barStops = computed(() => strokeStops.value ?? colorStops.value);
const barIsGradient = computed(() => !!barStops.value && barStops.value.length > 1);
const iconPaint = computed(() => barStops.value?.[0] ?? 'var(--k-progress-color)');

const lineInfoPosition = computed<KProgressInfoPosition>(() =>
  props.type === 'line' ? props.infoPosition : 'right',
);
const gradientId = `k-progress-gradient-${useId()}`;
const trailGradientId = `k-progress-trail-gradient-${useId()}`;
const itemGradientBase = `k-progress-item-${useId()}`;
const itemGradientId = (index: number) => `${itemGradientBase}-${index}`;
function stopOffset(index: number, count: number) {
  return count > 1 ? `${(100 * index) / (count - 1)}%` : '0%';
}
function paintOf(stops: string[] | null): string | null {
  if (!stops) return null;
  return stops.length > 1 ? `linear-gradient(90deg, ${stops.join(', ')})` : stops[0];
}
const barPaint = computed(() => paintOf(barStops.value));
const barStopOffset = (index: number) => stopOffset(index, barStops.value?.length ?? 0);

const circleStrokeStyle = computed<CSSProperties>(() => {
  const stops = barStops.value;
  if (!stops) return {};
  return { stroke: stops.length > 1 ? `url(#${gradientId})` : stops[0] };
});

/* 轨道：trailColor 优先，否则从 color 派生浅色 / 浅色渐变 */
const trailStops = computed<string[] | null>(() => {
  if (customTrailStops.value) return customTrailStops.value;
  const base = colorStops.value;
  if (!base) return null;
  if (base.length === 1) {
    return [`color-mix(in oklab, ${base[0]} 18%, var(--k-color-fill-secondary))`];
  }
  return base.map((color, index) => {
    const weight = 22 - (16 * index) / (base.length - 1);
    return `color-mix(in oklab, ${color} ${weight}%, var(--k-color-fill-secondary))`;
  });
});
const trailGradientStops = computed(() =>
  trailStops.value && trailStops.value.length > 1 ? trailStops.value : null,
);
const trailPaint = computed(() => paintOf(trailStops.value));
const trailStopOffset = (index: number) => stopOffset(index, trailStops.value?.length ?? 0);
const trailStrokeStyle = computed<CSSProperties | undefined>(() => {
  if (!props.showTrack || !trailStops.value) return undefined;
  return {
    stroke:
      trailStops.value.length > 1 ? `url(#${trailGradientId})` : trailStops.value[0],
  };
});

const segmentCount = computed(() => {
  if (props.type !== 'circle') return 0;
  const count = Math.round(Number(props.segments) || 0);
  return count >= 2 ? count : 0;
});
const segmentStep = computed(() => (segmentCount.value ? 360 / segmentCount.value : 360));
/* 圆/方端点会向两侧延伸半个线宽，按可见间距回补，避免圆头把缝吃掉 */
const segmentCapDeg = computed(() =>
  props.strokeLinecap === 'butt' ? 0 : (strokeWidth.value / circumference.value) * 360,
);
const segmentGapAngle = computed(() => {
  if (!segmentCount.value) return 0;
  const visible = Math.max(0, Number(props.segmentGap) || 0);
  return Math.min(visible + segmentCapDeg.value, segmentStep.value * 0.9);
});
const segmentArc = computed(() =>
  circumference.value * ((segmentStep.value - segmentGapAngle.value) / 360),
);
const filledSegments = computed(() =>
  Math.round((percent.value / 100) * segmentCount.value),
);
const successSegments = computed(() =>
  Math.min(
    filledSegments.value,
    Math.round((visibleSuccessPercent.value / 100) * segmentCount.value),
  ),
);
const segmentList = computed(() =>
  Array.from({ length: segmentCount.value }, (_, i) => {
    const mid = ((i + 0.5) / segmentCount.value) * 100;
    const entry = hasItems.value ? itemEntryAt(mid) : undefined;
    return {
      angle: -90 + i * segmentStep.value,
      filled: i < filledSegments.value,
      success: !hasItems.value && i < successSegments.value,
      itemIndex: entry?.index,
      itemStops: entry?.seg.stops,
    };
  }),
);
const segmentStrokeStyle = computed<CSSProperties | undefined>(() => {
  const stops = barStops.value;
  if (!stops) return undefined;
  return { stroke: stops.length > 1 ? `url(#${gradientId})` : stops[0] };
});
function segmentPaint(seg: {
  filled: boolean;
  success: boolean;
  itemIndex?: number;
  itemStops?: string[];
}) {
  if (seg.itemStops && seg.itemIndex != null) {
    return {
      stroke:
        seg.itemStops.length > 1
          ? `url(#${itemGradientId(seg.itemIndex)})`
          : seg.itemStops[0],
    };
  }
  if (!seg.filled) return trailStrokeStyle.value;
  if (seg.success) return undefined;
  return segmentStrokeStyle.value;
}

const rootStyle = computed<CSSProperties>(() => ({
  ...(props.strokeWidth != null
    ? {
        '--k-progress-stroke-width': `${strokeWidth.value}px`,
        '--k-progress-height': `${strokeWidth.value}px`,
      }
    : {}),
  ...(trailPaint.value ? { '--k-progress-trail': trailPaint.value } : {}),
  ...(barPaint.value ? { '--k-progress-bar': barPaint.value } : {}),
  '--k-progress-percent': `${percent.value}%`,
}));
const rootAttrs = { 'data-part': 'root' };

const KProgressInfo = (): VNode => {
  const scope = { percent: percent.value };
  const icon = statusIcon.value;
  let content: VNodeChild;
  if (slots.content) content = slots.content(scope);
  else if (slots.format) content = slots.format(scope);
  else if (icon) {
    const solid = props.type === 'line' || props.type === 'steps';
    const svg = solid
      ? h('svg', { viewBox: '0 0 16 16', width: '1em', height: '1em' }, [
          h('circle', { cx: 8, cy: 8, r: 8, fill: 'currentColor' }),
          h('path', {
            d: icon,
            fill: 'none',
            stroke: '#fff',
            'stroke-width': 1.8,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          }),
        ])
      : h(
          'svg',
          {
            viewBox: '0 0 16 16',
            width: '1em',
            height: '1em',
            fill: 'none',
            stroke: 'currentColor',
            'stroke-width': 1,
            'stroke-linecap': 'round',
            'stroke-linejoin': 'round',
          },
          [h('path', { d: icon })],
        );
    content = h(
      'span',
      {
        class: ['k-progress__status', solid ? 'is-solid' : ''],
        'aria-hidden': 'true',
        style: { color: iconPaint.value },
      },
      [svg],
    );
  } else {
    content = h('span', { class: 'k-progress__info-text' }, infoText.value);
  }
  return h('span', { class: 'k-progress__info-inner' }, content);
};

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KProgressRenderScope>(
  () => props.render,
  () => ({
    percent: percent.value,
    successPercent: successPercent.value,
    type: props.type,
    status: effectiveStatus.value,
    size: props.size,
    showInfo: props.showInfo,
    infoText: infoText.value,
    strokeColor: props.strokeColor,
    rootAttrs,
    slots,
  }),
);

defineSlots<{
  format?(scope: { percent: number }): VNodeChild;
  content?(scope: { percent: number }): VNodeChild;
  render?(scope: KProgressRenderScope): VNodeChild;
}>();
</script>

<style>
.k-progress {
  --k-progress-height: 8px;
  --k-progress-stroke-width: 8px;
  --k-progress-color: var(--k-color-primary);
  --k-progress-trail: var(--k-color-fill-secondary);
  --k-progress-info-color: var(--k-color-text-secondary);
  --k-progress-radius: var(--k-border-radius);
  --k-progress-circle-size: 120px;
  --k-progress-status-size: 40px;

  display: inline-flex;
  align-items: center;
  gap: var(--k-size-xs);
  width: 100%;
  min-width: 0;
  color: var(--k-color-text);
  font-size: var(--k-font-size-sm);
}
.k-progress *,
.k-progress *::before,
.k-progress *::after {
  box-sizing: border-box;
}
.k-progress--xs {
  --k-progress-height: 2px;
  --k-progress-circle-size: 40px;
  --k-progress-status-size: 24px;
  font-size: var(--k-font-size-sm);
}
.k-progress--sm {
  --k-progress-height: 4px;
  --k-progress-circle-size: 96px;
  --k-progress-status-size: 32px;
}
.k-progress--lg {
  --k-progress-height: 12px;
  --k-progress-circle-size: 144px;
  --k-progress-status-size: 48px;
}
.k-progress--circle,
.k-progress--dashboard {
  width: auto;
}
.k-progress--success { --k-progress-color: var(--k-color-success); }
.k-progress--exception { --k-progress-color: var(--k-color-error); }
.k-progress--warning { --k-progress-color: var(--k-color-warning); }

.k-progress.is-cap-round { --k-progress-cap-radius: 999px; }
.k-progress.is-cap-butt,
.k-progress.is-cap-square { --k-progress-cap-radius: 0; }

.k-progress__track {
  position: relative;
  flex: auto;
  min-width: 0;
  height: var(--k-progress-height);
  overflow: hidden;
  border-radius: var(--k-progress-cap-radius, var(--k-progress-radius));
  background: var(--k-progress-trail);
}
.k-progress.is-no-track .k-progress__track {
  background: transparent;
}
.k-progress.is-no-track .k-progress__circle-track {
  stroke: transparent;
}
.k-progress.is-no-track .k-progress__step:not(.is-filled) {
  background: transparent;
}
.k-progress.is-no-track .k-progress__circle-segment:not(.is-filled) {
  stroke: transparent;
}
.k-progress__bar,
.k-progress__success {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  border-radius: inherit;
  transition: width var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic);
}
.k-progress__bar {
  background: var(--k-progress-bar, var(--k-progress-color));
}
.k-progress__success {
  z-index: 999;
  background: var(--k-color-success);
}
/* items 为显式多段，底层进度条不再绘制 */
.k-progress.is-with-items .k-progress__bar,
.k-progress.is-with-items .k-progress__circle-bar {
  display: none;
}
.k-progress__item {
  position: absolute;
  inset-block: 0;
  width: var(--k-progress-item-w, 0%);
  transition: width var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic);
}
/* 前段压后段：每段圆右头（进度头），后段垫在下面；段间用右侧圆头搭接 */
.k-progress.is-cap-round .k-progress__item {
  border-start-end-radius: var(--k-progress-cap-radius, 0);
  border-end-end-radius: var(--k-progress-cap-radius, 0);
}
.k-progress.is-cap-round .k-progress__item.is-first {
  border-start-start-radius: var(--k-progress-cap-radius, 0);
  border-end-start-radius: var(--k-progress-cap-radius, 0);
}
.k-progress.is-cap-round .k-progress__item.has-next {
  width: calc(var(--k-progress-item-w, 0%) + var(--k-progress-height) / 2);
}
/* end：后段压前段，每段圆左头搭住前段 */
.k-progress.is-stack-end.is-cap-round .k-progress__item {
  border-start-start-radius: var(--k-progress-cap-radius, 0);
  border-end-start-radius: var(--k-progress-cap-radius, 0);
  border-start-end-radius: 0;
  border-end-end-radius: 0;
}
.k-progress.is-stack-end.is-cap-round .k-progress__item:not(.is-first) {
  margin-inline-start: calc(var(--k-progress-height) / -2);
  width: calc(var(--k-progress-item-w, 0%) + var(--k-progress-height) / 2);
}
.k-progress.is-stack-end.is-cap-round .k-progress__item.is-last {
  border-start-end-radius: var(--k-progress-cap-radius, 0);
  border-end-end-radius: var(--k-progress-cap-radius, 0);
}
.k-progress.is-active .k-progress__bar::after {
  content: '';
  position: absolute;
  inset: 0;
  background-image: linear-gradient(
    90deg,
    transparent,
    color-mix(in oklab, white 35%, transparent),
    transparent
  );
  animation: k-progress-active 1.4s linear infinite;
}
@keyframes k-progress-active {
  from { transform: translateX(-100%); }
  to { transform: translateX(100%); }
}

.k-progress__info {
  flex: none;
  display: inline-flex;
  align-items: center;
  gap: 0.25em;
  color: var(--k-progress-info-color);
  font-variant-numeric: tabular-nums;
  justify-content: flex-end;
}
.k-progress__info-inner {
  display: inline-flex;
  align-items: center;
  gap: 0.25em;
  min-width: 0;
  max-width: 100%;
}
.k-progress__info-text {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-progress--line .k-progress__info { max-width: 50%; }
.k-progress--line.is-info-left .k-progress__info {
  order: -1;
  justify-content: flex-start;
}
.k-progress--line.is-info-top {
  flex-direction: column;
  align-items: stretch;
  gap: 4px;
}
.k-progress--line.is-info-top .k-progress__info {
  order: -1;
  max-width: 100%;
}
.k-progress--line.is-info-inside .k-progress__track {
  display: grid;
  height: auto;
  min-height: var(--k-progress-height);
}
.k-progress--line.is-info-inside .k-progress__info {
  grid-area: 1 / 1;
  position: relative;
  z-index: 1000;
  align-self: center;
  justify-self: end;
  min-width: 0;
  max-width: calc(var(--k-progress-percent) - 16px);
  margin-inline-end: calc(100% - var(--k-progress-percent));
  padding-inline: 8px;
  color: #fff;
  font-size: var(--k-font-size-sm);
  justify-content: flex-end;
  text-shadow: 0 0 2px rgba(0, 0, 0, 0.25);
  pointer-events: none;
}

.k-progress__circle {
  position: relative;
  flex: none;
  width: var(--k-progress-circle-size);
  height: var(--k-progress-circle-size);
}
.k-progress__svg {
  display: block;
  width: 100%;
  height: 100%;
  overflow: visible;
}
.k-progress__circle-track {
  stroke: var(--k-progress-trail);
  stroke-width: var(--k-progress-stroke-width);
}
.k-progress__circle-success {
  stroke: var(--k-color-success);
  stroke-width: var(--k-progress-stroke-width);
}
.k-progress__circle-bar {
  stroke: var(--k-progress-color);
  stroke-width: var(--k-progress-stroke-width);
  transition: stroke-dashoffset var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic);
}
.k-progress__circle-segment {
  stroke: var(--k-progress-trail);
  stroke-width: var(--k-progress-stroke-width);
  transition: stroke var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-progress__circle-segment.is-filled {
  stroke: var(--k-progress-bar, var(--k-progress-color));
}
.k-progress__circle-segment.is-success {
  stroke: var(--k-color-success);
}
.k-progress__circle-item {
  stroke-width: var(--k-progress-stroke-width);
  transition: stroke-dashoffset var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic);
}
.k-progress__circle-item.is-hidden {
  visibility: hidden;
  transition:
    stroke-dashoffset var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic),
    visibility 0s var(--k-motion-duration-mid);
}
.k-progress__circle .k-progress__info {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding-inline: calc(18% + var(--k-progress-stroke-width) * 0.2);
  overflow: hidden;
  font-size: var(--k-font-size-lg);
  --k-progress-info-color: var(--k-color-text);
}
.k-progress--xs .k-progress__circle .k-progress__info {
  padding-inline: calc(10% + var(--k-progress-stroke-width) * 0.2);
  font-size: calc(var(--k-font-size-sm) - 2px);
}
.k-progress__circle .k-progress__info-inner {
  justify-content: center;
}
.k-progress__circle > .k-tooltip__trigger {
  position: absolute;
  inset: 0;
  display: block;
}

.k-progress__steps {
  display: flex;
  flex: auto;
  gap: 2px;
  min-width: 0;
}
.k-progress__step {
  flex: 1;
  height: var(--k-progress-height);
  border-radius: var(--k-progress-radius);
  background: var(--k-progress-trail);
  transition: background var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-progress__step.is-filled {
  background: var(--k-progress-bar, var(--k-progress-color));
}
.k-progress__step.is-success {
  background: var(--k-color-success);
}
.k-progress__status {
  display: inline-flex;
  align-items: center;
  flex: none;
}
.k-progress__status svg {
  width: var(--k-progress-status-size);
  height: var(--k-progress-status-size);
}
/* 条形 / 分段的实心图标只需比文案略大，环形保持尺寸档基准 */
.k-progress__status.is-solid svg {
  width: 1.15em;
  height: 1.15em;
}
@media (prefers-reduced-motion: reduce) {
  .k-progress__bar,
  .k-progress__success,
  .k-progress__circle-bar,
  .k-progress__circle-segment,
  .k-progress__step {
    transition: none;
  }

  .k-progress.is-active .k-progress__bar::after {
    animation: none;
  }
}
</style>