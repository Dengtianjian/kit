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
import { resolveSizeTuple } from '../../../utils/size';
import type { KSpacingSize } from '../../../utils/size';
import { useResponsiveValue } from '../../../composables/useResponsiveValue';
import type { KResponsiveMap, KResponsiveValue } from '../../../composables/useResponsiveValue';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn } from '../../../composables/useCustomRender';

defineOptions({ name: 'KGrid' });

type GridPart = 'root';
type GapValue = KSpacingSize | [KSpacingSize, KSpacingSize];
type GridAlign = 'start' | 'center' | 'end' | 'stretch';

/** headless scope：#render 插槽 / render prop 闭包参数；绑定包 spread 到自绘节点才继承逻辑 */
export interface KGridRenderScope {
  columns: number;
  gap: [string, string];
  align: GridAlign | undefined;
  justify: GridAlign | undefined;
  inline: boolean;
  rootAttrs: Record<string, unknown>;
  slots: ReturnType<typeof useSlots>;
}

interface KGridProps {
  /** 固定列数；支持断点对象 */
  columns?: number | KResponsiveMap<number>;
  /** 间距：轴名 / 数字 / [行, 列]；对象或字符串按断点取值 */
  gap?: GapValue | KResponsiveMap<GapValue> | string;
  align?: GridAlign;
  justify?: GridAlign;
  inline?: boolean;
  render?: KRenderFn<KGridRenderScope>;
  classNames?: Partial<Record<GridPart, string>>;
  styles?: Partial<Record<GridPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KGridProps>(), {
  columns: 24,
  gap: 0,
  inline: false,
});

const resolvedColumns = useResponsiveValue<number>(
  () => props.columns as KResponsiveValue<number>,
  { coerce: raw => Number(raw) },
);
const columns = computed(() => Math.max(1, Math.round(resolvedColumns.value ?? 24)));

const resolvedGap = useResponsiveValue<GapValue>(
  () => props.gap as KResponsiveValue<GapValue>,
  {
    coerce: raw => {
      const parts = raw.split(',');
      if (parts.length > 1) return [Number(parts[0]), Number(parts[1] ?? 0)] as GapValue;
      return (/^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw) as GapValue;
    },
  },
);
const gap = computed(() => resolveSizeTuple(resolvedGap.value ?? 0));

const classes = computed(() => [
  'k-grid',
  props.align && `k-grid--align-${props.align}`,
  props.justify && `k-grid--justify-${props.justify}`,
  { 'k-grid--inline': props.inline },
]);

const layoutStyle = computed<CSSProperties>(() => ({
  '--k-grid-gap-row': gap.value[0],
  '--k-grid-gap-column': gap.value[1],
  gridTemplateColumns: `repeat(${columns.value}, minmax(0, 1fr))`,
}) as CSSProperties);

const rootStyle = computed<CSSProperties>(() => ({ ...layoutStyle.value, ...props.styles?.root }) as CSSProperties);

const slots = useSlots();
const rootAttrs = computed(() => ({ 'data-part': 'root', style: layoutStyle.value }));

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KGridRenderScope>(
  () => props.render,
  () => ({
    columns: columns.value,
    gap: gap.value,
    align: props.align,
    justify: props.justify,
    inline: props.inline,
    rootAttrs: rootAttrs.value,
    slots,
  }),
);

defineSlots<{
  default?(): VNodeChild;
  render?(scope: KGridRenderScope): VNodeChild;
}>();
</script>

<style>

.k-grid {
  display: grid;
  gap: var(--k-grid-gap-row) var(--k-grid-gap-column);
}

.k-grid--inline { display: inline-grid; }

.k-grid--align-start { align-items: start; }
.k-grid--align-center { align-items: center; }
.k-grid--align-end { align-items: end; }
.k-grid--align-stretch { align-items: stretch; }

.k-grid--justify-start { justify-items: start; }
.k-grid--justify-center { justify-items: center; }
.k-grid--justify-end { justify-items: end; }
.k-grid--justify-stretch { justify-items: stretch; }

.k-grid__item {
  min-width: 0;
  box-sizing: border-box;
}
</style>