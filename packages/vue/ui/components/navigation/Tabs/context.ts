import type { Component, ComputedRef, InjectionKey, VNodeChild } from 'vue';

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
}

export interface KTabPaneContext {
  active: ComputedRef<boolean>;
  tabId: string;
  paneId: string;
}

export const K_TAB_PANE_KEY: InjectionKey<KTabPaneContext> = Symbol('k-tab-pane');