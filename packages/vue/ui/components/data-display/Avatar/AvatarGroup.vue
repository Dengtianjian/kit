<template>
  <span
    data-part="root"
    class="k-avatar-group"
    :class="[
      {
        'is-hoverable': hoverExpand,
        'is-expand-full': expandMode === 'full',
        'is-expand-peek': expandMode === 'peek',
      },
      classNames?.root,
    ]"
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
  hoverExpand?: boolean;
  expandMode?: 'full' | 'peek';
  hoverOffset?: number;
  classNames?: Partial<Record<AvatarGroupPart, string>>;
  styles?: Partial<Record<AvatarGroupPart, CSSProperties>>;
}

const props = withDefaults(defineProps<AvatarGroupProps>(), {
  maxCount: 5,
  size: undefined,
  shape: undefined,
  gap: 8,
  bordered: true,
  hoverExpand: false,
  expandMode: 'full',
  hoverOffset: 6,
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
  '--k-avatar-group-hover-gap': `${Math.max(0, props.gap - props.hoverOffset)}px`,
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
  --k-avatar-bg: var(--k-color-fill);
  --k-avatar-color: var(--k-color-text-secondary);

  position: relative;
  z-index: 1;
  background: var(--k-color-fill);
  color: var(--k-color-text-secondary);
}
@media (hover: hover) {
  .k-avatar-group.is-hoverable > * + * {
    transition: margin-left var(--k-motion-duration-mid) var(--k-motion-ease-out);
  }
  .k-avatar-group.is-hoverable .k-avatar {
    transition:
      transform var(--k-motion-duration-mid) var(--k-motion-ease-out),
      box-shadow var(--k-motion-duration-mid) var(--k-motion-ease-out),
      background-color var(--k-motion-duration-mid) var(--k-motion-ease-out);
  }
  .k-avatar-group.is-hoverable:hover .k-avatar-group__more:not(:hover) {
    transform: translateY(-1px);
  }
  .k-avatar-group.is-hoverable.is-expand-full:hover > * + * {
    margin-left: 0;
  }
  .k-avatar-group.is-hoverable.is-expand-peek:hover > * + * {
    margin-left: calc(var(--k-avatar-group-hover-gap) * -1);
  }
  .k-avatar-group.is-hoverable .k-avatar:hover {
    z-index: 3;
    transform: translateY(-3px);
    box-shadow:
      0 0 0 2px var(--k-color-bg-container),
      0 0 0 4px var(--k-color-primary);
  }
}
@media (hover: hover) and (prefers-reduced-motion: reduce) {
  .k-avatar-group.is-hoverable > * + *,
  .k-avatar-group.is-hoverable .k-avatar {
    transition: none;
  }
}
</style>