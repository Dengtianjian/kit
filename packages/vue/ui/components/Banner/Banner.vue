<template>
  <section
    v-if="open"
    data-part="root"
    class="k-banner"
    :class="[
      `k-banner--${type}`,
      `k-banner--${size}`,
      { 'is-bordered': bordered },
      classNames?.root,
    ]"
    :style="styles?.root"
    :role="type === 'error' ? 'alert' : 'status'"
  >
    <span v-if="showIcon" data-part="icon" class="k-banner__icon" :class="classNames?.icon" :style="styles?.icon" aria-hidden="true">
      <slot name="icon">
        <svg v-if="type === 'info'" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
        <svg v-else-if="type === 'success'" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M8 12.5l2.6 2.5L16 9.5" />
        </svg>
        <svg v-else-if="type === 'warning'" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
          <path d="M12 3.5L22 20H2z" />
          <path d="M12 9v5M12 17h.01" />
        </svg>
        <svg v-else viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="12" cy="12" r="9" />
          <path d="M9 9l6 6M15 9l-6 6" />
        </svg>
      </slot>
    </span>

    <div data-part="content" class="k-banner__content" :class="classNames?.content" :style="styles?.content">
      <div v-if="title || $slots.title" data-part="title" class="k-banner__title" :class="classNames?.title" :style="styles?.title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div
        v-if="description || $slots.default"
        data-part="description"
        class="k-banner__description"
        :class="classNames?.description"
        :style="styles?.description"
      >
        <slot>{{ description }}</slot>
      </div>
      <div v-if="$slots.actions" data-part="actions" class="k-banner__actions" :class="classNames?.actions" :style="styles?.actions">
        <slot name="actions" />
      </div>
    </div>

    <button
      v-if="closable"
      type="button"
      data-part="close"
      class="k-banner__close"
      :class="classNames?.close"
      :style="styles?.close"
      :aria-label="closeLabel"
      @click="close"
    >
      <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  </section>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KBanner' });

export type KBannerType = 'info' | 'success' | 'warning' | 'error';
export type KBannerSize = 'sm' | 'md' | 'lg';
type BannerPart = 'root' | 'icon' | 'content' | 'title' | 'description' | 'actions' | 'close';

interface KBannerProps {
  type?: KBannerType;
  size?: KBannerSize;
  title?: string;
  description?: string;
  closable?: boolean;
  bordered?: boolean;
  showIcon?: boolean;
  closeLabel?: string;
  classNames?: Partial<Record<BannerPart, string>>;
  styles?: Partial<Record<BannerPart, CSSProperties>>;
}

withDefaults(defineProps<KBannerProps>(), {
  type: 'info',
  size: 'md',
  title: undefined,
  description: undefined,
  closable: false,
  bordered: true,
  showIcon: true,
  closeLabel: '关闭公告',
});

const emit = defineEmits<{
  close: [];
  'update:open': [value: boolean];
}>();

const open = defineModel<boolean>('open', { default: true });

function close() {
  open.value = false;
  emit('close');
}
</script>

<style>
.k-banner {
  --k-banner-bg: var(--k-color-primary-bg);
  --k-banner-border: var(--k-color-primary-border);
  --k-banner-accent: var(--k-color-primary);
  --k-banner-padding-y: 12px;
  --k-banner-padding-x: 16px;
  --k-banner-gap: 12px;
  --k-banner-title-size: var(--k-font-size);
  --k-banner-desc-size: var(--k-font-size-sm);

  display: flex;
  align-items: flex-start;
  gap: var(--k-banner-gap);
  padding: var(--k-banner-padding-y) var(--k-banner-padding-x);
  border: 1px solid transparent;
  border-radius: var(--k-border-radius);
  background: var(--k-banner-bg);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  line-height: 1.5;
}
.k-banner.is-bordered {
  border-color: var(--k-banner-border);
}
.k-banner--success {
  --k-banner-bg: var(--k-color-success-bg);
  --k-banner-border: var(--k-color-success-border);
  --k-banner-accent: var(--k-color-success);
}
.k-banner--warning {
  --k-banner-bg: var(--k-color-warning-bg);
  --k-banner-border: var(--k-color-warning-border);
  --k-banner-accent: var(--k-color-warning);
}
.k-banner--error {
  --k-banner-bg: var(--k-color-error-bg);
  --k-banner-border: var(--k-color-error-border);
  --k-banner-accent: var(--k-color-error);
}
.k-banner--sm {
  --k-banner-padding-y: 8px;
  --k-banner-padding-x: 12px;
  --k-banner-gap: 8px;
  --k-banner-desc-size: 11px;
}
.k-banner--lg {
  --k-banner-padding-y: 16px;
  --k-banner-padding-x: 20px;
  --k-banner-gap: 14px;
  --k-banner-title-size: var(--k-font-size-lg);
  --k-banner-desc-size: var(--k-font-size);
}
.k-banner__icon {
  display: inline-flex;
  flex: none;
  margin-top: 1px;
  color: var(--k-banner-accent);
}
.k-banner__content {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 4px;
}
.k-banner__title {
  color: var(--k-color-text);
  font-size: var(--k-banner-title-size);
  font-weight: 600;
  line-height: 1.4;
}
.k-banner__description {
  color: var(--k-color-text-secondary);
  font-size: var(--k-banner-desc-size);
  line-height: 1.55;
}
.k-banner__actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  margin-top: 8px;
}
.k-banner__close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin: -2px -4px 0 0;
  padding: 0;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text-tertiary);
  cursor: pointer;
  transition: background var(--k-motion-duration-fast) var(--k-motion-ease-out), color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-banner__close:hover {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-banner__close:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
</style>