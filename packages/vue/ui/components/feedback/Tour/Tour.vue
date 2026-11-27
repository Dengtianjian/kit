<template>
  <Teleport :to="teleportTarget">
    <Transition name="k-tour">
      <div
        v-if="open && steps.length"
        class="k-tour__overlay"
        :class="[popupClasses, { 'is-masked': mask }]"
        :data-k-theme="popupTheme"
        @mousedown.self="onOverlayClick"
      >
        <div
          v-if="maskedTarget"
          data-part="highlight"
          class="k-tour__highlight"
          :class="classNames?.highlight"
          :style="[highlightStyle, styles?.highlight]"
          aria-hidden="true"
        />

        <div
          ref="popoverRef"
          data-part="root"
          class="k-tour"
          :class="[
            classNames?.root,
            { 'is-ready': positioned, 'is-centered': !maskedTarget },
          ]"
          :style="[popoverStyle, styles?.root]"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <button
            v-if="closable"
            data-part="close"
            type="button"
            class="k-tour__close"
            :class="classNames?.close"
            :style="styles?.close"
            aria-label="关闭引导"
            @click="close"
          >
            <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>

          <div data-part="header" class="k-tour__header" :class="classNames?.header" :style="styles?.header">
            <div :id="titleId" data-part="title" class="k-tour__title" :class="classNames?.title" :style="styles?.title">
              <slot name="title" :step="currentStep" :index="current">
                {{ currentStep.title || `第 ${current + 1} 步` }}
              </slot>
            </div>
            <span data-part="progress" class="k-tour__progress" :class="classNames?.progress" :style="styles?.progress">
              {{ current + 1 }} / {{ steps.length }}
            </span>
          </div>

          <div data-part="body" class="k-tour__body" :class="classNames?.body" :style="styles?.body">
            <slot name="step" :step="currentStep" :index="current">
              {{ currentStep.description }}
            </slot>
          </div>

          <div data-part="footer" class="k-tour__footer" :class="classNames?.footer" :style="styles?.footer">
            <button
              v-if="showSkip"
              data-part="skip"
              type="button"
              class="k-tour__button k-tour__button--text"
              @click="skip"
            >{{ skipText }}</button>
            <span class="k-tour__spacer" />
            <slot name="footer" :step="currentStep" :index="current" :next="next" :prev="prev" :finish="finish" :skip="skip">
              <div class="k-tour__actions">
                <button
                  data-part="prev"
                  type="button"
                  class="k-tour__button k-tour__button--text"
                  :disabled="current === 0"
                  @click="prev"
                >{{ prevText }}</button>
                <button
                  data-part="next"
                  type="button"
                  class="k-tour__button k-tour__button--primary"
                  @click="next"
                >{{ isLast ? finishText : nextText }}</button>
              </div>
            </slot>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, useId, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';

defineOptions({ name: 'KTour' });

export type KTourPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface KTourStep {
  key?: string | number;
  target?: string | (() => HTMLElement | null) | null;
  title?: string;
  description?: string;
  placement?: KTourPlacement;
  [key: string]: unknown;
}

type TourPart = 'root' | 'highlight' | 'header' | 'title' | 'progress' | 'body' | 'footer' | 'close';

interface KTourProps {
  steps?: KTourStep[];
  mask?: boolean;
  closable?: boolean;
  closeOnOverlay?: boolean;
  showSkip?: boolean;
  padding?: number;
  offset?: number;
  nextText?: string;
  prevText?: string;
  finishText?: string;
  skipText?: string;
  classNames?: Partial<Record<TourPart, string>>;
  styles?: Partial<Record<TourPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KTourProps>(), {
  steps: () => [],
  mask: true,
  closable: true,
  closeOnOverlay: true,
  showSkip: true,
  padding: 6,
  offset: 12,
  nextText: '下一步',
  prevText: '上一步',
  finishText: '完成',
  skipText: '跳过',
});

const emit = defineEmits<{
  change: [index: number, step: KTourStep];
  finish: [];
  skip: [];
  close: [];
}>();

const open = defineModel<boolean>('open', { default: false });
const current = defineModel<number>('current', { default: 0 });
const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const uid = useId();
const titleId = `k-tour-title-${uid}`;
const popoverRef = ref<HTMLElement | null>(null);
const rect = ref<DOMRect | null>(null);
const position = ref({ left: 0, top: 0 });
const positioned = ref(false);
const maskedTarget = computed(() => Boolean(rect.value));
const currentStep = computed<KTourStep>(() => props.steps[current.value] ?? {});
const isLast = computed(() => current.value >= props.steps.length - 1);

const highlightStyle = computed<CSSProperties>(() => {
  const r = rect.value;
  if (!r) return { display: 'none' };
  return {
    left: `${r.left - props.padding}px`,
    top: `${r.top - props.padding}px`,
    width: `${Math.max(r.width + props.padding * 2, 1)}px`,
    height: `${Math.max(r.height + props.padding * 2, 1)}px`,
    boxShadow: props.mask ? '0 0 0 9999px rgba(0, 0, 0, 0.45)' : 'none',
  };
});

const popoverStyle = computed<CSSProperties>(() => ({
  left: `${position.value.left}px`,
  top: `${position.value.top}px`,
  visibility: positioned.value ? 'visible' : 'hidden',
}));

function resolveTarget(step: KTourStep): HTMLElement | null {
  if (!step.target) return null;
  if (typeof step.target === 'function') return step.target();
  if (typeof step.target === 'string' && typeof document !== 'undefined') {
    return document.querySelector<HTMLElement>(step.target);
  }
  return null;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(value, min), Math.max(min, max));
}

function place() {
  if (typeof window === 'undefined') return;
  const target = resolveTarget(currentStep.value);
  rect.value = target?.getBoundingClientRect() ?? null;
  const pop = popoverRef.value;
  const viewportWidth = window.innerWidth;
  const viewportHeight = window.innerHeight;

  if (!pop) {
    positioned.value = false;
    return;
  }

  const popWidth = pop.offsetWidth || 320;
  const popHeight = pop.offsetHeight || 180;
  if (!rect.value) {
    position.value = {
      left: Math.max((viewportWidth - popWidth) / 2, 8),
      top: Math.max((viewportHeight - popHeight) / 2, 8),
    };
    positioned.value = true;
    return;
  }

  const r = rect.value;
  const gap = props.offset;
  let placement = currentStep.value.placement ?? 'bottom';
  if (placement === 'bottom' && r.bottom + gap + popHeight > viewportHeight && r.top - gap - popHeight > 0) {
    placement = 'top';
  } else if (placement === 'top' && r.top - gap - popHeight < 0 && r.bottom + gap + popHeight < viewportHeight) {
    placement = 'bottom';
  }

  let left = 0;
  let top = 0;
  if (placement === 'top' || placement === 'bottom') {
    left = r.left + r.width / 2 - popWidth / 2;
    top = placement === 'bottom' ? r.bottom + gap : r.top - gap - popHeight;
  } else if (placement === 'left') {
    left = r.left - gap - popWidth;
    top = r.top + r.height / 2 - popHeight / 2;
  } else {
    left = r.right + gap;
    top = r.top + r.height / 2 - popHeight / 2;
  }

  position.value = {
    left: clamp(left, 8, viewportWidth - popWidth - 8),
    top: clamp(top, 8, viewportHeight - popHeight - 8),
  };
  positioned.value = true;
}

async function refresh(withScroll = false) {
  positioned.value = false;
  await nextTick();
  if (withScroll) {
    const target = resolveTarget(currentStep.value);
    target?.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: 'smooth' });
    await nextTick();
  }
  place();
  focusPopover();
}

function focusPopover() {
  const focus = () => popoverRef.value?.focus?.({ preventScroll: true });
  focus();
  if (typeof requestAnimationFrame === 'function') requestAnimationFrame(focus);
}

watch(
  [open, current],
  ([isOpen]) => {
    if (!isOpen) {
      positioned.value = false;
      if (typeof window !== 'undefined') {
        window.removeEventListener('resize', onViewportChange);
        window.removeEventListener('scroll', onViewportChange, true);
        window.removeEventListener('keydown', onGlobalKeydown);
      }
      return;
    }
    if (typeof window === 'undefined') return;
    if (current.value >= props.steps.length) current.value = Math.max(props.steps.length - 1, 0);
    refresh(true);
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);
    window.addEventListener('keydown', onGlobalKeydown);
  },
  { immediate: true },
);

watch(
  () => props.steps.length,
  length => {
    if (current.value >= length) current.value = Math.max(length - 1, 0);
  },
);

function onViewportChange() {
  if (open.value) place();
}

function next() {
  if (isLast.value) {
    finish();
    return;
  }
  current.value += 1;
  emit('change', current.value, currentStep.value);
}

function prev() {
  if (current.value <= 0) return;
  current.value -= 1;
  emit('change', current.value, currentStep.value);
}

function finish() {
  emit('finish');
  close();
}

function skip() {
  emit('skip');
  close();
}

function close() {
  if (!open.value) return;
  open.value = false;
  emit('close');
}

function onOverlayClick() {
  if (props.closeOnOverlay) close();
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (!open.value) return;
  const target = event.target as HTMLElement | null;
  if (target?.closest('input, textarea, select, [contenteditable="true"]')) return;
  onKeydown(event);
}

function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented) return;
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    next();
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    prev();
  }
}

onBeforeUnmount(() => {
  if (typeof window === 'undefined') return;
  window.removeEventListener('resize', onViewportChange);
  window.removeEventListener('scroll', onViewportChange, true);
  window.removeEventListener('keydown', onGlobalKeydown);
});

defineExpose({ next, prev, finish, skip, refresh });
</script>

<style>
.k-tour__overlay {
  position: fixed;
  z-index: var(--k-z-index-modal);
  inset: 0;
}
.k-tour__highlight {
  position: fixed;
  z-index: 0;
  border-radius: var(--k-border-radius);
  transition: all var(--k-motion-duration-normal) var(--k-motion-ease-out);
  pointer-events: none;
}
.k-tour {
  position: fixed;
  z-index: 1;
  width: 320px;
  max-width: calc(100vw - 24px);
  padding: 16px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-lg);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  outline: none;
}
.k-tour__header {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding-right: 20px;
}
.k-tour__title {
  min-width: 0;
  flex: 1;
  font-size: var(--k-font-size-lg);
  font-weight: 600;
  line-height: 1.4;
}
.k-tour__progress {
  flex: none;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: 1.6;
}
.k-tour__body {
  margin-top: 8px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
  line-height: 1.65;
}
.k-tour__footer {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-top: 16px;
}
.k-tour__spacer {
  flex: 1;
}
.k-tour__actions {
  display: flex;
  gap: 8px;
}
.k-tour__button {
  min-height: 30px;
  padding: 0 12px;
  border: 1px solid transparent;
  border-radius: var(--k-border-radius-sm);
  font-family: inherit;
  font-size: var(--k-font-size-sm);
  font-weight: 500;
  cursor: pointer;
  outline: none;
}
.k-tour__button:focus-visible {
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-tour__button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.k-tour__button--text {
  background: transparent;
  color: var(--k-color-text-secondary);
}
.k-tour__button--text:hover:not(:disabled) {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-tour__button--primary {
  border-color: var(--k-color-primary);
  background: var(--k-color-primary);
  color: #fff;
}
.k-tour__button--primary:hover {
  background: var(--k-color-primary-hover);
}
.k-tour__close {
  position: absolute;
  top: 10px;
  right: 10px;
  display: inline-flex;
  width: 24px;
  height: 24px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text-tertiary);
  cursor: pointer;
}
.k-tour__close:hover {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-tour__close:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-tour-enter-active,
.k-tour-leave-active {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-tour-enter-from,
.k-tour-leave-to {
  opacity: 0;
}
@media (prefers-reduced-motion: reduce) {
  .k-tour-enter-active,
  .k-tour-leave-active,
  .k-tour__highlight {
    transition: none;
  }
}
</style>