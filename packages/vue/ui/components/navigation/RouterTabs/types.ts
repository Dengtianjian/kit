import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router';
import type { KTabsItem } from '../Tabs/context';

/** 路由页签：在 KTabsItem 基础上增加路由归属与跳转目标 */
export interface KRouterTabItem extends KTabsItem {
  /** 额外归到该页签的路由名，或自行判断（子路由归父页签） */
  match?: string[] | ((route: RouteLocationNormalizedLoaded) => boolean);
  /** 点击跳转目标；缺省 `{ name: key }` */
  to?: RouteLocationRaw;
}

export type KRouterTabsMode = 'push' | 'replace';