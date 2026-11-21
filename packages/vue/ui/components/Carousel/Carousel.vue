<template>
  <div
    data-part="root"
    class="k-carousel"
    :class="[
      `k-carousel--${effect}`,
      `k-carousel--${direction}`,
      `k-carousel--${size}`,
      { 'is-outside-indicators': indicatorPlacement === 'outside' },
      classNames?.root,
    ]"
    :style="[rootStyle, styles?.root]"
    role="region"
    aria-roledescription="carousel"
    :aria-label="ariaLabel"
    @mouseenter="paused = true"
    @mouseleave="paused = false"
    @focusin="paused = true"
    @focusout="onFocusOut"
  >
    <div
      ref="viewportRef"
      class="k-carousel__viewport"
      :class="classNames?.viewport"
      :style="[viewportStyle, styles?.viewport]"
      :tabindex="slideCount > 1 ? 0 : undefined"
      :aria-label="slideCount > 1 ? `${ariaLabel}，使用左右方向键切换` : undefined"
      @keydown="onKeydown"
      @pointerdown="onPointerDown"
      @pointermove="onPointerMove"
      @pointerup="onPointerUp"
      @pointercancel="onPointerUp"
    >
      <div
        class="k-carousel__track"
        :class="[classNames?.track, { 'is-dragging': dragging }]"
        :style="[trackStyle, styles?.track]"
      >
        <div
          v-for="(slide, index) in slides"
          :key="index"
          data-part="slide"
          class="k-carousel__slide"
          :class="[classNames?.slide, { 'is-active': index === active }]"
          :style="styles?.slide"
          role="group"
          aria-roledescription="slide"
          :aria-label="`${index + 1} / ${slideCount}`"
          :aria-hidden="index !== active ? 'true' : undefined"
        >
          <SlideRenderer :vnode="slide" />
        </div>
      </div>

      <template v-if="arrows && slideCount > 1">
        <button
          data-part="arrow"
          type="button"
          class="k-carousel__arrow k-carousel__arrow--prev"
          :class="classNames?.arrow"
          :style="styles?.arrow"
          aria-label="上一张"
          @click="prev"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <button
          data-part="arrow"
          type="button"
          class="k-carousel__arrow k-carousel__arrow--next"
          :class="classNames?.arrow"
          :style="styles?.arrow"
          aria-label="下一张"
          @click="next"
        >
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </template>

      <div
        v-if="indicator !== 'none' && indicatorPlacement === 'inside' && slideCount > 1"
        data-part="indicators"
        class="k-carousel__indicators k-carousel__indicators--inside"
        :class="[`k-carousel__indicators--${indicator}`, classNames?.indicators]"
        :style="styles?.indicators"
        role="tablist"
        aria-label="轮播指示器"
      >
        <button
          v-for="(_, index) in slides"
          :key="`dot-${index}`"
          type="button"
          class="k-carousel__indicator"
          :class="{ 'is-active': index === active }"
          role="tab"
          :aria-label="`第 ${index + 1} 张`"
          :aria-selected="index === active"
          @click="go(index)"
        />
      </div>
    </div>

    <div
      v-if="indicator !== 'none' && indicatorPlacement === 'outside' && slideCount > 1"
      data-part="indicators"
      class="k-carousel__indicators k-carousel__indicators--outside"
      :class="[`k-carousel__indicators--${indicator}`, classNames?.indicators]"
      :style="styles?.indicators"
      role="tablist"
      aria-label="轮播指示器"
    >
      <button
        v-for="(_, index) in slides"
        :key="`dot-out-${index}`"
        type="button"
        class="k-carousel__indicator"
        :class="{ 'is-active': index === active }"
        role="tab"
        :aria-label="`第 ${index + 1} 张`"
        :aria-selected="index === active"
        @click="go(index)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { Comment, computed, Fragment, onBeforeUnmount, ref, Text, useSlots, watch } from 'vue';
import type { CSSProperties, VNode } from 'vue';

defineOptions({ name: 'KCarousel' });

export type KCarouselEffect = 'slide' | 'fade';
export type KCarouselIndicator = 'dots' | 'line' | 'none';
export type KCarouselDirection = 'horizontal' | 'vertical';
type CarouselPart = 'root' | 'viewport' | 'track' | 'slide' | 'arrow' | 'indicators';

interface KCarouselProps {
  autoplay?: boolean;
  interval?: number;
  duration?: number;
  loop?: boolean;
  effect?: KCarouselEffect;
  indicator?: KCarouselIndicator;
  indicatorPlacement?: 'inside' | 'outside';
  arrows?: boolean;
  draggable?: boolean;
  direction?: KCarouselDirection;
  height?: string | number;
  pauseOnHover?: boolean;
  size?: 'sm' | 'md' | 'lg';
  ariaLabel?: string;
  classNames?: Partial<Record<CarouselPart, string>>;
  styles?: Partial<Record<CarouselPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCarouselProps>(), {
  autoplay: false,
  interval: 3000,
  duration: 420,
  loop: true,
  effect: 'slide',
  indicator: 'dots',
  indicatorPlacement: 'inside',
  arrows: false,
  draggable: true,
  direction: 'horizontal',
  height: 280,
  pauseOnHover: true,
  size: 'md',
  ariaLabel: '轮播图',
  classNames: undefined,
  styles: undefined,
});

const active = defineModel<number>('activeIndex', { default: 0 });

const emit = defineEmits<{
  change: [index: number];
}>();

const slots = useSlots();

/** 展开 Fragment、剔除注释与空文本，得到真实幻灯片 */
function collect(nodes: unknown[], out: VNode[]) {
  nodes.forEach((node) => {
    if (!node || typeof node !== 'object') return;
    const vnode = node as VNode;
    if (vnode.type === Comment) return;
    if (vnode.type === Text) {
      if (String(vnode.children).trim()) out.push(vnode);
      return;
    }
    if (vnode.type === Fragment) {
      collect((vnode.children as VNode[]) ?? [], out);
      return;
    }
    out.push(vnode);
  });
}

const slides = computed<VNode[]>(() => {
  const out: VNode[] = [];
  collect(slots.default?.() ?? [], out);
  return out;
});

const slideCount = computed(() => slides.value.length);

const SlideRenderer = (renderProps: { vnode: VNode }) => renderProps.vnode;

const viewportRef = ref<HTMLElement | null>(null);
const paused = ref(false);
const dragging = ref(false);
const dragOffset = ref(0);
const dragStart = ref(0);
const dragDelta = ref(0);
const viewportSize = ref(0);
let timer: ReturnType<typeof setTimeout> | undefined;

function toCss(value: string | number | undefined) {
  if (value === undefined || value === '') return undefined;
  return typeof value === 'number' ? `${value}px` : value;
}

const rootStyle = computed<CSSProperties>(() => ({
  '--k-carousel-height': toCss(props.height) ?? '280px',
  '--k-carousel-duration': `${props.duration}ms`,
}) as CSSProperties);

const viewportStyle = computed<CSSProperties>(() =>
  props.indicatorPlacement === 'outside' ? { height: toCss(props.height) } : {},
);

const trackStyle = computed<CSSProperties>(() => {
  if (props.effect === 'fade') return {};
  const percent = -(active.value * 100);
  const drag = viewportSize.value ? (dragOffset.value / viewportSize.value) * 100 : 0;
  const value = percent + drag;
  return {
    transform:
      props.direction === 'vertical'
        ? `translate3d(0, ${value}%, 0)`
        : `translate3d(${value}%, 0, 0)`,
    transition: dragging.value ? 'none' : 'transform var(--k-carousel-duration) var(--k-ease-out)',
    touchAction: props.direction === 'vertical' ? 'pan-x' : 'pan-y',
  } as CSSProperties;
});

function clamp(index: number): number {
  if (!slideCount.value) return 0;
  if (props.loop) return ((index % slideCount.value) + slideCount.value) % slideCount.value;
  return Math.max(0, Math.min(slideCount.value - 1, index));
}

function go(index: number, emitChange = true) {
  const next = clamp(index);
  if (next === active.value) return;
  active.value = next;
  if (emitChange) emit('change', next);
  restart();
}

function next() {
  go(active.value + 1);
}

function prev() {
  go(active.value - 1);
}

function restart() {
  if (timer) clearTimeout(timer);
  timer = undefined;
  if (!props.autoplay || slideCount.value <= 1 || (props.pauseOnHover && paused.value)) return;
  if (!props.loop && active.value >= slideCount.value - 1) return;
  timer = setTimeout(() => {
    go(active.value + 1);
  }, Math.max(600, props.interval));
}

watch(
  () => [props.autoplay, props.interval, props.pauseOnHover, paused.value, slideCount.value] as const,
  restart,
  { immediate: true },
);

watch(
  () => slideCount.value,
  (count) => {
    if (!count) return;
    if (active.value > count - 1) active.value = props.loop ? 0 : count - 1;
  },
);

watch(
  () => props.pauseOnHover,
  (enabled) => {
    if (!enabled) paused.value = false;
    restart();
  },
);

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer);
});

function onFocusOut(event: FocusEvent) {
  const root = event.currentTarget as HTMLElement;
  const nextTarget = event.relatedTarget as Node | null;
  if (!nextTarget || !root.contains(nextTarget)) paused.value = false;
}

function onKeydown(event: KeyboardEvent) {
  if (slideCount.value <= 1) return;
  if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
    event.preventDefault();
    next();
  } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
    event.preventDefault();
    prev();
  } else if (event.key === 'Home') {
    event.preventDefault();
    go(0);
  } else if (event.key === 'End') {
    event.preventDefault();
    go(slideCount.value - 1);
  }
}

function size(): number {
  const viewport = viewportRef.value;
  if (!viewport) return 0;
  return props.direction === 'vertical' ? viewport.clientHeight : viewport.clientWidth;
}

function onPointerDown(event: PointerEvent) {
  if (!props.draggable || slideCount.value <= 1) return;
  if ((event.target as HTMLElement)?.closest('button')) return;
  dragging.value = true;
  dragStart.value = props.direction === 'vertical' ? event.clientY : event.clientX;
  dragDelta.value = 0;
  dragOffset.value = 0;
  viewportSize.value = size();
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return;
  const current = props.direction === 'vertical' ? event.clientY : event.clientX;
  dragDelta.value = current - dragStart.value;
  if (!props.loop) {
    const atStart = active.value === 0 && dragDelta.value > 0;
    const atEnd = active.value === slideCount.value - 1 && dragDelta.value < 0;
    dragOffset.value = atStart || atEnd ? dragDelta.value / 3 : dragDelta.value;
  } else {
    dragOffset.value = dragDelta.value;
  }
}

function onPointerUp(event: PointerEvent) {
  if (!dragging.value) return;
  const viewport = viewportSize.value || size();
  const threshold = Math.max(36, viewport * 0.15);
  const delta = dragDelta.value;
  dragging.value = false;
  dragOffset.value = 0;
  (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
  if (Math.abs(delta) >= threshold) {
    if (delta < 0) next();
    else prev();
  }
}
</script>

<style>
.k-carousel {
  --k-carousel-height: 280px;
  --k-carousel-duration: 420ms;
  --k-carousel-radius: var(--k-border-radius-lg);
  --k-carousel-indicator-color: var(--k-color-text-light-solid);

  display: flex;
  flex-direction: column;
  gap: 10px;
  width: 100%;
  min-width: 0;
}
.k-carousel__viewport {
  position: relative;
  width: 100%;
  height: var(--k-carousel-height);
  overflow: hidden;
  border-radius: var(--k-carousel-radius);
  background: var(--k-color-fill-secondary);
  outline: none;
}
.k-carousel__viewport:focus-visible {
  box-shadow: var(--k-control-outline);
}
.k-carousel__track {
  display: flex;
  width: 100%;
  height: 100%;
  will-change: transform;
}
.k-carousel--vertical .k-carousel__track {
  flex-direction: column;
}
.k-carousel__slide {
  position: relative;
  flex: 0 0 100%;
  width: 100%;
  height: 100%;
  min-width: 0;
  overflow: hidden;
}
.k-carousel--vertical .k-carousel__slide {
  height: 100%;
}
.k-carousel__slide > * {
  width: 100%;
  height: 100%;
}
.k-carousel__slide img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
.k-carousel--fade .k-carousel__track {
  display: block;
  position: relative;
}
.k-carousel--fade .k-carousel__slide {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity var(--k-carousel-duration) var(--k-ease-out);
  pointer-events: none;
}
.k-carousel--fade .k-carousel__slide.is-active {
  opacity: 1;
  pointer-events: auto;
}
.k-carousel__arrow {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: none;
  border-radius: 50%;
  background: var(--k-color-bg-mask);
  color: var(--k-color-text-light-solid);
  cursor: pointer;
  transform: translateY(-50%);
  opacity: 0;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out), background var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-carousel__viewport:hover .k-carousel__arrow,
.k-carousel__viewport:focus-within .k-carousel__arrow {
  opacity: 1;
}
.k-carousel__arrow:hover {
  background: var(--k-color-bg-mask);
  opacity: 1;
}
.k-carousel__arrow:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-carousel__arrow--prev { left: 10px; }
.k-carousel__arrow--next { right: 10px; }
.k-carousel__indicators {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.k-carousel__indicators--inside {
  position: absolute;
  bottom: 12px;
  left: 50%;
  z-index: 2;
  transform: translateX(-50%);
}
.k-carousel__indicators--outside {
  position: static;
}
.k-carousel__indicator {
  width: 7px;
  height: 7px;
  padding: 0;
  border: none;
  border-radius: var(--k-border-radius-full);
  background: var(--k-carousel-indicator-color);
  opacity: 0.45;
  cursor: pointer;
  transition: width var(--k-motion-duration-fast) var(--k-motion-ease-out), opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-carousel__indicators--inside .k-carousel__indicator {
  background: var(--k-color-text-light-solid);
  box-shadow: 0 0 2px var(--k-color-bg-mask);
}
.k-carousel__indicators--outside .k-carousel__indicator {
  background: var(--k-color-text-quaternary);
}
.k-carousel__indicator.is-active {
  opacity: 1;
}
.k-carousel__indicators--line .k-carousel__indicator {
  width: 18px;
  height: 3px;
  border-radius: var(--k-border-radius-sm);
}
.k-carousel__indicators--line .k-carousel__indicator.is-active {
  width: 30px;
}
.k-carousel__indicator:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
@media (prefers-reduced-motion: reduce) {
  .k-carousel__track,
  .k-carousel--fade .k-carousel__slide,
  .k-carousel__indicator,
  .k-carousel__arrow {
    transition: none !important;
  }
}
</style>
