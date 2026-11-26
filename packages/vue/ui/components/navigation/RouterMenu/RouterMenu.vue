<template>
  <KMenu
    v-bind="$attrs"
    :items="displayItems"
    :selected-keys="selectedKeys"
    v-model:open-keys="openKeys"
    @select="onSelect"
  >
    <template v-if="$slots.item" #item="slotProps">
      <slot name="item" v-bind="slotProps" />
    </template>
    <template v-if="$slots.icon" #icon="slotProps">
      <slot name="icon" v-bind="slotProps" />
    </template>
    <template v-if="$slots.label" #label="slotProps">
      <slot name="label" v-bind="slotProps" />
    </template>
    <template v-if="$slots.extra" #extra="slotProps">
      <slot name="extra" v-bind="slotProps" />
    </template>
    <template v-if="$slots.arrow" #arrow="slotProps">
      <slot name="arrow" v-bind="slotProps" />
    </template>
  </KMenu>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import type { RouteLocationRaw, RouteRecordRaw } from 'vue-router';
import KMenu from '../Menu/Menu.vue';
import {
  buildMenusFromOptions,
  buildMenusFromRoutes,
  flattenMenuItems,
  topLevelRoutes,
} from './route-menu';
import type { KRouterMenuFilter, KRouterMenuItem } from './types';

defineOptions({ name: 'KRouterMenu', inheritAttrs: false });

const props = withDefaults(
  defineProps<{
    /** 手写菜单；子级可只写相对 path */
    menus?: KRouterMenuItem[];
    /** 路由表；不传 menus 时生效，缺省取当前 router 的顶层路由 */
    routes?: RouteRecordRaw[];
    filter?: KRouterMenuFilter;
    /** 点击菜单项的跳转方式 */
    routerMode?: 'push' | 'replace';
  }>(),
  { menus: undefined, routes: undefined, filter: undefined, routerMode: 'push' },
);

const emit = defineEmits<{
  select: [key: string, item: KRouterMenuItem];
}>();

const router = useRouter();
const revision = ref(0);

/* menus / routes / filter 支持原地修改，重建菜单项 */
watch(
  () => [props.menus, props.routes, props.filter],
  () => {
    revision.value += 1;
  },
  { deep: true },
);

const menuItems = computed<KRouterMenuItem[]>(() => {
  void revision.value;
  if (props.menus) return buildMenusFromOptions(props.menus);
  const records = (router.getRoutes() as unknown as { aliasOf?: unknown }[])
    .filter(record => !record.aliasOf) as unknown as RouteRecordRaw[];
  const routes = props.routes ?? topLevelRoutes(records);
  return buildMenusFromRoutes(routes, props.filter);
});

/* 导航由本组件负责，交给 KMenu 的项去掉 to，避免再渲染 RouterLink */
const displayItems = computed(() => stripTargets(menuItems.value));
const targets = computed(() => {
  const map = new Map<string, RouteLocationRaw | string>();
  flattenMenuItems(menuItems.value).forEach(item => {
    if (item.to != null) map.set(String(item.key), item.to);
  });
  return map;
});

function stripTargets(items: KRouterMenuItem[]): KRouterMenuItem[] {
  return items.map(item => {
    const next = { ...item };
    delete next.to;
    if (item.children) next.children = stripTargets(item.children);
    return next;
  });
}

const flatItems = computed(() => flattenMenuItems(menuItems.value));
const openKeys = ref<string[]>([]);

function findKeyPath(items: KRouterMenuItem[], key: string, trail: string[] = []): string[] | null {
  for (const item of items) {
    const next = [...trail, String(item.key)];
    if (String(item.key) === key) return next;
    if (item.children) {
      const found = findKeyPath(item.children, key, next);
      if (found) return found;
    }
  }
  return null;
}

/** 从 route.matched 最内层向外找，命中子路由时父项自然跟着高亮 */
function resolveActiveKey(): string | undefined {
  const route = router.currentRoute.value;

  for (let index = route.matched.length - 1; index >= 0; index -= 1) {
    const record = route.matched[index];
    if (!record) continue;
    const name = record.name != null ? String(record.name) : '';

    for (const item of flatItems.value) {
      const key = String(item.key);
      if (
        (name && key === name) ||
        (record.path && key === record.path) ||
        key === route.fullPath
      ) {
        return key;
      }

      const match = item.match;
      if (typeof match === 'function') {
        if (match(route)) return key;
      } else if (Array.isArray(match) && name && match.includes(name)) {
        return key;
      }
    }
  }

  return undefined;
}

/** 首次渲染就按当前路由取激活项 */
const activeKey = ref(resolveActiveKey() ?? '');
const selectedKeys = computed(() => (activeKey.value ? [activeKey.value] : []));

function syncActive() {
  const key = resolveActiveKey();
  if (key !== undefined) activeKey.value = key;
}

function onSelect(key: string, item: KRouterMenuItem) {
  emit('select', key, item);
  if (item.href) return;

  const target = targets.value.get(String(key));
  if (target == null) return;

  const navigation = props.routerMode === 'replace' ? router.replace(target) : router.push(target);
  Promise.resolve(navigation).catch(() => {});
}

watch(
  () => [
    flatItems.value,
    router.currentRoute.value.fullPath,
    String(router.currentRoute.value.name ?? ''),
  ],
  syncActive,
  { immediate: true },
);

watch(
  [menuItems, activeKey],
  () => {
    const path = findKeyPath(menuItems.value, activeKey.value);
    const ancestors = path?.slice(0, -1) ?? [];
    if (!ancestors.length) return;
    openKeys.value = [...new Set([...openKeys.value, ...ancestors])];
  },
  { immediate: true },
);
</script>