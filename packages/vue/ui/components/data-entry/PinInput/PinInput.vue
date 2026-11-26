<template>
  <div
    data-part="root"
    class="k-pin-input"
    :class="[
      `k-pin-input--${size}`,
      `k-pin-input--${resolvedVariant}`,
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
        :name="`k-pin-${index + 1}`"
        :autocomplete="otp || mask ? 'one-time-code' : 'off'"
        autocapitalize="off"
        :spellcheck="false"
        data-lpignore="true"
        data-1p-ignore="true"
        data-bwignore="true"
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
        @compositionstart="composing = true"
        @compositionend="onCompositionEnd(index, $event)"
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
import { computed, nextTick, ref, inject } from 'vue';
import type { CSSProperties } from 'vue';
import { FORM_KEY } from '../Form/context';
import type { KFormVariant } from '../Form/context';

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
  variant?: KFormVariant;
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
  separator: '-',
  ariaLabel: '验证码',
});

const form = inject(FORM_KEY, null);
const resolvedVariant = computed<KFormVariant>(() => props.variant ?? form?.variant.value ?? 'outlined');

const model = defineModel<string>({ default: '' });
const emit = defineEmits<{
  change: [value: string];
  complete: [value: string];
  focus: [index: number];
  blur: [index: number];
}>();

const inputRefs = ref<HTMLInputElement[]>([]);
const activeIndex = ref(0);
const composing = ref(false);
let completed = false;

const chars = computed(() =>
  Array.from({ length: props.length }, (_, index) => model.value[index] ?? ''),
);

function setInputRef(el: HTMLInputElement | null, index: number) {
  if (el) inputRefs.value[index] = el;
}

function sanitize(value: string) {
  const chars = Array.from(value.replace(/\s/g, ''));
  return props.type === 'numeric' ? chars.filter(char => /\d/.test(char)) : chars;
}

function commit(next: string, source: 'input' | 'paste' = 'input') {
  const value = Array.from(next).slice(0, props.length).join('');
  const changed = value !== model.value;
  model.value = value;
  if (changed) emit('change', value);
  if (value.length === props.length && !completed) {
    completed = true;
    emit('complete', value);
  } else if (value.length < props.length) {
    completed = false;
  }
  if (source === 'paste') {
    const focusIndex = Math.min(value.length, props.length - 1);
    focusAt(focusIndex);
  }
}

function fillFrom(index: number, raw: string) {
  const incoming = sanitize(raw);
  if (!incoming.length) {
    if (raw === '') {
      const next = Array.from({ length: props.length }, (_, i) => (i === index ? '' : model.value[i] ?? '')).join('');
      commit(next);
    }
    return;
  }
  const current = Array.from({ length: props.length }, (_, i) => model.value[i] ?? '');
  incoming.forEach((char, offset) => {
    const target = index + offset;
    if (target < props.length) current[target] = char;
  });
  commit(current.join(''));
  const nextIndex = Math.min(index + incoming.length, props.length - 1);
  focusAt(nextIndex);
}

function onInput(index: number, event: Event) {
  if (composing.value) return;
  const input = event.target as HTMLInputElement;
  fillFrom(index, input.value);
}

function onCompositionEnd(index: number, event: CompositionEvent) {
  composing.value = false;
  fillFrom(index, (event.target as HTMLInputElement).value);
}

function onKeydown(index: number, event: KeyboardEvent) {
  if (event.key === 'Backspace') {
    event.preventDefault();
    const current = Array.from({ length: props.length }, (_, i) => model.value[i] ?? '');
    if (current[index]) {
      current[index] = '';
      commit(current.join(''));
      focusAt(index);
    } else if (index > 0) {
      current[index - 1] = '';
      commit(current.join(''));
      focusAt(index - 1);
    }
    return;
  }
  if (event.key === 'Delete') {
    event.preventDefault();
    const current = Array.from({ length: props.length }, (_, i) => model.value[i] ?? '');
    current[index] = '';
    commit(current.join(''));
    return;
  }
  if (event.key === 'ArrowLeft') {
    event.preventDefault();
    focusAt(Math.max(index - 1, 0));
  } else if (event.key === 'ArrowRight') {
    event.preventDefault();
    focusAt(Math.min(index + 1, props.length - 1));
  } else if (event.key === 'Home') {
    event.preventDefault();
    focusAt(0);
  } else if (event.key === 'End') {
    event.preventDefault();
    focusAt(props.length - 1);
  }
}

function onPaste(index: number, event: ClipboardEvent) {
  event.preventDefault();
  fillFrom(index, event.clipboardData?.getData('text') ?? '');
}

function onFocus(index: number) {
  activeIndex.value = index;
  emit('focus', index);
}

function onBlur(index: number) {
  emit('blur', index);
}

function focusAt(index: number) {
  nextTick(() => inputRefs.value[index]?.focus());
}

function focus(index = 0) {
  focusAt(Math.min(Math.max(index, 0), props.length - 1));
}

function clear() {
  completed = false;
  commit('');
}

defineExpose({ focus, clear, value: model });
</script>

<style>
.k-pin-input {
  --k-pin-item-size: 40px;
  --k-pin-gap: 8px;
  --k-pin-font-size: 18px;
  --k-pin-radius: var(--k-border-radius);

  display: inline-flex;
  align-items: center;
  gap: var(--k-pin-gap);
  font-family: var(--k-font-family);
}
.k-pin-input--sm {
  --k-pin-item-size: 32px;
  --k-pin-gap: 6px;
  --k-pin-font-size: 15px;
  --k-pin-radius: var(--k-border-radius-sm);
}
.k-pin-input--lg {
  --k-pin-item-size: 48px;
  --k-pin-gap: 10px;
  --k-pin-font-size: 21px;
}
.k-pin-input__item {
  width: var(--k-pin-item-size);
  height: var(--k-pin-item-size);
  padding: 0;
  border: 1px solid var(--k-color-border);
  border-radius: var(--k-pin-radius);
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-pin-font-size);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: 1;
  text-align: center;
  outline: none;
  transition: border-color var(--k-motion-duration-fast) var(--k-motion-ease-out), box-shadow var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-pin-input__item::-ms-reveal,
.k-pin-input__item::-ms-clear {
  width: 0;
  height: 0;
  display: none !important;
}
.k-pin-input__item::-webkit-credentials-auto-fill-button,
.k-pin-input__item::-webkit-contacts-auto-fill-button {
  position: absolute;
  right: 0;
  display: none !important;
  visibility: hidden;
  pointer-events: none;
}
.k-pin-input__item::-webkit-textfield-decoration-container {
  display: none;
}
.k-pin-input__item:hover:not(:disabled):not(:read-only) {
  border-color: var(--k-color-primary-border-hover);
}
.k-pin-input__item:focus {
  border-color: var(--k-color-primary);
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-pin-input.is-error .k-pin-input__item {
  border-color: var(--k-color-error);
}
.k-pin-input.is-error .k-pin-input__item:focus {
  box-shadow: 0 0 0 var(--k-control-outline-width) color-mix(in oklab, var(--k-color-error), transparent 76%);
}
.k-pin-input.is-warning .k-pin-input__item {
  border-color: var(--k-color-warning);
}
.k-pin-input__item:disabled {
  background: var(--k-color-fill-tertiary);
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-pin-input.is-readonly .k-pin-input__item {
  background: var(--k-color-fill-quaternary);
}
.k-pin-input--filled .k-pin-input__item {
  border-color: transparent;
  background: var(--k-color-fill-tertiary);
}
.k-pin-input--borderless .k-pin-input__item {
  border-color: transparent;
  background: transparent;
}
.k-pin-input--underlined .k-pin-input__item {
  border-width: 0 0 1px;
  border-radius: 0;
  background: transparent;
}
.k-pin-input--filled .k-pin-input__item:hover:not(:disabled):not(:read-only),
.k-pin-input--borderless .k-pin-input__item:hover:not(:disabled):not(:read-only) {
  border-color: transparent;
}
.k-pin-input__separator {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  user-select: none;
}
</style>