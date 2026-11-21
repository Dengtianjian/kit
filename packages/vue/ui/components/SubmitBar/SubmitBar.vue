<template>
  <div v-if="fixed && placeholder" class="k-submit-bar__placeholder" :style="{ height: safeArea ? 'calc(var(--k-submit-bar-height) + env(safe-area-inset-bottom, 0px))' : 'var(--k-submit-bar-height)' }" aria-hidden="true" />
  <div
    data-part="root"
    class="k-submit-bar"
    :class="[
      { 'is-fixed': fixed, 'has-safe-area': safeArea },
      classNames?.root,
    ]"
    :style="styles?.root"
  >
    <div data-part="left" class="k-submit-bar__left" :class="classNames?.left" :style="styles?.left">
      <slot name="left">
        <span v-if="label" data-part="label" class="k-submit-bar__label" :class="classNames?.label" :style="styles?.label">{{ label }}</span>
        <span v-if="price !== undefined && price !== null" data-part="price" class="k-submit-bar__price" :class="classNames?.price" :style="styles?.price">
          <span class="k-submit-bar__currency">{{ currency }}</span>
          <strong>{{ formattedPrice }}</strong>
        </span>
      </slot>
    </div>
    <div data-part="right" class="k-submit-bar__right" :class="classNames?.right" :style="styles?.right">
      <slot name="button">
        <button
          data-part="button"
          type="button"
          class="k-submit-bar__button"
          :class="[classNames?.button, `is-${buttonType}`]"
          :style="styles?.button"
          :disabled="disabled || loading"
          @click="onSubmit"
        >
          <span v-if="loading" class="k-submit-bar__spinner" aria-hidden="true" />
          {{ loading ? loadingText : buttonText }}
        </button>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KSubmitBar' });

export type KSubmitBarButtonType = 'primary' | 'warning' | 'danger';
type SubmitBarPart = 'root' | 'left' | 'label' | 'price' | 'right' | 'button';

interface KSubmitBarProps {
  label?: string;
  price?: number | string | null;
  currency?: string;
  precision?: number;
  buttonText?: string;
  buttonType?: KSubmitBarButtonType;
  loading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  fixed?: boolean;
  placeholder?: boolean;
  safeArea?: boolean;
  classNames?: Partial<Record<SubmitBarPart, string>>;
  styles?: Partial<Record<SubmitBarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSubmitBarProps>(), {
  label: undefined,
  price: undefined,
  currency: '¥',
  precision: 2,
  buttonText: '提交',
  buttonType: 'primary',
  loading: false,
  loadingText: '提交中…',
  disabled: false,
  fixed: false,
  placeholder: false,
  safeArea: true,
});

const emit = defineEmits<{
  submit: [];
}>();

const formattedPrice = computed(() => {
  if (props.price === undefined || props.price === null) return '';
  const value = Number(props.price);
  if (!Number.isFinite(value)) return String(props.price);
  return value.toFixed(Math.max(props.precision, 0));
});

function onSubmit() {
  if (props.disabled || props.loading) return;
  emit('submit');
}
</script>

<style>
.k-submit-bar {
  --k-submit-bar-height: 52px;
  --k-submit-bar-bg: var(--k-color-bg-elevated);
  --k-submit-bar-primary: var(--k-color-primary);

  display: flex;
  width: 100%;
  min-height: var(--k-submit-bar-height);
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-top: 1px solid var(--k-color-border-secondary);
  background: var(--k-submit-bar-bg);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
}
.k-submit-bar.has-safe-area {
  padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
}
.k-submit-bar.is-fixed {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: var(--k-z-index-affix);
}
.k-submit-bar__placeholder {
  width: 100%;
}
.k-submit-bar__left {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 6px;
}
.k-submit-bar__label {
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
.k-submit-bar__price {
  color: var(--k-color-error);
  font-variant-numeric: tabular-nums;
}
.k-submit-bar__currency {
  font-size: var(--k-font-size-sm);
}
.k-submit-bar__price strong {
  font-size: 18px;
  font-weight: 700;
}
.k-submit-bar__right {
  flex: none;
}
.k-submit-bar__button {
  display: inline-flex;
  min-width: 112px;
  min-height: 38px;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0 18px;
  border: none;
  border-radius: var(--k-border-radius-full);
  background: var(--k-submit-bar-primary);
  color: #fff;
  font-family: inherit;
  font-size: var(--k-font-size);
  font-weight: 600;
  cursor: pointer;
}
.k-submit-bar__button.is-warning { background: var(--k-color-warning); }
.k-submit-bar__button.is-danger { background: var(--k-color-error); }
.k-submit-bar__button:hover:not(:disabled) { filter: brightness(1.05); }
.k-submit-bar__button:disabled { cursor: not-allowed; opacity: 0.5; }
.k-submit-bar__button:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-submit-bar__spinner {
  width: 13px;
  height: 13px;
  border: 2px solid rgba(255, 255, 255, 0.35);
  border-top-color: #fff;
  border-radius: 50%;
  animation: k-submit-spin 0.8s linear infinite;
}
@keyframes k-submit-spin { to { transform: rotate(360deg); } }
@media (prefers-reduced-motion: reduce) {
  .k-submit-bar__spinner { animation: none; }
}
</style>