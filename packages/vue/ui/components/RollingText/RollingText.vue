<template>
  <span
    data-part="root"
    class="k-rolling-text"
    :class="classNames?.root"
    :style="[rootStyle, styles?.root]"
    :aria-label="String(value)"
  >
    <template v-for="(char, index) in chars" :key="index">
      <span
        v-if="/\d/.test(char)"
        data-part="char"
        class="k-rolling-text__char"
        :class="classNames?.char"
        :style="styles?.char"
        aria-hidden="true"
      >
        <span
          data-part="track"
          class="k-rolling-text__track"
          :class="classNames?.track"
          :style="[trackStyle(Number(char)), styles?.track]"
        >
          <span v-for="digit in 10" :key="digit - 1">{{ digit - 1 }}</span>
        </span>
      </span>
      <span v-else data-part="char" class="k-rolling-text__char is-static" :class="classNames?.char" :style="styles?.char" aria-hidden="true">
        {{ char }}
      </span>
    </template>
  </span>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KRollingText' });

type RollingTextPart = 'root' | 'char' | 'track';

interface KRollingTextProps {
  value?: string | number;
  duration?: number;
  height?: number | string;
  classNames?: Partial<Record<RollingTextPart, string>>;
  styles?: Partial<Record<RollingTextPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KRollingTextProps>(), {
  value: 0,
  duration: 600,
  height: undefined,
});

const chars = computed(() => Array.from(String(props.value)));
const rootStyle = computed<CSSProperties>(() => ({
  '--k-rolling-duration': `${Math.max(props.duration, 0)}ms`,
  height: typeof props.height === 'number' ? `${props.height}px` : props.height,
  ...(props.styles?.root ?? {}),
}));

function trackStyle(target: number) {
  return { transform: `translateY(-${target * 10}%)` };
}
</script>

<style>
.k-rolling-text {
  --k-rolling-duration: 600ms;
  --k-rolling-height: 1.2em;

  display: inline-flex;
  height: var(--k-rolling-height);
  align-items: center;
  overflow: hidden;
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  line-height: var(--k-rolling-height);
  vertical-align: middle;
}
.k-rolling-text__char {
  position: relative;
  display: inline-flex;
  height: var(--k-rolling-height);
  align-items: center;
  justify-content: center;
  overflow: hidden;
}
.k-rolling-text__char:not(.is-static) {
  width: 0.64em;
}
.k-rolling-text__track {
  display: flex;
  flex-direction: column;
  transition: transform var(--k-rolling-duration) var(--k-motion-ease-out);
}
.k-rolling-text__track > span {
  display: flex;
  height: var(--k-rolling-height);
  align-items: center;
  justify-content: center;
}
@media (prefers-reduced-motion: reduce) {
  .k-rolling-text__track {
    transition: none;
  }
}
</style>