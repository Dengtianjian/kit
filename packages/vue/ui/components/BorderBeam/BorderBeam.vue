<template>
  <div
    data-part="root"
    class="k-border-beam"
    :class="[{ 'is-active': active, 'is-paused': paused }, classNames?.root]"
    :style="[rootStyle, styles?.root]"
  >
    <span
      v-if="active"
      data-part="beam"
      class="k-border-beam__beam"
      :class="classNames?.beam"
      :style="styles?.beam"
      aria-hidden="true"
    />
    <div
      data-part="content"
      class="k-border-beam__content"
      :class="classNames?.content"
      :style="[contentStyle, styles?.content]"
    >
      <slot />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KBorderBeam' });

type BorderBeamPart = 'root' | 'beam' | 'content';

interface KBorderBeamProps {
  active?: boolean;
  paused?: boolean;
  size?: number;
  duration?: number;
  color?: string | [string, string];
  background?: string;
  radius?: number | string;
  classNames?: Partial<Record<BorderBeamPart, string>>;
  styles?: Partial<Record<BorderBeamPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KBorderBeamProps>(), {
  active: true,
  paused: false,
  size: 2,
  duration: 6,
  color: () => ['var(--k-color-primary)', 'var(--k-color-success)'] as [string, string],
  background: 'var(--k-color-bg-container)',
  radius: 'var(--k-border-radius-lg)',
  classNames: undefined,
  styles: undefined,
});

const colors = computed<[string, string]>(() =>
  Array.isArray(props.color)
    ? props.color
    : [props.color, 'transparent'],
);

const rootStyle = computed<CSSProperties>(() => ({
  '--k-border-beam-size': `${Math.max(props.size, 1)}px`,
  '--k-border-beam-duration': `${Math.max(props.duration, 0.5)}s`,
  '--k-border-beam-color-a': colors.value[0],
  '--k-border-beam-color-b': colors.value[1],
  '--k-border-beam-radius': typeof props.radius === 'number' ? `${props.radius}px` : props.radius,
}));

const contentStyle = computed<CSSProperties>(() => ({
  background: props.background,
}));
</script>

<style>
.k-border-beam {
  --k-border-beam-size: 2px;
  --k-border-beam-duration: 6s;
  --k-border-beam-color-a: var(--k-color-primary);
  --k-border-beam-color-b: transparent;
  --k-border-beam-radius: var(--k-border-radius-lg);

  position: relative;
  border-radius: var(--k-border-beam-radius);
  isolation: isolate;
}
.k-border-beam__beam {
  position: absolute;
  z-index: 0;
  inset: calc(var(--k-border-beam-size) * -1);
  padding: var(--k-border-beam-size);
  border-radius: calc(var(--k-border-beam-radius) + var(--k-border-beam-size));
  background: conic-gradient(
    from var(--k-border-beam-angle, 0deg),
    transparent 0deg,
    transparent 40deg,
    var(--k-border-beam-color-a) 80deg,
    var(--k-border-beam-color-b) 120deg,
    transparent 160deg,
    transparent 360deg
  );
  -webkit-mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask:
    linear-gradient(#000 0 0) content-box,
    linear-gradient(#000 0 0);
  mask-composite: exclude;
  animation: k-border-beam-spin var(--k-border-beam-duration) linear infinite;
  pointer-events: none;
}
.k-border-beam.is-paused .k-border-beam__beam {
  animation-play-state: paused;
}
.k-border-beam__content {
  position: relative;
  z-index: 1;
  border-radius: inherit;
  color: var(--k-color-text);
  font-family: var(--k-font-family);
}
@keyframes k-border-beam-spin {
  to { --k-border-beam-angle: 360deg; }
}
@property --k-border-beam-angle {
  syntax: '<angle>';
  initial-value: 0deg;
  inherits: false;
}
@media (prefers-reduced-motion: reduce) {
  .k-border-beam__beam {
    animation: none;
    background: linear-gradient(135deg, var(--k-border-beam-color-a), var(--k-border-beam-color-b));
  }
}
</style>