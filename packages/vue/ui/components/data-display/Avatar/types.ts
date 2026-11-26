import type { CSSProperties, Component, VNodeChild } from 'vue';
import type { KSize } from '../../../utils/size';

export type KAvatarSize = KSize | number;
export type KAvatarShape = 'circle' | 'square';
export type KAvatarPart = 'root' | 'image' | 'fallback' | 'text' | 'icon';
export type KAvatarGroupPart = 'root' | 'extra';

export interface KAvatarProps {
  src?: string;
  srcset?: string;
  alt?: string;
  /** 图标组件；也可用 #icon 插槽 */
  icon?: Component;
  /** 没有图片/图标时的文字；缺省取 alt 首字符 */
  text?: string;
  size?: KAvatarSize;
  shape?: KAvatarShape;
  /** 图片裁切方式 */
  fit?: CSSProperties['objectFit'];
  /** 自定义底色（16 进制或 CSS 颜色）；有图片时不生效 */
  color?: string;
  bordered?: boolean;
  classNames?: Partial<Record<KAvatarPart, string>>;
  styles?: Partial<Record<KAvatarPart, CSSProperties>>;
}

export interface KAvatarGroupProps {
  /** 最多展示几个；0 = 不限制 */
  maxCount?: number;
  /** 子 Avatar 的默认尺寸 */
  size?: KAvatarSize;
  /** 子 Avatar 的默认形状 */
  shape?: KAvatarShape;
  /** 叠放间距，负值 = 重叠 */
  gap?: number;
  bordered?: boolean;
}

export interface KAvatarGroupRenderScope {
  maxCount: number;
  count: number;
  overflow: number;
  size?: KAvatarSize;
  shape?: KAvatarShape;
  slots: { default?: () => VNodeChild };
}