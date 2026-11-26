import type { Component, VNodeChild } from 'vue';
import type { RouteLocationRaw } from 'vue-router';

export type KMenuMode = 'vertical' | 'horizontal' | 'inline';
export type KMenuSubmenuTrigger = 'hover' | 'click';
export type KMenuSize = 'sm' | 'md' | 'lg';
export type KMenuPart =
  | 'root'
  | 'item'
  | 'itemActive'
  | 'itemDanger'
  | 'icon'
  | 'label'
  | 'submenu'
  | 'submenuActive'
  | 'arrow'
  | 'subList'
  | 'popup'
  | 'divider'
  | 'group'
  | 'groupTitle'
  | 'groupList'
  | 'extra'
  | 'overflow';

export interface KMenuItem {
  key: string;
  label?: VNodeChild;
  /** group 渲染标题 + 平铺 children，不可选、不展开 */
  type?: 'group';
  icon?: Component;
  disabled?: boolean;
  danger?: boolean;
  /** 在本项前插入分隔线（首项忽略） */
  divided?: boolean;
  /** 路由目标；优先于 href */
  to?: RouteLocationRaw | string;
  href?: string;
  external?: boolean;
  /** 本项子菜单的展开方式：默认跟随菜单，popup 改为弹层显示 */
  submenuMode?: 'inline' | 'popup';
  /** 本项弹层触发方式；默认跟随菜单，建议整菜单统一避免混用 */
  submenuTrigger?: 'hover' | 'click';
  /** 行尾附加内容（数量、状态点等） */
  extra?: VNodeChild;
  /** 原生 title 提示；折叠态缺省用文字标题 */
  title?: string;
  children?: KMenuItem[];
}