<template>
  <span
    data-part="root"
    class="k-avatar-group"
    :class="classNames?.root"
    :style="[gapStyle, styles?.root]"
    role="group"
  >
    <component :is="Content" />
    <KAvatar
      v-if="overflow > 0"
      class="k-avatar-group__more"
      :class="classNames?.extra"
      :style="styles?.extra"
      :size="size"
      :shape="shape"
      :bordered="bordered"
      :aria-label="`还有 ${overflow} 个`"
    >
      +{{ overflow }}
    </KAvatar>
  </span>
</template>

<script setup lang="ts">
import { Comment, Fragment, Text, computed, defineComponent, h, provide, toRef, useSlots } from 'vue';
import type { CSSProperties, VNode } from 'vue';
import KAvatar from './Avatar.vue';
import { AVATAR_GROUP_KEY } from './context';

defineOptions({ name: 'KAvatarGroup' });

type AvatarGroupPart = 'root' | 'extra';

interface AvatarGroupProps {
  maxCount?: number;
  size?: 'xs' | 'sm' | 'md' | 'lg' | number;
  shape?: 'circle' | 'square';
  gap?: number;
  bordered?: boolean;
  classNames?: Partial<Record<AvatarGroupPart, string>>;
  styles?: Partial<Record<AvatarGroupPart, CSSProperties>>;
}

const props = withDefaults(defineProps<AvatarGroupProps>(), {
  maxCount: 5,
  size: undefined,
  shape: undefined,
  gap: 8,
  bordered: true,
  classNames: undefined,
  styles: undefined,
});

const slots = useSlots();
provide(AVATAR_GROUP_KEY, {
  size: toRef(props, 'size'),
  shape: toRef(props, 'shape'),
  bordered: toRef(props, 'bordered'),
});

function collect(nodes: unknown[], result: VNode[]) {
  for (const node of nodes) {
    if (node == null || node === false) continue;
    if (Array.isArray(node)) {
      collect(node, result);
      continue;
    }
    if (typeof node !== 'object') continue;
    const vnode = node as VNode;
    if (vnode.type === Comment) continue;
    if (vnode.type === Text) continue;
    if (vnode.type === Fragment && Array.isArray(vnode.children)) {
      collect(vnode.children, result);
      continue;
    }
    result.push(vnode);
  }
}
const allNodes = computed(() => {
  const result: VNode[] = [];
  collect((slots.default?.() ?? []) as unknown[], result);
  return result;
});
const count = computed(() => allNodes.value.length);
const overflow = computed(() =>
  props.maxCount > 0 ? Math.max(0, count.value - props.maxCount) : 0,
);
const gapStyle = computed<CSSProperties>(() => ({
  '--k-avatar-group-gap': `${props.gap}px`,
}) as CSSProperties);

const Content = defineComponent({
  name: 'KAvatarGroupContent',
  setup: () => () => {
    const nodes = props.maxCount > 0 ? allNodes.value.slice(0, props.maxCount) : allNodes.value;
    return h(Fragment, nodes);
  },
});
</script>

<style>
.k-avatar-group {
  --k-avatar-group-gap: 8px;

  display: inline-flex;
  align-items: center;
  vertical-align: middle;
}
.k-avatar-group > * + * {
  margin-left: calc(var(--k-avatar-group-gap) * -1);
}
.k-avatar-group .k-avatar-group__more {
  --k-avatar-bg: var(--k-color-fill-tertiary);
  --k-avatar-color: var(--k-color-text-secondary);

  position: relative;
  z-index: 1;
}
</style>