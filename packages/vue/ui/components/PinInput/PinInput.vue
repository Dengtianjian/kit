<template>
  <div
    data-part="root"
    class="k-pin-input"
    :class="[
      `k-pin-input--${size}`,
      status ? `is-${status}` : undefined,
      { 'is-disabled': disabled, 'is-readonly': readonly, 'is-masked': mask },
      classNames?.root,
    ]"
    :style="styles?.root"
    role="group"
    :aria-label="ariaLabel"
  >
    <template v-for="(_, index) in length" :key="index">
      <input
        :ref="(el) => setInputRef(el as HTMLInputElement | null, index)"
        data-part="item"
        class="k-pin-input__item"
        :class="[
          classNames?.item,
          { 'is-filled': Boolean(chars[index]), 'is-active': activeIndex === index },
        ]"
        :style="styles?.item"
        :type="mask ? 'password' : 'text'"
        :inputmode="type === 'numeric' ? 'numeric' : 'text'"
        :autocomplete="otp && index === 0 ? 'one-time-code' : 'off'"
        :pattern="type === 'numeric' ? '[0-9]*' : undefined"
        :maxlength="1"
        :value="chars[index]"
        :disabled="disabled"
        :readonly="readonly"
        :aria-label="`${ariaLabel}，第 ${index + 1} 位，共 ${length} 位`"
        :aria-invalid="status === 'error' || undefined"
        @input="onInput(index, $event)"
        @keydown="onKeydown(index, $event)"
        @paste="onPaste(index, $event)"
        @focus="onFocus(index)"
        @blur="onBlur(index)"
      />
      <span
        v-if="groupSize > 0 && (index + 1) % groupSize === 0 && index < length - 1"
        data-part="separator"
        class="k-pin-input__separator"
        :class="classNames?.separator"
        :style="styles?.separator"
        aria-hidden="true"
      >{{ separator }}</span>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KPinInput' });

export type KPinInputSize = 'sm' | 'md' | 'lg';
export type KPinInputStatus = 'error' | 'warning';
type PinInputPart = 'root' | 'item' | 'separator';

interface KPinInputProps {
  length?: number;
  type?: 'numeric' | 'text';
  mask?: boolean;
  otp?: boolean;
  size?: KPinInputSize;
  status?: KPinInputStatus;
  disabled?: boolean;
  readonly?: boolean;
  groupSize?: number;
  separator?: string;
  ariaLabel?: string;
  classNames?: Partial<Record<PinInputPart, string>>;
  styles?: Partial<Record<PinInputPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KPinInputProps>(), {
  length: 6,
  type: 'numeric',
  mask: false,
  otp: false,
  size: 'md',
  status: undefined,
  disabled: false,
  readonly: false,
  groupSize: 0,
  separator: '—',
  ariaLabel: '验证码',
  classNames: undefined,
  styles: undefined,
});

const model = defineModel<string>({ default: '' });

const emit = defineEmits<{
  change: [value: string];
  complete: [value: string];
  focus: [index: number];
  blur: [index: number];
}>();

const inputs = ref<(HTMLInputElement | null)[]>([]);
const activeIndex = ref(-1);
const chars = ref<string[]>(createChars(model.value));

function createChars(value: string): string[] {
  return Array.from({ length: props.length }, (_, index) => value[index] ?? '');
}

function setInputRef(el: HTMLInputElement | null, index: number) {
  inputs.value[index] = el;
}

watch(
  () => model.value,
  (value) => {
    const joined = chars.value.join('');
    if (value === joined) return;
    chars.value = createChars(value ?? '');
  },
);

watch(
  () => props.length,
  (length) => {
    chars.value = Array.from({ length }, (_, index) => chars.value[index] ?? '');
  },
);

const joined = computed(() => chars.value.join(''));

function sanitize(text: string): string {
  const pattern = props.type === 'numeric' ? /[^\d]/g : /\s/g;
  return text.replace(pattern, '');
}

function commit(nextChars: string[], shouldFocusNext?: number) {
  chars.value = nextChars;
  const value = nextChars.join('');
  model.value = value;
  emit('change', value);
  if (value.length === props.length && !value.includes(' ')) {
    emit('complete', value);
  }
  if (shouldFocusNext !== undefined) focusAt(shouldFocusNext);
}

function focusAt(index: number) {
  const target = inputs.value[Math.max(0, Math.min(props.length - 1, index))];
  nextTick(() => {
    target?.focus();
    target?.select();
  });
}

function onInput(index: number, event: Event) {
  const input = event.target as HTMLInputElement;
  const sanitized = sanitize(input.value);
  if (!sanitized) {
    input.value = '';
    const next = [...chars.value];
    next[index] = '';
    commit(next, index);
    return;
  }
  // 输入法/自动填充可能一次写入多位
  const next = [...chars.value];
  let cursor = index;
  for (const char of sanitized.slice(0, props.length - index)) {
    next[cursor] = char;
    cursor += 1;
  }
  input.value = next[index] ?? '';
  commit(next, cursor < props.length ? cursor : props.length - 1);
}

function onPaste(index: number, event: ClipboardEvent) {
  const text = event.clipboardData?.getData('text') ?? '';
  const sanitized = sanitize(text);
  if (!sanitized) return;
  event.preventDefault();
  const next = [...chars.value];
  let cursor = index;
  for (const char of sanitized) {
    if (cursor >= props.length) break;
    next[cursor] = char;
    cursor += 1;
  }
  commit(next, Math.min(cursor, props.length - 1));
}

function onKeydown(index: number, event: KeyboardEvent) {
  if (props.disabled || props.readonly) return;
  const key = event.key;
  if (key === 'Backspace') {
    event.preventDefault();
    const next = [...chars.value];
    if (next[index]) {
      next[index] = '';
      commit(next, index);
    } else if (index > 0) {
      next[index - 1] = '';
      commit(next, index - 1);
    }
    return;
  }
  if (key === 'Delete') {
    event.preventDefault();
    const next = [...chars.value];
    next[index] = '';
    commit(next, index);
    return;
  }
  if (key === 'ArrowLeft') {
    event.preventDefault();
    focusAt(index - 1);
    return;
  }
  if (key === 'ArrowRight') {
    event.preventDefault();
    focusAt(index + 1);
    return;
  }
  if (key === 'Home') {
    event.preventDefault();
    focusAt(0);
    return;
  }
  if (key === 'End') {
    event.preventDefault();
    focusAt(props.length - 1);
  }
}

function onFocus(index: number) {
  activeIndex.value = index;
  emit('focus', index);
}

function onBlur(index: number) {
  if (activeIndex.value === index) activeIndex.value = -1;
  emit('blur', index);
}

function focus(index = chars.value.findIndex((char) => !char)) {
  focusAt(index < 0 ? 0 : index);
}

function clear() {
  commit(Array.from({ length: props.length }, () => ''), 0);
}

defineExpose({ focus, clear, inputs });
</script>

<style>
.k-pin-input {
  --k-pin-input-size: 42px;
  --k-pin-input-font-size: var(--k-font-size-lg);
  --k-pin-input-gap: 8px;

  display: inline-flex;
  align-items: center;
  gap: var(--k-pin-input-gap);
  min-width: 0;
}
.k-pin-input--sm {
  --k-pin-input-size: 32px;
  --k-pin-input-font-size: var(--k-font-size);
  --k-pin-input-gap: 6px;
}
.k-pin-input--lg {
  --k-pin-input-size: 52px;
  --k-pin-input-font-size: var(--k-font-size-xl);
  --k-pin-input-gap: 10px;
}
.k-pin-input__item {
  width: var(--k-pin-input-size);
  height: var(--k-pin-input-size);
  padding: 0;
  border: 1px solid var(--k-color-border);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font: inherit;
  font-size: var(--k-pin-input-font-size);
  font-variant-numeric: tabular-nums;
  text-align: center;
  outline: none;
  transition: border-color var(--k-motion-duration-fast) var(--k-motion-ease-out), box-shadow var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-pin-input__item:hover:not(:disabled):not(:read-only) {
  border-color: var(--k-color-primary-border);
}
.k-pin-input__item:focus,
.k-pin-input__item.is-active {
  border-color: var(--k-color-primary);
  box-shadow: 0 0 0 2px var(--k-color-primary-bg);
}
.k-pin-input__item:disabled {
  background: var(--k-color-fill-quaternary);
  color: var(--k-color-text-disabled);
  cursor: not-allowed;
}
.k-pin-input.is-readonly .k-pin-input__item {
  background: var(--k-color-fill-quaternary);
}
.k-pin-input.is-error .k-pin-input__item {
  border-color: var(--k-color-error);
}
.k-pin-input.is-error .k-pin-input__item:focus {
  box-shadow: 0 0 0 2px var(--k-color-error-bg);
}
.k-pin-input.is-warning .k-pin-input__item {
  border-color: var(--k-color-warning);
}
.k-pin-input.is-warning .k-pin-input__item:focus {
  box-shadow: 0 0 0 2px var(--k-color-warning-bg);
}
.k-pin-input__separator {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  user-select: none;
}
@media (prefers-reduced-motion: reduce) {
  .k-pin-input__item {
    transition: none;
  }
}
</style>
