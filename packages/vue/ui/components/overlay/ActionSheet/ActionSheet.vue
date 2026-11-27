<template>
  <Teleport :to="teleportTarget">
    <Transition name="k-action-sheet">
      <div
        v-if="open"
        class="k-action-sheet-overlay"
        :class="popupClasses"
        :data-k-theme="popupTheme"
        @mousedown.self="onMask"
      >
        <div
          ref="panelRef"
          data-part="root"
          class="k-action-sheet"
          :class="[classNames?.root, { 'has-safe-area': safeArea }]"
          :style="panelStyle"
          role="dialog"
          aria-modal="true"
          :aria-label="ariaLabel || title || '操作面板'"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <div v-if="title || description || $slots.header" data-part="header" class="k-action-sheet__header" :class="classNames?.header" :style="styles?.header">
            <slot name="header">
              <div v-if="title" data-part="title" class="k-action-sheet__title" :class="classNames?.title" :style="styles?.title">{{ title }}</div>
              <div v-if="description" data-part="description" class="k-action-sheet__description" :class="classNames?.description" :style="styles?.description">{{ description }}</div>
            </slot>
          </div>

          <div
            data-part="actions"
            class="k-action-sheet__actions"
            :class="[classNames?.actions, `k-action-sheet__actions--${layout}`]"
            :style="[actionGridStyle, styles?.actions]"
          >
            <slot name="actions" :select="select">
              <button
                v-for="action in actions"
                :key="action.key ?? action.label"
                data-part="action"
                type="button"
                class="k-action-sheet__action"
                :class="[classNames?.action, { 'is-disabled': action.disabled, 'has-description': action.description }]"
                :style="[action.color ? { color: action.color } : {}, styles?.action]"
                :disabled="action.disabled"
                @click="select(action)"
              >
                <span v-if="action.icon || $slots.icon" data-part="action-icon" class="k-action-sheet__action-icon" :class="classNames?.actionIcon" :style="styles?.actionIcon">
                  <slot name="icon" :action="action">
                    <component :is="action.icon" />
                  </slot>
                </span>
                <span data-part="action-label" class="k-action-sheet__action-label" :class="classNames?.actionLabel" :style="styles?.actionLabel">{{ action.label }}</span>
                <span v-if="action.description" data-part="action-description" class="k-action-sheet__action-description" :class="classNames?.actionDescription" :style="styles?.actionDescription">
                  {{ action.description }}
                </span>
              </button>
            </slot>
          </div>

          <slot name="footer" />

          <button
            v-if="cancelText"
            data-part="cancel"
            type="button"
            class="k-action-sheet__cancel"
            :class="classNames?.cancel"
            :style="styles?.cancel"
            @click="cancel"
          >{{ cancelText }}</button>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties, Component } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';
import { lockBody, unlockBody } from '../../../utils/scrollLock';

defineOptions({ name: 'KActionSheet' });

export type KActionSheetLayout = 'list' | 'grid';
export interface KActionSheetAction {
  key?: string | number;
  label: string;
  description?: string;
  icon?: Component;
  color?: string;
  disabled?: boolean;
  [key: string]: unknown;
}

type ActionSheetPart =
  | 'root' | 'header' | 'title' | 'description' | 'actions'
  | 'action' | 'actionIcon' | 'actionLabel' | 'actionDescription' | 'cancel';

interface KActionSheetProps {
  actions?: KActionSheetAction[];
  title?: string;
  description?: string;
  layout?: KActionSheetLayout;
  columns?: number;
  cancelText?: string;
  closeOnMask?: boolean;
  safeArea?: boolean;
  width?: number | string;
  ariaLabel?: string;
  classNames?: Partial<Record<ActionSheetPart, string>>;
  styles?: Partial<Record<ActionSheetPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KActionSheetProps>(), {
  actions: () => [],
  title: undefined,
  description: undefined,
  layout: 'list',
  columns: 4,
  cancelText: '取消',
  closeOnMask: true,
  safeArea: true,
  width: undefined,
  ariaLabel: undefined,
});

const open = defineModel<boolean>('open', { default: false });
const emit = defineEmits<{
  select: [action: KActionSheetAction];
  cancel: [];
  close: [];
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
  ...(props.width != null
    ? { width: typeof props.width === 'number' ? `${props.width}px` : props.width }
    : {}),
  ...(props.styles?.root ?? {}),
}));

const actionGridStyle = computed<CSSProperties>(() =>
  props.layout === 'grid'
    ? { gridTemplateColumns: `repeat(${Math.max(props.columns, 1)}, minmax(0, 1fr))` }
    : {},
);

function close() {
  if (!open.value) return;
  open.value = false;
  emit('close');
}

function cancel() {
  emit('cancel');
  close();
}

function select(action: KActionSheetAction) {
  if (action.disabled) return;
  emit('select', action);
}

function onMask() {
  if (props.closeOnMask) close();
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    cancel();
  }
}

watch(
  open,
  async value => {
    syncBodyLock(value);
    if (!value) return;
    await nextTick();
    panelRef.value?.focus?.();
  },
  { immediate: true },
);

onBeforeUnmount(() => syncBodyLock(false));

defineExpose({ close, panel: panelRef });
</script>

<style>
.k-action-sheet-overlay {
  position: fixed;
  z-index: var(--k-z-index-modal);
  inset: 0;
  inset-inline-end: calc(-1 * var(--k-scrollbar-gutter-width, 0px));
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: color-mix(in oklab, #000, transparent 55%);
}
.k-action-sheet {
  --k-action-sheet-max-width: 420px;

  width: 100%;
  max-width: 100%;
  max-height: 82vh;
  box-sizing: border-box;
  overflow-y: auto;
  overscroll-behavior: contain;
  border-radius: var(--k-border-radius-xl) var(--k-border-radius-xl) 0 0;
  background: var(--k-color-bg-elevated);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  outline: none;
}
@media (min-width: 768px) {
  .k-action-sheet {
    width: min(100%, var(--k-action-sheet-max-width));
  }
}
.k-action-sheet.has-safe-area {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.k-action-sheet__header {
  padding: 18px 20px 12px;
  text-align: center;
}
.k-action-sheet__title {
  color: var(--k-color-text);
  font-size: var(--k-font-size-lg);
  font-weight: 600;
  line-height: 1.4;
}
.k-action-sheet__description {
  margin-top: 6px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: 1.5;
}
.k-action-sheet__actions {
  display: flex;
  flex-direction: column;
  padding: 4px 10px 8px;
}
.k-action-sheet__actions--grid {
  display: grid;
  gap: 8px 4px;
  padding: 12px 16px 16px;
}
.k-action-sheet__action {
  display: flex;
  width: 100%;
  min-height: 50px;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 10px 14px;
  border: none;
  border-bottom: 1px solid var(--k-color-border-secondary);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size);
  cursor: pointer;
}
.k-action-sheet__actions > .k-action-sheet__action:last-child {
  border-bottom: none;
}
.k-action-sheet__actions--grid .k-action-sheet__action {
  min-height: 0;
  flex-direction: column;
  gap: 6px;
  padding: 8px 4px;
  border-bottom: none;
  border-radius: var(--k-border-radius-sm);
  font-size: var(--k-font-size-sm);
}
.k-action-sheet__action:hover:not(:disabled) {
  background: var(--k-color-fill-quaternary);
}
.k-action-sheet__action:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-action-sheet__action.is-disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.k-action-sheet__action-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-tertiary);
}
.k-action-sheet__actions--grid .k-action-sheet__action-icon {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: var(--k-color-fill-secondary);
  font-size: 18px;
}
.k-action-sheet__action-label {
  line-height: 1.4;
}
.k-action-sheet__action-description {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-action-sheet__actions--grid .k-action-sheet__action-description {
  font-size: 11px;
}
.k-action-sheet__cancel {
  width: calc(100% - 20px);
  min-height: 50px;
  margin: 0 10px 8px;
  border: none;
  border-radius: var(--k-border-radius);
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size);
  font-weight: 500;
  cursor: pointer;
}
.k-action-sheet__cancel:hover {
  background: var(--k-color-fill-tertiary);
}
.k-action-sheet__cancel:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-action-sheet-enter-active,
.k-action-sheet-leave-active {
  transition: opacity var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-action-sheet-enter-active .k-action-sheet,
.k-action-sheet-leave-active .k-action-sheet {
  transition: transform var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-action-sheet-enter-from,
.k-action-sheet-leave-to {
  opacity: 0;
}
.k-action-sheet-enter-from .k-action-sheet,
.k-action-sheet-leave-to .k-action-sheet {
  transform: translateY(100%);
}
@media (prefers-reduced-motion: reduce) {
  .k-action-sheet-enter-active,
  .k-action-sheet-leave-active,
  .k-action-sheet-enter-active .k-action-sheet,
  .k-action-sheet-leave-active .k-action-sheet {
    transition: none;
  }
}
</style>