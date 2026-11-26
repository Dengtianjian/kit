<template>
  <div
    data-part="root"
    class="k-descriptions"
    :class="[
      `k-descriptions--${size}`,
      `is-${layout}`,
      { 'is-bordered': bordered },
      classNames?.root,
    ]"
    :style="[rootStyle, styles?.root]"
  >
    <div v-if="title || $slots.title || $slots.extra" data-part="header" class="k-descriptions__header" :class="classNames?.header" :style="styles?.header">
      <div data-part="title" class="k-descriptions__title" :class="classNames?.title" :style="styles?.title">
        <slot name="title">{{ title }}</slot>
      </div>
      <div v-if="$slots.extra" data-part="extra" class="k-descriptions__extra" :class="classNames?.extra" :style="styles?.extra">
        <slot name="extra" />
      </div>
    </div>
    <dl data-part="body" class="k-descriptions__body" :class="classNames?.body" :style="styles?.body">
      <slot />
    </dl>
  </div>
</template>

<script setup lang="ts">
import { computed, provide, toRef } from 'vue';
import type { CSSProperties } from 'vue';
import { DESCRIPTIONS_KEY } from './context';

defineOptions({ name: 'KDescriptions' });

type DescriptionsPart = 'root' | 'header' | 'title' | 'extra' | 'body';

interface KDescriptionsProps {
  title?: string;
  columns?: number;
  bordered?: boolean;
  layout?: 'horizontal' | 'vertical';
  colon?: boolean;
  labelWidth?: number | string;
  size?: 'sm' | 'md' | 'lg';
  classNames?: Partial<Record<DescriptionsPart, string>>;
  styles?: Partial<Record<DescriptionsPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KDescriptionsProps>(), {
  title: undefined,
  columns: 3,
  bordered: false,
  layout: 'horizontal',
  colon: true,
  labelWidth: undefined,
  size: 'md',
  classNames: undefined,
  styles: undefined,
});

const columns = computed(() => Math.max(1, Math.floor(props.columns)));
const rootStyle = computed<CSSProperties>(() => {
  const style: Record<string, string> = {
    '--k-descriptions-columns': String(columns.value),
  };
  if (typeof props.labelWidth === 'number') {
    style['--k-descriptions-label-width'] = `${props.labelWidth}px`;
  } else if (props.labelWidth) {
    style['--k-descriptions-label-width'] = props.labelWidth;
  }
  return style as CSSProperties;
});

provide(DESCRIPTIONS_KEY, {
  columns,
  bordered: toRef(props, 'bordered'),
  layout: toRef(props, 'layout'),
  colon: toRef(props, 'colon'),
  labelWidth: toRef(props, 'labelWidth'),
  size: toRef(props, 'size'),
});
</script>

<style>
.k-descriptions {
  --k-descriptions-padding-y: 14px;
  --k-descriptions-padding-x: 16px;
  --k-descriptions-label-width: max-content;
  --k-descriptions-font-size: var(--k-font-size);

  color: var(--k-color-text);
  font-size: var(--k-descriptions-font-size);
}
.k-descriptions--sm {
  --k-descriptions-padding-y: 10px;
  --k-descriptions-padding-x: 12px;
  --k-descriptions-font-size: var(--k-font-size-sm);
}
.k-descriptions--lg {
  --k-descriptions-padding-y: 18px;
  --k-descriptions-padding-x: 20px;
  --k-descriptions-font-size: var(--k-font-size-lg);
}
.k-descriptions__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 12px;
}
.k-descriptions__title {
  color: var(--k-color-text);
  font-size: var(--k-font-size-lg);
  font-weight: var(--k-font-weight-heading);
  line-height: 1.4;
}
.k-descriptions__extra {
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
.k-descriptions__body {
  display: grid;
  grid-template-columns: repeat(var(--k-descriptions-columns), minmax(0, 1fr));
  margin: 0;
}
.k-descriptions.is-bordered .k-descriptions__body {
  gap: 1px;
  border: 1px solid var(--k-color-border);
  border-radius: var(--k-border-radius);
  background: var(--k-color-border);
  overflow: hidden;
}
</style>