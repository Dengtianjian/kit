<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <component
    :is="tag"
    v-else
    data-part="root"
    :class="[
      'k-title',
      `k-title-${level}`,
      shimmer && 'k-typography--shimmer',
      (copyState.showIcon.value || ellipsisState.showAction.value) && 'k-typography--with-actions',
      ellipsisState.showAction.value && 'k-typography--has-expand',
      clickable && 'is-clickable',
      overlay && 'k-typography--has-overlay',
      classNames?.root,
    ]"
    :style="styles?.root"
    @click="onRootClick"
  >
    <span
      ref="contentRef"
      class="k-typography-content"
      :class="ellipsisState.contentClass.value"
      :style="ellipsisState.contentStyle.value"
    ><slot /></span>
    <TypographyExtras
      :copyable="copyState.showIcon.value"
      :copied="copyState.copied.value"
      :tooltips="copyState.tooltips.value"
      :show-expand="ellipsisState.showAction.value"
      :expanded="ellipsisState.expanded.value"
      :symbol="ellipsisState.symbol.value"
      :overlay="overlay"
      :has-copy-slot="Boolean($slots.copy)"
      :has-expand-slot="Boolean($slots.expand)"
      @copy="copyState.copy"
      @toggle="ellipsisState.toggle"
    >
      <template #copy="slotScope"><slot name="copy" v-bind="slotScope" /></template>
      <template #expand="slotScope"><slot name="expand" v-bind="slotScope" /></template>
    </TypographyExtras>
  </component>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from 'vue';
import type { CSSProperties, Ref, VNodeChild } from 'vue';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn } from '../../../composables/useCustomRender';
import TypographyExtras from './TypographyExtras.vue';
import { isTypographyClickableTarget, useTypographyCopy, useTypographyEllipsis } from './useTypographyExtras';
import type { KTypographyCopyable, KTypographyCopyableConfig, KTypographyEllipsis, KTypographyEllipsisConfig } from './useTypographyExtras';

defineOptions({ name: 'KTitle' });

/** headless scope：#render 插槽 / render prop 闭包参数；绑定包 spread 到自绘节点才继承逻辑 */
export interface KTitleRenderScope {
  level: 1 | 2 | 3 | 4 | 5;
  copyable: KTypographyCopyable | false;
  ellipsis: KTypographyEllipsis | false;
  expanded: boolean;
  shimmer: boolean;
  /** 派生标签名 h1…h5（自绘可 :is 直接消费） */
  tag: string;
  rootAttrs: Record<string, unknown>;
  contentRef: Ref<HTMLElement | undefined>;
  copy: () => Promise<void>;
  toggleEllipsis: () => void;
  slots: ReturnType<typeof useSlots>;
}

interface KTitleProps {
  level: 1 | 2 | 3 | 4 | 5;
  copyable?: boolean | KTypographyCopyableConfig;
  ellipsis?: boolean | KTypographyEllipsisConfig;
  shimmer?: boolean;
  /** 自定义渲染闭包（#render 插槽优先）；提供时整件视觉输出被替换 */
  render?: KRenderFn<KTitleRenderScope>;
  classNames?: { root?: string };
  styles?: { root?: CSSProperties };
}

const props = defineProps<KTitleProps>();

const tag = computed(() => `h${props.level}` as const);

const slots = useSlots();
const rootAttrs = { 'data-part': 'root' };
const emit = defineEmits<{ copy: [text: string]; expand: [expanded: boolean] }>();
const contentRef = ref<HTMLElement>();
const copyState = useTypographyCopy({
  copyable: () => props.copyable,
  getText: () => contentRef.value?.textContent?.trim() ?? '',
  onCopy: text => emit('copy', text),
});
const ellipsisState = useTypographyEllipsis({
  ellipsis: () => props.ellipsis,
  contentRef,
  onExpand: expanded => emit('expand', expanded),
});

const clickable = computed(
  () =>
    (ellipsisState.expandable.value && !ellipsisState.expanded.value) ||
    (copyState.textTrigger.value && !ellipsisState.expandable.value),
);
const overlay = computed(
  () =>
    ellipsisState.contentClass.value === 'is-ellipsis-multiline' &&
    (ellipsisState.showAction.value || copyState.showIcon.value),
);

function onRootClick(event: MouseEvent) {
  if (!isTypographyClickableTarget(event)) return;
  if (ellipsisState.expandable.value && !ellipsisState.expanded.value) {
    ellipsisState.toggle();
    return;
  }
  if (copyState.textTrigger.value && !ellipsisState.expandable.value) copyState.copy();
}

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KTitleRenderScope>(
  () => props.render,
  () => ({
    level: props.level,
    copyable: props.copyable ?? false,
    ellipsis: props.ellipsis ?? false,
    expanded: ellipsisState.expanded.value,
    shimmer: !!props.shimmer,
    tag: tag.value,
    rootAttrs,
    contentRef,
    copy: copyState.copy,
    toggleEllipsis: ellipsisState.toggle,
    slots,
  }),
);

defineSlots<{
  default?(): VNodeChild;
  copy?(scope: { copied: boolean; copy: () => void }): VNodeChild;
  expand?(scope: { expanded: boolean; toggle: () => void }): VNodeChild;
  render?(scope: KTitleRenderScope): VNodeChild;
}>();
</script>

<style>
@import './typography-extras.css';

.k-title {
  margin: 0 0 0.5em;
  color: var(--k-color-text);
  font-weight: var(--k-font-weight-heading);
}

/* 字号 = heading 阶（视觉规则 §3：字阶跳跃，禁止业务自定义插值档） */
.k-title-1 { font-size: var(--k-font-size-heading-1); line-height: var(--k-line-height-heading-1); }
.k-title-2 { font-size: var(--k-font-size-heading-2); line-height: var(--k-line-height-heading-2); }
.k-title-3 { font-size: var(--k-font-size-heading-3); line-height: var(--k-line-height-heading-3); }
.k-title-4 { font-size: var(--k-font-size-heading-4); line-height: var(--k-line-height-heading-4); }
.k-title-5 { font-size: var(--k-font-size-heading-5); line-height: var(--k-line-height-heading-5); }
</style>
