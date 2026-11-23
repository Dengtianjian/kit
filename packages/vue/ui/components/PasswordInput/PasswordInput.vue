<template>
  <div
    data-part="root"
    class="k-password-input"
    :class="[
      `k-password-input--${size}`,
      status ? `is-${status}` : undefined,
      { 'is-disabled': disabled },
      classNames?.root,
    ]"
    :style="styles?.root"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
  >
    <KPinInput
      ref="pinRef"
      v-model="model"
      :length="length"
      :mask="mask"
      :size="size"
      :status="status"
      :variant="variant"
      :disabled="disabled"
      :aria-label="ariaLabel"
      :class-names="pinClassNames"
      :styles="pinStyles"
      @change="emit('change', $event)"
      @complete="emit('complete', $event)"
    />
    <span v-if="placeholder && !model" class="k-password-input__placeholder">{{ placeholder }}</span>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue';
import type { CSSProperties } from 'vue';
import KPinInput from '../PinInput/PinInput.vue';
import type { KPinInputSize, KPinInputStatus } from '../PinInput/PinInput.vue';

defineOptions({ name: 'KPasswordInput' });

/** @deprecated 优先使用 KPinInput / KPasscodeInput；本组件为旧 API 兼容预设。 */
export type KPasswordInputSize = KPinInputSize;
/** @deprecated 优先使用 KPinInput / KPasscodeInput；本组件为旧 API 兼容预设。 */
export type KPasswordInputStatus = KPinInputStatus;
type PasswordInputPart = 'root' | 'field' | 'cell' | 'dot' | 'input';

interface KPasswordInputProps {
  length?: number;
  mask?: boolean;
  disabled?: boolean;
  size?: KPasswordInputSize;
  status?: KPasswordInputStatus;
  variant?: 'outlined' | 'filled' | 'borderless' | 'underlined';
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

const pinRef = ref<{ focus: (index?: number) => void; clear: () => void } | null>(null);
let focused = false;

function onFocusIn() {
  if (focused) return;
  focused = true;
  emit('focus');
}

function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null;
  if (next && (event.currentTarget as HTMLElement).contains(next)) return;
  if (!focused) return;
  focused = false;
  emit('blur');
}

const pinClassNames = computed(() => ({
  root: props.classNames?.field,
  item: [props.classNames?.cell, props.classNames?.input].filter(Boolean).join(' ') || undefined,
}));
const pinStyles = computed(() => ({
  root: props.styles?.field,
  item: { ...(props.styles?.cell ?? {}), ...(props.styles?.input ?? {}) },
}));

function focus(index = 0) {
  if (props.disabled) return;
  pinRef.value?.focus(index);
}

function clear() {
  const wasEmpty = model.value === '';
  pinRef.value?.clear();
  if (wasEmpty) emit('change', '');
}

defineExpose({ focus, clear });
</script>

<style>
.k-password-input {
  position: relative;
  display: inline-flex;
  align-items: center;
  font-family: var(--k-font-family);
}
.k-password-input.is-disabled {
  cursor: not-allowed;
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