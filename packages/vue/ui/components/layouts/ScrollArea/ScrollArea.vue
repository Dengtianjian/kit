<template>
  <div
    data-part="root"
    class="k-scroll-area"
    :class="[
      `k-scroll-area--${type}`,
      { 'is-horizontal': horizontal, 'is-scrolled-y': scrolledY, 'has-shadow': shadow },
      classNames?.root,
    ]"
    :style="[rootStyle, styles?.root]"
  >
    <div
      ref="viewportRef"
      data-part="viewport"
      class="k-scroll-area__viewport"
      :class="[classNames?.viewport, { 'is-horizontal': horizontal }]"
      :style="styles?.viewport"
      :tabindex="tabindex"
      :aria-label="ariaLabel"
      @scroll="onScroll"
    >
      <div data-part="content" class="k-scroll-area__content" :class="classNames?.content" :style="styles?.content">
        <slot />
      </div>
    </div>
    <span v-if="shadow" data-part="shadow-start" class="k-scroll-area__shadow k-scroll-area__shadow--start" aria-hidden="true" />
    <span v-if="shadow" data-part="shadow-end" class="k-scroll-area__shadow k-scroll-area__shadow--end" aria-hidden="true" />
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KScrollArea' });

export type KScrollAreaType = 'auto' | 'always' | 'hidden';
type ScrollAreaPart = 'root' | 'viewport' | 'content';

interface KScrollAreaProps {
  height?: string | number;
  maxHeight?: string | number;
  horizontal?: boolean;
  shadow?: boolean;
  type?: KScrollAreaType;
  tabindex?: number;
  ariaLabel?: string;
  classNames?: Partial<Record<ScrollAreaPart, string>>;
  styles?: Partial<Record<ScrollAreaPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KScrollAreaProps>(), {
  height: undefined,
  maxHeight: undefined,
  horizontal: false,
  shadow: true,
  type: 'auto',
  tabindex: 0,
  ariaLabel: '可滚动区域',
});

const viewportRef = ref<HTMLElement | null>(null);
const scrolledY = ref(false);
let observer: ResizeObserver | undefined;

function sizeValue(value: string | number | undefined) {
  if (value === undefined) return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

const rootStyle = computed<CSSProperties>(() => ({
  '--k-scroll-area-height': sizeValue(props.height),
  '--k-scroll-area-max-height': sizeValue(props.maxHeight),
  ...(props.styles?.root ?? {}),
}));

function onScroll() {
  const el = viewportRef.value;
  if (!el) return;
  scrolledY.value = el.scrollTop > 0;
}

function updateOverflow() {
  const el = viewportRef.value;
  if (!el) return;
  const canScroll = el.scrollHeight > el.clientHeight;
  el.classList.toggle('is-scrollable', canScroll);
  onScroll();
}

onMounted(() => {
  updateOverflow();
  if (typeof ResizeObserver !== 'undefined' && viewportRef.value) {
    observer = new ResizeObserver(updateOverflow);
    observer.observe(viewportRef.value);
    const content = viewportRef.value.firstElementChild;
    if (content) observer.observe(content);
  }
});

onBeforeUnmount(() => {
  observer?.disconnect();
});

function scrollTo(options: ScrollToOptions | number, top?: number) {
  const el = viewportRef.value;
  if (!el) return;
  if (typeof options === 'number') {
    el.scrollTo({ left: options, top: top ?? 0, behavior: 'smooth' });
    return;
  }
  el.scrollTo({ behavior: 'smooth', ...options });
}

defineExpose({ scrollTo, viewport: viewportRef });
</script>

<style>
.k-scroll-area {
  --k-scroll-area-height: auto;
  --k-scroll-area-max-height: none;
  --k-scrollarea-thumb: var(--k-color-text-quaternary);
  --k-scrollarea-thumb-hover: var(--k-color-text-tertiary);
  --k-scrollarea-track: transparent;
  --k-scrollarea-size: 8px;

  position: relative;
  min-width: 0;
  height: var(--k-scroll-area-height);
  max-height: var(--k-scroll-area-max-height);
  font-family: var(--k-font-family);
}
.k-scroll-area__viewport {
  height: 100%;
  max-height: var(--k-scroll-area-max-height);
  overflow-x: hidden;
  overflow-y: auto;
  border-radius: inherit;
  outline: none;
  scrollbar-color: var(--k-scrollarea-thumb) var(--k-scrollarea-track);
  scrollbar-width: thin;
}
.k-scroll-area__viewport.is-horizontal {
  overflow-x: auto;
  overflow-y: hidden;
}
.k-scroll-area__viewport::-webkit-scrollbar {
  width: var(--k-scrollarea-size);
  height: var(--k-scrollarea-size);
}
.k-scroll-area__viewport::-webkit-scrollbar-track {
  background: var(--k-scrollarea-track);
}
.k-scroll-area__viewport::-webkit-scrollbar-thumb {
  border: 2px solid transparent;
  border-radius: var(--k-border-radius-full);
  background-clip: content-box;
  background-color: var(--k-scrollarea-thumb);
}
.k-scroll-area__viewport::-webkit-scrollbar-thumb:hover {
  background-color: var(--k-scrollarea-thumb-hover);
}
.k-scroll-area--hidden .k-scroll-area__viewport {
  scrollbar-width: none;
}
.k-scroll-area--hidden .k-scroll-area__viewport::-webkit-scrollbar {
  display: none;
}
.k-scroll-area--always .k-scroll-area__viewport {
  overflow-y: scroll;
}
.k-scroll-area--always .k-scroll-area__viewport.is-horizontal {
  overflow-x: scroll;
  overflow-y: hidden;
}
.k-scroll-area__viewport:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-scroll-area__content {
  min-width: 0;
}
.k-scroll-area.is-horizontal .k-scroll-area__content {
  width: max-content;
}
.k-scroll-area__shadow {
  position: absolute;
  right: 0;
  left: 0;
  height: 16px;
  pointer-events: none;
  opacity: 0;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-scroll-area__shadow--start {
  top: 0;
  background: linear-gradient(to bottom, var(--k-color-bg-container), transparent);
}
.k-scroll-area__shadow--end {
  bottom: 0;
  background: linear-gradient(to top, var(--k-color-bg-container), transparent);
}
.k-scroll-area.is-scrolled-y .k-scroll-area__shadow--start {
  opacity: 1;
}
.k-scroll-area.is-horizontal .k-scroll-area__shadow--start,
.k-scroll-area.is-horizontal .k-scroll-area__shadow--end {
  display: none;
}
</style>