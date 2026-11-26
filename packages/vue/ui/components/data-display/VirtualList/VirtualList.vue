<template>
  <div
    ref="viewportEl"
    v-bind="rootAttrs"
    class="k-virtual-list"
    :class="classNames?.root"
    :style="[heightStyle, styles?.root]"
    @scroll.passive="onScroll"
  >
    <div
      class="k-virtual-list__content"
      :class="classNames?.content"
      :style="[contentStyle, styles?.content]"
      role="list"
    >
      <div v-if="!dynamic" class="k-virtual-list__window" :style="{ transform: `translateY(${range.offsetTop}px)` }">
        <div
          v-for="(item, offset) in visibleItems"
          :key="keyOf(item, range.start + offset)"
          class="k-virtual-list__item"
          :class="classNames?.item"
          :style="[fixedItemStyle, styles?.item]"
          role="listitem"
        >
          <slot :item="item" :index="range.start + offset" />
        </div>
      </div>
      <template v-else>
        <div
          v-for="(item, offset) in visibleItems"
          :key="keyOf(item, range.start + offset)"
          class="k-virtual-list__item is-dynamic"
          :class="classNames?.item"
          :style="[dynamicItemStyle(range.start + offset), styles?.item]"
          :data-vkey="keyString(item, range.start + offset)"
          role="listitem"
        >
          <slot :item="item" :index="range.start + offset" />
        </div>
      </template>
    </div>
  </div>
</template>

<script setup lang="ts" generic="T">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { buildVirtualOffsets, findRowAtOffset, getVariableVirtualRange, getVirtualRange } from '../../../utils/virtual';

defineOptions({ name: 'KVirtualList' });

type VirtualListPart = 'root' | 'content' | 'item';

interface KVirtualListProps<T> {
  items: readonly T[];
  /** 固定行高；不传则按行内容自动测量（动态高度） */
  itemHeight?: number;
  /** 动态模式下未测量行的估算高度 */
  estimatedItemHeight?: number;
  height?: number | string;
  overscan?: number;
  /** 槽位 key：字段名或取值函数；动态高度建议提供，避免重排后测量缓存错位 */
  itemKey?: string | ((item: T, index: number) => string | number);
  classNames?: Partial<Record<VirtualListPart, string>>;
  styles?: Partial<Record<VirtualListPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KVirtualListProps<T>>(), {
  height: 320,
  overscan: 4,
  estimatedItemHeight: 44,
});

const emit = defineEmits<{ scroll: [scrollTop: number] }>();
const rootAttrs = { 'data-part': 'root' };
const viewportEl = ref<HTMLElement | null>(null);
const scrollTop = ref(0);
const measuredHeight = ref(0);
let resizeObserver: ResizeObserver | null = null;

const dynamic = computed(() => !(typeof props.itemHeight === 'number' && props.itemHeight > 0));
const estimate = computed(() => (props.estimatedItemHeight > 0 ? props.estimatedItemHeight : 1));

function keyOf(item: T, index: number) {
  if (typeof props.itemKey === 'function') return props.itemKey(item, index);
  if (typeof props.itemKey === 'string' && item && typeof item === 'object') {
    return (item as Record<string, unknown>)[props.itemKey] as string | number;
  }
  return index;
}
function keyString(item: T, index: number) {
  return String(keyOf(item, index));
}

const heightCache = new Map<string, number>();
const heightVersion = ref(0);
const layout = computed(() => {
  void heightVersion.value;
  const items = props.items;
  const heights = new Array<number | undefined>(items.length);
  for (let index = 0; index < items.length; index++) {
    heights[index] = heightCache.get(keyString(items[index] as T, index));
  }
  return buildVirtualOffsets(heights, items.length, estimate.value);
});

const heightStyle = computed<CSSProperties>(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}));
const viewportHeight = computed(() =>
  typeof props.height === 'number' ? props.height : measuredHeight.value,
);
const fixedRange = computed(() =>
  getVirtualRange(scrollTop.value, viewportHeight.value, props.itemHeight ?? 0, props.items.length, props.overscan),
);
const dynamicRange = computed(() =>
  getVariableVirtualRange(scrollTop.value, viewportHeight.value, layout.value.offsets, props.overscan),
);
const range = computed(() => (dynamic.value ? dynamicRange.value : fixedRange.value));
const visibleItems = computed(() => props.items.slice(range.value.start, range.value.end));
const contentStyle = computed<CSSProperties>(() => ({
  height: `${dynamic.value ? layout.value.total : range.value.totalHeight}px`,
}));
const fixedItemStyle = computed<CSSProperties>(() => ({ height: `${props.itemHeight ?? 0}px` }));
function dynamicItemStyle(index: number): CSSProperties {
  return { top: `${layout.value.offsets[index] ?? 0}px` };
}

const observed = new Set<Element>();
let itemObserver: ResizeObserver | null = null;
let pendingAlign: { index: number; align: 'start' | 'center' | 'end' } | null = null;
let alignTimer: number | undefined;

function rowTop(index: number, align: 'start' | 'center' | 'end') {
  const offsets = dynamic.value ? layout.value.offsets : null;
  const rowSize = offsets
    ? (offsets[index + 1] ?? offsets[index] ?? 0) - (offsets[index] ?? 0)
    : (props.itemHeight ?? 0);
  let top = offsets ? (offsets[index] ?? 0) : index * rowSize;
  if (align === 'center') top -= (viewportHeight.value - rowSize) / 2;
  if (align === 'end') top -= viewportHeight.value - rowSize;
  return Math.max(0, top);
}

function settleAlign() {
  if (alignTimer) window.clearTimeout(alignTimer);
  /* 连续测量批次会多次修正，静止一小段时间后认为落点已收敛 */
  alignTimer = window.setTimeout(() => {
    pendingAlign = null;
    alignTimer = undefined;
  }, 250);
}

function alignToPending(el: HTMLElement) {
  if (!pendingAlign) return;
  const clamped = Math.min(Math.max(pendingAlign.index, 0), Math.max(0, props.items.length - 1));
  el.scrollTop = rowTop(clamped, pendingAlign.align);
  scrollTop.value = el.scrollTop;
  settleAlign();
}

function cancelPendingAlign() {
  if (!pendingAlign) return;
  pendingAlign = null;
  if (alignTimer) window.clearTimeout(alignTimer);
  alignTimer = undefined;
}

function measureNodes(nodes: Iterable<HTMLElement>) {
  const el = viewportEl.value;
  if (!el || !dynamic.value) return;
  const offsets = layout.value.offsets;
  const top = el.scrollTop;
  const anchorIndex = findRowAtOffset(offsets, top);
  const anchorDelta = top - (offsets[anchorIndex] ?? 0);
  let changed = false;
  for (const node of nodes) {
    const key = node.dataset.vkey;
    if (!key) continue;
    const height = node.offsetHeight;
    if (height > 0 && heightCache.get(key) !== height) {
      heightCache.set(key, height);
      changed = true;
    }
  }
  if (!changed) return;
  heightVersion.value += 1;
  if (pendingAlign) {
    alignToPending(el);
    return;
  }
  /* 上方行测高变化会把可视内容顶走，按当前锚点行补偿 scrollTop */
  const anchored = layout.value.offsets[anchorIndex];
  if (anchored != null) el.scrollTop = Math.max(0, anchored + anchorDelta);
}

function syncObservers() {
  const el = viewportEl.value;
  const nodes =
    dynamic.value && el ? [...el.querySelectorAll<HTMLElement>('.k-virtual-list__item')] : [];
  if (nodes.length) measureNodes(nodes);
  if (!nodes.length || typeof ResizeObserver === 'undefined') return;
  if (!itemObserver) {
    itemObserver = new ResizeObserver((entries) => {
      measureNodes(entries.map(entry => entry.target as HTMLElement));
    });
  }
  const next = new Set<Element>(nodes);
  for (const node of observed) {
    if (!next.has(node)) {
      itemObserver.unobserve(node);
      observed.delete(node);
    }
  }
  for (const node of nodes) {
    if (!observed.has(node)) {
      itemObserver.observe(node);
      observed.add(node);
    }
  }
}

function onScroll() {
  const el = viewportEl.value;
  if (!el) return;
  scrollTop.value = el.scrollTop;
  emit('scroll', el.scrollTop);
}

function scrollToIndex(index: number, align: 'start' | 'center' | 'end' = 'start') {
  const el = viewportEl.value;
  if (!el) return;
  const clamped = Math.min(Math.max(index, 0), Math.max(0, props.items.length - 1));
  if (dynamic.value) {
    /* 未测量行只有估算高度，滚动后按实测结果继续收敛到目标行 */
    pendingAlign = { index: clamped, align };
    settleAlign();
  } else {
    cancelPendingAlign();
  }
  el.scrollTop = rowTop(clamped, align);
  onScroll();
}

function scrollToTop() {
  scrollToIndex(0);
}

watch(
  () => props.items.length,
  () => {
    const el = viewportEl.value;
    if (!el) return;
    const total = dynamic.value ? layout.value.total : props.items.length * (props.itemHeight ?? 0);
    el.scrollTop = Math.min(el.scrollTop, Math.max(0, total - viewportHeight.value));
    scrollTop.value = el.scrollTop;
  },
);

watch(
  [() => props.items, () => props.itemHeight, () => range.value.start, () => range.value.end],
  () => {
    nextTick(syncObservers);
  },
  { flush: 'post' },
);

watch(dynamic, () => {
  heightCache.clear();
  heightVersion.value += 1;
  nextTick(syncObservers);
});

let observedEl: HTMLElement | null = null;

function observe(el: HTMLElement | null) {
  resizeObserver?.disconnect();
  resizeObserver = null;
  if (observedEl) {
    observedEl.removeEventListener('wheel', cancelPendingAlign);
    observedEl.removeEventListener('touchstart', cancelPendingAlign);
    observedEl.removeEventListener('pointerdown', cancelPendingAlign);
    observedEl.removeEventListener('keydown', cancelPendingAlign);
    observedEl = null;
  }
  if (!el || typeof ResizeObserver === 'undefined') return;
  observedEl = el;
  el.addEventListener('wheel', cancelPendingAlign, { passive: true });
  el.addEventListener('touchstart', cancelPendingAlign, { passive: true });
  el.addEventListener('pointerdown', cancelPendingAlign);
  el.addEventListener('keydown', cancelPendingAlign);
  resizeObserver = new ResizeObserver(() => {
    measuredHeight.value = el.clientHeight;
    nextTick(syncObservers);
  });
  resizeObserver.observe(el);
  measuredHeight.value = el.clientHeight;
}

watch(viewportEl, observe, { flush: 'post' });
onMounted(() => {
  observe(viewportEl.value);
  syncObservers();
});
onBeforeUnmount(() => {
  resizeObserver?.disconnect();
  resizeObserver = null;
  itemObserver?.disconnect();
  itemObserver = null;
  observed.clear();
  if (observedEl) {
    observedEl.removeEventListener('wheel', cancelPendingAlign);
    observedEl.removeEventListener('touchstart', cancelPendingAlign);
    observedEl.removeEventListener('pointerdown', cancelPendingAlign);
    observedEl.removeEventListener('keydown', cancelPendingAlign);
    observedEl = null;
  }
  if (alignTimer) window.clearTimeout(alignTimer);
  alignTimer = undefined;
});

defineExpose({ scrollToIndex, scrollToTop, viewportEl });
</script>

<style>
.k-virtual-list {
  position: relative;
  overflow-y: auto;
  overscroll-behavior: contain;
  min-height: 0;
}
.k-virtual-list__content {
  position: relative;
  width: 100%;
}
.k-virtual-list__window {
  position: absolute;
  inset-inline: 0;
  top: 0;
  will-change: transform;
}
.k-virtual-list__item {
  box-sizing: border-box;
  overflow: hidden;
}
.k-virtual-list__item.is-dynamic {
  position: absolute;
  inset-inline: 0;
  top: 0;
  overflow: visible;
}
</style>