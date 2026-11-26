<template>
  <Teleport :to="teleportTarget">
    <button
      ref="rootRef"
      data-part="root"
      type="button"
      class="k-floating-bubble"
      :class="[classNames?.root, { 'is-dragging': dragging }, popupClasses]"
      :style="[rootStyle, styles?.root]"
      :data-k-theme="popupTheme"
      :aria-label="ariaLabel"
      :disabled="disabled"
      @click="onClick"
      @pointerdown="onPointerDown"
      @keydown.esc="reset"
    >
      <slot>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M21 11.5a8.5 8.5 0 0 1-12.6 7.4L3 21l2.1-5.4A8.5 8.5 0 1 1 21 11.5z" />
        </svg>
      </slot>
      <span v-if="badge !== undefined && badge !== ''" data-part="badge" class="k-floating-bubble__badge" :class="classNames?.badge" :style="styles?.badge">
        {{ badge }}
      </span>
    </button>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';

defineOptions({ name: 'KFloatingBubble' });

export interface KFloatingBubblePosition {
  x: number;
  y: number;
}

type FloatingBubblePart = 'root' | 'badge';

interface KFloatingBubbleProps {
  size?: number;
  gap?: number;
  axis?: 'both' | 'x' | 'y';
  magnetic?: boolean;
  draggable?: boolean;
  badge?: string | number;
  ariaLabel?: string;
  disabled?: boolean;
  classNames?: Partial<Record<FloatingBubblePart, string>>;
  styles?: Partial<Record<FloatingBubblePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KFloatingBubbleProps>(), {
  size: 56,
  gap: 12,
  axis: 'both',
  magnetic: true,
  draggable: true,
  badge: undefined,
  ariaLabel: '悬浮按钮',
  disabled: false,
});

const position = defineModel<KFloatingBubblePosition | null>('position', { default: null });
const emit = defineEmits<{
  click: [];
  dragStart: [position: KFloatingBubblePosition];
  dragEnd: [position: KFloatingBubblePosition];
  update: [position: KFloatingBubblePosition];
}>();

const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const rootRef = ref<HTMLElement | null>(null);
const dragging = ref(false);
const pos = ref<KFloatingBubblePosition>({ x: 0, y: 0 });
let startPointer = { x: 0, y: 0 };
let startPosition = { x: 0, y: 0 };
let moved = false;
let suppressClick = false;

const rootStyle = computed<CSSProperties>(() => ({
  '--k-floating-bubble-size': `${props.size}px`,
  transform: `translate3d(${pos.value.x}px, ${pos.value.y}px, 0)`,
  transition: dragging.value ? 'none' : 'transform 220ms var(--k-motion-ease-out)',
  ...(props.styles?.root ?? {}),
}));

function clampPosition(value: KFloatingBubblePosition): KFloatingBubblePosition {
  if (typeof window === 'undefined') return value;
  const maxX = Math.max(window.innerWidth - props.size - props.gap, props.gap);
  const maxY = Math.max(window.innerHeight - props.size - props.gap, props.gap);
  return {
    x: Math.min(Math.max(value.x, props.gap), maxX),
    y: Math.min(Math.max(value.y, props.gap), maxY),
  };
}

function applyPosition(next: KFloatingBubblePosition, emitChange = true) {
  pos.value = clampPosition(next);
  if (emitChange) {
    position.value = { ...pos.value };
    emit('update', { ...pos.value });
  }
}

function reset() {
  if (!position.value) return;
  applyPosition({ ...position.value }, false);
}

function onClick() {
  if (suppressClick) return;
  emit('click');
}

function onPointerDown(event: PointerEvent) {
  if (!props.draggable || props.disabled || event.button !== 0) return;
  event.preventDefault();
  dragging.value = true;
  moved = false;
  startPointer = { x: event.clientX, y: event.clientY };
  startPosition = { ...pos.value };
  rootRef.value?.setPointerCapture?.(event.pointerId);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
  emit('dragStart', { ...pos.value });
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return;
  const deltaX = props.axis === 'y' ? 0 : event.clientX - startPointer.x;
  const deltaY = props.axis === 'x' ? 0 : event.clientY - startPointer.y;
  if (Math.abs(event.clientX - startPointer.x) + Math.abs(event.clientY - startPointer.y) > 4) moved = true;
  pos.value = clampPosition({
    x: startPosition.x + deltaX,
    y: startPosition.y + deltaY,
  });
}

function onPointerUp() {
  if (!dragging.value) return;
  dragging.value = false;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);

  if (moved) {
    suppressClick = true;
    setTimeout(() => {
      suppressClick = false;
    }, 0);
    let next = { ...pos.value };
    if (props.magnetic && props.axis !== 'y' && typeof window !== 'undefined') {
      const center = next.x + props.size / 2;
      next = { ...next, x: center < window.innerWidth / 2 ? props.gap : window.innerWidth - props.size - props.gap };
    }
    applyPosition(next);
    emit('dragEnd', { ...pos.value });
  }
}

function onResize() {
  applyPosition(pos.value, false);
  if (position.value) position.value = { ...pos.value };
}

watch(
  position,
  value => {
    if (!value) return;
    pos.value = clampPosition(value);
  },
  { deep: true },
);

onMounted(() => {
  if (typeof window === 'undefined') return;
  applyPosition(position.value ?? { x: window.innerWidth - props.size - 24, y: window.innerHeight - props.size - 160 }, false);
  window.addEventListener('resize', onResize);
});

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
});

defineExpose({ reset, position: pos });
</script>

<style>
.k-floating-bubble {
  position: fixed;
  top: 0;
  left: 0;
  z-index: var(--k-z-index-affix);
  display: inline-flex;
  width: var(--k-floating-bubble-size, 56px);
  height: var(--k-floating-bubble-size, 56px);
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid color-mix(in oklab, var(--k-color-primary) 78%, #fff);
  border-radius: 50%;
  background: var(--k-color-primary);
  box-shadow: var(--k-box-shadow-secondary);
  color: #fff;
  cursor: grab;
  outline: none;
  touch-action: none;
}
.k-floating-bubble:active {
  cursor: grabbing;
}
.k-floating-bubble.is-dragging {
  cursor: grabbing;
  box-shadow: var(--k-box-shadow);
}
.k-floating-bubble:focus-visible {
  box-shadow: var(--k-box-shadow-primary);
}
.k-floating-bubble:disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.k-floating-bubble__badge {
  position: absolute;
  top: -2px;
  right: -2px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border: 2px solid var(--k-color-bg-container);
  border-radius: var(--k-border-radius-full);
  background: var(--k-color-error);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  line-height: 14px;
}
@media (prefers-reduced-motion: reduce) {
  .k-floating-bubble {
    transition: none !important;
  }
}
</style>