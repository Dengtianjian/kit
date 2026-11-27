<template>
  <Teleport :to="teleportTarget">
    <Transition name="k-picker">
      <div
        v-if="open"
        class="k-picker-overlay"
        :class="popupClasses"
        :data-k-theme="popupTheme"
        @mousedown.self="onMask"
      >
        <div
          ref="panelRef"
          data-part="root"
          class="k-picker"
          :class="[classNames?.root, { 'has-safe-area': safeArea }]"
          :style="panelStyle"
          role="dialog"
          aria-modal="true"
          :aria-label="ariaLabel || title || '选择器'"
          tabindex="-1"
          @keydown="onKeydown"
        >
          <div data-part="header" class="k-picker__header" :class="classNames?.header" :style="styles?.header">
            <button type="button" data-part="cancel" class="k-picker__button" @click="cancel">{{ cancelText }}</button>
            <div data-part="title" class="k-picker__title" :class="classNames?.title" :style="styles?.title">{{ title }}</div>
            <button type="button" data-part="confirm" class="k-picker__button is-primary" :disabled="loading" @click="confirm">
              {{ confirmText }}
            </button>
          </div>

          <KPickerView
            v-model="draft"
            :columns="columns"
            :visible-count="visibleCount"
            :item-height="itemHeight"
            :disabled="loading"
            :aria-label="ariaLabel"
            :class-names="classNames"
            :styles="styles"
            @change="onChange"
          />

          <div v-if="$slots.footer" data-part="footer" class="k-picker__footer" :class="classNames?.footer" :style="styles?.footer">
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
import KPickerView from './PickerView.vue';
import type { KPickerColumn, KPickerValue } from './PickerView.vue';

defineOptions({ name: 'KPicker' });

type PickerPart = 'root' | 'header' | 'title' | 'footer' | 'column' | 'scroller' | 'option' | 'highlight';

interface KPickerProps {
  columns?: KPickerColumn[];
  title?: string;
  cancelText?: string;
  confirmText?: string;
  visibleCount?: number;
  itemHeight?: number;
  loading?: boolean;
  closeOnMask?: boolean;
  safeArea?: boolean;
  width?: number | string;
  ariaLabel?: string;
  classNames?: Partial<Record<PickerPart, string>>;
  styles?: Partial<Record<PickerPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KPickerProps>(), {
  columns: () => [],
  title: '请选择',
  cancelText: '取消',
  confirmText: '确定',
  visibleCount: 5,
  itemHeight: 36,
  loading: false,
  closeOnMask: true,
  safeArea: true,
  width: undefined,
  ariaLabel: undefined,
});

const open = defineModel<boolean>('open', { default: false });
const model = defineModel<KPickerValue[]>('modelValue', { default: () => [] });
const emit = defineEmits<{
  confirm: [values: KPickerValue[]];
  cancel: [];
  change: [values: KPickerValue[], column: number, value: KPickerValue];
  close: [];
}>();

const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const panelRef = ref<HTMLElement | null>(null);
const draft = ref<KPickerValue[]>([]);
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

function syncDraft() {
  draft.value = props.columns.map((column, index) => {
    const value = model.value?.[index];
    if (column.options.some(option => Object.is(option.value, value))) return value;
    return column.options[0]?.value;
  });
}

function close() {
  if (!open.value) return;
  open.value = false;
  emit('close');
}

function cancel() {
  syncDraft();
  emit('cancel');
  close();
}

function confirm() {
  model.value = [...draft.value];
  emit('confirm', [...draft.value]);
  close();
}

function onMask() {
  if (props.closeOnMask) cancel();
}

function onChange(values: KPickerValue[], column: number, value: KPickerValue) {
  emit('change', values, column, value);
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
    syncDraft();
    await nextTick();
    panelRef.value?.focus?.();
  },
  { immediate: true },
);

onBeforeUnmount(() => syncBodyLock(false));

watch(() => props.columns, syncDraft, { deep: true });

defineExpose({ close, confirm, cancel, draft });
</script>

<style>
.k-picker-overlay {
  position: fixed;
  z-index: var(--k-z-index-modal);
  inset: 0;
  inset-inline-end: calc(-1 * var(--k-scrollbar-gutter-width, 0px));
  display: flex;
  align-items: flex-end;
  justify-content: center;
  background: color-mix(in oklab, #000, transparent 55%);
}
.k-picker {
  --k-picker-max-width: 420px;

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
  user-select: none;
  -webkit-user-select: none;
}
@media (min-width: 768px) {
  .k-picker {
    width: min(100%, var(--k-picker-max-width));
  }
}
.k-picker.has-safe-area {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.k-picker__header {
  display: flex;
  min-height: 48px;
  align-items: center;
  gap: 8px;
  padding: 0 14px;
  border-bottom: 1px solid var(--k-color-border-secondary);
}
.k-picker__title {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  color: var(--k-color-text);
  font-size: var(--k-font-size);
  font-weight: 600;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-picker__button {
  flex: none;
  padding: 4px 2px;
  border: none;
  background: transparent;
  color: var(--k-color-text-secondary);
  font-family: inherit;
  font-size: var(--k-font-size-sm);
  cursor: pointer;
}
.k-picker__button.is-primary {
  color: var(--k-color-primary-text);
  font-weight: 600;
}
.k-picker__button:hover:not(:disabled) {
  opacity: 0.8;
}
.k-picker__button:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.k-picker__footer {
  padding: 8px 16px 14px;
  border-top: 1px solid var(--k-color-border-secondary);
}
.k-picker-enter-active,
.k-picker-leave-active {
  transition: opacity var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-picker-enter-active .k-picker,
.k-picker-leave-active .k-picker {
  transition: transform var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-picker-enter-from,
.k-picker-leave-to {
  opacity: 0;
}
.k-picker-enter-from .k-picker,
.k-picker-leave-to .k-picker {
  transform: translateY(100%);
}
@media (prefers-reduced-motion: reduce) {
  .k-picker-enter-active,
  .k-picker-leave-active,
  .k-picker-enter-active .k-picker,
  .k-picker-leave-active .k-picker {
    transition: none;
  }
}
</style>