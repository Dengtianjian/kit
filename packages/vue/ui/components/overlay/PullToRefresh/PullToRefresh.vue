<template>
  <div
    ref="rootRef"
    data-part="root"
    class="k-pull-to-refresh"
    :class="[{ 'is-loading': loading, 'is-disabled': disabled }, classNames?.root]"
    :style="[rootStyle, styles?.root]"
    @touchstart="onTouchStart"
    @touchmove="onTouchMove"
    @touchend="onTouchEnd"
    @touchcancel="onTouchEnd"
    @pointerdown="onPointerDown"
  >
    <div
      data-part="indicator"
      class="k-pull-to-refresh__indicator"
      :class="classNames?.indicator"
      :style="[indicatorStyle, styles?.indicator]"
      aria-hidden="true"
    >
      <slot name="indicator" :distance="pull" :progress="progress" :loading="loading">
        <span class="k-pull-to-refresh__spinner" :style="{ transform: `rotate(${loading ? 0 : progress * 270}deg)` }" />
        <span class="k-pull-to-refresh__text">{{ loading ? loadingText : progress >= 1 ? releaseText : pullText }}</span>
      </slot>
    </div>
    <div
      data-part="content"
      class="k-pull-to-refresh__content"
      :class="classNames?.content"
      :style="[contentStyle, styles?.content]"
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KPullToRefresh' });

type PullToRefreshPart = 'root' | 'indicator' | 'content';

interface KPullToRefreshProps {
  loading?: boolean;
  disabled?: boolean;
  threshold?: number;
  maxPull?: number;
  pullText?: string;
  releaseText?: string;
  loadingText?: string;
  classNames?: Partial<Record<PullToRefreshPart, string>>;
  styles?: Partial<Record<PullToRefreshPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KPullToRefreshProps>(), {
  loading: false,
  disabled: false,
  threshold: 56,
  maxPull: 120,
  pullText: '下拉刷新',
  releaseText: '松开刷新',
  loadingText: '刷新中…',
});

const emit = defineEmits<{
  refresh: [];
  pull: [distance: number, progress: number];
}>();

const rootRef = ref<HTMLElement | null>(null);
const pull = ref(0);
const dragging = ref(false);
let startY = 0;
let pointerActive = false;

const progress = computed(() => Math.min(pull.value / props.threshold, 1));
const rootStyle = computed<CSSProperties>(() => ({
  '--k-pull-threshold': `${props.threshold}px`,
  ...(props.styles?.root ?? {}),
}));
const indicatorStyle = computed<CSSProperties>(() => ({
  height: `${props.threshold}px`,
  transform: `translateY(${Math.min(pull.value, props.threshold) - props.threshold}px)`,
  opacity: pull.value > 0 || props.loading ? 1 : 0,
}));
const contentStyle = computed<CSSProperties>(() => ({
  transform: `translateY(${props.loading ? props.threshold : pull.value}px)`,
  transition: dragging.value ? 'none' : 'transform 180ms var(--k-motion-ease-out)',
}));

function canStart() {
  if (props.disabled || props.loading) return false;
  const root = rootRef.value;
  return !root || root.scrollTop <= 0;
}

function applyPull(delta: number) {
  const resisted = Math.min(delta * 0.55, props.maxPull);
  pull.value = Math.max(resisted, 0);
  emit('pull', pull.value, progress.value);
}

function onTouchStart(event: TouchEvent) {
  if (!canStart()) return;
  startY = event.touches[0]?.clientY ?? 0;
  dragging.value = true;
}

function onTouchMove(event: TouchEvent) {
  if (!dragging.value) return;
  const y = event.touches[0]?.clientY ?? 0;
  const delta = y - startY;
  if (delta > 0 && rootRef.value?.scrollTop === 0) {
    event.preventDefault();
    applyPull(delta);
  } else {
    pull.value = 0;
  }
}

function onTouchEnd() {
  if (!dragging.value) return;
  dragging.value = false;
  finishPull();
}

function onPointerDown(event: PointerEvent) {
  if (event.pointerType === 'touch' || !canStart()) return;
  startY = event.clientY;
  pointerActive = true;
  dragging.value = true;
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
}

function onPointerMove(event: PointerEvent) {
  if (!pointerActive) return;
  applyPull(event.clientY - startY);
}

function onPointerUp() {
  if (!pointerActive) return;
  pointerActive = false;
  dragging.value = false;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
  finishPull();
}

function finishPull() {
  if (pull.value >= props.threshold) {
    pull.value = props.threshold;
    emit('refresh');
  } else {
    pull.value = 0;
  }
}

watch(
  () => props.loading,
  loading => {
    if (!loading) pull.value = 0;
  },
);

onBeforeUnmount(() => {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
});

defineExpose({ reset: () => (pull.value = 0), pull });
</script>

<style>
.k-pull-to-refresh {
  position: relative;
  width: 100%;
  height: 100%;
  overflow-y: auto;
  overscroll-behavior-y: contain;
  font-family: var(--k-font-family);
  touch-action: pan-y;
}
.k-pull-to-refresh__indicator {
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  pointer-events: none;
  transition: opacity 160ms var(--k-motion-ease-out);
}
.k-pull-to-refresh__spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--k-color-border-secondary);
  border-top-color: var(--k-color-primary);
  border-radius: 50%;
}
.k-pull-to-refresh.is-loading .k-pull-to-refresh__spinner {
  animation: k-pull-spin 0.8s linear infinite;
}
.k-pull-to-refresh__content {
  will-change: transform;
}
@keyframes k-pull-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .k-pull-to-refresh__content,
  .k-pull-to-refresh__indicator {
    transition: none;
  }
  .k-pull-to-refresh.is-loading .k-pull-to-refresh__spinner {
    animation: none;
  }
}
</style>