<template>
  <div class="k-progress-group" :style="{ width: `${size}px`, height: `${size}px` }">
    <component :is="ring" v-for="(ring, i) in rings" :key="i" />
    <div v-if="$slots.content" class="k-progress-group__content">
      <slot name="content" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { cloneVNode, Comment, Fragment, computed, isVNode, useSlots } from 'vue';
import type { CSSProperties, VNode } from 'vue';

defineOptions({ name: 'KProgressGroup' });

interface KProgressGroupProps {
  /** 最外圈直径（px） */
  size?: number;
  /** 单圈线宽（px），子项自带 strokeWidth 时优先子项 */
  strokeWidth?: number;
  /** 相邻圈之间的间距（px） */
  gap?: number;
  /** 是否显示子项轨道，子项自带 showTrack 时优先 */
  showTrack?: boolean;
}

const props = withDefaults(defineProps<KProgressGroupProps>(), {
  size: 160,
  strokeWidth: 10,
  gap: 8,
  showTrack: true,
});

const slots = useSlots();

const children = computed<VNode[]>(() => {
  const raw = slots.default?.() ?? [];
  const flat: VNode[] = [];
  for (const node of raw) {
    if (node.type === Comment) continue;
    if (node.type === Fragment && Array.isArray(node.children)) {
      flat.push(...(node.children as VNode[]).filter(n => isVNode(n) && n.type !== Comment));
    } else if (isVNode(node)) {
      flat.push(node);
    }
  }
  return flat;
});

const rings = computed(() => {
  const nodes = children.value;
  /* 每环实际线宽：子项自带优先（按 px），否则用组的 */
  const bands = nodes.map(node => {
    const childProps = (node.props ?? {}) as Record<string, unknown>;
    const own = childProps.strokeWidth ?? childProps['stroke-width'];
    return own != null ? Math.max(1, Number(own) || 0) : Math.max(1, Number(props.strokeWidth) || 0);
  });
  const gap = Math.max(0, props.gap);
  let diameter = props.size;
  return nodes.map((node, index) => {
    /* 直径按前一环的实际线宽 + 间距递推；gap=0 时环带相切，不再内缩 */
    if (index > 0) {
      diameter = Math.max(24, 2 * bands[index] + 2, diameter - 2 * (bands[index - 1] + gap));
    }
    const childStyles = ((node.props?.styles ?? {}) as Record<string, CSSProperties>);
    const childProps = (node.props ?? {}) as Record<string, unknown>;
    const ownShowTrack = childProps.showTrack ?? childProps['show-track'];
    const stroke = (bands[index] * 100) / diameter;
    return cloneVNode(node, {
      type: 'circle',
      showInfo: false,
      showTrack: ownShowTrack ?? props.showTrack,
      strokeWidth: stroke,
      styles: {
        ...childStyles,
        circle: {
          ...(childStyles.circle ?? {}),
          width: `${diameter}px`,
          height: `${diameter}px`,
        },
      },
    });
  });
});
</script>

<style>
.k-progress-group {
  position: relative;
  display: grid;
  place-items: center;
}
.k-progress-group > .k-progress {
  grid-area: 1 / 1;
}
/* 只负责叠放与层级，内容排版交给使用方 */
.k-progress-group__content {
  z-index: 1;
  grid-area: 1 / 1;
}
</style>