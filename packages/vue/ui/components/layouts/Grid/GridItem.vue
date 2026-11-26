<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <div v-else data-part="root" :class="[classes, classNames?.root]" :style="rootStyle">
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed, useSlots } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import { useResponsiveValue } from '../../../composables/useResponsiveValue';
import type { KResponsiveMap } from '../../../composables/useResponsiveValue';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn } from '../../../composables/useCustomRender';

defineOptions({ name: 'KGridItem' });

type ItemPart = 'root';

/** headless scope：#render 插槽 / render prop 闭包参数；绑定包 spread 到自绘节点才继承逻辑 */
export interface KGridItemRenderScope {
  span: number;
  start: number | undefined;
  rowSpan: number | undefined;
  order: number | undefined;
  rootAttrs: Record<string, unknown>;
  slots: ReturnType<typeof useSlots>;
}

interface KGridItemProps {
  /** 跨列数；支持断点对象 */
  span?: number | KResponsiveMap<number>;
  /** 起始列（1 起）；支持断点对象 */
  start?: number | KResponsiveMap<number>;
  /** 跨行数；支持断点对象 */
  rowSpan?: number | KResponsiveMap<number>;
  order?: number;
  render?: KRenderFn<KGridItemRenderScope>;
  classNames?: Partial<Record<ItemPart, string>>;
  styles?: Partial<Record<ItemPart, CSSProperties>>;
}

const props = defineProps<KGridItemProps>();

const resolvedSpan = useResponsiveValue<number>(
  () => props.span as number | KResponsiveMap<number> | undefined,
  { coerce: raw => Number(raw) },
);
const resolvedStart = useResponsiveValue<number>(
  () => props.start as number | KResponsiveMap<number> | undefined,
  { coerce: raw => Number(raw) },
);
const resolvedRowSpan = useResponsiveValue<number>(
  () => props.rowSpan as number | KResponsiveMap<number> | undefined,
  { coerce: raw => Number(raw) },
);

const span = computed(() => Math.max(1, Math.round(resolvedSpan.value ?? 1)));
const start = computed(() =>
  resolvedStart.value == null ? undefined : Math.max(1, Math.round(resolvedStart.value)),
);
const rowSpan = computed(() =>
  resolvedRowSpan.value == null ? undefined : Math.max(1, Math.round(resolvedRowSpan.value)),
);

const classes = computed(() => ['k-grid__item']);

const layoutStyle = computed<CSSProperties>(() => ({
  gridColumn: start.value ? `${start.value} / span ${span.value}` : `span ${span.value}`,
  gridRow: rowSpan.value ? `span ${rowSpan.value}` : undefined,
  order: props.order,
}));

const rootStyle = computed<CSSProperties>(() => ({ ...layoutStyle.value, ...props.styles?.root }));

const slots = useSlots();
const rootAttrs = computed(() => ({ 'data-part': 'root', style: layoutStyle.value }));

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KGridItemRenderScope>(
  () => props.render,
  () => ({
    span: span.value,
    start: start.value,
    rowSpan: rowSpan.value,
    order: props.order,
    rootAttrs: rootAttrs.value,
    slots,
  }),
);

defineSlots<{
  default?(): VNodeChild;
  render?(scope: KGridItemRenderScope): VNodeChild;
}>();
</script>

<style>
/* 列宽由 KGridItem 的 grid-column 内联逻辑提供；此处仅盒模型护栏 */
</style>