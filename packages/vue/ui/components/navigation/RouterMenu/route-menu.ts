import type { RouteRecordRaw } from 'vue-router';
import type { KRouterMenuFilter, KRouterMenuItem, KRouteMenuMeta } from './types';

type RouteMeta = {
  title?: string;
  icon?: unknown;
  hidden?: boolean;
  order?: number;
  disabled?: boolean;
  menu?: false | KRouteMenuMeta;
} & Record<string, unknown>;

function metaOf(route: RouteRecordRaw): RouteMeta {
  return (route.meta ?? {}) as RouteMeta;
}

function menuOf(route: RouteRecordRaw): KRouteMenuMeta | undefined | false {
  return metaOf(route).menu;
}

function resolvePath(parentPath: string, path: string): string {
  if (!path) return parentPath;
  if (path.startsWith('/') || isExternal(path)) return path;
  return `${parentPath}/${path}`.replace(/\/{2,}/g, '/');
}

function isExternal(path: string): boolean {
  return /^(https?:)?\/\//i.test(path);
}

function findRoute(routes: RouteRecordRaw[], name: string | number): RouteRecordRaw | undefined {
  for (const route of routes) {
    if (route.name != null && String(route.name) === String(name)) return route;
    const hit = findRoute((route.children ?? []) as RouteRecordRaw[], name);
    if (hit) return hit;
  }
  return undefined;
}

/**
 * 从 `router.getRoutes()` 的拍平结果里还原顶层路由。
 * 父记录已经带着 children，子记录会重复出现，按「作为别人的 child 出现过」剔掉。
 */
export function topLevelRoutes(records: RouteRecordRaw[]): RouteRecordRaw[] {
  const childNames = new Set<string>();
  const collect = (routes: RouteRecordRaw[]) => {
    routes.forEach(route => {
      if (route.name != null) childNames.add(String(route.name));
      if (route.children) collect(route.children as RouteRecordRaw[]);
    });
  };
  records.forEach(route => collect((route.children ?? []) as RouteRecordRaw[]));

  return records.filter(route => route.name == null || !childNames.has(String(route.name)));
}

function buildRoutes(routes: RouteRecordRaw[], basePath: string, filter: KRouterMenuFilter): KRouterMenuItem[] {
  const ordered = routes
    .map((route, index) => {
      const meta = metaOf(route);
      const menu = menuOf(route);
      return { route, order: (menu && menu !== false ? (menu.order ?? menu.index) : undefined) ?? meta.order ?? index };
    })
    .sort((a, b) => a.order - b.order);

  const out: KRouterMenuItem[] = [];

  ordered.forEach(({ route }) => {
    const meta = metaOf(route);
    const menu = menuOf(route);
    if (menu === false || menu?.hidden || menu?.show === false || meta.hidden) return;

    const path = resolvePath(basePath, route.path);
    const children = (route.children ?? []) as RouteRecordRaw[];
    let matchedLevel = true;

    if (filter.level !== undefined && filter.level !== null) {
      const levels = Array.isArray(filter.level) ? filter.level : [filter.level];
      matchedLevel = menu?.level !== undefined && levels.includes(menu.level);
      if (!matchedLevel) {
        if (children.length) out.push(...buildRoutes(children, path, filter));
        return;
      }
    }

    /* 没有 meta.menu、没有 name / title 的路由只是分组容器，子级摊平到当前层 */
    if (!menu && route.name == null && !meta.title && children.length) {
      out.push(...buildRoutes(children, path, filter));
      return;
    }

    const item: KRouterMenuItem = {
      key: String(menu?.key ?? route.name ?? path),
      label: menu?.label || meta.title || route.name?.toString() || path,
      icon: (menu?.icon ?? meta.icon) as KRouterMenuItem['icon'],
      disabled: menu?.disabled ?? meta.disabled,
      danger: menu?.danger,
      extra: menu?.extra,
      type: menu?.type,
    };

    const nested =
      children.length && filter.includeChildren !== false
        ? buildRoutes(children, path, filter.level != null ? { includeChildren: filter.includeChildren } : filter)
        : [];

    if (nested.length) item.children = nested;
    else item.to = route.name != null ? { name: route.name } : path;

    out.push(item);
  });

  return out;
}

/**
 * 路由表 → 菜单项。
 * - `filter.name` 从该父级的 children 开始取；
 * - `filter.level` 只取 meta.menu.level 命中的层级，命中项的子树完整保留；
 * - `filter.includeChildren = false` 剥掉子级。
 */
export function buildMenusFromRoutes(routes: RouteRecordRaw[], filter: KRouterMenuFilter = {}): KRouterMenuItem[] {
  if (filter.name !== undefined && filter.name !== null && String(filter.name) !== '') {
    const parent = findRoute(routes, filter.name);
    if (!parent) return [];
    return buildRoutes((parent.children ?? []) as RouteRecordRaw[], resolvePath('', parent.path), {
      ...filter,
      name: undefined,
    });
  }

  return buildRoutes(routes, '', filter);
}

/**
 * 手写菜单 → 可交给 KMenu 的菜单项。
 * 子级相对 `path` 会按父级补齐；外部地址转成 href + external。
 */
export function buildMenusFromOptions(menus: KRouterMenuItem[], parentPath = ''): KRouterMenuItem[] {
  return menus.map((menu, index) => {
    const { children, path: rawPath = '', ...rest } = menu;
    const path = rawPath ? resolvePath(parentPath, rawPath) : '';
    const item: KRouterMenuItem = {
      ...rest,
      key: String(menu.key ?? (path || `menu-${index}`)),
    };

    if (children?.length) {
      item.children = buildMenusFromOptions(children, path);
    } else if (!item.to && !item.href && path) {
      if (isExternal(path)) {
        item.href = path;
        item.external = true;
      } else {
        item.to = path;
      }
    }

    return item;
  });
}

/** 把菜单项压平，供激活项计算 */
export function flattenMenuItems(items: KRouterMenuItem[]): KRouterMenuItem[] {
  const out: KRouterMenuItem[] = [];
  const walk = (list: KRouterMenuItem[]) => {
    list.forEach(item => {
      out.push(item);
      if (item.children) walk(item.children);
    });
  };
  walk(items);
  return out;
}