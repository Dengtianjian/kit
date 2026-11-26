<template>
  <div
    data-part="root"
    class="k-search-bar"
    :class="[`k-search-bar--${shape}`, `k-search-bar--${size}`, `k-search-bar--${resolvedVariant}`, { 'is-disabled': disabled }, classNames?.root]"
    :style="styles?.root"
    role="search"
  >
    <div data-part="field" class="k-search-bar__field" :class="classNames?.field" :style="styles?.field">
      <span data-part="icon" class="k-search-bar__icon" :class="classNames?.icon" :style="styles?.icon" aria-hidden="true">
        <slot name="icon">
          <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true">
            <circle cx="11" cy="11" r="6.5" />
            <path d="M16 16l4.2 4.2" />
          </svg>
        </slot>
      </span>
      <input
        ref="inputRef"
        data-part="input"
        class="k-search-bar__input"
        :class="classNames?.input"
        :style="styles?.input"
        type="search"
        :value="model"
        :placeholder="placeholder"
        :disabled="disabled"
        :maxlength="maxlength"
        :autofocus="autofocus"
        :aria-label="ariaLabel"
        enterkeyhint="search"
        @input="onInput"
        @focus="onFocus"
        @blur="onBlur"
        @keydown.enter.prevent="onSearch"
      />
      <button
        v-if="model && !disabled"
        data-part="clear"
        type="button"
        class="k-search-bar__clear"
        :class="classNames?.clear"
        :style="styles?.clear"
        aria-label="清空搜索"
        @click="clear"
      >
        <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    </div>

    <button
      v-if="showAction"
      data-part="action"
      type="button"
      class="k-search-bar__action"
      :class="classNames?.action"
      :style="styles?.action"
      @click="onCancel"
    >{{ actionText }}</button>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, inject } from 'vue';
import type { CSSProperties } from 'vue';
import { FORM_KEY } from '../Form/context';
import type { KFormVariant } from '../Form/context';

defineOptions({ name: 'KSearchBar' });

export type KSearchBarShape = 'round' | 'square';
export type KSearchBarSize = 'sm' | 'md' | 'lg';
type SearchBarPart = 'root' | 'field' | 'icon' | 'input' | 'clear' | 'action';

interface KSearchBarProps {
  placeholder?: string;
  showAction?: boolean;
  actionText?: string;
  shape?: KSearchBarShape;
  size?: KSearchBarSize;
  variant?: KFormVariant;
  disabled?: boolean;
  autofocus?: boolean;
  maxlength?: number;
  ariaLabel?: string;
  classNames?: Partial<Record<SearchBarPart, string>>;
  styles?: Partial<Record<SearchBarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSearchBarProps>(), {
  placeholder: '搜索',
  showAction: false,
  actionText: '取消',
  shape: 'round',
  size: 'md',
  variant: 'filled',
  disabled: false,
  autofocus: false,
  maxlength: undefined,
  ariaLabel: '搜索',
});

const form = inject(FORM_KEY, null);
const resolvedVariant = computed<KFormVariant>(() => props.variant ?? form?.variant.value ?? 'filled');

const model = defineModel<string>({ default: '' });
const emit = defineEmits<{
  search: [value: string];
  clear: [];
  cancel: [];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
}>();

const inputRef = ref<HTMLInputElement | null>(null);

function onInput(event: Event) {
  model.value = (event.target as HTMLInputElement).value;
}

function onSearch() {
  emit('search', model.value);
}

function clear() {
  model.value = '';
  emit('clear');
  inputRef.value?.focus();
}

function onCancel() {
  emit('cancel');
}

function onFocus(event: FocusEvent) {
  emit('focus', event);
}

function onBlur(event: FocusEvent) {
  emit('blur', event);
}

defineExpose({ focus: () => inputRef.value?.focus(), blur: () => inputRef.value?.blur() });
</script>

<style>
.k-search-bar {
  --k-search-bar-height: 36px;
  --k-search-bar-bg: var(--k-color-fill-secondary);
  --k-search-bar-radius: var(--k-border-radius-full);

  display: flex;
  width: 100%;
  align-items: center;
  gap: 8px;
  font-family: var(--k-font-family);
}
.k-search-bar--square { --k-search-bar-radius: var(--k-border-radius); }
.k-search-bar--sm { --k-search-bar-height: 30px; }
.k-search-bar--lg { --k-search-bar-height: 42px; }
.k-search-bar__field {
  display: flex;
  min-width: 0;
  flex: 1;
  height: var(--k-search-bar-height);
  align-items: center;
  gap: 6px;
  padding: 0 10px;
  border: 1px solid transparent;
  border-radius: var(--k-search-bar-radius);
  background: var(--k-search-bar-bg);
  transition: border-color var(--k-motion-duration-fast) var(--k-motion-ease-out), background var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-search-bar__field:focus-within {
  border-color: var(--k-color-primary-border);
  background: var(--k-color-bg-container);
}
.k-search-bar--outlined .k-search-bar__field {
  background: var(--k-color-bg-container);
  border-color: var(--k-color-border);
}
.k-search-bar--outlined .k-search-bar__field:focus-within {
  border-color: var(--k-color-primary);
}
.k-search-bar--borderless .k-search-bar__field,
.k-search-bar--borderless .k-search-bar__field:focus-within {
  background: transparent;
  border-color: transparent;
}
.k-search-bar--underlined .k-search-bar__field {
  border-width: 0 0 1px;
  border-color: var(--k-color-border);
  border-radius: 0;
  background: transparent;
}
.k-search-bar--underlined .k-search-bar__field:focus-within {
  border-bottom-color: var(--k-color-primary);
  background: transparent;
}
.k-search-bar__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-tertiary);
}
.k-search-bar__input {
  min-width: 0;
  flex: 1;
  border: none;
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size);
  outline: none;
}
.k-search-bar--sm .k-search-bar__input { font-size: var(--k-font-size-sm); }
.k-search-bar--lg .k-search-bar__input { font-size: var(--k-font-size-lg); }
.k-search-bar__input::placeholder {
  color: var(--k-color-text-quaternary);
}
.k-search-bar__input::-webkit-search-cancel-button {
  display: none;
}
.k-search-bar__clear {
  display: inline-flex;
  width: 20px;
  height: 20px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: var(--k-color-text-quaternary);
  color: var(--k-color-bg-container);
  cursor: pointer;
}
.k-search-bar__clear:hover {
  background: var(--k-color-text-tertiary);
}
.k-search-bar__action {
  flex: none;
  padding: 0 2px;
  border: none;
  background: transparent;
  color: var(--k-color-primary-text);
  font-family: inherit;
  font-size: var(--k-font-size-sm);
  cursor: pointer;
}
.k-search-bar__action:hover {
  color: var(--k-color-primary-text-hover);
}
.k-search-bar.is-disabled {
  opacity: 0.55;
}
</style>