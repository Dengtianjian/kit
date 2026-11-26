<template>
  <section
    data-part="root"
    class="k-collapse-item"
    :class="{ 'is-active': isActive, 'is-disabled': disabled }"
    :style="styles?.root"
  >
    <div data-part="header" class="k-collapse-item__header" :class="classNames?.header" :style="styles?.header">
      <button
        :id="headerId"
        type="button"
        class="k-collapse-item__trigger"
        :disabled="disabled"
        :aria-expanded="isActive"
        :aria-controls="contentId"
        @click="onToggle"
      >
        <span
          v-if="showArrow && iconPosition === 'start'"
          data-part="icon"
          class="k-collapse-item__icon"
          :class="classNames?.icon"
          :style="styles?.icon"
          aria-hidden="true"
        >
          <slot name="icon"><svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg></slot>
        </span>
        <span data-part="title" class="k-collapse-item__title" :class="classNames?.title" :style="styles?.title">
          <slot name="title">{{ title }}</slot>
        </span>
        <span
          v-if="showArrow && iconPosition === 'end'"
          data-part="icon"
          class="k-collapse-item__icon is-end"
          :class="classNames?.icon"
          :style="styles?.icon"
          aria-hidden="true"
        >
          <slot name="icon"><svg viewBox="0 0 16 16" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg></slot>
        </span>
      </button>
      <div v-if="$slots.extra || extra" data-part="extra" class="k-collapse-item__extra" :class="classNames?.extra" :style="styles?.extra" @click.stop>
        <slot name="extra">{{ extra }}</slot>
      </div>
    </div>
    <div
      v-if="!destroyOnHide || isActive"
      :id="contentId"
      data-part="content"
      class="k-collapse-item__content"
      :class="[classNames?.content, { 'is-open': isActive }]"
      :style="styles?.content"
      role="region"
      :aria-labelledby="headerId"
      :aria-hidden="!isActive || undefined"
      :inert="!isActive || undefined"
    >
      <div class="k-collapse-item__content-inner">
        <div class="k-collapse-item__body">
          <slot />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, inject, useId } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import { COLLAPSE_KEY } from './context';

defineOptions({ name: 'KCollapseItem' });

type CollapseItemPart = 'root' | 'header' | 'title' | 'extra' | 'icon' | 'content';

interface KCollapseItemProps {
  itemKey: string | number;
  title?: string;
  extra?: VNodeChild;
  disabled?: boolean;
  showArrow?: boolean;
  classNames?: Partial<Record<CollapseItemPart, string>>;
  styles?: Partial<Record<CollapseItemPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCollapseItemProps>(), {
  title: undefined,
  extra: undefined,
  disabled: false,
  showArrow: true,
  classNames: undefined,
  styles: undefined,
});

const collapse = inject(COLLAPSE_KEY, undefined);
if (!collapse) {
  throw new Error('[KCollapseItem] 必须放在 KCollapse 内使用。');
}

const uid = useId();
const headerId = `k-collapse-header-${uid}`;
const contentId = `k-collapse-content-${uid}`;
const isActive = computed(() => collapse.activeKeys.value.includes(props.itemKey));
const iconPosition = computed(() => collapse.iconPosition.value);
const destroyOnHide = computed(() => collapse.destroyOnHide.value);

function onToggle(event: MouseEvent) {
  if (props.disabled) return;
  collapse?.toggle(props.itemKey, event);
}

defineSlots<{
  default?(): VNodeChild;
  title?(): VNodeChild;
  extra?(): VNodeChild;
  icon?(): VNodeChild;
}>();
</script>

<style>
.k-collapse-item__header {
  display: flex;
  align-items: center;
  min-height: var(--k-collapse-header-height);
  padding: 0 var(--k-collapse-padding-x);
  color: var(--k-color-text);
}
.k-collapse-item__trigger {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 0;
  min-height: inherit;
  gap: 8px;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.k-collapse-item__trigger:disabled {
  cursor: not-allowed;
  color: var(--k-color-text-quaternary);
}
.k-collapse-item__trigger:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
  border-radius: var(--k-border-radius-sm);
}
.k-collapse-item__title {
  flex: 1;
  min-width: 0;
  font-size: var(--k-collapse-font-size);
  font-weight: var(--k-font-weight-heading);
  line-height: 1.5;
}
.k-collapse-item__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  color: var(--k-color-text-tertiary);
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-collapse-item__icon.is-end {
  margin-left: auto;
}
.k-collapse-item.is-active .k-collapse-item__icon {
  transform: rotate(90deg);
}
.k-collapse-item__extra {
  display: inline-flex;
  align-items: center;
  margin-left: 12px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
.k-collapse-item__content {
  display: grid;
  grid-template-rows: 0fr;
  opacity: 0;
  transition:
    grid-template-rows var(--k-motion-duration-mid) var(--k-motion-ease-out),
    opacity var(--k-motion-duration-mid) var(--k-motion-ease-out);
}
.k-collapse-item__content.is-open {
  grid-template-rows: 1fr;
  opacity: 1;
}
.k-collapse-item__content-inner {
  min-height: 0;
  overflow: hidden;
}
.k-collapse-item__body {
  padding: 0 var(--k-collapse-padding-x) var(--k-collapse-padding-x);
  color: var(--k-color-text-secondary);
  font-size: var(--k-collapse-font-size);
  line-height: var(--k-line-height);
}
.k-collapse.is-ghost .k-collapse-item + .k-collapse-item {
  border-top: 1px solid var(--k-collapse-border);
}
@media (prefers-reduced-motion: reduce) {
  .k-collapse-item__icon,
  .k-collapse-item__content {
    transition: none;
  }
}
</style>