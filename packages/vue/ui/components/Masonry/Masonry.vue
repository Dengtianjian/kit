<template>
  <div
    data-part="root"
    class="k-masonry"
    :class="classNames?.root"
    :style="[rootStyle, styles?.root]"
  >
    <slot>
      <div
        v-for="(item, index) in items"
        :key="itemKey(item, index)"
        data-part="item"
        class="k-masonry__item"
        :class="classNames?.item"
        :style="styles?.item"
        @click="emit('itemClick', item, index, $event)"
      >
        <slot name="item" :item="item" :index="index">{{ item }}</slot>
      </div>
    </slot>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KMasonry' });

type MasonryPart = 'root' | 'item';

interface KMasonryProps {
  items?: unknown[];
  columns?: number;
  minColumnWidth?: number;
  gap?: number;
  itemKey?: string | ((item: unknown, index: number) => string | number);
  classNames?: Partial<Record<MasonryPart, string>>;
  styles?: Partial<Record<MasonryPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KMasonryProps>(), {
  items: () => [],
  columns: 0,
  minColumnWidth: 240,
  gap: 16,
  itemKey: undefined,
});

const emit = defineEmits<{
  itemClick: [item: unknown, index: number, event: MouseEvent];
}>();

const rootStyle = computed<CSSProperties>(() => ({
  columnCount: props.columns > 0 ? props.columns : undefined,
  columnWidth: props.columns > 0 ? undefined : `${Math.max(props.minColumnWidth, 80)}px`,
  columnGap: `${Math.max(props.gap, 0)}px`,
  '--k-masonry-gap': `${Math.max(props.gap, 0)}px`,
  ...(props.styles?.root ?? {}),
}));

function itemKey(item: unknown, index: number) {
  if (typeof props.itemKey === 'function') return props.itemKey(item, index);
  if (typeof props.itemKey === 'string' && item && typeof item === 'object') {
    return (item as Record<string, unknown>)[props.itemKey] ?? index;
  }
  return index;
}
</script>

<style>
.k-masonry {
  --k-masonry-gap: 16px;

  width: 100%;
  min-width: 0;
  font-family: var(--k-font-family);
}
.k-masonry > * {
  break-inside: avoid;
  margin: 0 0 var(--k-masonry-gap);
}
.k-masonry__item {
  display: block;
  break-inside: avoid;
  margin: 0 0 var(--k-masonry-gap);
}
.k-masonry > *:last-child {
  margin-bottom: 0;
}
</style>