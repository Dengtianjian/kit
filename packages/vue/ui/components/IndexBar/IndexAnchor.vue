<template>
  <div
    ref="rootRef"
    data-part="root"
    class="k-index-anchor"
    :class="[classNames?.root, { 'is-sticky': sticky }]"
    :style="styles?.root"
  >
    <div data-part="header" class="k-index-anchor__header" :class="classNames?.header" :style="styles?.header">
      <slot name="header">{{ index }}</slot>
    </div>
    <div data-part="body" class="k-index-anchor__body" :class="classNames?.body" :style="styles?.body">
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { inject, onBeforeUnmount, onMounted, ref } from 'vue';
import type { CSSProperties } from 'vue';
import { INDEX_BAR_KEY } from './context';
import type { KIndexAnchorKey } from './context';

defineOptions({ name: 'KIndexAnchor' });

type IndexAnchorPart = 'root' | 'header' | 'body';

interface KIndexAnchorProps {
  index: KIndexAnchorKey;
  sticky?: boolean;
  classNames?: Partial<Record<IndexAnchorPart, string>>;
  styles?: Partial<Record<IndexAnchorPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KIndexAnchorProps>(), {
  sticky: true,
});

const context = inject(INDEX_BAR_KEY, null);
const rootRef = ref<HTMLElement | null>(null);

onMounted(() => {
  if (rootRef.value) context?.register(props.index, rootRef.value);
});

onBeforeUnmount(() => {
  if (rootRef.value) context?.unregister(rootRef.value);
});
</script>

<style>
.k-index-anchor {
  width: 100%;
}
.k-index-anchor__header {
  padding: 6px 12px;
  background: var(--k-color-fill-tertiary);
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
  font-weight: 600;
}
.k-index-anchor.is-sticky .k-index-anchor__header {
  position: sticky;
  top: 0;
  z-index: 1;
}
.k-index-anchor__body {
  padding: 4px 0;
}
</style>