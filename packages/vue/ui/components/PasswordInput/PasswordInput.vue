<template>
  <div
    data-part="root"
    class="k-password-input"
    :class="[`k-password-input--${size}`, status ? `is-${status}` : undefined, { 'is-disabled': disabled }, classNames?.root]"
    :style="styles?.root"
    @click="focus"
  >
    <div data-part="field" class="k-password-input__field" :class="classNames?.field" :style="styles?.field">
      <span
        v-for="index in length"
        :key="index"
        data-part="cell"
        class="k-password-input__cell"
        :class="[classNames?.cell, { 'is-filled': Boolean(chars[index - 1]) }]"
        :style="styles?.cell"
      >
        <template v-if="mask">
          <span v-if="chars[index - 1]" class="k-password-input__dot" :class="classNames?.dot" :style="styles?.dot" aria-hidden="true" />
        </template>
        <span v-else>{{ chars[index - 1] }}</span>
      </span>
    </div>
    <input
      ref="inputRef"
      data-part="input"
      class="k-password-input__input"
      :class="classNames?.input"
      :style="styles?.input"
      type="text"
      inputmode="numeric"
      autocomplete="off"
      :value="model"
      :maxlength="length"
      :disabled="disabled"
      :aria-label="ariaLabel"
      @input="onInput"
      @focus="emit('focus')"
      @blur="emit('blur')"
    />
    <span v-if="placeholder && !model" class="k-password-input__placeholder">{{ placeholder }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KPasswordInput' });

export type KPasswordInputSize = 'sm' | 'md' | 'lg';
export type KPasswordInputStatus = 'error' | 'warning';
type PasswordInputPart = 'root' | 'field' | 'cell' | 'dot' | 'input';

interface KPasswordInputProps {
  length?: number;
  mask?: boolean;
  disabled?: boolean;
  size?: KPasswordInputSize;
  status?: KPasswordInputStatus;
  placeholder?: string;
  ariaLabel?: string;
  classNames?: Partial<Record<PasswordInputPart, string>>;
  styles?: Partial<Record<PasswordInputPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KPasswordInputProps>(), {
  length: 6,
  mask: true,
  disabled: false,
  size: 'md',
  status: undefined,
  placeholder: '请输入支付密码',
  ariaLabel: '支付密码',
});

const model = defineModel<string>({ default: '' });
const emit = defineEmits<{
  change: [value: string];
  complete: [value: string];
  focus: [];
  blur: [];
}>();

const inputRef = ref<HTMLInputElement | null>(null);
let completed = false;
const chars = computed(() => Array.from({ length: props.length }, (_, index) => model.value[index] ?? ''));

function onInput(event: Event) {
  const next = (event.target as HTMLInputElement).value.replace(/\D/g, '').slice(0, props.length);
  model.value = next;
  emit('change', next);
  if (next.length === props.length && !completed) {
    completed = true;
    emit('complete', next);
  } else if (next.length < props.length) {
    completed = false;
  }
}

function focus() {
  if (props.disabled) return;
  nextTick(() => inputRef.value?.focus());
}

function clear() {
  completed = false;
  model.value = '';
  emit('change', '');
}

defineExpose({ focus, clear });
</script>

<style>
.k-password-input {
  --k-password-cell-size: 42px;
  --k-password-gap: 8px;

  position: relative;
  display: inline-flex;
  align-items: center;
  font-family: var(--k-font-family);
  cursor: text;
}
.k-password-input--sm {
  --k-password-cell-size: 32px;
  --k-password-gap: 6px;
}
.k-password-input--lg {
  --k-password-cell-size: 50px;
  --k-password-gap: 10px;
}
.k-password-input__field {
  display: flex;
  gap: var(--k-password-gap);
}
.k-password-input__cell {
  display: flex;
  width: var(--k-password-cell-size);
  height: var(--k-password-cell-size);
  align-items: center;
  justify-content: center;
  border: 1px solid var(--k-color-border);
  border-radius: var(--k-border-radius-sm);
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font-size: 18px;
  font-weight: 600;
}
.k-password-input__cell.is-filled {
  border-color: var(--k-color-text-tertiary);
}
.k-password-input__dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--k-color-text);
}
.k-password-input.is-error .k-password-input__cell {
  border-color: var(--k-color-error);
}
.k-password-input.is-warning .k-password-input__cell {
  border-color: var(--k-color-warning);
}
.k-password-input.is-disabled {
  cursor: not-allowed;
  opacity: 0.55;
}
.k-password-input__input {
  position: absolute;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
.k-password-input__placeholder {
  position: absolute;
  left: 50%;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  pointer-events: none;
  transform: translateX(-50%);
  white-space: nowrap;
}
</style>