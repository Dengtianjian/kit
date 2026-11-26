<template>
  <div
    data-part="root"
    class="k-picker-view"
    :class="[{ 'is-disabled': disabled }, classNames?.root]"
    :style="[rootStyle, styles?.root]"
    role="group"
    :aria-label="ariaLabel"
  >
    <div
      v-for="(column, columnIndex) in columns"
      :key="column.key ?? columnIndex"
      data-part="column"
      class="k-picker-view__column"
      :class="classNames?.column"
      :style="styles?.column"
    >
      <div
        :ref="el => setColumnRef(el as HTMLElement | null, columnIndex)"
        data-part="scroller"
        class="k-picker-view__scroller"
        :class="classNames?.scroller"
        :style="[scrollerStyle, styles?.scroller]"
        role="listbox"
        :aria-label="column.label || `第 ${columnIndex + 1} 列`"
        :tabindex="disabled ? -1 : 0"
        @scroll="onScroll(columnIndex)"
        @pointerdown="stopScrollAnimation(columnIndex)"
        @wheel.passive="stopScrollAnimation(columnIndex)"
        @keydown="onKeydown(columnIndex, $event)"
        @click="focusColumn(columnIndex)"
      >
        <div class="k-picker-view__spacer" :style="{ height: `${padding}px` }" aria-hidden="true" />
        <div
          v-for="(option, optionIndex) in column.options"
          :key="option.value ?? option.label ?? optionIndex"
          data-part="option"
          class="k-picker-view__option"
          :class="[
            classNames?.option,
            {
              'is-selected': selectedIndex(columnIndex) === optionIndex,
              'is-disabled': option.disabled,
            },
          ]"
          :style="[optionStyle, styles?.option]"
          role="option"
          :aria-selected="selectedIndex(columnIndex) === optionIndex"
          :aria-disabled="option.disabled || undefined"
          @click.stop="choose(columnIndex, optionIndex)"
        >{{ option.label }}</div>
        <div class="k-picker-view__spacer" :style="{ height: `${padding}px` }" aria-hidden="true" />
      </div>
    </div>
    <div class="k-picker-view__highlight" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KPickerView' });

export type KPickerValue = string | number | boolean | null | undefined;
export interface KPickerOption {
  label: string;
  value: KPickerValue;
  disabled?: boolean;
  [key: string]: unknown;
}
export interface KPickerColumn {
  key?: string | number;
  label?: string;
  options: KPickerOption[];
}

type PickerViewPart = 'root' | 'column' | 'scroller' | 'option' | 'highlight';

interface KPickerViewProps {
  columns?: KPickerColumn[];
  visibleCount?: number;
  itemHeight?: number;
  disabled?: boolean;
  ariaLabel?: string;
  classNames?: Partial<Record<PickerViewPart, string>>;
  styles?: Partial<Record<PickerViewPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KPickerViewProps>(), {
  columns: () => [],
  visibleCount: 5,
  itemHeight: 36,
  disabled: false,
  ariaLabel: '选择器',
});

const model = defineModel<KPickerValue[]>({ default: () => [] });
const emit = defineEmits<{
  change: [values: KPickerValue[], column: number, value: KPickerValue];
}>();

const columnRefs = ref<HTMLElement[]>([]);
const scrollTimers: Array<ReturnType<typeof setTimeout> | null> = [];
const animationFrames: Array<number | null> = [];
const animating: boolean[] = [];
let syncing = false;
let skipSync = false;

const padding = computed(() => Math.floor(Math.max(props.visibleCount, 1) / 2) * props.itemHeight);
const rootStyle = computed<CSSProperties>(() => ({
  '--k-picker-item-height': `${props.itemHeight}px`,
  '--k-picker-visible-count': props.visibleCount,
}));
const scrollerStyle = computed<CSSProperties>(() => ({
  height: `${Math.max(props.visibleCount, 1) * props.itemHeight}px`,
}));
const optionStyle = computed<CSSProperties>(() => ({ height: `${props.itemHeight}px` }));

function setColumnRef(el: HTMLElement | null, index: number) {
  if (el) columnRefs.value[index] = el;
}

function optionIndexFor(columnIndex: number, value: KPickerValue) {
  const options = props.columns[columnIndex]?.options ?? [];
  const found = options.findIndex(option => Object.is(option.value, value));
  return found >= 0 ? found : 0;
}

function selectedIndex(columnIndex: number) {
  const column = props.columns[columnIndex];
  if (!column?.options.length) return 0;
  const value = model.value?.[columnIndex];
  return optionIndexFor(columnIndex, value);
}

function nearestEnabled(columnIndex: number, index: number) {
  const options = props.columns[columnIndex]?.options ?? [];
  if (!options.length) return 0;
  if (!options[index]?.disabled) return index;
  for (let offset = 1; offset < options.length; offset += 1) {
    if (!options[index - offset]?.disabled && index - offset >= 0) return index - offset;
    if (!options[index + offset]?.disabled && index + offset < options.length) return index + offset;
  }
  return index;
}

function stopScrollAnimation(columnIndex: number) {
  const frame = animationFrames[columnIndex];
  if (frame != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
  animationFrames[columnIndex] = null;
  animating[columnIndex] = false;
  const el = columnRefs.value[columnIndex];
  if (el) el.style.scrollSnapType = '';
}

function scrollToIndex(columnIndex: number, index: number, smooth = false) {
  const el = columnRefs.value[columnIndex];
  if (!el) return;
  const top = index * props.itemHeight;
  stopScrollAnimation(columnIndex);
  if (Math.abs(el.scrollTop - top) < 1) return;
  if (!smooth || typeof requestAnimationFrame !== 'function' || typeof performance === 'undefined') {
    el.scrollTo?.({ top, behavior: 'auto' });
    return;
  }
  const start = el.scrollTop;
  const distance = top - start;
  const duration = Math.min(260, Math.max(140, Math.abs(distance) * 1.5));
  const started = performance.now();
  animating[columnIndex] = true;
  el.style.scrollSnapType = 'none';
  const tick = (now: number) => {
    const progress = Math.min((now - started) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    el.scrollTop = start + distance * eased;
    if (progress < 1) {
      animationFrames[columnIndex] = requestAnimationFrame(tick);
    } else {
      animationFrames[columnIndex] = null;
      animating[columnIndex] = false;
      el.style.scrollSnapType = '';
    }
  };
  animationFrames[columnIndex] = requestAnimationFrame(tick);
}

function syncColumns() {
  if (skipSync) {
    skipSync = false;
    return;
  }
  syncing = true;
  nextTick(() => {
    props.columns.forEach((_, index) => scrollToIndex(index, selectedIndex(index)));
    syncing = false;
  });
}

function commit(columnIndex: number, index: number, smooth = false) {
  const column = props.columns[columnIndex];
  if (!column?.options.length) return;
  const safeIndex = nearestEnabled(columnIndex, index);
  const option = column.options[safeIndex];
  if (!option) return;
  scrollToIndex(columnIndex, safeIndex, smooth);
  const next = props.columns.map((entry, entryIndex) => {
    if (entryIndex === columnIndex) return option.value;
    return entry.options[selectedIndex(entryIndex)]?.value;
  });
  if (next.every((value, i) => Object.is(value, model.value?.[i]))) return;
  skipSync = true;
  model.value = next;
  emit('change', next, columnIndex, option.value);
}

function onScroll(columnIndex: number) {
  if (syncing || animating[columnIndex]) return;
  if (scrollTimers[columnIndex]) clearTimeout(scrollTimers[columnIndex]!);
  scrollTimers[columnIndex] = setTimeout(() => {
    if (animating[columnIndex]) return;
    const el = columnRefs.value[columnIndex];
    if (!el) return;
    const optionCount = props.columns[columnIndex]?.options.length ?? 0;
    const index = Math.max(0, Math.min(Math.round(el.scrollTop / props.itemHeight), Math.max(optionCount - 1, 0)));
    commit(columnIndex, index, true);
  }, 80);
}

function choose(columnIndex: number, index: number) {
  if (props.disabled) return;
  const option = props.columns[columnIndex]?.options[index];
  if (!option || option.disabled) return;
  commit(columnIndex, index, true);
}

function move(columnIndex: number, step: number) {
  const options = props.columns[columnIndex]?.options ?? [];
  let index = selectedIndex(columnIndex);
  for (let i = 0; i < options.length; i += 1) {
    index = (index + step + options.length) % options.length;
    if (!options[index].disabled) break;
  }
  commit(columnIndex, index, true);
}

function onKeydown(columnIndex: number, event: KeyboardEvent) {
  if (props.disabled) return;
  if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
    event.preventDefault();
    move(columnIndex, event.key === 'ArrowDown' ? 1 : -1);
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    const options = props.columns[columnIndex]?.options ?? [];
    const indexes = options.map((_, index) => index).filter(index => !options[index].disabled);
    if (!indexes.length) return;
    commit(columnIndex, event.key === 'Home' ? indexes[0] : indexes[indexes.length - 1], true);
  }
}

function focusColumn(columnIndex: number) {
  columnRefs.value[columnIndex]?.focus({ preventScroll: true });
}

watch(model, syncColumns, { deep: true });
watch(() => props.columns, syncColumns, { deep: true });
watch(() => [props.visibleCount, props.itemHeight], syncColumns);

onMounted(syncColumns);
onBeforeUnmount(() => {
  scrollTimers.forEach(timer => timer && clearTimeout(timer));
  animationFrames.forEach((frame, index) => {
    if (frame != null && typeof cancelAnimationFrame === 'function') cancelAnimationFrame(frame);
    stopScrollAnimation(index);
  });
});

defineExpose({ scrollToIndex, selectedIndex });
</script>

<style>
.k-picker-view {
  position: relative;
  display: flex;
  width: 100%;
  overflow: hidden;
  background: var(--k-color-bg-container);
  font-family: var(--k-font-family);
  font-size: var(--k-font-size);
  user-select: none;
  -webkit-user-select: none;
}
.k-picker-view__column {
  position: relative;
  min-width: 0;
  flex: 1;
  border-right: 1px solid var(--k-color-border-secondary);
}
.k-picker-view__column:last-child {
  border-right: none;
}
.k-picker-view__scroller {
  position: relative;
  z-index: 1;
  overflow-y: auto;
  scroll-snap-type: y mandatory;
  overscroll-behavior: contain;
  touch-action: pan-y;
  scrollbar-width: none;
  outline: none;
  mask-image: linear-gradient(to bottom, transparent 0, #000 15%, #000 85%, transparent 100%);
}
.k-picker-view__scroller::-webkit-scrollbar {
  display: none;
}
.k-picker-view__scroller:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-picker-view__option {
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 8px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
  line-height: 1.2;
  white-space: nowrap;
  scroll-snap-align: center;
  cursor: pointer;
  transition: color var(--k-motion-duration-fast) var(--k-motion-ease-out), font-size var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-picker-view__option.is-selected {
  color: var(--k-color-text);
  font-size: var(--k-font-size);
  font-weight: 600;
}
.k-picker-view__option.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-picker-view__highlight {
  position: absolute;
  top: 50%;
  right: 0;
  left: 0;
  height: var(--k-picker-item-height);
  border-top: 1px solid var(--k-color-border-secondary);
  border-bottom: 1px solid var(--k-color-border-secondary);
  background: var(--k-color-fill-quaternary);
  pointer-events: none;
  transform: translateY(-50%);
}
.k-picker-view.is-disabled {
  opacity: 0.55;
}
</style>