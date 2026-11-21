<template>
  <div
    ref="rootRef"
    data-part="root"
    class="k-carousel"
    :class="[
      `k-carousel--${effect}`,
      { 'is-vertical': vertical, 'is-dragging': dragging },
      classNames?.root,
    ]"
    :style="[rootStyle, styles?.root]"
    role="region"
    aria-roledescription="carousel"
    :aria-label="ariaLabel"
    tabindex="0"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
    @focusin="focused = true"
    @focusout="focused = false"
    @keydown="onKeydown"
    @pointerdown="onPointerDown"
  >
    <div data-part="viewport" class="k-carousel__viewport" :class="classNames?.viewport" :style="styles?.viewport">
      <div
        data-part="track"
        class="k-carousel__track"
        :class="classNames?.track"
        :style="[trackStyle, styles?.track]"
        @transitionend="dragging = false"
      >
        <div
          v-for="(item, index) in items"
          :key="item.key ?? index"
          data-part="slide"
          class="k-carousel__slide"
          :class="[
            classNames?.slide,
            {
              'is-active': index === current,
              'is-prev': index === prevIndex,
            },
          ]"
          :style="styles?.slide"
          role="group"
          aria-roledescription="slide"
          :aria-label="`${index + 1} / ${items.length}`"
          :aria-hidden="index !== current || undefined"
          :inert="index !== current || undefined"
        >
          <slot name="item" :item="item" :index="index">
            <img
              v-if="item.src"
              class="k-carousel__img"
              :src="item.src"
              :alt="item.alt ?? ''"
              draggable="false"
            />
            <div v-else class="k-carousel__text">
              <slot name="content" :item="item" :index="index">{{ item.content }}</slot>
            </div>
          </slot>
        </div>
      </div>
    </div>

    <template v-if="arrowsEnabled">
      <button
        data-part="arrow"
        type="button"
        class="k-carousel__arrow k-carousel__arrow--prev"
        :class="classNames?.arrow"
        :style="styles?.arrow"
        aria-label="上一张"
        @click.stop="prev"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>
      <button
        data-part="arrow"
        type="button"
        class="k-carousel__arrow k-carousel__arrow--next"
        :class="classNames?.arrow"
        :style="styles?.arrow"
        aria-label="下一张"
        @click.stop="next"
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </template>

    <div v-if="showIndicators && items.length > 1" data-part="indicators" class="k-carousel__indicators" :class="classNames?.indicators" :style="styles?.indicators" role="tablist" aria-label="轮播指示器">
      <button
        v-for="(item, index) in items"
        :key="item.key ?? index"
        data-part="indicator"
        type="button"
        class="k-carousel__indicator"
        :class="[classNames?.indicator, `k-carousel__indicator--${indicator}`, { 'is-active': index === current }]"
        :style="styles?.indicator"
        role="tab"
        :aria-selected="index === current"
        :aria-label="`第 ${index + 1} 张`"
        @click.stop="goTo(index)"
      />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KCarousel' });

export type KCarouselEffect = 'slide' | 'fade';
export type KCarouselIndicator = 'line' | 'dot';

export interface KCarouselItem {
  key?: string | number;
  src?: string;
  alt?: string;
  content?: string;
  [key: string]: unknown;
}

type CarouselPart = 'root' | 'viewport' | 'track' | 'slide' | 'arrow' | 'indicators' | 'indicator';

interface KCarouselProps {
  items?: KCarouselItem[];
  effect?: KCarouselEffect;
  vertical?: boolean;
  loop?: boolean;
  autoplay?: boolean;
  interval?: number;
  pauseOnHover?: boolean;
  showArrows?: boolean;
  showIndicators?: boolean;
  height?: number | string;
  indicator?: KCarouselIndicator;
  ariaLabel?: string;
  classNames?: Partial<Record<CarouselPart, string>>;
  styles?: Partial<Record<CarouselPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCarouselProps>(), {
  items: () => [],
  effect: 'slide',
  vertical: false,
  loop: true,
  autoplay: false,
  interval: 3000,
  pauseOnHover: true,
  showArrows: true,
  showIndicators: true,
  height: 240,
  indicator: 'dot',
  ariaLabel: '轮播',
});

const emit = defineEmits<{
  change: [index: number, item: KCarouselItem];
}>();

const current = defineModel<number>({ default: 0 });
const rootRef = ref<HTMLElement | null>(null);
const hovering = ref(false);
const focused = ref(false);
const dragging = ref(false);
const dragOffset = ref(0);
let dragStart = 0;
let dragAxis = 0;
let timer: ReturnType<typeof setInterval> | null = null;

const count = computed(() => props.items.length);
const prevIndex = ref(-1);
const arrowsEnabled = computed(() => props.showArrows && props.items.length > 1);

const rootStyle = computed<CSSProperties>(() => ({
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
}));

const trackStyle = computed<CSSProperties>(() => {
  if (props.effect === 'fade') return {};
  const axis = props.vertical ? 'Y' : 'X';
  const offset = dragging.value ? dragOffset.value : 0;
  return {
    transform: `translate${axis}(calc(${-current.value * 100}% + ${offset}px))`,
    transition: dragging.value ? 'none' : undefined,
  };
});

const paused = computed(() =>
  props.pauseOnHover && (hovering.value || focused.value),
);

function normalize(index: number) {
  if (!count.value) return 0;
  if (props.loop) return ((index % count.value) + count.value) % count.value;
  return Math.min(Math.max(index, 0), count.value - 1);
}

function commit(index: number) {
  const next = normalize(index);
  if (next === current.value) return;
  prevIndex.value = current.value;
  current.value = next;
  emit('change', next, props.items[next]);
}

function next() {
  if (count.value < 2) return;
  if (!props.loop && current.value >= count.value - 1) return;
  commit(current.value + 1);
}

function prev() {
  if (count.value < 2) return;
  if (!props.loop && current.value <= 0) return;
  commit(current.value - 1);
}

function goTo(index: number) {
  if (index < 0 || index >= count.value) return;
  commit(index);
}

function onKeydown(event: KeyboardEvent) {
  const negative = props.vertical ? 'ArrowUp' : 'ArrowLeft';
  const positive = props.vertical ? 'ArrowDown' : 'ArrowRight';
  if (event.key === negative) {
    event.preventDefault();
    prev();
  } else if (event.key === positive) {
    event.preventDefault();
    next();
  } else if (event.key === 'Home') {
    event.preventDefault();
    goTo(0);
  } else if (event.key === 'End') {
    event.preventDefault();
    goTo(count.value - 1);
  }
}

function onPointerDown(event: PointerEvent) {
  if (count.value < 2 || event.button !== 0) return;
  dragging.value = true;
  dragStart = props.vertical ? event.clientY : event.clientX;
  dragOffset.value = 0;
  dragAxis = 0;
  (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
}

function onPointerMove(event: PointerEvent) {
  if (!dragging.value) return;
  const position = props.vertical ? event.clientY : event.clientX;
  const delta = position - dragStart;
  dragAxis = delta;
  if (props.effect === 'slide') {
    dragOffset.value = delta;
  }
}

function onPointerUp() {
  if (!dragging.value) return;
  const threshold = 40;
  const delta = dragAxis;
  dragging.value = false;
  dragOffset.value = 0;
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
  if (Math.abs(delta) < threshold) return;
  if (delta < 0) next();
  else prev();
}

function stopAutoplay() {
  if (timer) clearInterval(timer);
  timer = null;
}

function startAutoplay() {
  stopAutoplay();
  if (!props.autoplay || props.items.length < 2) return;
  timer = setInterval(() => {
    if (paused.value) return;
    next();
  }, Math.max(props.interval, 500));
}

watch(
  [() => props.autoplay, () => props.interval, () => props.items.length],
  startAutoplay,
);

watch(
  () => props.items.length,
  length => {
    if (!length) current.value = 0;
    else if (current.value >= length) current.value = length - 1;
  },
);

onMounted(startAutoplay);
onBeforeUnmount(() => {
  stopAutoplay();
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
});

defineExpose({ next, prev, goTo });
</script>

<style>
.k-carousel {
  --k-carousel-radius: var(--k-border-radius-lg);
  --k-carousel-indicator-size: 6px;
  --k-carousel-indicator-active-width: 18px;

  position: relative;
  width: 100%;
  overflow: hidden;
  border-radius: var(--k-carousel-radius);
  background: var(--k-color-fill-tertiary);
  font-family: var(--k-font-family);
  outline: none;
  touch-action: pan-y;
}
.k-carousel.is-vertical {
  touch-action: pan-x;
}
.k-carousel:focus-visible {
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-carousel__viewport {
  position: relative;
  width: 100%;
  height: 100%;
  overflow: hidden;
}
.k-carousel__track {
  display: flex;
  width: 100%;
  height: 100%;
  transition: transform var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-carousel.is-vertical .k-carousel__track {
  flex-direction: column;
}
.k-carousel__slide {
  display: flex;
  width: 100%;
  height: 100%;
  flex: none;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.k-carousel--fade .k-carousel__track {
  position: relative;
  display: block;
}
.k-carousel--fade .k-carousel__slide {
  position: absolute;
  inset: 0;
  opacity: 0;
  transition: opacity var(--k-motion-duration-normal) var(--k-motion-ease-out);
  pointer-events: none;
}
.k-carousel--fade .k-carousel__slide.is-active {
  opacity: 1;
  pointer-events: auto;
}
.k-carousel__img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  user-select: none;
}
.k-carousel__text {
  display: flex;
  width: 100%;
  height: 100%;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: linear-gradient(135deg, var(--k-color-fill-secondary), var(--k-color-fill-tertiary));
  color: var(--k-color-text);
  font-size: var(--k-font-size-lg);
}
.k-carousel__arrow {
  position: absolute;
  top: 50%;
  z-index: 2;
  display: inline-flex;
  width: 32px;
  height: 32px;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: 50%;
  background: color-mix(in oklab, var(--k-color-bg-elevated), transparent 12%);
  box-shadow: var(--k-box-shadow-tertiary);
  color: var(--k-color-text-secondary);
  cursor: pointer;
  transform: translateY(-50%);
  transition: background var(--k-motion-duration-fast) var(--k-motion-ease-out), color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-carousel__arrow:hover {
  background: var(--k-color-bg-elevated);
  color: var(--k-color-text);
}
.k-carousel__arrow:focus-visible {
  outline: none;
  box-shadow: var(--k-box-shadow-primary);
}
.k-carousel__arrow--prev { left: 10px; }
.k-carousel__arrow--next { right: 10px; }
.k-carousel.is-vertical .k-carousel__arrow {
  top: auto;
  left: 50%;
  transform: translateX(-50%) rotate(90deg);
}
.k-carousel.is-vertical .k-carousel__arrow--prev { top: 10px; bottom: auto; }
.k-carousel.is-vertical .k-carousel__arrow--next { top: auto; right: auto; bottom: 10px; }
.k-carousel__indicators {
  position: absolute;
  right: 0;
  bottom: 12px;
  left: 0;
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}
.k-carousel.is-vertical .k-carousel__indicators {
  top: 0;
  right: 12px;
  bottom: 0;
  left: auto;
  flex-direction: column;
}
.k-carousel__indicator {
  width: var(--k-carousel-indicator-size);
  height: var(--k-carousel-indicator-size);
  padding: 0;
  border: none;
  border-radius: var(--k-border-radius-full);
  background: color-mix(in oklab, var(--k-color-text-base), transparent 68%);
  cursor: pointer;
  transition: width var(--k-motion-duration-fast) var(--k-motion-ease-out), background var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-carousel__indicator--line {
  width: 16px;
  height: 3px;
  border-radius: 2px;
}
.k-carousel__indicator--line.is-active {
  width: 26px;
}
.k-carousel__indicator.is-active {
  width: var(--k-carousel-indicator-active-width);
  background: var(--k-color-primary);
}
.k-carousel.is-vertical .k-carousel__indicator.is-active {
  width: var(--k-carousel-indicator-size);
  height: var(--k-carousel-indicator-active-width);
}
.k-carousel__indicator:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
@media (prefers-reduced-motion: reduce) {
  .k-carousel__track,
  .k-carousel--fade .k-carousel__slide,
  .k-carousel__indicator {
    transition: none;
  }
}
</style>