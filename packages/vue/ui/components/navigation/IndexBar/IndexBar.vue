<template>
  <div ref="rootRef" data-part="root" class="k-index-bar" :class="classNames?.root" :style="styles?.root">
    <div data-part="content" class="k-index-bar__content" :class="classNames?.content" :style="styles?.content">
      <slot />
    </div>

    <div
      ref="railRef"
      data-part="rail"
      class="k-index-bar__rail"
      :class="classNames?.rail"
      :style="styles?.rail"
      role="navigation"
      :aria-label="ariaLabel"
      @pointerdown="onRailPointerDown"
      @pointermove="onRailPointerMove"
      @pointerup="onRailPointerUp"
      @pointercancel="onRailPointerUp"
    >
      <button
        v-for="(item, itemIndex) in resolvedIndexes"
        :key="item"
        :ref="el => setIndexRef(el as HTMLButtonElement | null, itemIndex)"
        data-part="index"
        type="button"
        class="k-index-bar__index"
        :class="[classNames?.index, { 'is-active': active === String(item) }]"
        :style="styles?.index"
        :aria-current="active === String(item) ? 'true' : undefined"
        :aria-label="`跳转到 ${item}`"
        @click="scrollTo(item)"
        @keydown="onIndexKeydown(itemIndex, $event)"
      >{{ item }}</button>
    </div>

    <div
      v-if="dragging"
      data-part="bubble"
      class="k-index-bar__bubble"
      :class="classNames?.bubble"
      :style="[bubbleStyle, styles?.bubble]"
      aria-hidden="true"
    >{{ active }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, provide, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import { INDEX_BAR_KEY } from './context';
import type { KIndexAnchorKey } from './context';

defineOptions({ name: 'KIndexBar' });

type IndexBarPart = 'root' | 'content' | 'rail' | 'index' | 'bubble';

interface KIndexBarProps {
  indexes?: KIndexAnchorKey[];
  offset?: number;
  ariaLabel?: string;
  classNames?: Partial<Record<IndexBarPart, string>>;
  styles?: Partial<Record<IndexBarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KIndexBarProps>(), {
  indexes: () => [],
  offset: 0,
  ariaLabel: '索引栏',
});

const emit = defineEmits<{
  change: [index: string];
}>();

const rootRef = ref<HTMLElement | null>(null);
const railRef = ref<HTMLElement | null>(null);
const indexRefs = ref<HTMLButtonElement[]>([]);
const anchors = ref<Array<{ index: KIndexAnchorKey; el: HTMLElement }>>([]);
const active = ref(String(props.indexes[0] ?? ''));
const dragging = ref(false);
const bubbleTop = ref(0);
let raf = 0;
let pointerHeld = false;

const resolvedIndexes = computed(() =>
  props.indexes.length ? props.indexes : anchors.value.map(anchor => anchor.index),
);

const bubbleStyle = computed<CSSProperties>(() => ({}));


function register(index: KIndexAnchorKey, el: HTMLElement) {
  if (anchors.value.some(anchor => anchor.el === el)) return;
  anchors.value.push({ index, el });
  if (!active.value) active.value = String(index);
}

function unregister(el: HTMLElement) {
  anchors.value = anchors.value.filter(anchor => anchor.el !== el);
}

provide(INDEX_BAR_KEY, { register, unregister, active });

function setIndexRef(el: HTMLButtonElement | null, index: number) {
  if (el) indexRefs.value[index] = el;
}

function setActive(index: string, emitChange = true) {
  if (active.value === index) return;
  active.value = index;
  if (emitChange) emit('change', index);
}

function scrollTo(index: KIndexAnchorKey) {
  const anchor = anchors.value.find(entry => String(entry.index) === String(index));
  setActive(String(index));
  if (!anchor) return;
  const top = anchor.el.getBoundingClientRect().top + window.scrollY - props.offset;
  window.scrollTo?.({ top, behavior: 'smooth' });
}

function updateActive() {
  if (!anchors.value.length) return;
  const threshold = props.offset + 40;
  let current = String(anchors.value[0].index);
  for (const anchor of anchors.value) {
    if (anchor.el.getBoundingClientRect().top <= threshold) current = String(anchor.index);
    else break;
  }
  setActive(current, true);
}

function onScroll() {
  if (raf) return;
  raf = requestAnimationFrame(() => {
    raf = 0;
    updateActive();
  });
}

function indexFromPointer(clientY: number) {
  const rail = railRef.value;
  if (!rail || !resolvedIndexes.value.length) return -1;
  const rect = rail.getBoundingClientRect();
  const ratio = Math.min(Math.max((clientY - rect.top) / rect.height, 0), 0.9999);
  const index = Math.floor(ratio * resolvedIndexes.value.length);
  bubbleTop.value = rect.height * (index / Math.max(resolvedIndexes.value.length - 1, 1));
  return index;
}

function onRailPointerDown(event: PointerEvent) {
  pointerHeld = true;
  dragging.value = true;
  railRef.value?.setPointerCapture?.(event.pointerId);
  const index = indexFromPointer(event.clientY);
  if (index >= 0) scrollTo(resolvedIndexes.value[index]);
}

function onRailPointerMove(event: PointerEvent) {
  if (!pointerHeld) return;
  const index = indexFromPointer(event.clientY);
  if (index < 0) return;
  const target = resolvedIndexes.value[index];
  if (String(target) !== active.value) scrollTo(target);
}

function onRailPointerUp() {
  pointerHeld = false;
  dragging.value = false;
}

function onIndexKeydown(index: number, event: KeyboardEvent) {
  if (!['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) return;
  event.preventDefault();
  let next = index;
  if (event.key === 'ArrowUp') next = (index - 1 + resolvedIndexes.value.length) % resolvedIndexes.value.length;
  else if (event.key === 'ArrowDown') next = (index + 1) % resolvedIndexes.value.length;
  else if (event.key === 'Home') next = 0;
  else next = resolvedIndexes.value.length - 1;
  nextTick(() => indexRefs.value[next]?.focus());
  scrollTo(resolvedIndexes.value[next]);
}

watch(
  () => anchors.value.length,
  () => nextTick(updateActive),
);

onMounted(() => {
  if (props.indexes.length) active.value = String(props.indexes[0]);
  window.addEventListener('scroll', onScroll, { passive: true });
  nextTick(updateActive);
});

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll);
  if (raf) cancelAnimationFrame(raf);
});

defineExpose({ scrollTo, active });
</script>

<style>
.k-index-bar {
  position: relative;
  width: 100%;
  font-family: var(--k-font-family);
}
.k-index-bar__content {
  padding-right: 28px;
}
.k-index-bar__rail {
  position: fixed;
  top: 50%;
  right: 6px;
  display: flex;
  width: 22px;
  max-height: 72vh;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 1px;
  overflow-y: auto;
  border-radius: var(--k-border-radius-full);
  scrollbar-width: none;
  touch-action: none;
  user-select: none;
  transform: translateY(-50%);
  z-index: var(--k-z-index-affix);
}
.k-index-bar__rail::-webkit-scrollbar {
  display: none;
}
.k-index-bar__index {
  display: flex;
  width: 18px;
  height: 18px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  color: var(--k-color-text-tertiary);
  font-family: inherit;
  font-size: 10px;
  font-weight: 600;
  cursor: pointer;
  outline: none;
}
.k-index-bar__index.is-active {
  background: var(--k-color-primary);
  color: #fff;
}
.k-index-bar__index:focus-visible {
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-index-bar__bubble {
  position: fixed;
  top: 50%;
  right: 64px;
  z-index: var(--k-z-index-affix);
  display: flex;
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  border-radius: var(--k-border-radius);
  background: var(--k-color-text);
  color: var(--k-color-bg-container);
  font-size: 20px;
  font-weight: 700;
  pointer-events: none;
  transform: translateY(-50%);
}
</style>