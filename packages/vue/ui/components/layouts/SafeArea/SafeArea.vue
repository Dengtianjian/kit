<template>
  <div
    data-part="root"
    class="k-safe-area"
    :class="[`k-safe-area--${position}`, classNames?.root]"
    :style="[rootStyle, styles?.root]"
    aria-hidden="true"
  >
    <slot />
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue';
import type { CSSProperties } from 'vue';

defineOptions({ name: 'KSafeArea' });

export type KSafeAreaPosition = 'top' | 'bottom' | 'both';
type SafeAreaPart = 'root';

interface KSafeAreaProps {
  position?: KSafeAreaPosition;
  background?: string;
  classNames?: Partial<Record<SafeAreaPart, string>>;
  styles?: Partial<Record<SafeAreaPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KSafeAreaProps>(), {
  position: 'bottom',
  background: 'transparent',
});

const rootStyle = computed<CSSProperties>(() => ({ background: props.background }));
</script>

<style>
.k-safe-area {
  width: 100%;
  flex: none;
  background: transparent;
}
.k-safe-area--top {
  padding-top: env(safe-area-inset-top, 0px);
}
.k-safe-area--bottom {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.k-safe-area--both {
  padding-top: env(safe-area-inset-top, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
</style>