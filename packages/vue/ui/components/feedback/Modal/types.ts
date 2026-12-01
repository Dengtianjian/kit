import type { Ref, VNode } from 'vue';
import type { useSlots } from 'vue';
import type { KModalPlacement, KModalSize } from './service';

/** headless scope：#render 插槽 / render prop 闭包参数；绑定包 spread 到自绘节点才继承逻辑 */
export interface KModalRenderScope {
  open: boolean;
  title: string | VNode | undefined;
  content: string | VNode | undefined;
  icon: string | VNode | undefined;
  /** 归一化后的 CSS 宽度值 */
  width: string;
  size: KModalSize;
  placement: KModalPlacement;
  mask: boolean;
  maskClosable: boolean;
  keyboard: boolean;
  closable: boolean;
  draggable: boolean;
  dragging: boolean;
  /** 原点测好、动画放行标记（自绘 dialog 的可见性门） */
  zoomed: boolean;
  teleportTarget: HTMLElement | string;
  dialogEl: Ref<HTMLElement | null>;
  /** 标题节点 id：dialogAttrs 的 aria-labelledby 指向它，自绘标题节点需绑定 */
  titleId: string;
  rootAttrs: Record<string, unknown>;
  maskAttrs: Record<string, unknown>;
  wrapAttrs: Record<string, unknown>;
  wrapOn: Record<string, (e: Event) => void>;
  /** width + 拖拽位移 + 动画原点变量（布局逻辑） */
  dialogAttrs: Record<string, unknown>;
  headerAttrs: Record<string, unknown>;
  headerOn: Record<string, (e: Event) => void>;
  triggerOn: Record<string, (e: Event) => void>;
  requestOpen: () => void;
  requestClose: (e: MouseEvent | KeyboardEvent) => void;
  /** beforeClose 异步守卫执行中（自绘可据此显示保存中/禁用关闭钮） */
  closing: boolean;
  /** 自绘退场动画结束后调用：复位 zoom 态 + 发 afterClose */
  onAfterLeave: () => void;
  slots: ReturnType<typeof useSlots>;
}