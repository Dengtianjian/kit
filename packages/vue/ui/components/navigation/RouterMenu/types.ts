import type { Component, VNodeChild } from 'vue';
import type { RouteLocationNormalizedLoaded } from 'vue-router';
import type { KMenuItem } from '../Menu/types';

/** 路由菜单项：在 KMenuItem 基础上增加相对路径与路由归属 */
export interface KRouterMenuItem extends Omit<KMenuItem, 'children'> {
  /** 相对父级的路径；没有 to / href 时据此生成链接 */
  path?: string;
  /** 除 key 外额外视为该菜单项的路由名，或自行判断（子路由归父项） */
  match?: string[] | ((route: RouteLocationNormalizedLoaded) => boolean);
  children?: KRouterMenuItem[];
}

/** 路由转菜单时的筛选项 */
export interface KRouterMenuFilter {
  /** 从这个父级路由的 children 开始取 */
  name?: string | number;
  /** 只取 meta.menu.level 命中的层级 */
  level?: number | number[];
  /** false 时剥掉子级，只保留当前一层 */
  includeChildren?: boolean;
}

/** 路由 meta.menu 约定；不写 meta.menu 时退回 meta.title / 路由名 */
export interface KRouteMenuMeta {
  label?: string;
  icon?: Component;
  key?: string;
  level?: number;
  order?: number;
  /** 兼容 index 排序写法；order 优先 */
  index?: number;
  show?: boolean;
  hidden?: boolean;
  disabled?: boolean;
  danger?: boolean;
  extra?: VNodeChild;
  type?: 'group';
}