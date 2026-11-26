<template>
  <Teleport :to="teleportTarget" :disabled="!teleport">
    <div
      role="group"
      data-part="root"
      class="k-float-button-group"
      :class="[`is-${position}`, classNames?.root]"
      :style="[groupStyle, gapStyle, styles?.root]"
      :aria-label="ariaLabel"
    >
      <slot />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, provide } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';
import type { KFloatButtonPosition } from './FloatButton.vue';
import { K_FLOAT_BUTTON_GROUP_KEY } from './context';

defineOptions({ name: 'KFloatButtonGroup' });

interface KFloatButtonGroupProps {
  position?: KFloatButtonPosition;
  offset?: [number, number] | number;
  /** 组内按钮间距 */
  gap?: number;
  safeArea?: boolean;
  /** 传送到 popup 容器；false 时原地渲染 */
  teleport?: boolean;
  ariaLabel?: string;
  classNames?: { root?: string };
  styles?: { root?: CSSProperties };
}

const props = withDefaults(defineProps<KFloatButtonGroupProps>(), {
  position: 'right-bottom',
  offset: () => [24, 24],
  gap: 10,
  safeArea: true,
  teleport: true,
  ariaLabel: '悬浮按钮组',
  classNames: undefined,
  styles: undefined,
});

const { teleportTarget } = usePopupHost();
const offsets = computed<[number, number]>(() =>
  Array.isArray(props.offset) ? props.offset : [props.offset, props.offset],
);
const groupStyle = computed<CSSProperties>(() => {
  const [x, y] = offsets.value;
  const style: CSSProperties = { position: 'fixed', zIndex: 'var(--k-z-index-float-button)' };
  if (props.position.includes('right')) style.right = `${x}px`;
  else style.left = `${x}px`;
  if (props.position.includes('bottom')) {
    style.bottom = props.safeArea ? `calc(${y}px + env(safe-area-inset-bottom, 0px))` : `${y}px`;
  } else {
    style.top = props.safeArea ? `calc(${y}px + env(safe-area-inset-top, 0px))` : `${y}px`;
  }
  return style;
});
const gapStyle = computed<CSSProperties>(
  () => ({ '--k-float-button-group-gap': `${props.gap}px` }) as CSSProperties,
);

provide(K_FLOAT_BUTTON_GROUP_KEY, { position: computed(() => props.position) });

defineSlots<{ default?(): VNodeChild }>();
</script>

<style>
.k-float-button-group {
  display: flex;
  flex-direction: column;
  gap: var(--k-float-button-group-gap, 10px);
}
.k-float-button-group.is-right-bottom,
.k-float-button-group.is-right-top {
  align-items: flex-end;
}
.k-float-button-group.is-left-bottom,
.k-float-button-group.is-left-top {
  align-items: flex-start;
}
</style>