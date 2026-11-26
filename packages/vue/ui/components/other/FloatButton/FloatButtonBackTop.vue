<template>
  <div
    class="k-float-button-backtop"
    :class="{ 'is-hidden': !visible }"
    :inert="!visible ? true : undefined"
    :aria-hidden="!visible ? 'true' : undefined"
  >
    <KFloatButton
      :position="position"
      :offset="offset"
      :shape="shape"
      :size="size"
      :type="type"
      :tooltip="tooltip"
      :aria-label="ariaLabel"
      :safe-area="safeArea"
      :teleport="teleport"
      :class-names="classNames"
      :styles="styles"
      @click="onClick"
    >
      <template #icon>
        <slot name="icon">
          <svg
            viewBox="0 0 16 16"
            width="18"
            height="18"
            fill="none"
            stroke="currentColor"
            stroke-width="1.7"
            stroke-linecap="round"
            stroke-linejoin="round"
            aria-hidden="true"
          >
            <path d="M8 12.5V3.8M4.2 7.6 8 3.8l3.8 3.8" />
          </svg>
        </slot>
      </template>
    </KFloatButton>
  </div>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import {
  addScrollListener,
  getScrollTop,
  resolveScrollTarget,
  scrollToY,
} from '../../../utils/scroll';
import type { KScrollTarget } from '../../../utils/scroll';
import KFloatButton from './FloatButton.vue';
import type {
  KFloatButtonPosition,
  KFloatButtonShape,
  KFloatButtonSize,
  KFloatButtonType,
} from './FloatButton.vue';

defineOptions({ name: 'KFloatButtonBackTop' });

export interface KFloatButtonBackTopOptions {
  /** 滚动容器；缺省 window */
  target?: KScrollTarget;
  /** 滚动超过该距离后显示，默认 200 */
  visibilityHeight?: number;
}

type FloatButtonBackTopPart = 'root' | 'button' | 'icon' | 'tooltip';

interface KFloatButtonBackTopProps {
  target?: KScrollTarget;
  visibilityHeight?: number;
  position?: KFloatButtonPosition;
  offset?: [number, number] | number;
  shape?: KFloatButtonShape;
  size?: KFloatButtonSize;
  type?: KFloatButtonType;
  tooltip?: string;
  ariaLabel?: string;
  safeArea?: boolean;
  /** 传送到 popup 容器；false 时原地渲染（默认，便于组内占位与过渡） */
  teleport?: boolean;
  classNames?: Partial<Record<FloatButtonBackTopPart, string>>;
  styles?: Partial<Record<FloatButtonBackTopPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KFloatButtonBackTopProps>(), {
  target: undefined,
  visibilityHeight: 200,
  position: 'right-bottom',
  offset: () => [24, 24],
  shape: 'circle',
  size: 'md',
  type: 'default',
  tooltip: undefined,
  ariaLabel: '回到顶部',
  safeArea: true,
  teleport: false,
  classNames: undefined,
  styles: undefined,
});

const emit = defineEmits<{ click: [event: MouseEvent] }>();

const visible = ref(false);
let detach: (() => void) | null = null;

function update() {
  visible.value = getScrollTop(resolveScrollTarget(props.target)) > props.visibilityHeight;
}

function bind() {
  detach?.();
  detach = addScrollListener(resolveScrollTarget(props.target), update);
  update();
}

onMounted(async () => {
  await nextTick();
  bind();
});

onBeforeUnmount(() => {
  detach?.();
  detach = null;
});

watch(
  () => [props.target, props.visibilityHeight],
  async () => {
    await nextTick();
    bind();
  },
);

function onClick(event: MouseEvent) {
  emit('click', event);
  scrollToY(resolveScrollTarget(props.target), 0);
}

defineSlots<{ icon?(): VNodeChild }>();
</script>

<style>
.k-float-button-backtop {
  transition:
    opacity var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic),
    transform var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic);
}
.k-float-button-backtop.is-hidden {
  visibility: hidden;
  opacity: 0;
  transform: translateY(8px) scale(0.9);
  pointer-events: none;
}
@media (prefers-reduced-motion: reduce) {
  .k-float-button-backtop {
    transition: none;
  }
}
</style>