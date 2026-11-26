<template>
  <div
    ref="rootRef"
    data-part="root"
    class="k-swipe-cell"
    :class="[classNames?.root, { 'is-open': model, 'is-dragging': dragging }]"
    :style="styles?.root"
    @keydown.esc="close"
  >
    <div
      v-if="leftActions.length"
      data-part="actions"
      class="k-swipe-cell__actions k-swipe-cell__actions--left"
      :class="classNames?.actions"
      :style="[leftStyle, styles?.actions]"
      :inert="model !== 'left' || undefined"
    >
      <KSwipeAction
        v-for="action in leftActions"
        :key="action.key ?? action.text"
        :text="action.text"
        :color="action.color"
        :disabled="action.disabled"
        @click="onAction(action, 'left')"
      />
    </div>

    <div
      v-if="rightActions.length"
      data-part="actions"
      class="k-swipe-cell__actions k-swipe-cell__actions--right"
      :class="classNames?.actions"
      :style="[rightStyle, styles?.actions]"
      :inert="model !== 'right' || undefined"
    >
      <KSwipeAction
        v-for="action in rightActions"
        :key="action.key ?? action.text"
        :text="action.text"
        :color="action.color"
        :disabled="action.disabled"
        @click="onAction(action, 'right')"
      />
    </div>

    <div
      ref="contentRef"
      data-part="content"
      class="k-swipe-cell__content"
      :class="classNames?.content"
      :style="[contentStyle, styles?.content]"
      tabindex="0"
      @pointerdown="onPointerDown"
      @click="onContentClick"
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import KSwipeAction from './SwipeAction.vue';

defineOptions({ name: 'KSwipeCell' });

export type KSwipeSide = 'left' | 'right' | null;
export interface KSwipeCellAction {
  key?: string | number;
  text: string;
  color?: string;
  disabled?: boolean;
  [key: string]: unknown;
}

type SwipeCellPart = 'root' | 'actions' | 'content';

interface KSwipeCellProps {
  leftActions?: KSwipeCellAction[];
  rightActions?: KSwipeCellAction[];
  disabled?: boolean;
  threshold?: number;
  actionWidth?: number;
  classNames?: Partial<Record<SwipeCellPart, string>>;
  styles?: Partial<Record<SwipeCellPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSwipeCellProps>(), {
  leftActions: () => [],
  rightActions: () => [],
  disabled: false,
  threshold: 30,
  actionWidth: 72,
});

const model = defineModel<KSwipeSide>({ default: null });
const emit = defineEmits<{
  action: [action: KSwipeCellAction, side: 'left' | 'right'];
  click: [event: MouseEvent];
  open: [side: KSwipeSide];
}>();

const rootRef = ref<HTMLElement | null>(null);
const contentRef = ref<HTMLElement | null>(null);
const dragging = ref(false);
const dragOffset = ref(0);
let startX = 0;
let startY = 0;
let startOffset = 0;
let horizontal = false;
let suppressClick = false;

const leftWidth = computed(() => props.leftActions.length * props.actionWidth);
const rightWidth = computed(() => props.rightActions.length * props.actionWidth);

const leftStyle = computed<CSSProperties>(() => ({
  width: `${leftWidth.value}px`,
  '--k-swipe-action-width': `${props.actionWidth}px`,
  left: 0,
}));
const rightStyle = computed<CSSProperties>(() => ({
  width: `${rightWidth.value}px`,
  '--k-swipe-action-width': `${props.actionWidth}px`,
  right: 0,
}));

const offset = computed(() => {
  if (dragging.value) return dragOffset.value;
  if (model.value === 'left') return leftWidth.value;
  if (model.value === 'right') return -rightWidth.value;
  return 0;
});

const contentStyle = computed<CSSProperties>(() => ({
  transform: `translateX(${offset.value}px)`,
  transition: dragging.value ? 'none' : 'transform 180ms var(--k-motion-ease-out)',
}));

function open(side: KSwipeSide) {
  model.value = side;
  emit('open', side);
}

function close() {
  if (model.value !== null) open(null);
  dragOffset.value = 0;
}

function onPointerDown(event: PointerEvent) {
  if (props.disabled || event.button !== 0) return;
  if ((event.target as HTMLElement | null)?.closest('a, button, input, textarea, select')) return;
  startX = event.clientX;
  startY = event.clientY;
  startOffset = offset.value;
  horizontal = false;
  dragging.value = true;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return;
  const deltaX = event.clientX - startX;
  const deltaY = event.clientY - startY;
  if (!horizontal) {
    if (Math.abs(deltaX) < 6 && Math.abs(deltaY) < 6) return;
    if (Math.abs(deltaY) > Math.abs(deltaX)) {
      stopDrag();
      return;
    }
    horizontal = true;
    suppressClick = true;
  }
  const raw = startOffset + deltaX;
  dragOffset.value = Math.min(Math.max(raw, -rightWidth.value), leftWidth.value);
}

function onPointerUp() {
  if (!dragging.value) return;
  const current = dragOffset.value;
  stopDrag();
  if (current > props.threshold) open('left');
  else if (current < -props.threshold) open('right');
  else open(null);
  setTimeout(() => {
    suppressClick = false;
  }, 0);
}

function stopDrag() {
  dragging.value = false;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
}

function onAction(action: KSwipeCellAction, side: 'left' | 'right') {
  if (action.disabled) return;
  emit('action', action, side);
  close();
}

function onContentClick(event: MouseEvent) {
  if (suppressClick) {
    event.preventDefault();
    event.stopPropagation();
    return;
  }
  if (model.value) {
    event.preventDefault();
    close();
    return;
  }
  emit('click', event);
}

watch(
  () => [props.leftActions.length, props.rightActions.length, props.actionWidth],
  () => {
    if (model.value === 'left' && !leftWidth.value) open(null);
    if (model.value === 'right' && !rightWidth.value) open(null);
  },
);

onBeforeUnmount(stopDrag);

defineExpose({ open, close });
</script>

<style>
.k-swipe-cell {
  position: relative;
  width: 100%;
  overflow: hidden;
  background: var(--k-color-bg-container);
  font-family: var(--k-font-family);
  touch-action: pan-y;
}
.k-swipe-cell__actions {
  position: absolute;
  top: 0;
  bottom: 0;
  z-index: 0;
  display: flex;
}
.k-swipe-cell__actions--left {
  left: 0;
}
.k-swipe-cell__actions--right {
  right: 0;
}
.k-swipe-cell__content {
  position: relative;
  z-index: 1;
  background: var(--k-color-bg-container);
  outline: none;
  will-change: transform;
}
.k-swipe-cell__content:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-swipe-cell.is-dragging .k-swipe-cell__content {
  user-select: none;
}
.k-swipe-cell.is-dragging .k-swipe-cell__actions {
  pointer-events: auto;
}
@media (prefers-reduced-motion: reduce) {
  .k-swipe-cell__content {
    transition: none !important;
  }
}
</style>