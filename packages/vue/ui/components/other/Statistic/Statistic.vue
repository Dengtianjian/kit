<template>
  <div
    data-part="root"
    class="k-statistic"
    :class="[`k-statistic--${size}`, { 'is-loading': loading }, classNames?.root]"
    :style="styles?.root"
    role="group"
    :aria-label="ariaLabel || title || undefined"
  >
    <div v-if="title || $slots.title" data-part="title" class="k-statistic__title" :class="classNames?.title" :style="styles?.title">
      <slot name="title">{{ title }}</slot>
    </div>

    <div data-part="value" class="k-statistic__value" :class="classNames?.value" :style="styles?.value">
      <span v-if="prefix || $slots.prefix" data-part="prefix" class="k-statistic__prefix" :class="classNames?.prefix" :style="styles?.prefix">
        <slot name="prefix">{{ prefix }}</slot>
      </span>

      <span v-if="loading" data-part="skeleton" class="k-statistic__skeleton" :class="classNames?.skeleton" :style="styles?.skeleton" aria-hidden="true" />
      <span v-else data-part="number" class="k-statistic__number" :class="classNames?.number" :style="[valueStyle, styles?.number]">
        <slot name="value" :value="displayValue" :formatted="formatted">
          <KRollingText
            v-if="effectiveAnimation === 'rolling'"
            class="k-statistic__rolling"
            :value="formatted"
            :duration="duration"
            :speed="rollingSpeed"
            :timing="rollingTiming"
          />
          <template v-else>{{ formatted }}</template>
        </slot>
      </span>

      <span v-if="suffix || $slots.suffix" data-part="suffix" class="k-statistic__suffix" :class="classNames?.suffix" :style="styles?.suffix">
        <slot name="suffix">{{ suffix }}</slot>
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import KRollingText from '../RollingText/RollingText.vue';
import type { KRollingSpeed, KRollingTiming } from '../RollingText/RollingText.vue';

defineOptions({ name: 'KStatistic' });

export type KStatisticSize = 'sm' | 'md' | 'lg';
export type KStatisticAnimation = 'none' | 'count-up' | 'rolling';
type StatisticPart = 'root' | 'title' | 'value' | 'prefix' | 'number' | 'suffix' | 'skeleton';

interface KStatisticProps {
  title?: string;
  value?: number;
  precision?: number;
  prefix?: string;
  suffix?: string;
  groupSeparator?: string;
  decimalSeparator?: string;
  formatter?: (value: number) => string;
  animation?: KStatisticAnimation;
  /** @deprecated Use animation="count-up" instead. */
  countUp?: boolean;
  duration?: number;
  rollingSpeed?: KRollingSpeed;
  rollingTiming?: KRollingTiming;
  loading?: boolean;
  size?: KStatisticSize;
  valueStyle?: CSSProperties;
  ariaLabel?: string;
  classNames?: Partial<Record<StatisticPart, string>>;
  styles?: Partial<Record<StatisticPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KStatisticProps>(), {
  title: undefined,
  value: 0,
  precision: undefined,
  prefix: undefined,
  suffix: undefined,
  groupSeparator: ',',
  decimalSeparator: '.',
  formatter: undefined,
  animation: undefined,
  countUp: false,
  duration: undefined,
  rollingSpeed: 'normal',
  rollingTiming: 'ease-out',
  loading: false,
  size: 'md',
  valueStyle: undefined,
  ariaLabel: undefined,
});

const effectiveAnimation = computed<KStatisticAnimation>(() =>
  props.animation ?? (props.countUp ? 'count-up' : 'none'),
);

const displayValue = ref(props.value);
let frame = 0;

function formatNumber(value: number) {
  if (props.formatter) return props.formatter(value);
  const fixed = props.precision === undefined ? String(value) : value.toFixed(Math.max(props.precision, 0));
  const negative = fixed.startsWith('-');
  const body = negative ? fixed.slice(1) : fixed;
  const [integer, decimal] = body.split('.');
  const grouped = integer.replace(/\B(?=(\d{3})+(?!\d))/g, props.groupSeparator);
  const result = decimal === undefined ? grouped : `${grouped}${props.decimalSeparator}${decimal}`;
  return negative ? `-${result}` : result;
}

const formatted = computed(() => formatNumber(displayValue.value));

function shouldReduceMotion() {
  return typeof window !== 'undefined'
    && typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function stopAnimation() {
  if (frame && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
  frame = 0;
}

function animate(to: number) {
  stopAnimation();
  if (effectiveAnimation.value !== 'count-up' || typeof requestAnimationFrame !== 'function' || shouldReduceMotion()) {
    displayValue.value = to;
    return;
  }
  const from = 0;
  const start = performance.now();
  const duration = Math.max(props.duration ?? 900, 1);
  const tick = (now: number) => {
    const progress = Math.min((now - start) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    displayValue.value = from + (to - from) * eased;
    if (progress < 1) frame = requestAnimationFrame(tick);
    else {
      displayValue.value = to;
      frame = 0;
    }
  };
  frame = requestAnimationFrame(tick);
}

watch(
  () => [props.value, effectiveAnimation.value] as const,
  ([value]) => animate(value),
  { immediate: true },
);

onBeforeUnmount(stopAnimation);
</script>

<style>
.k-statistic {
  --k-statistic-title-size: var(--k-font-size-sm);
  --k-statistic-value-size: 26px;
  --k-statistic-gap: 6px;

  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: var(--k-statistic-gap);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
}
.k-statistic--sm {
  --k-statistic-value-size: 20px;
  --k-statistic-gap: 4px;
}
.k-statistic--lg {
  --k-statistic-title-size: var(--k-font-size);
  --k-statistic-value-size: 34px;
  --k-statistic-gap: 8px;
}
.k-statistic__title {
  color: var(--k-color-text-secondary);
  font-size: var(--k-statistic-title-size);
  line-height: 1.45;
}
.k-statistic__value {
  display: flex;
  min-width: 0;
  align-items: baseline;
  gap: 4px;
}
.k-statistic__number {
  color: var(--k-color-text);
  font-size: var(--k-statistic-value-size);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1.2;
  word-break: break-all;
}
.k-statistic__rolling {
  color: inherit;
  font-size: inherit;
  font-weight: inherit;
}
.k-statistic__prefix,
.k-statistic__suffix {
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size);
  line-height: 1.3;
}
.k-statistic__prefix {
  margin-right: 2px;
}
.k-statistic__skeleton {
  display: inline-block;
  width: 120px;
  height: calc(var(--k-statistic-value-size) * 0.75);
  border-radius: var(--k-border-radius-sm);
  background: linear-gradient(90deg, var(--k-color-fill-secondary), var(--k-color-fill), var(--k-color-fill-secondary));
  background-size: 200% 100%;
  animation: k-statistic-shimmer 1.3s linear infinite;
}
@keyframes k-statistic-shimmer {
  to { background-position: -200% 0; }
}
@media (prefers-reduced-motion: reduce) {
  .k-statistic__skeleton { animation: none; }
}
</style>