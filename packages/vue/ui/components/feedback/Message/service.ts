import { ref } from 'vue';
import type { CSSProperties, VNode, VNodeChild } from 'vue';
import type { KSize } from '../../../utils/size';

/**
 * message 实例 API（挂 useKApp().message，无全局静态）。
 * 队列 = 响应式数组，渲染在 KApp 内挂载的 <MessageHolder>；时长为秒，0 = 不自动关。
 */

export type KMessageType = 'info' | 'success' | 'error' | 'warning' | 'loading';
export type KMessageSize = Extract<KSize, 'sm' | 'md' | 'lg'>;

export type KMessagePart = 'root' | 'icon' | 'content';

export interface KMessageRenderScope {
  content: string | VNode;
  type: KMessageType;
  icon?: string | VNode | null;
  size: KMessageSize;
  /** 手动关闭当前这条（仍走 onClose/计时清理） */
  close: () => void;
}

export interface KMessageConfig {
  content: string | VNode;
  /** 自动关闭秒数；0 = 常驻（默认 3） */
  duration?: number;
  type?: KMessageType;
  /** 尺寸：字号、内边距、图标同步缩放 */
  size?: KMessageSize;
  /** 覆盖类型图标；null = 无图标 */
  icon?: string | VNode | null;
  /** 同 key 复用一条（更新内容而非叠加） */
  key?: string;
  /** 自定义消息内容渲染（保留外层 role/计时/队列） */
  render?: (scope: KMessageRenderScope) => VNodeChild;
  classNames?: Partial<Record<KMessagePart, string>>;
  styles?: Partial<Record<KMessagePart, CSSProperties>>;
  onClose?: () => void;
}

export interface KMessageHandle {
  destroy: () => void;
}

export type KMessagePromiseContent = string | VNode | Omit<KMessageConfig, 'type'>;

export interface KMessagePromiseConfig {
  /** loading 文案/配置；缺省「加载中…」（loading 恒为常驻，结果落定时原地更新） */
  loading?: KMessagePromiseContent;
  /** 成功文案/配置；缺省「操作成功」 */
  success?: KMessagePromiseContent;
  /** 失败文案/配置；函数形态接收原始异常 */
  error?: KMessagePromiseContent | ((error: unknown) => KMessagePromiseContent);
  /** 结果提示停留秒数（0 = 常驻）；缺省 3 */
  duration?: number;
  /** 复用 key：loading → 结果同一条；缺省内部生成 */
  key?: string;
}

export interface KMessageApi {
  open: (config: KMessageConfig | string) => KMessageHandle;
  info: (content: string | VNode | Omit<KMessageConfig, 'type'>, duration?: number, onClose?: () => void) => KMessageHandle;
  success: (content: string | VNode | Omit<KMessageConfig, 'type'>, duration?: number, onClose?: () => void) => KMessageHandle;
  error: (content: string | VNode | Omit<KMessageConfig, 'type'>, duration?: number, onClose?: () => void) => KMessageHandle;
  warning: (content: string | VNode | Omit<KMessageConfig, 'type'>, duration?: number, onClose?: () => void) => KMessageHandle;
  loading: (content: string | VNode | Omit<KMessageConfig, 'type'>, duration?: number, onClose?: () => void) => KMessageHandle;
  /** 包装异步任务：loading → success/error 同 key 原地更新，返回原任务结果并透传异常 */
  promise: <T>(task: Promise<T> | (() => Promise<T>), config?: KMessagePromiseConfig) => Promise<T>;
  destroy: (key: string) => void;
  destroyAll: () => void;
}

export interface KMessageHolderItem {
  id: number;
  key?: string;
  type: KMessageType;
  content: string | VNode;
  size: KMessageSize;
  icon?: string | VNode | null;
  duration: number;
  render?: (scope: KMessageRenderScope) => VNodeChild;
  classNames?: Partial<Record<KMessagePart, string>>;
  styles?: Partial<Record<KMessagePart, CSSProperties>>;
  onClose?: () => void;
}

export interface KMessageService {
  api: KMessageApi;
  items: { value: KMessageHolderItem[] };
  remove: (item: KMessageHolderItem) => void;
}

function normalizeArg(
  arg: string | VNode | Omit<KMessageConfig, 'type'>,
  duration?: number,
  onClose?: () => void,
  type?: KMessageType,
): KMessageConfig {
  if (typeof arg === 'string' || typeof arg === 'object' && 'shapeFlag' in (arg as VNode)) {
    return { content: arg as string | VNode, duration, onClose, type };
  }
  return { ...(arg as Omit<KMessageConfig, 'type'>), duration: (arg as KMessageConfig).duration ?? duration, type };
}

export function createMessageService(): KMessageService {
  const items = ref<KMessageHolderItem[]>([]);
  let seq = 0;

  function remove(item: KMessageHolderItem) {
    items.value = items.value.filter((x) => x.id !== item.id);
    item.onClose?.();
  }

  function open(config: KMessageConfig): KMessageHandle {
    const item: KMessageHolderItem = {
      id: ++seq,
      key: config.key,
      type: config.type ?? 'info',
      content: config.content,
      size: config.size ?? 'md',
      icon: config.icon,
      duration: config.duration ?? 3,
      render: config.render,
      classNames: config.classNames,
      styles: config.styles,
      onClose: config.onClose,
    };
    if (config.key) {
      const existing = items.value.find((x) => x.key === config.key);
      if (existing) {
        items.value = items.value.map((x) => (x === existing ? { ...item, id: x.id } : x));
        return { destroy: () => remove(existing) };
      }
    }
    items.value = [...items.value, item];
    return { destroy: () => remove(item) };
  }

  let promiseSeq = 0;

  function toConfig(content: KMessagePromiseContent, type: KMessageType, key: string, duration: number): KMessageConfig {
    if (typeof content === 'string' || typeof content === 'object' && 'shapeFlag' in (content as VNode)) {
      return { content: content as string | VNode, type, key, duration };
    }
    const base = content as Omit<KMessageConfig, 'type'>;
    return { ...base, type, key, duration: base.duration ?? duration };
  }

  async function promise<T>(
    task: Promise<T> | (() => Promise<T>),
    config: KMessagePromiseConfig = {},
  ): Promise<T> {
    const key = config.key ?? `k-message-promise-${++promiseSeq}`;
    const duration = config.duration ?? 3;
    open(toConfig(config.loading ?? '加载中…', 'loading', key, 0));
    try {
      const value = await (typeof task === 'function' ? task() : task);
      open(toConfig(config.success ?? '操作成功', 'success', key, duration));
      return value;
    } catch (error) {
      const raw = typeof config.error === 'function' ? config.error(error) : config.error ?? '操作失败';
      open(toConfig(raw, 'error', key, duration));
      throw error;
    }
  }

  const api: KMessageApi = {
    open: (config) => open(typeof config === 'string' ? { content: config } : config),
    info: (a, d, c) => open(normalizeArg(a, d, c, 'info')),
    success: (a, d, c) => open(normalizeArg(a, d, c, 'success')),
    error: (a, d, c) => open(normalizeArg(a, d, c, 'error')),
    warning: (a, d, c) => open(normalizeArg(a, d, c, 'warning')),
    loading: (a, d, c) => open(normalizeArg(a, d, c, 'loading')),
    promise,
    destroy: (key) => {
      const hit = items.value.find((x) => x.key === key);
      if (hit) remove(hit);
    },
    destroyAll: () => {
      items.value = [];
    },
  };

  return { api, items, remove };
}
