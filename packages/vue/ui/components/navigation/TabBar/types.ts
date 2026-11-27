import type { Component, VNodeChild } from 'vue';

export type KTabBarPart =
  | 'root'
  | 'item'
  | 'itemActive'
  | 'icon'
  | 'label'
  | 'badge';

export interface KTabBarChild {
  key: string;
  title?: VNodeChild;
  icon?: Component;
  /** 子项图标颜色；缺省跟随文字颜色 */
  iconColor?: string;
  disabled?: boolean;
}

export interface KTabBarItemRenderScope {
  item: KTabBarItem;
  index: number;
  active: boolean;
}

export interface KTabBarItem {
  key: string;
  title?: VNodeChild;
  /** 选中态文案；缺省沿用 title */
  activeTitle?: VNodeChild;
  icon?: Component;
  /** 选中态图标；缺省沿用 icon */
  activeIcon?: Component;
  /** 仅图标时的读屏名；不传则由标题内容提供 */
  ariaLabel?: string;
  /** 点击后在上方展开的子项 */
  children?: KTabBarChild[];
  /** true = 红点；其余按文本展示 */
  badge?: string | number | boolean;
  disabled?: boolean;
  /** 点击回弹；缺省跟随 KTabBar.bounce */
  bounce?: boolean;
  /** 选中时隐藏文案或图标；缺省跟随 KTabBar.activeHide */
  activeHide?: 'label' | 'icon';
  /** 自定义单项外观；提供后替换默认的图标 / 文案 / 角标 */
  render?: (scope: KTabBarItemRenderScope) => VNodeChild;
}