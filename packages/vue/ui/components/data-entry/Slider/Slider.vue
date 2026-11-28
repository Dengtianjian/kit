<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <div
    v-else
    v-bind="rootAttrs"
    class="k-slider"
    :class="[
      `k-slider--${size}`,
      {
        'k-slider--vertical': vertical,
        'is-range': isRange,
        'is-disabled': disabled,
        'is-readonly': readonly,
        'is-dragging': dragging,
        'is-with-marks': markEntries.length > 0,
        'k-slider--error': effectiveStatus === 'error',
        'k-slider--warning': effectiveStatus === 'warning',
      },
      classNames?.root,
    ]"
    :style="[rootStyle, styles?.root]"
    role="group"
    :aria-label="ariaLabel"
  >
    <span
      v-if="$slots.prefix"
      data-part="prefix"
      class="k-slider__affix"
      :class="classNames?.prefix"
      :style="styles?.prefix"
    ><slot name="prefix" /></span>
    <div
      ref="railEl"
      v-bind="railAttrs"
      class="k-slider__rail"
      :class="classNames?.rail"
      :style="styles?.rail"
      v-on="railOn"
    >
      <div
        data-part="track"
        class="k-slider__track"
        :class="[classNames?.track, { 'is-draggable': trackDraggable }]"
        :style="[activeStyle, styles?.track]"
      />
      <span
        v-for="m in markEntries"
        :key="m.value"
        data-part="mark"
        class="k-slider__mark"
        :class="classNames?.mark"
        :style="[markStyle(m.percent), styles?.mark]"
      >
        <span class="k-slider__mark-dot" :style="m.style" />
        <span v-if="m.label" class="k-slider__mark-label" :style="m.style">{{ m.label }}</span>
      </span>
      <span
        v-for="stop in stopValues"
        :key="`stop-${stop}`"
        data-part="stop-dot"
        class="k-slider__stop-dot"
        :class="{ 'is-reached': isStopReached(stop) }"
        :style="markStyle(percentOf(stop))"
        aria-hidden="true"
      />
      <span
        v-for="(v, i) in values"
        :key="i"
        data-part="thumb"
        class="k-slider__thumb-wrap"
        :class="[classNames?.thumb, { 'is-disabled': isThumbDisabled(i) }]"
        :style="[thumbStyle(i), styles?.thumb]"
      >
        <span
          :ref="(el) => setThumbRef(el as HTMLElement | null, i)"
          v-bind="thumbAttrs(i)"
          class="k-slider__thumb"
          :class="[{ 'is-active': activeThumb === i, 'is-disabled': isThumbDisabled(i) }, classNames?.thumb]"
          v-on="thumbOn(i)"
        />
        <span
          v-if="tooltipVisible(i)"
          data-part="tooltip"
          class="k-slider__tooltip"
          :class="classNames?.tooltip"
          :style="styles?.tooltip"
        >{{ tooltipText(v) }}</span>
      </span>
    </div>
    <span
      v-if="$slots.suffix"
      data-part="suffix"
      class="k-slider__affix"
      :class="classNames?.suffix"
      :style="styles?.suffix"
    ><slot name="suffix" /></span>
  </div>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, ref, useSlots } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import { FORM_ITEM_KEY } from '../Form/context';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn, KOnPack } from '../../../composables/useCustomRender';
import type { KSize } from '../../../utils/size';

defineOptions({ name: 'KSlider' });

export type KSliderValue = number | number[];
export type KSliderSize = Extract<KSize, 'sm' | 'md' | 'lg'>;
export type KSliderStatus = 'error' | 'warning';
export type KSliderTooltip = boolean | 'always' | 'hover';
export type KSliderMark = string | { label?: string; style?: CSSProperties };
type SliderPart = 'root' | 'prefix' | 'suffix' | 'rail' | 'track' | 'thumb' | 'tooltip' | 'mark';

interface MarkEntry {
  value: number;
  label: string;
  percent: number;
  style?: CSSProperties;
}

export interface KSliderRenderScope {
  values: number[];
  percents: number[];
  isRange: boolean;
  vertical: boolean;
  disabled: boolean;
  readonly: boolean;
  min: number;
  max: number;
  step: number;
  stops: number[];
  activeThumb: number | null;
  isThumbDisabled: (index: number) => boolean;
  rootAttrs: Record<string, unknown>;
  railAttrs: Record<string, unknown>;
  railOn: KOnPack;
  thumbAttrs: (index: number) => Record<string, unknown>;
  thumbOn: (index: number) => KOnPack;
  setValue: (index: number, value: number) => void;
  slots: ReturnType<typeof useSlots>;
}

interface KSliderProps {
  min?: number;
  max?: number;
  step?: number;
  range?: boolean;
  vertical?: boolean;
  reverse?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  size?: KSliderSize;
  status?: KSliderStatus;
  marks?: Record<number, KSliderMark>;
  stops?: number[];
  addable?: boolean;
  draggableTrack?: boolean;
  disabledValues?: number[];
  showTooltip?: KSliderTooltip;
  tooltipFormatter?: (value: number) => string;
  ariaLabel?: string;
  render?: KRenderFn<KSliderRenderScope>;
  classNames?: Partial<Record<SliderPart, string>>;
  styles?: Partial<Record<SliderPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSliderProps>(), {
  min: 0,
  max: 100,
  step: 1,
  range: false,
  vertical: false,
  reverse: false,
  disabled: false,
  readonly: false,
  size: 'md',
  stops: () => [],
  addable: false,
  draggableTrack: false,
  disabledValues: () => [],
  showTooltip: 'hover',
  ariaLabel: '滑块',
});

const emit = defineEmits<{
  change: [value: KSliderValue];
  dragStart: [value: KSliderValue];
  dragEnd: [value: KSliderValue];
}>();

const model = defineModel<KSliderValue>({ default: 0 });
const formItem = inject(FORM_ITEM_KEY, null);
const slots = useSlots();
const railEl = ref<HTMLElement | null>(null);
const thumbEls = ref<(HTMLElement | null)[]>([]);
const activeThumb = ref<number | null>(null);
const hoverThumb = ref<number | null>(null);
const dragging = ref(false);

const min = computed(() => Number(props.min) || 0);
const max = computed(() => (Number(props.max) > min.value ? Number(props.max) : min.value + 1));
const step = computed(() => (Number(props.step) > 0 ? Number(props.step) : 1));
const isRange = computed(() => props.range || Array.isArray(model.value));
const effectiveStatus = computed(() => props.status ?? formItem?.status.value);

function clamp(v: number) {
  return Math.min(max.value, Math.max(min.value, v));
}
function toNumber(value: unknown) {
  const n = Number(value);
  return Number.isFinite(n) ? n : min.value;
}
const values = computed<number[]>(() => {
  if (Array.isArray(model.value)) {
    const list = model.value.map((n) => clamp(toNumber(n)));
    return list.length > 1 ? list.sort((a, b) => a - b) : list;
  }
  if (props.range) return [min.value, clamp(toNumber(model.value))];
  return [clamp(toNumber(model.value))];
});
const trackDraggable = computed(
  () => props.draggableTrack && values.value.length === 2 && !props.disabled && !props.readonly,
);
const stopValues = computed<number[]>(() => {
  const set = new Set<number>();
  for (const raw of props.stops ?? []) {
    const n = Number(raw);
    if (Number.isFinite(n) && n >= min.value && n <= max.value) set.add(n);
  }
  return [...set].sort((a, b) => a - b);
});
function snap(v: number, lower = min.value, upper = max.value) {
  const clamped = Math.min(upper, Math.max(lower, v));
  const stops = stopValues.value.filter((stop) => stop >= lower && stop <= upper);
  if (stops.length) {
    return stops.reduce((best, stop) =>
      Math.abs(stop - clamped) < Math.abs(best - clamped) ? stop : best);
  }
  const steps = Math.round((clamped - min.value) / step.value);
  return Number((min.value + steps * step.value).toFixed(10));
}
function isStopReached(value: number) {
  const list = values.value;
  const lo = list.length < 2 ? min.value : list[0];
  const hi = list.length < 2 ? list[0] : list[list.length - 1];
  return value >= lo - 1e-9 && value <= hi + 1e-9;
}
function isThumbDisabled(index: number) {
  if (props.disabled) return true;
  const list = values.value;
  const v = list[index];
  const locked = props.disabledValues.some((d) => Math.abs(Number(d) - v) < 1e-9);
  if (!locked) return false;
  // 同一锁定值只锁一个手柄：叠上来的其它手柄保持可拖动，避免一起卡死
  return list.findIndex((n) => Math.abs(n - v) < 1e-9) === index;
}
function percentOf(v: number) {
  const p = ((v - min.value) / (max.value - min.value)) * 100;
  return props.reverse ? 100 - p : p;
}
const percents = computed(() => values.value.map(percentOf));
const activeStyle = computed<CSSProperties>(() => {
  const list = percents.value;
  if (list.length < 2) {
    const p = list[0] ?? 0;
    return props.vertical ? { height: `${p}%` } : { width: `${p}%` };
  }
  const a = Math.min(...list);
  const b = Math.max(...list);
  return props.vertical
    ? { bottom: `${a}%`, height: `${b - a}%` }
    : { left: `${a}%`, width: `${b - a}%` };
});
const markEntries = computed<MarkEntry[]>(() => {
  if (!props.marks) return [];
  return Object.entries(props.marks)
    .map(([raw, mark]) => {
      const value = Number(raw);
      return {
        value,
        label: typeof mark === 'string' ? mark : mark?.label ?? '',
        percent: percentOf(value),
        style: typeof mark === 'object' ? mark?.style : undefined,
      };
    })
    .filter((m) => Number.isFinite(m.value) && m.value >= min.value && m.value <= max.value)
    .sort((a, b) => a.value - b.value);
});

function thumbStyle(index: number): CSSProperties {
  const p = percents.value[index] ?? 0;
  return props.vertical ? { bottom: `${p}%` } : { '--k-slider-percent': `${p}%` };
}
function markStyle(percent: number): CSSProperties {
  return props.vertical ? { bottom: `${percent}%` } : { left: `${percent}%` };
}
function setThumbRef(el: HTMLElement | null, index: number) {
  thumbEls.value[index] = el;
}
function tooltipVisible(index: number) {
  if (props.showTooltip === false || props.disabled) return false;
  return props.showTooltip === 'always' || dragging.value && activeThumb.value === index || hoverThumb.value === index;
}
function tooltipText(value: number) {
  return props.tooltipFormatter?.(value) ?? String(value);
}

const emitChange = () => {
  emit('change', model.value);
  formItem?.onFieldChange();
};
function setValue(index: number, next: number) {
  if (props.disabled || props.readonly || isThumbDisabled(index)) return;
  const current = values.value;
  const prev = current[index];
  const v = snap(next);
  if (!isRange.value) {
    model.value = v;
    return;
  }
  if (v === prev) return;
  // 允许越过相邻节点：按值重排后，拖动的这个继续保持在指针下
  const list = [...current];
  list[index] = v;
  const movingUp = v > prev;
  let nextIndex = 0;
  for (let i = 0; i < list.length; i += 1) {
    if (i === index) continue;
    if (list[i] < v || (list[i] === v && movingUp)) nextIndex += 1;
  }
  list.sort((a, b) => a - b);
  const first = list.indexOf(v);
  const last = list.lastIndexOf(v);
  // 重叠到锁定值时避开被锁的节点（同一锁定值只锁第一个）
  if (last > first && nextIndex === first) nextIndex = last;
  model.value = list;
  if (nextIndex !== index) {
    activeThumb.value = nextIndex;
    nextTick(() => thumbEls.value[nextIndex]?.focus());
  }
}
function valueFromPointer(e: PointerEvent) {
  const rect = railEl.value?.getBoundingClientRect();
  if (!rect) return min.value;
  const ratio = props.vertical
    ? 1 - (e.clientY - rect.top) / rect.height
    : (e.clientX - rect.left) / rect.width;
  const visualRatio = props.reverse ? 1 - ratio : ratio;
  return min.value + Math.min(1, Math.max(0, visualRatio)) * (max.value - min.value);
}
function closestThumb(v: number) {
  let best = -1;
  let bestDistance = Infinity;
  values.value.forEach((value, index) => {
    if (isThumbDisabled(index)) return;
    const distance = Math.abs(value - v);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = index;
    }
  });
  return best;
}

function updateFromPointer(e: PointerEvent) {
  if (activeThumb.value == null) return;
  setValue(activeThumb.value, valueFromPointer(e));
}
function onPointerMove(e: PointerEvent) {
  updateFromPointer(e);
}
function onPointerUp() {
  dragging.value = false;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
  emitChange();
  emit('dragEnd', model.value);
  formItem?.onFieldBlur();
}

let trackStart: { values: number[]; client: number; length: number } | null = null;
function snapOffset(raw: number, start: number) {
  const stops = stopValues.value;
  if (stops.length) {
    const target = start + raw;
    const nearest = stops.reduce((best, stop) =>
      Math.abs(stop - target) < Math.abs(best - target) ? stop : best);
    return nearest - start;
  }
  return Math.round(raw / step.value) * step.value;
}
function onTrackPointerMove(e: PointerEvent) {
  if (!trackStart) return;
  const client = props.vertical ? e.clientY : e.clientX;
  const sign = (props.vertical ? -1 : 1) * (props.reverse ? -1 : 1);
  const raw = ((client - trackStart.client) / trackStart.length) * (max.value - min.value) * sign;
  const [start, end] = trackStart.values;
  const offset = Math.max(
    min.value - start,
    Math.min(max.value - end, snapOffset(raw, start)),
  );
  model.value = [Number((start + offset).toFixed(10)), Number((end + offset).toFixed(10))];
}
function onTrackPointerUp() {
  trackStart = null;
  dragging.value = false;
  window.removeEventListener('pointermove', onTrackPointerMove);
  window.removeEventListener('pointerup', onTrackPointerUp);
  window.removeEventListener('pointercancel', onTrackPointerUp);
  emitChange();
  emit('dragEnd', model.value);
  formItem?.onFieldBlur();
}
function beginTrackDrag(e: PointerEvent) {
  const rect = railEl.value?.getBoundingClientRect();
  if (!rect) return;
  e.preventDefault();
  trackStart = {
    values: [...values.value],
    client: props.vertical ? e.clientY : e.clientX,
    length: (props.vertical ? rect.height : rect.width) || 1,
  };
  dragging.value = true;
  activeThumb.value = null;
  window.addEventListener('pointermove', onTrackPointerMove);
  window.addEventListener('pointerup', onTrackPointerUp);
  window.addEventListener('pointercancel', onTrackPointerUp);
  emit('dragStart', model.value);
}
function startDrag(e: PointerEvent, index: number) {
  e.preventDefault();
  activeThumb.value = index;
  dragging.value = true;
  const thumbEl = thumbEls.value[index];
  if (thumbEl) thumbEl.focus();
  else nextTick(() => thumbEls.value[index]?.focus());
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
}
function beginDrag(e: PointerEvent, index: number) {
  if (index < 0 || props.disabled || props.readonly || isThumbDisabled(index)) return;
  startDrag(e, index);
  setValue(index, valueFromPointer(e));
  emit('dragStart', model.value);
}
function onRailPointerdown(e: PointerEvent) {
  if (props.disabled || props.readonly) return;
  const target = e.target as HTMLElement;
  if (target !== railEl.value && target.closest('[data-part="thumb"]')) return;
  if (trackDraggable.value && target.closest('[data-part="track"]')) {
    beginTrackDrag(e);
    return;
  }
  const raw = valueFromPointer(e);
  if (props.addable && Array.isArray(model.value)) {
    const v = snap(raw);
    const current = values.value;
    const existing = current.findIndex((n) => Math.abs(n - v) < 1e-9);
    if (existing >= 0) {
      beginDrag(e, existing);
      return;
    }
    const list = [...current, v].sort((a, b) => a - b);
    const index = list.findIndex((n) => n === v);
    model.value = list;
    /* 新值已对齐落点，不能再走 beginDrag 的 setValue：此刻 props 还没回传新数组 */
    startDrag(e, index);
    emit('dragStart', list);
    return;
  }
  const index = closestThumb(raw);
  beginDrag(e, index);
}
function onThumbPointerdown(e: PointerEvent, index: number) {
  beginDrag(e, index);
}
function onThumbEnter(index: number) {
  if (!dragging.value) hoverThumb.value = index;
}
function onThumbLeave(index: number) {
  if (hoverThumb.value === index) hoverThumb.value = null;
}
function nudge(current: number, forward: boolean, amount: number) {
  const stops = stopValues.value;
  if (stops.length) {
    if (forward) return stops.find((stop) => stop > current + 1e-9) ?? stops[stops.length - 1];
    for (let i = stops.length - 1; i >= 0; i -= 1) {
      if (stops[i] < current - 1e-9) return stops[i];
    }
    return stops[0];
  }
  return current + (forward ? amount : -amount);
}
function onThumbKeydown(e: KeyboardEvent, index: number) {
  if (props.disabled || props.readonly || isThumbDisabled(index)) return;
  const current = values.value[index];
  const unit = (e.shiftKey ? step.value * 10 : step.value);
  const forward = !props.reverse;
  const stops = stopValues.value;
  let next = current;
  switch (e.key) {
    case 'ArrowRight':
    case 'ArrowUp':
      next = nudge(current, forward, unit);
      break;
    case 'ArrowLeft':
    case 'ArrowDown':
      next = nudge(current, !forward, unit);
      break;
    case 'PageUp':
      next = nudge(current, forward, step.value * 10);
      break;
    case 'PageDown':
      next = nudge(current, !forward, step.value * 10);
      break;
    case 'Home':
      next = stops.length ? stops[0] : min.value;
      break;
    case 'End':
      next = stops.length ? stops[stops.length - 1] : max.value;
      break;
    default:
      return;
  }
  e.preventDefault();
  setValue(index, next);
  emitChange();
  formItem?.onFieldBlur();
}

const rootAttrs = { 'data-part': 'root' };
const railAttrs = { 'data-part': 'rail' };
const railOn: KOnPack = { pointerdown: (e) => onRailPointerdown(e as PointerEvent) };
function thumbAttrs(index: number) {
  const v = values.value[index];
  const thumbDisabled = isThumbDisabled(index);
  return {
    role: 'slider',
    tabindex: thumbDisabled ? -1 : 0,
    'aria-valuemin': index > 0 ? values.value[index - 1] : min.value,
    'aria-valuemax': index < values.value.length - 1 ? values.value[index + 1] : max.value,
    'aria-valuenow': v,
    'aria-valuetext': tooltipText(v),
    'aria-orientation': props.vertical ? 'vertical' : 'horizontal',
    'aria-disabled': thumbDisabled || undefined,
    'aria-readonly': props.readonly || undefined,
  };
}
function thumbOn(index: number): KOnPack {
  return {
    pointerdown: (e) => onThumbPointerdown(e as PointerEvent, index),
    keydown: (e) => onThumbKeydown(e as KeyboardEvent, index),
    pointerenter: () => onThumbEnter(index),
    pointerleave: () => onThumbLeave(index),
  };
}

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
  window.removeEventListener('pointermove', onTrackPointerMove);
  window.removeEventListener('pointerup', onTrackPointerUp);
  window.removeEventListener('pointercancel', onTrackPointerUp);
});

const rootStyle = computed<CSSProperties>(() => ({
  ...(markEntries.value.length ? { '--k-slider-mark-space': '24px' } : {}),
}));

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KSliderRenderScope>(
  () => props.render,
  () => ({
    values: values.value,
    percents: percents.value,
    isRange: isRange.value,
    vertical: props.vertical,
    disabled: props.disabled,
    readonly: props.readonly,
    min: min.value,
    max: max.value,
    step: step.value,
    stops: stopValues.value,
    activeThumb: activeThumb.value,
    isThumbDisabled,
    rootAttrs,
    railAttrs,
    railOn,
    thumbAttrs,
    thumbOn,
    setValue,
    slots,
  }),
);

defineSlots<{
  prefix?(): VNodeChild;
  suffix?(): VNodeChild;
  render?(scope: KSliderRenderScope): VNodeChild;
}>();
</script>

<style>
.k-slider {
  --k-slider-rail-size: 8px;
  --k-slider-thumb-size: 16px;
  --k-slider-active-color: var(--k-color-primary);
  --k-slider-rail-color: var(--k-color-fill-secondary);
  --k-slider-mark-color: var(--k-color-text-tertiary);
  --k-slider-mark-space: 0px;

  position: relative;
  display: flex;
  align-items: center;
  gap: var(--k-size-sm);
  width: 100%;
  padding-block: calc(var(--k-slider-thumb-size) / 2) calc(var(--k-slider-thumb-size) / 2 + var(--k-slider-mark-space));
  color: var(--k-color-text);
  font-size: var(--k-font-size-sm);
}
.k-slider *,
.k-slider *::before,
.k-slider *::after {
  box-sizing: border-box;
}
.k-slider--sm { --k-slider-rail-size: 4px; --k-slider-thumb-size: 12px; }
.k-slider--lg { --k-slider-rail-size: 12px; --k-slider-thumb-size: 20px; }
.k-slider.is-disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.k-slider__affix {
  display: inline-flex;
  align-items: center;
  flex: none;
}
.k-slider__rail {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
  height: var(--k-slider-rail-size);
  border-radius: 999px;
  background: var(--k-slider-rail-color);
  cursor: pointer;
  touch-action: none;
}
.k-slider__track {
  position: absolute;
  inset-block: 0;
  inset-inline-start: 0;
  border-radius: inherit;
  background: var(--k-slider-active-color);
  transition: left var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    width var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
/* 拖动中填充条必须逐帧跟手，过渡会让它落后于滑块 */
.k-slider.is-dragging .k-slider__track {
  transition: none;
}
.k-slider__track.is-draggable {
  cursor: grab;
}
.k-slider.is-dragging .k-slider__track.is-draggable {
  cursor: grabbing;
}
/* 停靠点圆点：不透明底，盖住同位置的刻度点 */
.k-slider__stop-dot {
  position: absolute;
  top: 50%;
  left: 0;
  width: calc(var(--k-slider-thumb-size) * 0.5);
  height: calc(var(--k-slider-thumb-size) * 0.5);
  border: calc(var(--k-slider-thumb-size) / 8) solid var(--k-slider-active-color);
  border-radius: 50%;
  background: var(--k-color-bg-container);
  transform: translate(-50%, -50%);
  z-index: 1;
  pointer-events: none;
}
/* 进度到达或超过该停靠点后，圆点放大并溢出轨道 */
.k-slider__stop-dot.is-reached {
  width: calc(var(--k-slider-thumb-size) * 0.75);
  height: calc(var(--k-slider-thumb-size) * 0.75);
  box-shadow: 0 0 0 1px var(--k-slider-active-color);
}
.k-slider__thumb-wrap {
  position: absolute;
  top: 50%;
  left: var(--k-slider-percent, 0%);
  width: var(--k-slider-thumb-size);
  height: var(--k-slider-thumb-size);
  transform: translate(-50%, -50%);
  z-index: 2;
}
.k-slider__thumb-wrap.is-disabled {
  z-index: 1;
}
.k-slider__thumb {
  display: block;
  width: 100%;
  height: 100%;
  border: calc(var(--k-slider-thumb-size) / 8) solid var(--k-slider-active-color);
  border-radius: 50%;
  background: var(--k-color-bg-container);
  box-shadow: 0 0 0 2px var(--k-color-bg-container);
  outline: none;
  cursor: grab;
  transition: box-shadow var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-slider__thumb:focus-visible,
.k-slider__thumb.is-active {
  box-shadow:
    0 0 0 2px var(--k-color-bg-container),
    0 0 0 calc(2px + var(--k-control-outline-width)) var(--k-control-outline);
}
.k-slider.is-disabled .k-slider__thumb {
  cursor: not-allowed;
}
.k-slider__thumb.is-disabled {
  border-color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-slider__tooltip {
  position: absolute;
  bottom: calc(100% + var(--k-size-xs));
  left: 50%;
  transform: translateX(-50%);
  padding: 2px 6px;
  border-radius: var(--k-border-radius-sm);
  background: light-dark(var(--k-color-bg-spotlight), var(--k-neutral-5));
  color: var(--k-color-text-light-solid);
  font-size: var(--k-font-size-sm);
  line-height: var(--k-line-height);
  white-space: nowrap;
  pointer-events: none;
}
.k-slider__mark {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  color: var(--k-slider-mark-color);
  font-size: var(--k-font-size-sm);
  pointer-events: none;
}
.k-slider__mark-dot {
  display: block;
  width: 4px;
  height: 4px;
  margin: 0 auto;
  border-radius: 50%;
  background: currentColor;
}
.k-slider__mark-label {
  position: absolute;
  top: calc(100% + 6px);
  left: 50%;
  transform: translateX(-50%);
  white-space: nowrap;
}
.k-slider--error { --k-slider-active-color: var(--k-color-error); }
.k-slider--warning { --k-slider-active-color: var(--k-color-warning); }

.k-slider--vertical {
  display: inline-flex;
  flex-direction: column;
  width: auto;
  height: 200px;
  padding: 0 calc(var(--k-slider-thumb-size) / 2 + var(--k-slider-mark-space));
}
.k-slider--vertical .k-slider__rail {
  width: var(--k-slider-rail-size);
  height: auto;
  min-height: 0;
}
.k-slider--vertical .k-slider__track {
  inset-block: auto;
  inset-inline: 0;
  bottom: 0;
}
.k-slider--vertical .k-slider__stop-dot {
  top: auto;
  left: 50%;
  transform: translate(-50%, 50%);
}
.k-slider--vertical .k-slider__thumb-wrap {
  top: auto;
  left: 50%;
  transform: translate(-50%, 50%);
}
.k-slider--vertical .k-slider__tooltip {
  bottom: 50%;
  left: calc(100% + var(--k-size-xs));
  transform: translateY(50%);
}
.k-slider--vertical .k-slider__mark {
  left: 50%;
  top: auto;
  transform: translate(-50%, 50%);
}
.k-slider--vertical .k-slider__mark-label {
  top: 50%;
  left: calc(100% + 6px);
  transform: translateY(-50%);
}
@media (prefers-reduced-motion: reduce) {
  .k-slider__track,
  .k-slider__thumb {
    transition: none;
  }
}
</style>