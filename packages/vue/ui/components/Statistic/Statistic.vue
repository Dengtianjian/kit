<template>
  <div
    data-part="root"
    class="k-statistic"
    :class="[`k-statistic--${size}`, { 'is-loading': loading }, classNames?.root]"
    :style="styles?.root"
    role="group"
    :aria-label="ariaLabel || title || undefined"
  >
    <div
      v-if="title || $slots.title"
      data-part="title"
      class="k-statistic__title"
      :class="classNames?.title"
      :style="styles?.title"
    >
      <slot name="title">{{ title }}</slot>
    </div>

    <div class="k-statistic__value" :class="classNames?.value" :style="styles?.value">
      <span
        v-if="prefix || $slots.prefix"
        data-part="prefix"
        class="k-statistic__prefix"
        :class="classNames?.prefix"
        :style="styles?.prefix"
      >
        <slot name="prefix">{{ prefix }}</slot>
      </span>

      <span
        v-if="loading"
        data-part="skeleton"
        class="k-statistic__skeleton"
        :class="classNames?.skeleton"
        :style="styles?.skeleton"
        aria-hidden="true"
      />
      <span v-else data-part="number" class="k-statistic__number" :class="classNames?.number" :style="[valueStyle, styles?.number]">
        <slot name="value" :value="displayValue" :formatted="formatted">{{ formatted }}</slot>
      </span>

      <span
        v-if="suffix || $slots.suffix"
        data-part="suffix"
        class="k-statistic__suffix"
        :class="classNames?.suffix"
        :style="styles?.suffix"
      >
        <slot name="suffix">{{ suffix }}</slot>
      </span>
    </div>

    <div
      v-if="description || $slots.default"
      data-part="description"
      class="k-statistic__description"
      :class="classNames?.description"
      :style="styles?.description"
    >
      <slot>{{ description }}</slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KStatistic' });

export type KStatisticSize = 'sm' | 'md' | 'lg';
type StatisticPart = 'root' | 'title' | 'value' | 'prefix' | 'number' | 'suffix' | 'description' | 'skeleton';

interface KStatisticProps {
  title?: string;
  description?: string;
  value?: number | string;
  precision?: number;
  prefix?: string;
  suffix?: string;
  groupSeparator?: string;
  decimalSeparator?: string;
  formatter?: (value: number | string) => string;
  countUp?: boolean;
  duration?: number;
  loading?: boolean;
  size?: KStatisticSize;
  valueStyle?: CSSProperties;
  ariaLabel?: string;
  classNames?: Partial<Record<StatisticPart, string>>;
  styles?: Partial<Record<StatisticPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KStatisticProps>(), {
  title: undefined,
  description: undefined,
  value: 0,
  precision: undefined,
  prefix: undefined,
  suffix: undefined,
  groupSeparator: ',',
  decimalSeparator: '.',
  formatter: undefined,
  countUp: false,
  duration: 900,
  loading: false,
  size: 'md',
  valueStyle: undefined,
  ariaLabel: undefined,
  classNames: undefined,
  styles: undefined,
});

const current = ref<number | string>(props.value);
let frame = 0;
let lastTs = 0;

const numeric = computed(() => {
  const n = typeof props.value === 'number' ? props.value : Number(props.value);
  return Number.isFinite(n) ? n : undefined;
});

function stop() {
  if (frame) cancelAnimationFrame(frame);
  frame = 0;
}

function runCountUp(to: number) {
  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  if (!props.countUp || prefersReduced || props.duration <= 0) {
    current.value = to;
    return;
  }
  const from = typeof current.value === 'number' && Number.isFinite(current.value) ? current.value : 0;
  stop();
  lastTs = 0;
  const tick = (ts: number) => {
    if (!lastTs) lastTs = ts;
    const progress = Math.min(1, (ts - lastTs) / props.duration);
    const eased = 1 - (1 - progress) ** 3;
    current.value = from + (to - from) * eased;
    if (progress < 1) {
      frame = requestAnimationFrame(tick);
    } else {
      current.value = to;
      frame = 0;
    }
  };
  frame = requestAnimationFrame(tick);
}

watch(
  () => [props.value, props.countUp, props.duration] as const,
  () => {
    if (numeric.value === undefined) {
      stop();
      current.value = props.value;
      return;
    }
    runCountUp(numeric.value);
  },
  { immediate: true },
);

onBeforeUnmount(stop);

const displayValue = computed(() => current.value);

const formatted = computed(() => {
  if (props.formatter) return props.formatter(displayValue.value);
  const raw = displayValue.value;
  const base = numeric.value;
  if (base === undefined) return String(raw ?? '');
  const options: Intl.NumberFormatOptions = {
    minimumFractionDigits: props.precision,
    maximumFractionDigits: props.precision,
    useGrouping: props.groupSeparator !== '',
  };
  const text = new Intl.NumberFormat('en-US', options).format(Number(raw));
  if (!props.groupSeparator) return text;
  let out = text.replace(/,/g, '\u0000');
  if (props.decimalSeparator !== '.') out = out.replace(/\./g, props.decimalSeparator);
  return out.replace(/\u0000/g, props.groupSeparator);
});
</script>

<style>
.k-statistic {
  --k-statistic-font-size: 24px;
  --k-statistic-title-font-size: var(--k-font-size-sm);
  --k-statistic-color: var(--k-color-text);
  --k-statistic-title-color: var(--k-color-text-secondary);
  --k-statistic-affix-size: 0.62em;

  display: flex;
  flex-direction: column;
  gap: 4px;
  min-width: 0;
  color: var(--k-statistic-color);
  font-variant-numeric: tabular-nums;
}
.k-statistic--sm { --k-statistic-font-size: 18px; --k-statistic-title-font-size: var(--k-font-size-sm); }
.k-statistic--md { --k-statistic-font-size: 24px; }
.k-statistic--lg { --k-statistic-font-size: 32px; --k-statistic-title-font-size: var(--k-font-size); }
.k-statistic__title {
  color: var(--k-statistic-title-color);
  font-size: var(--k-statistic-title-font-size);
  line-height: var(--k-line-height);
}
.k-statistic__value {
  display: flex;
  align-items: baseline;
  flex-wrap: wrap;
  gap: 2px;
  min-width: 0;
  font-size: var(--k-statistic-font-size);
  line-height: 1.2;
}
.k-statistic__number {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-statistic__prefix,
.k-statistic__suffix {
  font-size: var(--k-statistic-affix-size);
  color: var(--k-color-text-secondary);
}
.k-statistic__description {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: var(--k-line-height);
}
.k-statistic__skeleton {
  display: inline-block;
  width: 4.5em;
  height: 0.9em;
  border-radius: var(--k-border-radius-sm);
  background: linear-gradient(
    90deg,
    var(--k-color-fill-secondary),
    var(--k-color-fill),
    var(--k-color-fill-secondary)
  );
  background-size: 200% 100%;
  animation: k-statistic-shimmer 1.2s linear infinite;
}
@keyframes k-statistic-shimmer {
  from { background-position: 200% 0; }
  to { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .k-statistic__skeleton { animation: none; }
}
</style>
