<template>
  <div
    data-part="item"
    class="k-descriptions-item"
    :class="classNames?.item"
    :style="[itemStyle, styles?.item]"
  >
    <dt
      data-part="label"
      class="k-descriptions-item__label"
      :class="classNames?.label"
      :style="[labelStyle, styles?.label]"
    >
      <slot name="label">{{ label }}</slot>
      <span v-if="colon && label" class="k-descriptions-item__colon">:</span>
    </dt>
    <dd data-part="content" class="k-descriptions-item__content" :class="classNames?.content" :style="styles?.content">
      <slot />
    </dd>
  </div>
</template>

<script setup lang="ts">
import { computed, inject } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import { DESCRIPTIONS_KEY } from './context';

defineOptions({ name: 'KDescriptionsItem' });

type DescriptionsItemPart = 'item' | 'label' | 'content';

interface KDescriptionsItemProps {
  label?: string;
  span?: number;
  labelWidth?: number | string;
  classNames?: Partial<Record<DescriptionsItemPart, string>>;
  styles?: Partial<Record<DescriptionsItemPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KDescriptionsItemProps>(), {
  label: undefined,
  span: 1,
  labelWidth: undefined,
  classNames: undefined,
  styles: undefined,
});

const descriptions = inject(DESCRIPTIONS_KEY, undefined);
if (!descriptions) {
  throw new Error('[KDescriptionsItem] 必须放在 KDescriptions 内使用。');
}

const layout = computed(() => descriptions.layout.value);
const colon = computed(() => descriptions.colon.value);
const span = computed(() => Math.min(Math.max(1, props.span), descriptions.columns.value));
const itemStyle = computed<CSSProperties>(() => ({
  gridColumn: `span ${span.value}`,
}) as CSSProperties);
const labelStyle = computed<CSSProperties | undefined>(() => {
  const width = props.labelWidth ?? descriptions.labelWidth.value;
  if (width == null) return undefined;
  return {
    '--k-descriptions-item-label-width': typeof width === 'number' ? `${width}px` : width,
  } as CSSProperties;
});

defineSlots<{
  default?(): VNodeChild;
  label?(): VNodeChild;
}>();
</script>

<style>
.k-descriptions-item {
  display: grid;
  min-width: 0;
  padding: var(--k-descriptions-padding-y) var(--k-descriptions-padding-x);
  background: var(--k-color-bg-container);
}
.k-descriptions.is-horizontal:not(.is-bordered) .k-descriptions-item {
  grid-template-columns: var(--k-descriptions-item-label-width, var(--k-descriptions-label-width)) minmax(0, 1fr);
  column-gap: 8px;
  padding-inline: 0;
}
.k-descriptions.is-bordered .k-descriptions-item {
  grid-template-columns: var(--k-descriptions-item-label-width, var(--k-descriptions-label-width)) minmax(0, 1fr);
  column-gap: 8px;
}
.k-descriptions.is-vertical .k-descriptions-item {
  grid-template-columns: minmax(0, 1fr);
  row-gap: 4px;
}
.k-descriptions-item__label {
  display: inline-flex;
  align-items: baseline;
  min-width: 0;
  margin: 0;
  color: var(--k-color-text-secondary);
  font-weight: var(--k-font-weight-base);
  line-height: var(--k-line-height);
}
.k-descriptions-item__colon {
  margin-left: 1px;
}
.k-descriptions-item__content {
  min-width: 0;
  margin: 0;
  color: var(--k-color-text);
  line-height: var(--k-line-height);
  overflow-wrap: anywhere;
}
.k-descriptions.is-bordered.is-horizontal .k-descriptions-item__content {
  padding-left: 8px;
}
.k-descriptions.is-vertical .k-descriptions-item__content {
  padding: 0;
}
</style>