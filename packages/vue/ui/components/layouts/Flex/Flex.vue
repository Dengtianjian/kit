<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <div v-else data-part="root" :class="[classes, classNames?.root]" :style="rootStyle">
    <template v-if="!separator">
      <slot />
    </template>
    <template v-else>
      <template v-for="(child, i) in children" :key="i">
        <span data-part="item" :class="['k-flex__item', classNames?.item]" :style="styles?.item">
          <component :is="child" />
        </span>
        <span
          v-if="i < children.length - 1"
          data-part="separator"
          :class="['k-flex__separator', classNames?.separator]"
          :style="styles?.separator"
          aria-hidden="true"
        />
      </template>
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, Comment, Fragment, isVNode, useSlots } from 'vue';
import type { CSSProperties, VNode, VNodeChild } from 'vue';
import { resolveSizeTuple } from '../../../utils/size';
import type { KSpacingSize } from '../../../utils/size';
import { useResponsiveValue } from '../../../composables/useResponsiveValue';
import type { KResponsiveMap, KResponsiveValue } from '../../../composables/useResponsiveValue';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn } from '../../../composables/useCustomRender';

defineOptions({ name: 'KFlex' });

type FlexPart = 'root' | 'item' | 'separator';
type GapValue = KSpacingSize | [KSpacingSize, KSpacingSize];

/** headless scope：#render 插槽 / render prop 闭包参数；绑定包 spread 到自绘节点才继承逻辑 */
export interface KFlexRenderScope {
  inline: boolean;
  vertical: boolean;
  wrap: boolean;
  separator: boolean;
  justify: 'start' | 'end' | 'center' | 'between' | 'around' | 'evenly' | undefined;
  align: 'start' | 'center' | 'end' | 'baseline' | 'stretch' | undefined;
  /** 解析后的间距 [行, 列]（缺省 sm） */
  gap: [string, string];
  /** 拍平后的子项 VNode（去 Comment/展 Fragment，separator 模式自绘可直接 v-for） */
  children: VNode[];
  /** data-part + 间距变量 style（布局逻辑）；display/对齐等视觉自绘 */
  rootAttrs: Record<string, unknown>;
  slots: ReturnType<typeof useSlots>;
}

interface KFlexProps {
  /** 缺省 inline-flex；块级布局传 false */
  inline?: boolean;
  vertical?: boolean;
  wrap?: boolean;
  justify?: 'start' | 'end' | 'center' | 'between' | 'around' | 'evenly';
  align?: 'start' | 'center' | 'end' | 'baseline' | 'stretch';
  /** 间距：轴名走尺寸阶梯，数字直接 px，可传 [行, 列]；对象/字符串按断点取值；缺省 sm */
  gap?: GapValue | KResponsiveMap<GapValue> | string;
  /** 子项间插入分隔线（有额外 DOM 代价） */
  separator?: boolean;
  /** 自定义渲染闭包（#render 插槽优先）；提供时整件视觉输出被替换 */
  render?: KRenderFn<KFlexRenderScope>;
  classNames?: Partial<Record<FlexPart, string>>;
  styles?: Partial<Record<FlexPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KFlexProps>(), {
  inline: true,
  vertical: false,
  wrap: false,
  gap: 'sm',
  separator: false,
});

const JUSTIFY: Record<string, string> = {
  start: 'flex-start',
  end: 'flex-end',
  center: 'center',
  between: 'space-between',
  around: 'space-around',
  evenly: 'space-evenly',
};

const ALIGN: Record<string, string> = {
  start: 'flex-start',
  center: 'center',
  end: 'flex-end',
  baseline: 'baseline',
  stretch: 'stretch',
};

const resolvedGap = useResponsiveValue<GapValue>(
  () => props.gap as KResponsiveValue<GapValue>,
  {
    coerce: raw => {
      const parts = raw.split(',');
      if (parts.length > 1) {
        return [Number(parts[0]), Number(parts[1] ?? 0)] as GapValue;
      }
      return (/^-?\d+(\.\d+)?$/.test(raw) ? Number(raw) : raw) as GapValue;
    },
  },
);

const gapTuple = computed(() => resolveSizeTuple(resolvedGap.value ?? 'sm'));

/* 间距变量 = 布局逻辑，headless 绑定包带走；styles?.root 只进默认渲染 */
const gapStyle = computed<CSSProperties>(() => ({
  '--k-flex-gap-row': gapTuple.value[0],
  '--k-flex-gap-column': gapTuple.value[1],
}) as CSSProperties);

const rootStyle = computed<CSSProperties>(() => ({ ...gapStyle.value, ...props.styles?.root }) as CSSProperties);

const classes = computed(() => [
  'k-flex',
  props.justify && `k-flex--justify-${props.justify}`,
  props.align && `k-flex--align-${props.align}`,
  {
    'k-flex--inline': props.inline,
    'k-flex--vertical': props.vertical,
    'k-flex--wrap': props.wrap,
    'k-flex--separator': props.separator,
  },
]);

const slots = useSlots();

/** separator 模式才给子项包一层（gap 原生能力优先，见规格） */
const children = computed<VNode[]>(() => {
  const raw = slots.default?.() ?? [];
  const flat: VNode[] = [];
  for (const node of raw) {
    if (node.type === Comment) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      flat.push(...(node.children as VNode[]).filter(n => n.type !== Comment && isVNode(n)));
    } else {
      flat.push(node);
    }
  }
  if (props.separator && import.meta.env.DEV) {
    for (const node of flat) {
      if (typeof node.type === 'symbol') {
        console.warn('[KFlex] separator 模式要求子项为元素节点，文本节点会导致分隔线错位');
        break;
      }
    }
  }
  return flat;
});

const rootAttrs = computed(() => ({ 'data-part': 'root', style: gapStyle.value }));

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KFlexRenderScope>(
  () => props.render,
  () => ({
    inline: props.inline,
    vertical: props.vertical,
    wrap: props.wrap,
    separator: props.separator,
    justify: props.justify,
    align: props.align,
    gap: gapTuple.value,
    children: children.value,
    rootAttrs: rootAttrs.value,
    slots,
  }),
);

defineSlots<{
  default?(): VNodeChild;
  render?(scope: KFlexRenderScope): VNodeChild;
}>();
</script>

<style>

.k-flex {
  display: flex;
  gap: var(--k-flex-gap-row) var(--k-flex-gap-column);
}

.k-flex--inline { display: inline-flex; }
.k-flex--vertical { flex-direction: column; }
.k-flex--wrap { flex-wrap: wrap; }
/* separator 模式需要逐项包 span，根回退块级 flex */
.k-flex--separator { display: flex; }

.k-flex--justify-start { justify-content: flex-start; }
.k-flex--justify-end { justify-content: flex-end; }
.k-flex--justify-center { justify-content: center; }
.k-flex--justify-between { justify-content: space-between; }
.k-flex--justify-around { justify-content: space-around; }
.k-flex--justify-evenly { justify-content: space-evenly; }

.k-flex--align-start { align-items: flex-start; }
.k-flex--align-center { align-items: center; }
.k-flex--align-end { align-items: flex-end; }
.k-flex--align-baseline { align-items: baseline; }
.k-flex--align-stretch { align-items: stretch; }

.k-flex__item {
  display: inline-flex;
  flex: none;
}

.k-flex__separator {
  flex: none;
  align-self: stretch;
  width: var(--k-line-width);
  background: var(--k-color-split);
}

.k-flex--vertical .k-flex__separator {
  width: auto;
  align-self: auto;
  height: var(--k-line-width);
}
</style>