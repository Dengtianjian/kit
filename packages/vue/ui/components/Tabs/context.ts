import type { Component, ComputedRef, InjectionKey, VNodeChild } from 'vue';
import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router';

export type KTabsType = 'line' | 'card' | 'simple' | 'segment';
export type KTabsPlacement = 'top' | 'bottom' | 'left' | 'right';
export type KTabsSize = 'sm' | 'md' | 'lg';
export type KTabsAlign =
  | 'left'
  | 'center'
  | 'right'
  | 'space-between'
  | 'space-around'
  | 'space-evenly';
export type KTabsPart =
  | 'root'
  | 'nav'
  | 'scroller'
  | 'list'
  | 'tab'
  | 'tabActive'
  | 'close'
  | 'content'
  | 'extra'
  | 'prefix'
  | 'suffix'
  | 'leftExtra'
  | 'rightExtra'
  | 'ink'
  | 'add'
  | 'scrollButton';
export type KTabPanePart = 'root';

/** 不用 KTabPane 时的页签数据；name 缺省取 key，再缺省取序号 */
export interface KTabsItem {
  name?: string | number;
  key?: string | number;
  label?: VNodeChild;
  icon?: Component;
  disabled?: boolean;
  closable?: boolean;
  /** router 模式：额外视为该页签的路由名，或自行判断（子路由归父页签） */
  match?: string[] | ((route: RouteLocationNormalizedLoaded) => boolean);
  /** router 模式：点击跳转的目标，缺省 `{ name }` */
  to?: RouteLocationRaw;
}

export interface KTabPaneContext {
  active: ComputedRef<boolean>;
  tabId: string;
  paneId: string;
}

export const K_TAB_PANE_KEY: InjectionKey<KTabPaneContext> = Symbol('k-tab-pane');