<template>
  <div
    class="k-tabbar-capsule"
    :class="{ 'is-fixed': fixed, 'has-safe-area': safeArea }"
  >
    <div
      v-if="$slots.accessory"
      class="k-tabbar-capsule__accessory"
      @click="$emit('accessoryClick', $event)"
    >
      <slot name="accessory" />
    </div>
    <KTabBar
      v-model:active="active"
      :items="items"
      :fixed="false"
      :safe-area="safeArea"
      mode="floating"
      :menu-variant="menuVariant"
      @change="(key, item) => $emit('change', key, item)"
      @child-click="(key, child, item) => $emit('childClick', key, child, item)"
    />
  </div>
</template>

<script setup lang="ts">
import KTabBar from './TabBar.vue';
import type { KTabBarChild, KTabBarItem } from './types';

defineOptions({ name: 'KTabBarCapsule' });

interface KTabBarCapsuleProps {
  items: KTabBarItem[];
  fixed?: boolean;
  safeArea?: boolean;
  menuVariant?: 'full' | 'bubble';
}

withDefaults(defineProps<KTabBarCapsuleProps>(), {
  fixed: false,
  safeArea: false,
  menuVariant: 'full',
});

const active = defineModel<string | undefined>('active', { default: undefined });

const emit = defineEmits<{
  change: [key: string, item: KTabBarItem];
  childClick: [key: string, child: KTabBarChild, item: KTabBarItem];
  accessoryClick: [event: MouseEvent];
}>();

defineSlots<{
  accessory?(): unknown;
}>();
</script>

<style>
.k-tabbar-capsule {
  display: flex;
  align-items: stretch;
  gap: var(--k-size-xxs);
  padding: 0 var(--k-size-sm) var(--k-size-sm);
}
.k-tabbar-capsule.is-fixed {
  position: fixed;
  inset-inline: 0;
  bottom: 0;
  z-index: var(--k-z-index-affix, 10);
}
.k-tabbar-capsule.has-safe-area {
  padding-bottom: calc(env(safe-area-inset-bottom, 0px) + var(--k-size-sm));
}
.k-tabbar-capsule .k-tabbar.is-floating {
  flex: 1;
  width: auto;
  min-width: 0;
  margin: 0;
}
/* 条目不再撑高：胶囊高度由左侧悬浮球决定，激活前后保持一致 */
.k-tabbar-capsule .k-tabbar__item {
  min-height: 0;
  padding-block: 0;
  justify-content: center;
}
.k-tabbar-capsule__accessory {
  flex: none;
}
</style>