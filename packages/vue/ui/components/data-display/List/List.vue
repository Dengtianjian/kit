<template>
  <section
    data-part="root"
    class="k-list"
    :class="[
      `k-list--${size}`,
      {
        'is-bordered': bordered,
        'is-split': split,
        'is-loading': loading,
      },
      classNames?.root,
    ]"
    :style="styles?.root"
  >
    <div v-if="$slots.header" data-part="header" class="k-list__header" :class="classNames?.header" :style="styles?.header">
      <slot name="header" />
    </div>
    <ul data-part="body" class="k-list__body" :class="classNames?.body" :style="styles?.body" role="list">
      <template v-if="items?.length">
        <template v-for="(item, index) in items" :key="item.key ?? index">
          <li v-if="$slots.item" data-part="item" class="k-list__item is-custom">
            <slot name="item" :item="item" :index="index" />
          </li>
          <KListItem
            v-else
            :title="item.title"
            :description="item.description"
            :extra="item.extra"
            :disabled="item.disabled"
            clickable
            @click="onItemClick(item, index, $event)"
          />
        </template>
      </template>
      <slot v-else />
      <li v-if="isEmpty && !loading" data-part="empty" class="k-list__empty" :class="classNames?.empty" :style="styles?.empty">
        <slot name="empty">
          <KEmpty :description="emptyText" :size="size === 'sm' ? 'sm' : 'md'" />
        </slot>
      </li>
    </ul>
    <div v-if="$slots.footer" data-part="footer" class="k-list__footer" :class="classNames?.footer" :style="styles?.footer">
      <slot name="footer" />
    </div>
    <div v-if="loading" data-part="loading" class="k-list__loading" :class="classNames?.loading" :style="styles?.loading" role="status" aria-label="加载中">
      <KSpin />
    </div>
  </section>
</template>

<script setup lang="ts">
import { Comment, Fragment, Text, computed, provide, toRef, useSlots } from 'vue';
import type { CSSProperties, VNode, VNodeChild } from 'vue';
import KEmpty from '../Empty/Empty.vue';
import KSpin from '../../feedback/Spin/Spin.vue';
import KListItem from './ListItem.vue';
import { LIST_KEY } from './context';

defineOptions({ name: 'KList' });

export type KListDataItem = {
  key?: string | number;
  title?: string;
  description?: string;
  extra?: string;
  disabled?: boolean;
};

export type KListPart = 'root' | 'header' | 'body' | 'empty' | 'footer' | 'loading';

interface KListProps {
  items?: KListDataItem[];
  size?: 'sm' | 'md' | 'lg';
  bordered?: boolean;
  split?: boolean;
  loading?: boolean;
  emptyText?: string;
  classNames?: Partial<Record<KListPart, string>>;
  styles?: Partial<Record<KListPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KListProps>(), {
  items: undefined,
  size: 'md',
  bordered: true,
  split: true,
  loading: false,
  emptyText: '暂无数据',
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{
  itemClick: [item: KListDataItem, index: number, event: MouseEvent | KeyboardEvent];
}>();

const slots = useSlots();

function hasNodes(nodes: unknown[]): boolean {
  for (const node of nodes) {
    if (node == null || node === false) continue;
    if (Array.isArray(node)) {
      if (hasNodes(node)) return true;
      continue;
    }
    if (typeof node !== 'object') continue;
    const vnode = node as VNode;
    if (vnode.type === Comment || vnode.type === Text) continue;
    if (vnode.type === Fragment && Array.isArray(vnode.children)) {
      if (hasNodes(vnode.children)) return true;
      continue;
    }
    return true;
  }
  return false;
}

const slotCount = computed(() => (hasNodes((slots.default?.() ?? []) as unknown[]) ? 1 : 0));
const isEmpty = computed(() => (props.items ? props.items.length === 0 : slotCount.value === 0));

provide(LIST_KEY, {
  size: toRef(props, 'size'),
  split: toRef(props, 'split'),
  bordered: toRef(props, 'bordered'),
});

function onItemClick(item: KListDataItem, index: number, event: MouseEvent | KeyboardEvent) {
  if (item.disabled) return;
  emit('itemClick', item, index, event);
}

defineSlots<{
  default?(): VNodeChild;
  header?(): VNodeChild;
  footer?(): VNodeChild;
  empty?(): VNodeChild;
  item?(scope: { item: KListDataItem; index: number }): VNodeChild;
}>();
</script>

<style>
.k-list {
  --k-list-padding-y: 12px;
  --k-list-padding-x: 16px;
  --k-list-font-size: var(--k-font-size);

  position: relative;
  color: var(--k-color-text);
  font-size: var(--k-list-font-size);
}
.k-list--sm {
  --k-list-padding-y: 8px;
  --k-list-padding-x: 12px;
  --k-list-font-size: var(--k-font-size-sm);
}
.k-list--lg {
  --k-list-padding-y: 16px;
  --k-list-padding-x: 20px;
  --k-list-font-size: var(--k-font-size-lg);
}
.k-list.is-bordered {
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-container);
  overflow: hidden;
}
.k-list.is-split .k-list__item + .k-list__item,
.k-list.is-split .k-list__item + .k-list__empty {
  border-top: 1px solid var(--k-color-border-secondary);
}
.k-list__header,
.k-list__footer {
  padding: var(--k-list-padding-y) var(--k-list-padding-x);
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
.k-list__header {
  border-bottom: 1px solid var(--k-color-border-secondary);
}
.k-list__footer {
  border-top: 1px solid var(--k-color-border-secondary);
}
.k-list__body {
  margin: 0;
  padding: 0;
  list-style: none;
}
.k-list__item.is-custom {
  padding: var(--k-list-padding-y) var(--k-list-padding-x);
}
.k-list__empty {
  padding: 32px 16px;
}
.k-list.is-split .k-list__empty {
  border-top: 0;
}
.k-list__loading {
  position: absolute;
  inset: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in oklab, var(--k-color-bg-container) 72%, transparent);
}
</style>