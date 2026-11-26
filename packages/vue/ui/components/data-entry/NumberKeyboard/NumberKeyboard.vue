<template>
  <div
    data-part="root"
    class="k-number-keyboard"
    :class="[classNames?.root, { 'has-safe-area': safeArea }]"
    :style="styles?.root"
    role="group"
    :aria-label="ariaLabel"
  >
    <div v-if="showHeader" data-part="header" class="k-number-keyboard__header" :class="classNames?.header" :style="styles?.header">
      <slot name="header">
        <span class="k-number-keyboard__title">{{ title }}</span>
        <button v-if="showClose" type="button" class="k-number-keyboard__close" aria-label="收起键盘" @click="$emit('close')">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
        </button>
      </slot>
    </div>

    <div data-part="keys" class="k-number-keyboard__keys" :class="classNames?.keys" :style="styles?.keys">
      <button
        v-for="key in digitKeys"
        :key="key"
        data-part="key"
        type="button"
        class="k-number-keyboard__key"
        :class="classNames?.key"
        :style="styles?.key"
        @click="press(key)"
      >{{ key }}</button>

      <button
        v-if="showExtraKey"
        data-part="key"
        type="button"
        class="k-number-keyboard__key is-function"
        :class="classNames?.key"
        :style="styles?.key"
        @click="$emit('extra', extraKeyText)"
      >{{ extraKeyText }}</button>
      <span v-else class="k-number-keyboard__placeholder" aria-hidden="true" />

      <button
        data-part="key"
        type="button"
        class="k-number-keyboard__key"
        :class="classNames?.key"
        :style="styles?.key"
        @click="press('0')"
      >0</button>

      <button
        v-if="showDelete"
        data-part="delete"
        type="button"
        class="k-number-keyboard__key is-function"
        :class="classNames?.delete"
        :style="styles?.delete"
        :aria-label="deleteText"
        @click="remove"
      >
        <slot name="delete">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M21 5H9l-6 7 6 7h12a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1z" />
            <path d="M17 9l-5 6M12 9l5 6" />
          </svg>
        </slot>
      </button>
      <span v-else class="k-number-keyboard__placeholder" aria-hidden="true" />
    </div>

    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KNumberKeyboard' });

type NumberKeyboardPart = 'root' | 'header' | 'keys' | 'key' | 'delete';

interface KNumberKeyboardProps {
  title?: string;
  showHeader?: boolean;
  showClose?: boolean;
  showDelete?: boolean;
  showExtraKey?: boolean;
  extraKeyText?: string;
  deleteText?: string;
  random?: boolean;
  maxlength?: number;
  safeArea?: boolean;
  ariaLabel?: string;
  classNames?: Partial<Record<NumberKeyboardPart, string>>;
  styles?: Partial<Record<NumberKeyboardPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KNumberKeyboardProps>(), {
  title: '数字键盘',
  showHeader: true,
  showClose: true,
  showDelete: true,
  showExtraKey: false,
  extraKeyText: '完成',
  deleteText: '删除',
  random: false,
  maxlength: undefined,
  safeArea: true,
  ariaLabel: '数字键盘',
});

const model = defineModel<string>({ default: '' });
const current = ref(model.value);
watch(model, value => (current.value = value));
const emit = defineEmits<{
  input: [key: string, value: string];
  delete: [value: string];
  extra: [text: string];
  close: [];
}>();

const digitKeys = computed(() => {
  const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  if (!props.random) return digits;
  return [...digits].sort(() => Math.random() - 0.5);
});

function press(key: string) {
  if (props.maxlength !== undefined && current.value.length >= props.maxlength) return;
  const next = `${current.value}${key}`;
  current.value = next;
  model.value = next;
  emit('input', key, next);
}

function remove() {
  const next = current.value.slice(0, -1);
  current.value = next;
  model.value = next;
  emit('delete', next);
}
</script>

<style>
.k-number-keyboard {
  width: 100%;
  padding: 6px;
  background: var(--k-color-fill-secondary);
  font-family: var(--k-font-family);
  user-select: none;
}
.k-number-keyboard.has-safe-area {
  padding-bottom: calc(6px + env(safe-area-inset-bottom, 0px));
}
.k-number-keyboard__header {
  display: flex;
  height: 36px;
  align-items: center;
  justify-content: space-between;
  padding: 0 10px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-number-keyboard__title {
  font-weight: 500;
}
.k-number-keyboard__close {
  display: inline-flex;
  width: 28px;
  height: 28px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--k-color-text-tertiary);
  cursor: pointer;
}
.k-number-keyboard__keys {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 6px;
}
.k-number-keyboard__key {
  display: flex;
  min-height: 48px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-elevated);
  box-shadow: 0 1px 0 var(--k-color-border-secondary);
  color: var(--k-color-text);
  font-family: inherit;
  font-size: 22px;
  font-weight: 500;
  cursor: pointer;
}
.k-number-keyboard__key:active {
  background: var(--k-color-fill);
  transform: translateY(1px);
}
.k-number-keyboard__key:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-number-keyboard__key.is-function {
  background: var(--k-color-fill);
  font-size: var(--k-font-size-sm);
  font-weight: 500;
  box-shadow: none;
}
.k-number-keyboard__placeholder {
  min-height: 48px;
}
</style>