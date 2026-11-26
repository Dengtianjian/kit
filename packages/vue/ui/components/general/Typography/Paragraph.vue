<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <p
    v-else
    data-part="root"
    :class="[
      'k-paragraph',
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
  </p>
</template>

<script setup lang="ts">
import { computed, ref, useSlots } from 'vue';
import type { CSSProperties, Ref, VNodeChild } from 'vue';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn } from '../../../composables/useCustomRender';
import TypographyExtras from './TypographyExtras.vue';
import { isTypographyClickableTarget, useTypographyCopy, useTypographyEllipsis } from './useTypographyExtras';
import type { KTypographyCopyable, KTypographyCopyableConfig, KTypographyEllipsis, KTypographyEllipsisConfig } from './useTypographyExtras';

defineOptions({ name: 'KParagraph' });

/** headless scope：#render 插槽 / render prop 闭包参数；绑定包 spread 到自绘节点才继承逻辑 */
export interface KParagraphRenderScope {
  copyable: KTypographyCopyable | false;
  ellipsis: KTypographyEllipsis | false;
  expanded: boolean;
  shimmer: boolean;
  rootAttrs: Record<string, unknown>;
  contentRef: Ref<HTMLElement | undefined>;
  copy: () => Promise<void>;
  toggleEllipsis: () => void;
  slots: ReturnType<typeof useSlots>;
}

interface KParagraphProps {
  copyable?: boolean | KTypographyCopyableConfig;
  ellipsis?: boolean | KTypographyEllipsisConfig;
  shimmer?: boolean;
  /** 自定义渲染闭包（#render 插槽优先）；提供时整件视觉输出被替换 */
  render?: KRenderFn<KParagraphRenderScope>;
  classNames?: { root?: string };
  styles?: { root?: CSSProperties };
}

const props = defineProps<KParagraphProps>();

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

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KParagraphRenderScope>(
  () => props.render,
  () => ({
    copyable: props.copyable ?? false,
    ellipsis: props.ellipsis ?? false,
    expanded: ellipsisState.expanded.value,
    shimmer: !!props.shimmer,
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
  render?(scope: KParagraphRenderScope): VNodeChild;
}>();
</script>

<style>
@import './typography-extras.css';

.k-paragraph {
  margin: 0 0 1em;
  color: var(--k-color-text);
  font-size: var(--k-font-size);
  line-height: var(--k-line-height);
}
</style>
