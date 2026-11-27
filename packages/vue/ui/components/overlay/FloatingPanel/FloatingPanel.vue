<template>
  <Teleport :to="teleportTarget">
    <Transition name="k-floating-panel">
      <div
        v-if="open"
        class="k-floating-panel-overlay"
        :class="[popupClasses, { 'has-mask': mask }]"
        :data-k-theme="popupTheme"
        :style="{ zIndex }"
        @mousedown.self="onMask"
      >
        <div
          ref="panelRef"
          data-part="root"
          class="k-floating-panel"
          :class="[
            classNames?.root,
            {
              'has-safe-area': safeArea,
              'is-round': round,
              'is-draggable': draggable,
              'is-handle-only': dragHandleOnly,
              'is-dragging': dragging,
            },
          ]"
          :style="[panelStyle, styles?.root]"
          role="dialog"
          :aria-modal="mask ? 'true' : 'false'"
          :aria-label="ariaLabel || title"
          tabindex="-1"
          @pointerdown="onPanelPointerDown"
          @keydown="onKeydown"
        >
          <div class="k-floating-panel__handle" aria-hidden="true">
            <span class="k-floating-panel__handle-bar" />
          </div>
          <div v-if="title || $slots.header || closable" data-part="header" class="k-floating-panel__header" :class="classNames?.header" :style="styles?.header">
            <slot name="header">
              <span data-part="title" class="k-floating-panel__title" :class="classNames?.title" :style="styles?.title">{{ title }}</span>
            </slot>
            <button v-if="closable" type="button" class="k-floating-panel__close" aria-label="关闭" @click="close">
              <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" /></svg>
            </button>
          </div>
          <div data-part="body" class="k-floating-panel__body" :class="classNames?.body" :style="styles?.body">
            <slot />
          </div>
          <div v-if="$slots.footer" data-part="footer" class="k-floating-panel__footer" :class="classNames?.footer" :style="styles?.footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';
import { lockBody, unlockBody } from '../../../utils/scrollLock';

defineOptions({ name: 'KFloatingPanel' });

type FloatingPanelPart = 'root' | 'header' | 'title' | 'body' | 'footer';

interface KFloatingPanelProps {
  title?: string;
  height?: number | string;
  closable?: boolean;
  closeOnMask?: boolean;
  mask?: boolean;
  round?: boolean;
  safeArea?: boolean;
  zIndex?: number;
  ariaLabel?: string;
  draggable?: boolean;
  anchors?: number[];
  contentDraggable?: boolean;
  dragHandleOnly?: boolean;
  classNames?: Partial<Record<FloatingPanelPart, string>>;
  styles?: Partial<Record<FloatingPanelPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KFloatingPanelProps>(), {
  title: undefined,
  height: 320,
  closable: true,
  closeOnMask: true,
  mask: true,
  round: true,
  safeArea: true,
  zIndex: undefined,
  ariaLabel: undefined,
  draggable: false,
  anchors: undefined,
  contentDraggable: false,
  dragHandleOnly: false,
});

const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{
  close: [];
  opened: [];
  heightChange: [height: number, animating: boolean];
}>();

const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const panelRef = ref<HTMLElement | null>(null);
const viewportHeight = ref(typeof window === 'undefined' ? 800 : window.innerHeight);
const dragging = ref(false);
const animating = ref(false);
const chromeHeight = ref(0);
let bodyLocked = false;
let chromeObserver: ResizeObserver | null = null;

function syncBodyLock(value: boolean) {
  if (typeof window === 'undefined') return;
  if (value && !bodyLocked) {
    lockBody();
    bodyLocked = true;
  } else if (!value && bodyLocked) {
    unlockBody();
    bodyLocked = false;
  }
}

const FALLBACK_HEIGHT = 320;
const SNAP_DURATION = 220;
const INERTIA_MS = 80;

function numericHeight(value: number | string | undefined) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && /^\d+(\.\d+)?(px)?$/.test(value.trim())) {
    return Number.parseFloat(value);
  }
  return FALLBACK_HEIGHT;
}

const initialHeight = computed(() => numericHeight(props.height));
const resolvedAnchors = computed(() => {
  const source = props.anchors?.length
    ? props.anchors
    : [initialHeight.value, Math.round(viewportHeight.value * 0.85)];
  const values = source
    .map(value => Number(value))
    .filter(value => Number.isFinite(value) && value > 0)
    .sort((a, b) => a - b);
  return values.length ? [...new Set(values)] : [FALLBACK_HEIGHT];
});
const effectiveAnchors = computed(() => {
  const floor = Math.max(chromeHeight.value, 0);
  const values = resolvedAnchors.value
    .map(anchor => Math.max(anchor, floor))
    .sort((a, b) => a - b);
  return [...new Set(values)];
});
const minAnchor = computed(() => effectiveAnchors.value[0] ?? FALLBACK_HEIGHT);
const maxAnchor = computed(() => effectiveAnchors.value[effectiveAnchors.value.length - 1] ?? FALLBACK_HEIGHT);

function clampHeight(value: number) {
  return Math.min(maxAnchor.value, Math.max(minAnchor.value, value));
}

const currentHeight = ref(clampHeight(initialHeight.value));

const panelStyle = computed<CSSProperties>(() => ({
  height: props.draggable
    ? `${Math.round(currentHeight.value)}px`
    : typeof props.height === 'number'
      ? `${props.height}px`
      : props.height,
  ...(props.styles?.root ?? {}),
}));

function nearestAnchor(value: number) {
  return effectiveAnchors.value.reduce((best, anchor) =>
    Math.abs(anchor - value) < Math.abs(best - value) ? anchor : best,
  );
}

function outerHeight(el: Element | null) {
  if (!el) return 0;
  const style = getComputedStyle(el);
  return el.getBoundingClientRect().height
    + (Number.parseFloat(style.marginTop) || 0)
    + (Number.parseFloat(style.marginBottom) || 0);
}

function measureChrome() {
  const panel = panelRef.value;
  if (!panel || !props.draggable) {
    chromeHeight.value = 0;
    return;
  }
  const safeBottom = Number.parseFloat(getComputedStyle(panel).paddingBottom) || 0;
  const body = panel.querySelector('.k-floating-panel__body');
  const bodyStyle = body ? getComputedStyle(body) : null;
  const bodyChrome = bodyStyle
    ? (Number.parseFloat(bodyStyle.paddingTop) || 0)
      + (Number.parseFloat(bodyStyle.paddingBottom) || 0)
      + (Number.parseFloat(bodyStyle.borderTopWidth) || 0)
      + (Number.parseFloat(bodyStyle.borderBottomWidth) || 0)
    : 0;
  const next = Math.ceil(
    outerHeight(panel.querySelector('.k-floating-panel__handle'))
    + outerHeight(panel.querySelector('.k-floating-panel__header'))
    + outerHeight(panel.querySelector('.k-floating-panel__footer'))
    + bodyChrome
    + safeBottom,
  );
  if (next > 0) chromeHeight.value = next;
}

function syncChromeObserver() {
  chromeObserver?.disconnect();
  chromeObserver = null;
  const panel = panelRef.value;
  if (!props.draggable || !panel) {
    measureChrome();
    return;
  }
  if (typeof ResizeObserver !== 'undefined') {
    chromeObserver = new ResizeObserver(() => measureChrome());
    for (const selector of [
      '.k-floating-panel__handle',
      '.k-floating-panel__header',
      '.k-floating-panel__footer',
    ]) {
      const el = panel.querySelector(selector);
      if (el) chromeObserver.observe(el);
    }
  }
  measureChrome();
}

let animationFrame = 0;

function cancelAnimation() {
  if (animationFrame) {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
  }
  animating.value = false;
}

function animateTo(value: number, duration = SNAP_DURATION) {
  const target = clampHeight(value);
  cancelAnimation();
  if (duration <= 0 || typeof requestAnimationFrame === 'undefined') {
    currentHeight.value = target;
    emit('heightChange', Math.round(target), false);
    return;
  }
  const from = currentHeight.value;
  if (Math.abs(target - from) < 0.5) {
    currentHeight.value = target;
    emit('heightChange', Math.round(target), false);
    return;
  }
  const startedAt = performance.now();
  animating.value = true;
  const tick = (now: number) => {
    const progress = Math.min(1, (now - startedAt) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    const next = from + (target - from) * eased;
    currentHeight.value = next;
    emit('heightChange', Math.round(next), true);
    if (progress < 1) {
      animationFrame = requestAnimationFrame(tick);
      return;
    }
    animationFrame = 0;
    animating.value = false;
    currentHeight.value = target;
    emit('heightChange', Math.round(target), false);
  };
  animationFrame = requestAnimationFrame(tick);
}

interface DragSession {
  startY: number;
  startHeight: number;
  lastY: number;
  lastTime: number;
  velocity: number;
}

let session: DragSession | null = null;

function onPanelPointerDown(event: PointerEvent) {
  if (!props.draggable || event.button !== 0) return;
  const target = event.target as HTMLElement | null;
  if (!target) return;
  const handle = target.closest('.k-floating-panel__handle');
  const header = target.closest('.k-floating-panel__header');
  const body = target.closest('.k-floating-panel__body');
  const dragHeader = !!handle || (!!header && !props.dragHandleOnly);
  if (!dragHeader && !(props.contentDraggable && body)) return;
  if (target.closest('button, a, input, textarea, select, [role="button"], [contenteditable="true"]')) return;
  // 内容区只在面板尚未展开到最高档时可接管；最高档把上滑留给内容滚动
  if (!dragHeader && currentHeight.value >= maxAnchor.value - 0.5) return;

  cancelAnimation();
  session = {
    startY: event.clientY,
    startHeight: currentHeight.value,
    lastY: event.clientY,
    lastTime: performance.now(),
    velocity: 0,
  };
  dragging.value = true;
  event.preventDefault();
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
}

function onPointerMove(event: PointerEvent) {
  if (!session) return;
  event.preventDefault();
  const now = performance.now();
  const elapsed = now - session.lastTime;
  if (elapsed > 0) {
    session.velocity = (session.lastY - event.clientY) / elapsed;
  }
  session.lastY = event.clientY;
  session.lastTime = now;
  const next = clampHeight(session.startHeight + session.startY - event.clientY);
  currentHeight.value = next;
  emit('heightChange', Math.round(next), false);
}

function detachDrag() {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
}

function onPointerUp() {
  if (!session) return;
  const projected = currentHeight.value + session.velocity * INERTIA_MS;
  session = null;
  dragging.value = false;
  detachDrag();
  animateTo(nearestAnchor(projected));
}

function setHeight(value: number, options: { immediate?: boolean } = {}) {
  const target = clampHeight(value);
  if (options.immediate) {
    cancelAnimation();
    currentHeight.value = target;
    emit('heightChange', Math.round(target), false);
    return;
  }
  animateTo(target);
}

function close() {
  if (!open.value) return;
  open.value = false;
  emit('close');
}

function onMask() {
  if (props.closeOnMask && props.mask) close();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
    return;
  }
  if (!props.draggable) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('button, a, input, textarea, select, [contenteditable="true"]')) return;
  const anchors = effectiveAnchors.value;
  let next: number | undefined;
  if (event.key === 'Home') next = anchors[0];
  else if (event.key === 'End') next = anchors[anchors.length - 1];
  else if (event.key === 'ArrowUp') next = anchors.find(anchor => anchor > currentHeight.value + 0.5);
  else if (event.key === 'ArrowDown') {
    next = [...anchors].reverse().find(anchor => anchor < currentHeight.value - 0.5);
  }
  if (next == null) return;
  event.preventDefault();
  animateTo(next);
}

function onResize() {
  viewportHeight.value = window.innerHeight;
}

onMounted(() => {
  window.addEventListener('resize', onResize);
});

watch(
  open,
  async value => {
    syncBodyLock(value);
    if (!value) {
      detachDrag();
      session = null;
      dragging.value = false;
      cancelAnimation();
      chromeObserver?.disconnect();
      chromeObserver = null;
      return;
    }
    await nextTick();
    measureChrome();
    syncChromeObserver();
    panelRef.value?.focus?.();
    emit('opened');
  },
  { immediate: true },
);

watch(effectiveAnchors, () => {
  if (dragging.value || animating.value) return;
  const next = clampHeight(currentHeight.value);
  if (Math.abs(next - currentHeight.value) > 0.5) animateTo(next, 160);
}, { deep: true });

watch(
  () => props.height,
  () => {
    if (!props.draggable || dragging.value) return;
    const next = clampHeight(initialHeight.value);
    if (Math.abs(next - currentHeight.value) > 0.5) animateTo(next);
  },
);

watch(
  () => props.draggable,
  value => {
    cancelAnimation();
    detachDrag();
    session = null;
    dragging.value = false;
    if (value) {
      currentHeight.value = clampHeight(initialHeight.value);
      emit('heightChange', Math.round(currentHeight.value), false);
      if (open.value) nextTick(() => {
        measureChrome();
        syncChromeObserver();
      });
    } else {
      syncChromeObserver();
    }
  },
);

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize);
  detachDrag();
  cancelAnimation();
  chromeObserver?.disconnect();
  chromeObserver = null;
  syncBodyLock(false);
});

defineExpose({ close, panel: panelRef, setHeight });
</script>

<style>
.k-floating-panel-overlay {
  position: fixed;
  z-index: var(--k-z-index-modal);
  inset: 0;
  inset-inline-end: calc(-1 * var(--k-scrollbar-gutter-width, 0px));
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: transparent;
}
.k-floating-panel-overlay.has-mask {
  background: color-mix(in oklab, #000, transparent 58%);
}
.k-floating-panel-overlay:not(.has-mask) {
  pointer-events: none;
}
.k-floating-panel-overlay:not(.has-mask) .k-floating-panel {
  pointer-events: auto;
}
.k-floating-panel {
  --k-floating-panel-max-width: 420px;

  display: flex;
  width: 100%;
  max-width: 100%;
  max-height: 85vh;
  box-sizing: border-box;
  overflow: hidden;
  flex-direction: column;
  border-radius: var(--k-border-radius-xl) var(--k-border-radius-xl) 0 0;
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  outline: none;
}
@media (min-width: 768px) {
  .k-floating-panel {
    width: min(100%, var(--k-floating-panel-max-width));
  }
}
.k-floating-panel.is-draggable {
  max-height: 100%;
}
.k-floating-panel.has-safe-area {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.k-floating-panel__handle {
  display: flex;
  width: 100%;
  height: 28px;
  flex: none;
  align-items: center;
  justify-content: center;
  background: transparent;
}
.k-floating-panel__handle-bar {
  width: 44px;
  height: 4px;
  border-radius: var(--k-border-radius-full);
  background: var(--k-color-border);
}
.k-floating-panel.is-draggable .k-floating-panel__handle,
.k-floating-panel.is-draggable:not(.is-handle-only) .k-floating-panel__header {
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.k-floating-panel.is-dragging .k-floating-panel__handle,
.k-floating-panel.is-dragging .k-floating-panel__header {
  cursor: grabbing;
}
.k-floating-panel.is-dragging {
  user-select: none;
}
.k-floating-panel__header {
  display: flex;
  min-height: 44px;
  flex: none;
  align-items: center;
  gap: 8px;
  padding: 0 18px;
}
.k-floating-panel__title {
  min-width: 0;
  flex: 1;
  font-size: var(--k-font-size-lg);
  font-weight: 600;
}
.k-floating-panel__close {
  display: inline-flex;
  width: 26px;
  height: 26px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text-secondary);
  cursor: pointer;
}
.k-floating-panel__body {
  min-height: 0;
  flex: 1;
  padding: 4px 18px 16px;
  overflow-y: auto;
  overscroll-behavior: contain;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size);
  line-height: 1.6;
}
.k-floating-panel__footer {
  flex: none;
  padding: 10px 18px 14px;
  border-top: 1px solid var(--k-color-border-secondary);
}
.k-floating-panel-enter-active,
.k-floating-panel-leave-active {
  transition: opacity var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-floating-panel-enter-active .k-floating-panel,
.k-floating-panel-leave-active .k-floating-panel {
  transition: transform var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-floating-panel-enter-from,
.k-floating-panel-leave-to {
  opacity: 0;
}
.k-floating-panel-enter-from .k-floating-panel,
.k-floating-panel-leave-to .k-floating-panel {
  transform: translateY(100%);
}
@media (prefers-reduced-motion: reduce) {
  .k-floating-panel-enter-active,
  .k-floating-panel-leave-active,
  .k-floating-panel-enter-active .k-floating-panel,
  .k-floating-panel-leave-active .k-floating-panel {
    transition: none;
  }
}
</style>