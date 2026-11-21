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
          :class="[classNames?.root, { 'has-safe-area': safeArea, 'is-round': round }]"
          :style="[panelStyle, styles?.root]"
          role="dialog"
          aria-modal="true"
          :aria-label="ariaLabel || title"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <div class="k-floating-panel__handle" aria-hidden="true" />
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
import { computed, nextTick, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { usePopupHost } from '../../composables/usePopup';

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
});

const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{
  close: [];
  opened: [];
}>();

const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const panelRef = ref<HTMLElement | null>(null);

const panelStyle = computed<CSSProperties>(() => ({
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
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
  }
}

watch(
  open,
  async value => {
    if (!value) return;
    await nextTick();
    panelRef.value?.focus?.();
    emit('opened');
  },
  { immediate: true },
);

defineExpose({ close, panel: panelRef });
</script>

<style>
.k-floating-panel-overlay {
  position: fixed;
  z-index: var(--k-z-index-modal);
  inset: 0;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: transparent;
}
.k-floating-panel-overlay.has-mask {
  background: color-mix(in oklab, #000, transparent 58%);
}
.k-floating-panel {
  display: flex;
  width: 100%;
  max-height: 85vh;
  flex-direction: column;
  border-radius: var(--k-border-radius-xl) var(--k-border-radius-xl) 0 0;
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  outline: none;
}
.k-floating-panel.has-safe-area {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.k-floating-panel__handle {
  width: 36px;
  height: 4px;
  flex: none;
  align-self: center;
  margin: 8px 0 2px;
  border-radius: var(--k-border-radius-full);
  background: var(--k-color-border);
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