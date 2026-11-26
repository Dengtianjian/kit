<template>
  <div
    data-part="root"
    class="k-listbox"
    :class="[`k-listbox--${size}`, { 'is-disabled': disabled }, classNames?.root]"
    :style="styles?.root"
  >
    <div v-if="$slots.header" data-part="header" class="k-listbox__header" :class="classNames?.header" :style="styles?.header">
      <slot name="header" />
    </div>

    <div
      ref="listRef"
      :id="listId"
      data-part="list"
      class="k-listbox__list"
      :class="classNames?.list"
      :style="[listStyle, styles?.list]"
      role="listbox"
      :aria-label="ariaLabel"
      :aria-multiselectable="multiple || undefined"
      :aria-disabled="disabled || undefined"
      :aria-activedescendant="activeIndex >= 0 ? optionId(activeIndex) : undefined"
      :tabindex="disabled ? -1 : 0"
      @keydown="onKeydown"
      @focus="onFocus"
    >
      <button
        v-for="(option, index) in options"
        :id="optionId(index)"
        :key="option.key ?? option.value ?? index"
        :ref="(el) => setOptionRef(el as HTMLButtonElement | null, index)"
        data-part="option"
        type="button"
        class="k-listbox__option"
        :class="[
          classNames?.option,
          {
            'is-selected': isSelected(option.value),
            'is-active': activeIndex === index,
            'is-disabled': disabled || option.disabled,
          },
        ]"
        :style="styles?.option"
        role="option"
        :aria-selected="isSelected(option.value)"
        :aria-disabled="disabled || option.disabled || undefined"
        :tabindex="-1"
        :disabled="disabled || option.disabled"
        @click="select(option)"
        @mousemove="activeIndex = index"
      >
        <span
          v-if="multiple || showCheck"
          data-part="indicator"
          class="k-listbox__indicator"
          :class="classNames?.indicator"
          :style="styles?.indicator"
          aria-hidden="true"
        >
          <svg v-if="isSelected(option.value)" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
            <path d="M20 6L9 17l-5-5" />
          </svg>
        </span>
        <span data-part="body" class="k-listbox__body" :class="classNames?.body" :style="styles?.body">
          <span data-part="label" class="k-listbox__label" :class="classNames?.label" :style="styles?.label">
            <slot name="option" :option="option" :index="index" :selected="isSelected(option.value)">
              {{ option.label }}
            </slot>
          </span>
          <span
            v-if="option.description"
            data-part="description"
            class="k-listbox__description"
            :class="classNames?.description"
            :style="styles?.description"
          >{{ option.description }}</span>
        </span>
      </button>

      <div v-if="!options.length" data-part="empty" class="k-listbox__empty" :class="classNames?.empty" :style="styles?.empty">
        <slot name="empty">{{ emptyText }}</slot>
      </div>
    </div>

    <div v-if="$slots.footer" data-part="footer" class="k-listbox__footer" :class="classNames?.footer" :style="styles?.footer">
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, useId, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KListbox' });

export interface KListboxOption {
  label: string;
  value: unknown;
  disabled?: boolean;
  description?: string;
  key?: string | number;
  [key: string]: unknown;
}

export type KListboxSize = 'sm' | 'md' | 'lg';
type ListboxPart =
  | 'root' | 'header' | 'list' | 'option' | 'indicator' | 'body'
  | 'label' | 'description' | 'empty' | 'footer';

interface KListboxProps {
  options?: KListboxOption[];
  multiple?: boolean;
  disabled?: boolean;
  size?: KListboxSize;
  maxHeight?: number | string;
  showCheck?: boolean;
  emptyText?: string;
  ariaLabel?: string;
  classNames?: Partial<Record<ListboxPart, string>>;
  styles?: Partial<Record<ListboxPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KListboxProps>(), {
  options: () => [],
  multiple: false,
  disabled: false,
  size: 'md',
  maxHeight: 240,
  showCheck: false,
  emptyText: '暂无可选项',
  ariaLabel: '选项列表',
});

const model = defineModel<unknown | unknown[]>({ default: undefined });
const emit = defineEmits<{
  change: [value: unknown | unknown[] | undefined];
}>();

const uid = useId();
const listId = `k-listbox-${uid}`;
const listRef = ref<HTMLElement | null>(null);
const optionRefs = ref<HTMLButtonElement[]>([]);
const activeIndex = ref(-1);

const listStyle = computed<CSSProperties>(() => ({
  maxHeight: typeof props.maxHeight === 'number' ? `${props.maxHeight}px` : props.maxHeight,
  ...(props.styles?.list ?? {}),
}));

const selectedValues = computed<unknown[]>(() => {
  if (props.multiple) return Array.isArray(model.value) ? model.value : [];
  return model.value === undefined ? [] : [model.value];
});

function isSelected(value: unknown) {
  return selectedValues.value.some(selected => Object.is(selected, value));
}

function optionId(index: number) {
  return `${listId}-option-${index}`;
}

function setOptionRef(el: HTMLButtonElement | null, index: number) {
  if (el) optionRefs.value[index] = el;
}

function select(option: KListboxOption) {
  if (props.disabled || option.disabled) return;
  if (props.multiple) {
    const current = [...selectedValues.value];
    const index = current.findIndex(value => Object.is(value, option.value));
    if (index >= 0) current.splice(index, 1);
    else current.push(option.value);
    model.value = current;
    emit('change', current);
    return;
  }
  model.value = option.value;
  emit('change', option.value);
}

function firstEnabled(from: number, direction: 1 | -1) {
  if (!props.options.length) return -1;
  let index = from;
  for (let i = 0; i < props.options.length; i += 1) {
    index = (index + direction + props.options.length) % props.options.length;
    if (!props.options[index].disabled) return index;
  }
  return -1;
}

function move(direction: 1 | -1) {
  const next = firstEnabled(activeIndex.value === -1 ? (direction === 1 ? -1 : 0) : activeIndex.value, direction);
  if (next >= 0) setActive(next);
}

function setActive(index: number) {
  activeIndex.value = index;
  nextTick(() => {
    const el = optionRefs.value[index];
    el?.scrollIntoView?.({ block: 'nearest' });
  });
}

function onFocus() {
  if (activeIndex.value === -1) {
    const selectedIndex = props.options.findIndex(option => isSelected(option.value) && !option.disabled);
    const fallback = props.options.findIndex(option => !option.disabled);
    setActive(selectedIndex >= 0 ? selectedIndex : fallback);
  }
}

function onKeydown(event: KeyboardEvent) {
  if (props.disabled) return;
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    move(event.key === 'ArrowDown' ? 1 : -1);
    return;
  }
  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    const indexes = props.options
      .map((option, index) => ({ option, index }))
      .filter(entry => !entry.option.disabled)
      .map(entry => entry.index);
    if (!indexes.length) return;
    setActive(event.key === 'Home' ? indexes[0] : indexes[indexes.length - 1]);
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    const option = props.options[activeIndex.value];
    if (option) select(option);
    return;
  }
  if (event.key.length === 1 && /\S/.test(event.key)) {
    const start = activeIndex.value;
    const total = props.options.length;
    for (let step = 1; step <= total; step += 1) {
      const index = (start + step + total) % total;
      const option = props.options[index];
      if (!option.disabled && option.label.toLowerCase().startsWith(event.key.toLowerCase())) {
        setActive(index);
        break;
      }
    }
  }
}

watch(
  () => props.options,
  options => {
    if (!options.length) activeIndex.value = -1;
    else if (activeIndex.value >= options.length) activeIndex.value = options.length - 1;
  },
  { deep: true },
);

defineExpose({ activeIndex, select });
</script>

<style>
.k-listbox {
  --k-listbox-item-height: 36px;
  --k-listbox-padding: 4px;
  --k-listbox-font-size: var(--k-font-size);

  display: flex;
  min-width: 0;
  flex-direction: column;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  font-size: var(--k-listbox-font-size);
  overflow: hidden;
}
.k-listbox--sm {
  --k-listbox-item-height: 30px;
  --k-listbox-padding: 3px;
  --k-listbox-font-size: var(--k-font-size-sm);
}
.k-listbox--lg {
  --k-listbox-item-height: 42px;
  --k-listbox-padding: 5px;
  --k-listbox-font-size: var(--k-font-size-lg);
}
.k-listbox__header,
.k-listbox__footer {
  padding: 8px 12px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-listbox__header {
  border-bottom: 1px solid var(--k-color-border-secondary);
}
.k-listbox__footer {
  border-top: 1px solid var(--k-color-border-secondary);
}
.k-listbox__list {
  min-height: 0;
  padding: var(--k-listbox-padding);
  overflow-y: auto;
  outline: none;
}
.k-listbox__list:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-listbox__option {
  display: flex;
  width: 100%;
  min-height: var(--k-listbox-item-height);
  align-items: flex-start;
  gap: 8px;
  padding: 7px 10px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: inherit;
  text-align: left;
  cursor: pointer;
}
.k-listbox__option.is-active,
.k-listbox__option:hover:not(:disabled) {
  background: var(--k-color-fill-secondary);
}
.k-listbox__option.is-selected {
  background: var(--k-color-primary-bg);
  color: var(--k-color-primary-text);
}
.k-listbox__option.is-selected.is-active {
  background: var(--k-color-primary-bg-hover);
}
.k-listbox__option.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-listbox__indicator {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 18px;
  color: var(--k-color-primary);
}
.k-listbox__body {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}
.k-listbox__label {
  overflow: hidden;
  line-height: 1.4;
  text-overflow: ellipsis;
}
.k-listbox__description {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: 1.4;
}
.k-listbox__empty {
  padding: 24px 12px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  text-align: center;
}
</style>