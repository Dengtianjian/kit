<template>
  <fieldset
    data-part="root"
    class="k-field-group"
    :class="[
      `k-field-group--${size}`,
      `k-field-group--${layout}`,
      `is-${layout}`,
      {
        'is-bordered': bordered,
        'is-disabled': disabled,
        [`is-${status}`]: status,
      },
      classNames?.root,
    ]"
    :style="styles?.root"
    :disabled="disabled"
  >
    <div v-if="label || $slots.label || description || $slots.description || $slots.extra" data-part="header" class="k-field-group__header" :class="classNames?.header" :style="styles?.header">
      <div class="k-field-group__heading">
        <legend v-if="label || $slots.label" data-part="label" class="k-field-group__label" :class="classNames?.label" :style="styles?.label">
          <slot name="label">{{ label }}</slot>
          <span v-if="required" class="k-field-group__required" aria-hidden="true">*</span>
        </legend>
        <div v-if="description || $slots.description" data-part="description" class="k-field-group__description" :class="classNames?.description" :style="styles?.description">
          <slot name="description">{{ description }}</slot>
        </div>
      </div>
      <div v-if="$slots.extra" data-part="extra" class="k-field-group__extra" :class="classNames?.extra" :style="styles?.extra">
        <slot name="extra" />
      </div>
    </div>
    <div data-part="content" class="k-field-group__content" :class="classNames?.content" :style="styles?.content">
      <slot />
    </div>
    <div v-if="message || $slots.message" data-part="message" class="k-field-group__message" :class="classNames?.message" :style="styles?.message" :role="status === 'error' ? 'alert' : 'status'">
      <slot name="message">{{ message }}</slot>
    </div>
  </fieldset>
</template>

<script setup lang="ts">
import type { CSSProperties, VNodeChild } from 'vue';

defineOptions({ name: 'KFieldGroup' });

export type KFieldGroupStatus = 'error' | 'warning' | 'success';
export type KFieldGroupPart = 'root' | 'header' | 'label' | 'description' | 'extra' | 'content' | 'message';

interface KFieldGroupProps {
  label?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  status?: KFieldGroupStatus;
  message?: string;
  bordered?: boolean;
  layout?: 'vertical' | 'horizontal';
  size?: 'sm' | 'md' | 'lg';
  classNames?: Partial<Record<KFieldGroupPart, string>>;
  styles?: Partial<Record<KFieldGroupPart, CSSProperties>>;
}

withDefaults(defineProps<KFieldGroupProps>(), {
  label: undefined,
  description: undefined,
  required: false,
  disabled: false,
  status: undefined,
  message: undefined,
  bordered: false,
  layout: 'vertical',
  size: 'md',
  classNames: undefined,
  styles: undefined,
});

defineSlots<{
  default?(): VNodeChild;
  label?(): VNodeChild;
  description?(): VNodeChild;
  extra?(): VNodeChild;
  message?(): VNodeChild;
}>();
</script>

<style>
.k-field-group {
  --k-field-group-gap: 12px;
  --k-field-group-padding: 16px;
  --k-field-group-font-size: var(--k-font-size);

  display: flex;
  flex-direction: column;
  gap: var(--k-field-group-gap);
  min-width: 0;
  margin: 0;
  padding: 0;
  border: 0;
  color: var(--k-color-text);
  font-size: var(--k-field-group-font-size);
}
.k-field-group--sm {
  --k-field-group-gap: 8px;
  --k-field-group-padding: 12px;
  --k-field-group-font-size: var(--k-font-size-sm);
}
.k-field-group--lg {
  --k-field-group-gap: 16px;
  --k-field-group-padding: 20px;
  --k-field-group-font-size: var(--k-font-size-lg);
}
.k-field-group.is-bordered {
  padding: var(--k-field-group-padding);
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-container);
}
.k-field-group__header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
  min-width: 0;
}
.k-field-group__heading {
  min-width: 0;
}
.k-field-group__label {
  display: inline-flex;
  align-items: baseline;
  gap: 2px;
  padding: 0;
  color: var(--k-color-text);
  font-weight: var(--k-font-weight-heading);
  line-height: 1.5;
}
.k-field-group__required {
  color: var(--k-color-error);
}
.k-field-group__description {
  margin-top: 4px;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
  line-height: var(--k-line-height);
}
.k-field-group__extra {
  flex: none;
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
.k-field-group__content {
  display: flex;
  flex-direction: column;
  gap: var(--k-field-group-gap);
  min-width: 0;
}
.k-field-group.is-horizontal {
  display: grid;
  grid-template-columns: minmax(120px, max-content) minmax(0, 1fr);
  align-items: start;
  column-gap: 16px;
}
.k-field-group.is-horizontal .k-field-group__header {
  display: block;
  padding-top: 6px;
}
.k-field-group.is-horizontal .k-field-group__extra {
  margin-top: 4px;
}
.k-field-group.is-horizontal .k-field-group__content {
  grid-column: 2;
}
.k-field-group.is-horizontal .k-field-group__message {
  grid-column: 2;
}
.k-field-group__message {
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
  line-height: var(--k-line-height);
}
.k-field-group.is-error .k-field-group__message {
  color: var(--k-color-error-text);
}
.k-field-group.is-warning .k-field-group__message {
  color: var(--k-color-warning-text);
}
.k-field-group.is-success .k-field-group__message {
  color: var(--k-color-success-text);
}
.k-field-group.is-disabled {
  color: var(--k-color-text-quaternary);
}
</style>