<template>
  <div
    data-part="root"
    class="k-action-bar"
    :class="[
      `k-action-bar--${align}`,
      { 'is-fixed': fixed, 'has-safe-area': safeArea },
      classNames?.root,
    ]"
    :style="styles?.root"
  >
    <div data-part="left" class="k-action-bar__left" :class="classNames?.left" :style="styles?.left">
      <slot name="left" />
    </div>
    <div data-part="actions" class="k-action-bar__actions" :class="classNames?.actions" :style="styles?.actions">
      <slot>
        <button
          v-for="item in items"
          :key="item.key"
          data-part="item"
          type="button"
          class="k-action-bar__item"
          :class="[classNames?.item, `is-${item.type ?? 'default'}`]"
          :style="styles?.item"
          :disabled="item.disabled || loading"
          @click="select(item)"
        >
          {{ item.text }}
        </button>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KActionBar' });

export type KActionBarItemType = 'default' | 'primary' | 'danger' | 'warning';
export type KActionBarAlign = 'right' | 'space-between';
export interface KActionBarItem {
  key: string | number;
  text: string;
  type?: KActionBarItemType;
  disabled?: boolean;
  [key: string]: unknown;
}

type ActionBarPart = 'root' | 'left' | 'actions' | 'item';

interface KActionBarProps {
  items?: KActionBarItem[];
  align?: KActionBarAlign;
  fixed?: boolean;
  safeArea?: boolean;
  loading?: boolean;
  classNames?: Partial<Record<ActionBarPart, string>>;
  styles?: Partial<Record<ActionBarPart, CSSProperties>>;
}

withDefaults(defineProps<KActionBarProps>(), {
  items: () => [],
  align: 'right',
  fixed: false,
  safeArea: true,
  loading: false,
});

const emit = defineEmits<{
  select: [item: KActionBarItem];
}>();

function select(item: KActionBarItem) {
  if (item.disabled) return;
  emit('select', item);
}
</script>

<style>
.k-action-bar {
  --k-action-bar-height: 52px;

  display: flex;
  width: 100%;
  min-height: var(--k-action-bar-height);
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-top: 1px solid var(--k-color-border-secondary);
  background: var(--k-color-bg-elevated);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
}
.k-action-bar.has-safe-area {
  padding-bottom: calc(8px + env(safe-area-inset-bottom, 0px));
}
.k-action-bar.is-fixed {
  position: fixed;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: var(--k-z-index-affix);
}
.k-action-bar__left {
  display: flex;
  min-width: 0;
  flex: 1;
  align-items: center;
  gap: 8px;
}
.k-action-bar__actions {
  display: flex;
  flex: none;
  align-items: center;
  gap: 8px;
}
.k-action-bar--right .k-action-bar__left {
  flex: 1;
}
.k-action-bar--space-between .k-action-bar__actions {
  flex: 1;
  justify-content: flex-end;
}
.k-action-bar__item {
  min-width: 80px;
  min-height: 36px;
  padding: 0 16px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-full);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size-sm);
  font-weight: 500;
  cursor: pointer;
}
.k-action-bar__item.is-primary {
  border-color: var(--k-color-primary);
  background: var(--k-color-primary);
  color: #fff;
}
.k-action-bar__item.is-danger {
  border-color: var(--k-color-error);
  background: var(--k-color-error);
  color: #fff;
}
.k-action-bar__item.is-warning {
  border-color: var(--k-color-warning);
  background: var(--k-color-warning);
  color: #1f2937;
}
.k-action-bar__item:hover:not(:disabled) {
  filter: brightness(1.04);
}
.k-action-bar__item:disabled {
  cursor: not-allowed;
  opacity: 0.45;
}
.k-action-bar__item:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
</style>