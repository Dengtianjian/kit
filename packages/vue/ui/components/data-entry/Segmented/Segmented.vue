<template>
  <div
    ref="rootRef"
    data-part="root"
    class="k-segmented"
    :class="[
      `k-segmented--${size}`,
      `k-segmented--${variant}`,
      { 'is-block': block, 'is-disabled': disabled },
      classNames?.root,
    ]"
    :style="styles?.root"
    role="radiogroup"
  >
    <span
      v-if="thumbVisible"
      data-part="thumb"
      class="k-segmented__thumb"
      :class="classNames?.thumb"
      :style="thumbStyle"
      aria-hidden="true"
    />
    <button
      v-for="(option, index) in options"
      :key="option.value"
      :ref="el => setButtonRef(el, index)"
      type="button"
      data-part="option"
      class="k-segmented__option"
      :class="[
        {
          'is-active': option.value === value,
          'is-disabled': disabled || option.disabled,
        },
        classNames?.option,
      ]"
      :style="styles?.option"
      role="radio"
      :aria-checked="option.value === value"
      :disabled="disabled || option.disabled"
      :tabindex="option.value === value || (!hasValue && index === firstEnabledIndex) ? 0 : -1"
      @click="select(option)"
      @keydown="onKeydown($event, index)"
    >
      <span v-if="option.icon || $slots.icon" data-part="icon" class="k-segmented__icon" :class="classNames?.icon" :style="styles?.icon" aria-hidden="true">
        <slot name="icon" :option="option"><component :is="option.icon" v-if="option.icon" /></slot>
      </span>
      <span data-part="label" class="k-segmented__label" :class="classNames?.label" :style="styles?.label">
        <slot name="option" :option="option" :active="option.value === value">{{ option.label }}</slot>
      </span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties, Component } from 'vue';

defineOptions({ name: 'KSegmented' });

export type KSegmentedValue = string | number;
export type KSegmentedPart = 'root' | 'thumb' | 'option' | 'label' | 'icon';

export interface KSegmentedOption {
  label: string;
  value: KSegmentedValue;
  disabled?: boolean;
  icon?: Component;
}

interface KSegmentedProps {
  options: KSegmentedOption[];
  size?: 'sm' | 'md' | 'lg';
  variant?: 'filled' | 'outlined';
  block?: boolean;
  disabled?: boolean;
  classNames?: Partial<Record<KSegmentedPart, string>>;
  styles?: Partial<Record<KSegmentedPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSegmentedProps>(), {
  size: 'md',
  variant: 'filled',
  block: false,
  disabled: false,
  classNames: undefined,
  styles: undefined,
});

const value = defineModel<KSegmentedValue | undefined>({ default: undefined });
const emit = defineEmits<{ change: [value: KSegmentedValue] }>();

const buttons = ref<(HTMLButtonElement | null)[]>([]);
const rootRef = ref<HTMLElement | null>(null);
const thumbRect = ref({ left: 0, width: 0 });
let observer: ResizeObserver | null = null;

function setButtonRef(el: unknown, index: number) {
  buttons.value[index] = (el as HTMLButtonElement | null) ?? null;
}

const activeIndex = computed(() => props.options.findIndex(option => option.value === value.value));
const hasValue = computed(() => activeIndex.value >= 0);
const thumbVisible = computed(() => hasValue.value && thumbRect.value.width > 0);
const firstEnabledIndex = computed(() => props.options.findIndex(option => !option.disabled));
const thumbStyle = computed<CSSProperties>(() => ({
  width: `${thumbRect.value.width}px`,
  transform: `translateX(${thumbRect.value.left}px)`,
}) as CSSProperties);

function measureThumb() {
  const root = rootRef.value;
  const button = buttons.value[activeIndex.value];
  if (!root || !button) {
    thumbRect.value = { left: 0, width: 0 };
    return;
  }
  const rootRect = root.getBoundingClientRect();
  const buttonRect = button.getBoundingClientRect();
  const borderLeft = Number.parseFloat(getComputedStyle(root).borderLeftWidth) || 0;
  thumbRect.value = {
    left: buttonRect.left - rootRect.left - borderLeft,
    width: buttonRect.width,
  };
}

function scheduleMeasure() {
  nextTick(measureThumb);
}

watch(
  [value, () => props.options, () => props.size, () => props.variant, () => props.block],
  scheduleMeasure,
  { deep: true },
);

onMounted(() => {
  scheduleMeasure();
  if (typeof ResizeObserver !== 'undefined' && rootRef.value) {
    observer = new ResizeObserver(() => measureThumb());
    observer.observe(rootRef.value);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
  observer = null;
});

function select(option: KSegmentedOption) {
  if (props.disabled || option.disabled || option.value === value.value) return;
  value.value = option.value;
  emit('change', option.value);
}

function onKeydown(event: KeyboardEvent, index: number) {
  if (props.disabled) return;
  const enabled = props.options
    .map((option, optionIndex) => ({ option, optionIndex }))
    .filter(item => !item.option.disabled);
  if (!enabled.length) return;
  const current = enabled.findIndex(item => item.optionIndex === index);
  let next = current;
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    next = current < 0 ? 0 : (current + 1) % enabled.length;
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    next = current < 0 ? enabled.length - 1 : (current - 1 + enabled.length) % enabled.length;
  } else if (event.key === 'Home') {
    next = 0;
  } else if (event.key === 'End') {
    next = enabled.length - 1;
  } else {
    return;
  }
  event.preventDefault();
  const target = enabled[next];
  value.value = target.option.value;
  emit('change', target.option.value);
  nextTick(() => buttons.value[target.optionIndex]?.focus());
}
</script>

<style>
.k-segmented {
  --k-segmented-height: 36px;
  --k-segmented-padding: 3px;
  --k-segmented-font-size: var(--k-font-size);
  --k-segmented-radius: var(--k-border-radius);
  --k-segmented-bg: var(--k-color-fill-tertiary);
  --k-segmented-thumb-bg: var(--k-color-bg-container);

  position: relative;
  display: inline-flex;
  align-items: stretch;
  gap: 2px;
  min-width: 0;
  height: var(--k-segmented-height);
  padding: var(--k-segmented-padding);
  border-radius: var(--k-segmented-radius);
  background: var(--k-segmented-bg);
  color: var(--k-color-text-secondary);
  font-size: var(--k-segmented-font-size);
  vertical-align: middle;
}
.k-segmented--sm {
  --k-segmented-height: 28px;
  --k-segmented-font-size: var(--k-font-size-sm);
}
.k-segmented--lg {
  --k-segmented-height: 44px;
  --k-segmented-font-size: var(--k-font-size-lg);
}
.k-segmented--outlined {
  --k-segmented-bg: transparent;
  --k-segmented-thumb-bg: var(--k-color-fill-secondary);

  border: 1px solid var(--k-color-border);
}
.k-segmented.is-block {
  display: flex;
  width: 100%;
}
.k-segmented.is-block .k-segmented__option {
  flex: 1;
}
.k-segmented__thumb {
  position: absolute;
  top: var(--k-segmented-padding);
  bottom: var(--k-segmented-padding);
  left: 0;
  z-index: 0;
  border-radius: calc(var(--k-segmented-radius) - 2px);
  background: var(--k-segmented-thumb-bg);
  box-shadow: var(--k-box-shadow-tertiary);
  transition:
    transform var(--k-motion-duration-mid) var(--k-motion-ease-out-cubic),
    width var(--k-motion-duration-mid) var(--k-motion-ease-out-cubic);
  pointer-events: none;
}
.k-segmented__option {
  position: relative;
  z-index: 1;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  padding: 0 12px;
  border: 0;
  border-radius: calc(var(--k-segmented-radius) - 2px);
  background: transparent;
  color: inherit;
  font: inherit;
  font-weight: var(--k-font-weight-base);
  white-space: nowrap;
  cursor: pointer;
  transition: color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-segmented__option:hover:not(:disabled) {
  color: var(--k-color-text);
}
.k-segmented__option:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-segmented__option.is-active {
  color: var(--k-color-text);
  font-weight: var(--k-font-weight-strong);
}
.k-segmented__option:disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-segmented__icon {
  display: inline-flex;
  font-size: 1.05em;
}
.k-segmented__label {
  overflow: hidden;
  text-overflow: ellipsis;
}
@media (prefers-reduced-motion: reduce) {
  .k-segmented__thumb,
  .k-segmented__option {
    transition: none;
  }
}
</style>