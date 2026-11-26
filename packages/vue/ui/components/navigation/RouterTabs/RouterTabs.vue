<template>
  <KTabs
    v-bind="$attrs"
    :items="items"
    :active="activeKey"
    @change="navigate"
  >
    <template v-if="$slots.label" #label="slotProps">
      <slot name="label" v-bind="slotProps" />
    </template>
    <template v-if="$slots.content" #content="slotProps">
      <slot name="content" v-bind="slotProps" />
    </template>
    <template v-if="$slots.prefix" #prefix>
      <slot name="prefix" />
    </template>
    <template v-if="$slots.suffix" #suffix>
      <slot name="suffix" />
    </template>
    <template v-if="$slots.leftExtra" #leftExtra>
      <slot name="leftExtra" />
    </template>
    <template v-if="$slots.rightExtra" #rightExtra>
      <slot name="rightExtra" />
    </template>
    <template v-if="$slots.extra" #extra>
      <slot name="extra" />
    </template>
  </KTabs>
</template>

<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import KTabs from '../Tabs/Tabs.vue';
import type { KRouterTabItem, KRouterTabsMode } from './types';

defineOptions({ name: 'KRouterTabs', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    items: KRouterTabItem[];
    /** 点击页签的跳转方式 */
    routerMode?: KRouterTabsMode;
  }>(),
  { routerMode: 'push' },
);

const emit = defineEmits<{
  'update:active': [key: string | number];
  change: [key: string | number];
}>();

const router = useRouter();
let initialized = false;

function itemKey(item: KRouterTabItem, index: number): string | number {
  return (item.name ?? item.key ?? index) as string | number;
}

function findTabByRoute(): KRouterTabItem | undefined {
  const route = router.currentRoute.value;

  for (let index = route.matched.length - 1; index >= 0; index -= 1) {
    const record = route.matched[index];
    if (!record) continue;
    const name = record.name != null ? String(record.name) : String(record.path ?? '');

    for (let itemIndex = 0; itemIndex < props.items.length; itemIndex += 1) {
      const item = props.items[itemIndex]!;
      if (String(itemKey(item, itemIndex)) === name) return item;

      const match = item.match;
      if (typeof match === 'function') {
        if (match(route)) return item;
      } else if (Array.isArray(match) && match.includes(name)) {
        return item;
      }
    }
  }

  return undefined;
}

/** 首次渲染就按当前路由取激活项 */
function resolveRouteKey(): string | number | undefined {
  const tab = findTabByRoute();
  return tab ? itemKey(tab, props.items.indexOf(tab)) : undefined;
}

const activeKey = ref<string | number | undefined>(resolveRouteKey());

/** 未命中页签的临时路由保持上一个激活项 */
function syncFromRoute() {
  const key = resolveRouteKey();
  if (key === undefined || key === activeKey.value) return;

  activeKey.value = key;
  if (initialized) {
    emit('update:active', key);
    emit('change', key);
  }
}

/* 根路径下 fullPath 可能不变，name 一起纳入才能命中首次解析 */
watch(
  () => `${router.currentRoute.value.fullPath}\u0000${String(router.currentRoute.value.name ?? '')}`,
  syncFromRoute,
);
/* 只看 key / match / to，避免深遍历 VNode 类型的 label */
watch(
  () => props.items.map((item, index) => [itemKey(item, index), item.match, item.to]),
  syncFromRoute,
  { deep: true },
);

syncFromRoute();
onMounted(() => {
  syncFromRoute();
  initialized = true;
});

function navigate(key: string | number) {
  if (key === activeKey.value) return;

  const index = props.items.findIndex((item, itemIndex) => String(itemKey(item, itemIndex)) === String(key));
  const target = (index >= 0 ? props.items[index]!.to : undefined) ?? { name: String(key) };
  const navigation = props.routerMode === 'replace' ? router.replace(target) : router.push(target);

  /* 被导航守卫拦下时保持当前页签 */
  Promise.resolve(navigation).catch(() => {});
}
</script>