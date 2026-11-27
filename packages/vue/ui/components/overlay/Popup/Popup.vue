<template>
  <Teleport :to="teleportTarget">
    <Transition :name="`k-popup-${placement}`">
      <div
        v-if="open"
        class="k-popup-overlay"
        :class="[popupClasses, `k-popup-overlay--${placement}`]"
        :data-k-theme="popupTheme"
        :style="{ zIndex }"
        @mousedown.self="onMask"
      >
        <div
          ref="panelRef"
          data-part="root"
          class="k-popup"
          :class="[
            `k-popup--${placement}`,
            { 'is-round': round, 'has-safe-area': safeArea && (placement === 'bottom' || placement === 'center') },
            classNames?.root,
          ]"
          :style="[panelStyle, styles?.root]"
          role="dialog"
          aria-modal="true"
          tabindex="-1"
          :aria-label="ariaLabel || title"
          @mousedown.stop
        >
          <button
            v-if="closeable"
            data-part="close"
            type="button"
            class="k-popup__close"
            :class="classNames?.close"
            :style="styles?.close"
            aria-label="关闭"
            @click="close"
          >
            <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" />
            </svg>
          </button>

          <div v-if="title || $slots.header" data-part="header" class="k-popup__header" :class="classNames?.header" :style="styles?.header">
            <slot name="header">
              <span data-part="title" class="k-popup__title" :class="classNames?.title" :style="styles?.title">{{ title }}</span>
            </slot>
          </div>

          <div data-part="body" class="k-popup__body" :class="classNames?.body" :style="styles?.body">
            <slot />
          </div>

          <div v-if="$slots.footer" data-part="footer" class="k-popup__footer" :class="classNames?.footer" :style="styles?.footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';
import { lockBody, unlockBody } from '../../../utils/scrollLock';
import { isTopOverlay, pushOverlay, removeOverlay } from '../../../utils/overlayStack';

defineOptions({ name: 'KPopup' });

export type KPopupPlacement = 'bottom' | 'top' | 'left' | 'right' | 'center';
type PopupPart = 'root' | 'close' | 'header' | 'title' | 'body' | 'footer';

interface KPopupProps {
  placement?: KPopupPlacement;
  title?: string;
  round?: boolean;
  closeable?: boolean;
  closeOnMask?: boolean;
  safeArea?: boolean;
  width?: number | string;
  height?: number | string;
  zIndex?: number;
  ariaLabel?: string;
  classNames?: Partial<Record<PopupPart, string>>;
  styles?: Partial<Record<PopupPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KPopupProps>(), {
  placement: 'bottom',
  title: undefined,
  round: true,
  closeable: false,
  closeOnMask: true,
  safeArea: true,
  width: undefined,
  height: undefined,
  zIndex: undefined,
  ariaLabel: undefined,
});

const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{
  close: [];
  opened: [];
}>();

const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const panelRef = ref<HTMLElement | null>(null);
let bodyLocked = false;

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

const panelStyle = computed<CSSProperties>(() => ({
  width: typeof props.width === 'number' ? `${props.width}px` : props.width,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  ...(props.styles?.root ?? {}),
}));

function close() {
  if (!open.value) return;
  open.value = false;
  emit('close');
}

function onMask() {
  if (props.closeOnMask) close();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key !== 'Escape' || !isTopOverlay(panelRef.value)) return;
  event.preventDefault();
  close();
}

watch(
  open,
  async value => {
    syncBodyLock(value);
    if (typeof window === 'undefined') return;
    if (value) {
      window.addEventListener('keydown', onKeydown);
      await nextTick();
      const panel = panelRef.value;
      if (panel) {
        pushOverlay(panel);
        panel.focus?.();
      }
      emit('opened');
    } else {
      window.removeEventListener('keydown', onKeydown);
      if (panelRef.value) removeOverlay(panelRef.value);
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  syncBodyLock(false);
  if (panelRef.value) removeOverlay(panelRef.value);
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onKeydown);
});

defineExpose({ close, panel: panelRef });
</script>

<style>
.k-popup-overlay {
  position: fixed;
  z-index: var(--k-z-index-modal);
  inset: 0;
  inset-inline-end: calc(-1 * var(--k-scrollbar-gutter-width, 0px));
  display: flex;
  background: color-mix(in oklab, #000, transparent 52%);
}
.k-popup-overlay--bottom {
  align-items: flex-end;
  justify-content: center;
}
.k-popup-overlay--top {
  align-items: flex-start;
  justify-content: center;
}
.k-popup-overlay--left {
  align-items: stretch;
  justify-content: flex-start;
}
.k-popup-overlay--right {
  align-items: stretch;
  justify-content: flex-end;
}
.k-popup-overlay--center {
  align-items: center;
  justify-content: center;
  padding: 24px;
}
.k-popup {
  --k-popup-max-width: 420px;

  position: relative;
  display: flex;
  max-width: 100%;
  max-height: 100%;
  box-sizing: border-box;
  flex-direction: column;
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow);
  outline: none;
  font-family: var(--k-font-family);
}
.k-popup--bottom {
  width: 100%;
  max-height: 82vh;
  border-radius: var(--k-border-radius-xl) var(--k-border-radius-xl) 0 0;
}
.k-popup--top {
  width: 100%;
  max-height: 82vh;
  border-radius: 0 0 var(--k-border-radius-xl) var(--k-border-radius-xl);
}
.k-popup--left,
.k-popup--right {
  width: min(78vw, 320px);
  height: 100%;
}
.k-popup--left { border-radius: 0 var(--k-border-radius-xl) var(--k-border-radius-xl) 0; }
.k-popup--right { border-radius: var(--k-border-radius-xl) 0 0 var(--k-border-radius-xl); }
.k-popup--center {
  width: min(86vw, 320px);
  border-radius: var(--k-border-radius-xl);
}
.k-popup.is-round {
  overflow: hidden;
}
@media (min-width: 768px) {
  .k-popup--bottom {
    width: min(100%, var(--k-popup-max-width));
  }
  .k-popup--top {
    width: min(100%, var(--k-popup-max-width));
  }
}
.k-popup--bottom.has-safe-area {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.k-popup__close {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 1;
  display: inline-flex;
  width: 26px;
  height: 26px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: color-mix(in oklab, var(--k-color-text-base), transparent 92%);
  color: var(--k-color-text-secondary);
  cursor: pointer;
}
.k-popup__close:hover {
  color: var(--k-color-text);
}
.k-popup__header {
  flex: none;
  padding: 16px 18px 10px;
}
.k-popup__title {
  color: var(--k-color-text);
  font-size: var(--k-font-size-lg);
  font-weight: 600;
  line-height: 1.4;
}
.k-popup__body {
  min-height: 0;
  flex: 1;
  padding: 12px 18px;
  overflow-y: auto;
  overscroll-behavior: contain;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size);
  line-height: 1.6;
}
.k-popup__header + .k-popup__body {
  padding-top: 4px;
}
.k-popup__footer {
  flex: none;
  padding: 10px 18px 16px;
}
.k-popup-bottom-enter-active,
.k-popup-bottom-leave-active,
.k-popup-top-enter-active,
.k-popup-top-leave-active,
.k-popup-left-enter-active,
.k-popup-left-leave-active,
.k-popup-right-enter-active,
.k-popup-right-leave-active,
.k-popup-center-enter-active,
.k-popup-center-leave-active {
  transition: opacity var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-popup-bottom-enter-active .k-popup,
.k-popup-bottom-leave-active .k-popup,
.k-popup-top-enter-active .k-popup,
.k-popup-top-leave-active .k-popup,
.k-popup-left-enter-active .k-popup,
.k-popup-left-leave-active .k-popup,
.k-popup-right-enter-active .k-popup,
.k-popup-right-leave-active .k-popup,
.k-popup-center-enter-active .k-popup,
.k-popup-center-leave-active .k-popup {
  transition: transform var(--k-motion-duration-normal) var(--k-motion-ease-out), opacity var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-popup-bottom-enter-from,
.k-popup-bottom-leave-to,
.k-popup-top-enter-from,
.k-popup-top-leave-to,
.k-popup-left-enter-from,
.k-popup-left-leave-to,
.k-popup-right-enter-from,
.k-popup-right-leave-to,
.k-popup-center-enter-from,
.k-popup-center-leave-to {
  opacity: 0;
}
.k-popup-bottom-enter-from .k-popup,
.k-popup-bottom-leave-to .k-popup {
  transform: translateY(100%);
}
.k-popup-top-enter-from .k-popup,
.k-popup-top-leave-to .k-popup {
  transform: translateY(-100%);
}
.k-popup-left-enter-from .k-popup,
.k-popup-left-leave-to .k-popup {
  transform: translateX(-100%);
}
.k-popup-right-enter-from .k-popup,
.k-popup-right-leave-to .k-popup {
  transform: translateX(100%);
}
.k-popup-center-enter-from .k-popup,
.k-popup-center-leave-to .k-popup {
  opacity: 0;
  transform: scale(0.94);
}
@media (prefers-reduced-motion: reduce) {
  .k-popup-overlay,
  .k-popup-overlay .k-popup {
    transition: none !important;
  }
}
</style>