<template>
  <nav
    data-part="root"
    class="k-side-bar"
    :class="[{ 'is-sticky': sticky }, classNames?.root]"
    :style="[rootStyle, styles?.root]"
    :aria-label="ariaLabel"
  >
    <button
      v-for="(item, index) in items"
      :key="item.key"
      :ref="el => setItemRef(el as HTMLButtonElement | null, index)"
      data-part="item"
      type="button"
      class="k-side-bar__item"
      :class="[
        classNames?.item,
        {
          'is-active': item.key === model,
          'is-disabled': item.disabled,
        },
      ]"
      :style="styles?.item"
      :disabled="item.disabled"
      :aria-current="item.key === model ? 'true' : undefined"
      :tabindex="item.disabled ? -1 : 0"
      @click="select(item)"
      @keydown="onKeydown(index, $event)"
    >
      <span data-part="title" class="k-side-bar__title" :class="classNames?.title" :style="styles?.title">
        <slot name="item" :item="item" :index="index" :active="item.key === model">{{ item.title }}</slot>
      </span>
      <span
        v-if="item.badge !== undefined && item.badge !== false"
        data-part="badge"
        class="k-side-bar__badge"
        :class="[classNames?.badge, { 'is-dot': item.badge === true }]"
        :style="styles?.badge"
      >{{ item.badge === true ? '' : item.badge }}</span>
    </button>
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, ref } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KSideBar' });

export type KSideBarKey = string | number;
export interface KSideBarItem {
  key: KSideBarKey;
  title: string;
  badge?: string | number | boolean;
  disabled?: boolean;
  [key: string]: unknown;
}

type SideBarPart = 'root' | 'item' | 'title' | 'badge';

interface KSideBarProps {
  items?: KSideBarItem[];
  sticky?: boolean;
  height?: number | string;
  ariaLabel?: string;
  classNames?: Partial<Record<SideBarPart, string>>;
  styles?: Partial<Record<SideBarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSideBarProps>(), {
  items: () => [],
  sticky: false,
  height: undefined,
  ariaLabel: '侧边导航',
});

const model = defineModel<KSideBarKey>({ default: undefined });
const emit = defineEmits<{
  change: [key: KSideBarKey, item: KSideBarItem];
}>();

const itemRefs = ref<HTMLButtonElement[]>([]);

const rootStyle = computed<CSSProperties>(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}));

function setItemRef(el: HTMLButtonElement | null, index: number) {
  if (el) itemRefs.value[index] = el;
}

function select(item: KSideBarItem) {
  if (item.disabled) return;
  model.value = item.key;
  emit('change', item.key, item);
}

function onKeydown(index: number, event: KeyboardEvent) {
  if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  const enabled = props.items
    .map((item, itemIndex) => ({ item, itemIndex }))
    .filter(entry => !entry.item.disabled);
  if (!enabled.length) return;
  const current = enabled.findIndex(entry => entry.itemIndex === index);
  let next = current;
  if (event.key === 'ArrowUp') next = (current - 1 + enabled.length) % enabled.length;
  else if (event.key === 'ArrowDown') next = (current + 1) % enabled.length;
  else if (event.key === 'Home') next = 0;
  else next = enabled.length - 1;
  const target = enabled[next];
  nextTick(() => itemRefs.value[target.itemIndex]?.focus());
}
</script>

<style>
.k-side-bar {
  --k-side-bar-width: 104px;
  --k-side-bar-item-height: 50px;

  display: flex;
  width: var(--k-side-bar-width);
  height: 100%;
  flex: none;
  flex-direction: column;
  overflow-y: auto;
  border-right: 1px solid var(--k-color-border-secondary);
  background: var(--k-color-fill-quaternary);
  font-family: var(--k-font-family);
  scrollbar-width: none;
}
.k-side-bar::-webkit-scrollbar {
  display: none;
}
.k-side-bar.is-sticky {
  position: sticky;
  top: 0;
}
.k-side-bar__item {
  position: relative;
  display: flex;
  width: 100%;
  min-height: var(--k-side-bar-item-height);
  flex: none;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 8px 8px 8px 10px;
  border: none;
  background: transparent;
  color: var(--k-color-text-secondary);
  font-family: inherit;
  font-size: var(--k-font-size-sm);
  text-align: center;
  cursor: pointer;
  outline: none;
}
.k-side-bar__item::before {
  position: absolute;
  top: 50%;
  left: 0;
  width: 3px;
  height: 18px;
  border-radius: 0 2px 2px 0;
  background: transparent;
  content: '';
  transform: translateY(-50%);
}
.k-side-bar__item:hover:not(:disabled) {
  background: var(--k-color-fill-tertiary);
}
.k-side-bar__item.is-active {
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font-weight: 600;
}
.k-side-bar__item.is-active::before {
  background: var(--k-color-primary);
}
.k-side-bar__item:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-side-bar__item.is-disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
.k-side-bar__title {
  min-width: 0;
  line-height: 1.35;
}
.k-side-bar__badge {
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: var(--k-border-radius-full);
  background: var(--k-color-error);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  line-height: 16px;
}
.k-side-bar__badge.is-dot {
  width: 6px;
  min-width: 6px;
  height: 6px;
  padding: 0;
  align-self: flex-start;
  margin-top: 4px;
}
</style>