<template>
  <div
    ref="rootRef"
    data-part="root"
    class="k-splitter"
    :class="[`k-splitter--${direction}`, { 'is-disabled': disabled }, classNames?.root]"
    :style="styles?.root"
  >
    <template v-for="(panel, index) in resolvedPanels" :key="panel.key ?? index">
      <div
        v-if="index > 0"
        data-part="gutter"
        class="k-splitter__gutter"
        :class="[
          classNames?.gutter,
          { 'is-active': dragIndex === index, 'is-disabled': disabled },
        ]"
        :style="[gutterStyle, styles?.gutter]"
        role="separator"
        :aria-orientation="direction === 'horizontal' ? 'vertical' : 'horizontal'"
        :aria-label="`调整第 ${index} 与第 ${index + 1} 个面板${direction === 'horizontal' ? '宽度' : '高度'}`"
        :aria-valuenow="Math.round(sizes[index - 1] ?? 0)"
        :aria-valuemin="panelMin(index - 1)"
        :aria-valuemax="panelMax(index - 1)"
        :tabindex="disabled ? -1 : 0"
        :aria-disabled="disabled || undefined"
        @pointerdown="startDrag(index, $event)"
        @keydown="onGutterKeydown(index, $event)"
      >
        <span class="k-splitter__gutter-line" aria-hidden="true" />
        <slot name="gutter" :index="index" />
      </div>
      <div
        data-part="panel"
        class="k-splitter__panel"
        :class="classNames?.panel"
        :style="[panelStyle(index), styles?.panel]"
      >
        <slot name="panel" :panel="panel" :index="index" />
      </div>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KSplitter' });

export interface KSplitterPanel {
  key?: string | number;
  min?: number;
  max?: number;
}

export type KSplitterDirection = 'horizontal' | 'vertical';
type SplitterPart = 'root' | 'panel' | 'gutter';

interface KSplitterProps {
  panels?: KSplitterPanel[];
  direction?: KSplitterDirection;
  gutterSize?: number;
  step?: number;
  disabled?: boolean;
  classNames?: Partial<Record<SplitterPart, string>>;
  styles?: Partial<Record<SplitterPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSplitterProps>(), {
  panels: () => [],
  direction: 'horizontal',
  gutterSize: 8,
  step: 2,
  disabled: false,
});

const model = defineModel<number[]>({ default: undefined });
const emit = defineEmits<{
  resizeStart: [sizes: number[]];
  resize: [sizes: number[]];
  resizeEnd: [sizes: number[]];
}>();

const rootRef = ref<HTMLElement | null>(null);
const internal = ref<number[] | null>(null);
const dragIndex = ref(-1);
let dragStart = 0;
let dragSizes: number[] = [];

const resolvedPanels = computed<KSplitterPanel[]>(() => {
  if (props.panels.length) return props.panels;
  const count = model.value?.length || internal.value?.length || 2;
  return Array.from({ length: count }, () => ({}));
});

const count = computed(() => resolvedPanels.value.length || 2);

function normalize(input: number[] | null | undefined, length: number) {
  if (!input || input.length !== length) {
    return Array.from({ length }, () => 100 / length);
  }
  const positive = input.map(value => (Number.isFinite(value) && value > 0 ? value : 0));
  const sum = positive.reduce((total, value) => total + value, 0);
  if (!sum) return Array.from({ length }, () => 100 / length);
  return positive.map(value => (value / sum) * 100);
}

const sizes = computed(() => {
  const source = internal.value?.length === count.value ? internal.value : model.value;
  return normalize(source, count.value);
});

watch(count, () => {
  internal.value = null;
});

watch(
  () => model.value,
  next => {
    if (dragIndex.value === -1) internal.value = next && next.length === count.value ? [...next] : null;
  },
  { deep: true },
);

function panelMin(index: number) {
  return Math.max(resolvedPanels.value[index]?.min ?? 0, 0);
}

function panelMax(index: number) {
  const min = panelMin(index);
  const max = resolvedPanels.value[index]?.max;
  return Math.min(Math.max(max ?? 100, min), 100);
}

function panelStyle(index: number): CSSProperties {
  const isHorizontal = props.direction === 'horizontal';
  return {
    flexGrow: sizes.value[index] ?? 1,
    flexBasis: 0,
    minWidth: isHorizontal ? `${panelMin(index)}%` : 0,
    maxWidth: isHorizontal ? `${panelMax(index)}%` : undefined,
    minHeight: isHorizontal ? 0 : `${panelMin(index)}%`,
    maxHeight: isHorizontal ? undefined : `${panelMax(index)}%`,
  };
}

const gutterStyle = computed<CSSProperties>(() => ({
  flex: `0 0 ${Math.max(props.gutterSize, 2)}px`,
}));

function apply(next: number[]) {
  const normalized = normalize(next, count.value);
  internal.value = normalized;
  model.value = normalized.map(value => Math.round(value * 100) / 100);
  emit('resize', [...normalized]);
  return normalized;
}

function adjust(index: number, delta: number) {
  if (props.disabled) return sizes.value;
  const current = [...sizes.value];
  const before = index - 1;
  const after = index;
  const minBefore = panelMin(before);
  const maxBefore = panelMax(before);
  const minAfter = panelMin(after);
  const maxAfter = panelMax(after);
  const lower = Math.max(minBefore - current[before], current[after] - maxAfter);
  const upper = Math.min(maxBefore - current[before], current[after] - minAfter);
  const appliedDelta = Math.min(Math.max(delta, lower), upper);
  current[before] += appliedDelta;
  current[after] -= appliedDelta;
  return apply(current);
}

function startDrag(index: number, event: PointerEvent) {
  if (props.disabled || event.button !== 0) return;
  event.preventDefault();
  dragIndex.value = index;
  dragSizes = [...sizes.value];
  const rect = rootRef.value?.getBoundingClientRect();
  dragStart = props.direction === 'horizontal'
    ? (event.clientX - (rect?.left ?? 0))
    : (event.clientY - (rect?.top ?? 0));
  emit('resizeStart', [...sizes.value]);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', stopDrag);
  window.addEventListener('pointercancel', stopDrag);
}

function onPointerMove(event: PointerEvent) {
  if (dragIndex.value === -1) return;
  const rect = rootRef.value?.getBoundingClientRect();
  const total = props.direction === 'horizontal' ? rect?.width : rect?.height;
  if (!total) return;
  const position = props.direction === 'horizontal'
    ? event.clientX - (rect?.left ?? 0)
    : event.clientY - (rect?.top ?? 0);
  const delta = ((position - dragStart) / total) * 100;
  internal.value = dragSizes;
  adjust(dragIndex.value, delta);
}

function stopDrag() {
  if (dragIndex.value === -1) return;
  const final = [...sizes.value];
  dragIndex.value = -1;
  dragSizes = [];
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', stopDrag);
  window.removeEventListener('pointercancel', stopDrag);
  emit('resizeEnd', final);
}

function onGutterKeydown(index: number, event: KeyboardEvent) {
  if (props.disabled) return;
  const horizontal = props.direction === 'horizontal';
  const negative = horizontal ? 'ArrowLeft' : 'ArrowUp';
  const positive = horizontal ? 'ArrowRight' : 'ArrowDown';
  if (event.key !== negative && event.key !== positive && event.key !== 'Home' && event.key !== 'End') return;
  event.preventDefault();
  const step = props.step * (event.shiftKey ? 5 : 1);
  if (event.key === negative) adjust(index, -step);
  else if (event.key === positive) adjust(index, step);
  else if (event.key === 'Home') adjust(index, panelMin(index - 1) - sizes.value[index - 1]);
  else adjust(index, panelMax(index - 1) - sizes.value[index - 1]);
}

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', stopDrag);
  window.removeEventListener('pointercancel', stopDrag);
});

defineExpose({ sizes });
</script>

<style>
.k-splitter {
  --k-splitter-gutter-size: 8px;
  --k-splitter-gutter-line: var(--k-color-border-secondary);
  --k-splitter-gutter-line-active: var(--k-color-primary);

  display: flex;
  width: 100%;
  min-width: 0;
  min-height: 0;
  font-family: var(--k-font-family);
}
.k-splitter--horizontal {
  flex-direction: row;
}
.k-splitter--vertical {
  flex-direction: column;
}
.k-splitter__panel {
  position: relative;
  min-width: 0;
  overflow: hidden;
}
.k-splitter--vertical .k-splitter__panel {
  min-height: 0;
}
.k-splitter__gutter {
  position: relative;
  display: flex;
  flex: none;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  outline: none;
  touch-action: none;
  cursor: col-resize;
}
.k-splitter--vertical .k-splitter__gutter {
  cursor: row-resize;
}
.k-splitter__gutter-line {
  width: 1px;
  height: 100%;
  background: var(--k-splitter-gutter-line);
  transition: background var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-splitter--vertical .k-splitter__gutter-line {
  width: 100%;
  height: 1px;
}
.k-splitter__gutter:hover .k-splitter__gutter-line,
.k-splitter__gutter.is-active .k-splitter__gutter-line {
  background: var(--k-splitter-gutter-line-active);
}
.k-splitter__gutter:focus-visible .k-splitter__gutter-line {
  background: var(--k-splitter-gutter-line-active);
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-splitter__gutter.is-disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
</style>