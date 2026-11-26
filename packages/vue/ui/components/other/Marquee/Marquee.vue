<template>
  <div
    data-part="root"
    class="k-marquee"
    :class="[
      `k-marquee--${direction}`,
      { 'has-gradient': gradient, 'is-paused': paused, 'is-reduced': reducedMotion },
      classNames?.root,
    ]"
    :style="rootStyle"
    :aria-label="ariaLabel"
    @mouseenter="onEnter"
    @mouseleave="onLeave"
    @focusin="onEnter"
    @focusout="onLeave"
  >
    <div data-part="track" class="k-marquee__track" :class="classNames?.track" :style="styles?.track">
      <div data-part="group" class="k-marquee__group" :class="classNames?.group" :style="styles?.group">
        <slot>{{ text }}</slot>
      </div>
      <div
        data-part="group"
        class="k-marquee__group"
        :class="classNames?.group"
        :style="styles?.group"
        aria-hidden="true"
      >
        <slot>{{ text }}</slot>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KMarquee' });

export type KMarqueeDirection = 'left' | 'right';
type MarqueePart = 'root' | 'track' | 'group';

interface KMarqueeProps {
  text?: string;
  duration?: number;
  direction?: KMarqueeDirection;
  gap?: number;
  pauseOnHover?: boolean;
  gradient?: boolean;
  ariaLabel?: string;
  classNames?: Partial<Record<MarqueePart, string>>;
  styles?: Partial<Record<MarqueePart, CSSProperties>>;
}

const props = withDefaults(defineProps<KMarqueeProps>(), {
  text: '',
  duration: 12,
  direction: 'left',
  gap: 48,
  pauseOnHover: true,
  gradient: true,
  ariaLabel: '滚动公告',
});

const paused = ref(false);
const reducedMotion = ref(false);
let media: MediaQueryList | undefined;

const rootStyle = computed<CSSProperties>(() => ({
  '--k-marquee-duration': `${Math.max(props.duration, 1)}s`,
  '--k-marquee-gap': `${props.gap}px`,
  ...(props.styles?.root ?? {}),
}));

function onEnter() {
  if (props.pauseOnHover) paused.value = true;
}

function onLeave() {
  paused.value = false;
}

function onMotionChange(event: MediaQueryListEvent) {
  reducedMotion.value = event.matches;
}

onMounted(() => {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  media = window.matchMedia('(prefers-reduced-motion: reduce)');
  reducedMotion.value = media.matches;
  media.addEventListener?.('change', onMotionChange);
});

onBeforeUnmount(() => {
  media?.removeEventListener?.('change', onMotionChange);
});
</script>

<style>
.k-marquee {
  --k-marquee-duration: 12s;
  --k-marquee-gap: 48px;
  --k-marquee-fade: 32px;

  position: relative;
  overflow: hidden;
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  white-space: nowrap;
}
.k-marquee.has-gradient {
  mask-image: linear-gradient(90deg, transparent 0, #000 var(--k-marquee-fade), #000 calc(100% - var(--k-marquee-fade)), transparent 100%);
}
.k-marquee__track {
  display: flex;
  width: max-content;
  animation: k-marquee-left var(--k-marquee-duration) linear infinite;
  will-change: transform;
}
.k-marquee--right .k-marquee__track {
  animation-name: k-marquee-right;
}
.k-marquee.is-paused .k-marquee__track {
  animation-play-state: paused;
}
.k-marquee__group {
  display: flex;
  flex: none;
  align-items: center;
  gap: 0;
  padding-right: var(--k-marquee-gap);
}
.k-marquee.is-reduced .k-marquee__track {
  animation: none;
  white-space: normal;
}
.k-marquee.is-reduced .k-marquee__group {
  padding-right: 0;
}
.k-marquee.is-reduced .k-marquee__group[aria-hidden='true'] {
  display: none;
}
@keyframes k-marquee-left {
  from { transform: translateX(0); }
  to { transform: translateX(-50%); }
}
@keyframes k-marquee-right {
  from { transform: translateX(-50%); }
  to { transform: translateX(0); }
}
@media (prefers-reduced-motion: reduce) {
  .k-marquee__track {
    animation: none !important;
  }
  .k-marquee__group[aria-hidden='true'] {
    display: none;
  }
  .k-marquee__group {
    padding-right: 0;
  }
}
</style>