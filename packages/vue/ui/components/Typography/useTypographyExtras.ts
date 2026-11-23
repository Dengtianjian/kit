import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties, Ref } from 'vue';

export interface KTypographyCopyableConfig {
  /** 复制文本；缺省取内容区 textContent */
  text?: string | (() => string);
  /** [复制提示, 已复制提示]；false = 不显示 tooltip */
  tooltips?: [string, string] | false;
  /** 触发方式：icon = 仅按钮；text = 仅点击文字；both = 两者（默认） */
  trigger?: 'icon' | 'text' | 'both';
  onCopy?: (text: string) => void;
}
export type KTypographyCopyable = boolean | KTypographyCopyableConfig;

export interface KTypographyEllipsisConfig {
  /** 行数；缺省 1（单行省略） */
  rows?: number;
  /** 显示展开/收起操作 */
  expandable?: boolean;
  /** 受控展开态 */
  expanded?: boolean;
  /** 非受控初始展开态 */
  defaultExpanded?: boolean;
  /** 操作文案；函数按当前展开态返回 */
  symbol?: string | ((expanded: boolean) => string);
  onExpand?: (expanded: boolean) => void;
}
export type KTypographyEllipsis = boolean | KTypographyEllipsisConfig;

function writeClipboard(text: string) {
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text);
  }
  return new Promise<void>((resolve, reject) => {
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand('copy');
      area.remove();
      ok ? resolve() : reject(new Error('copy failed'));
    } catch (error) {
      reject(error);
    }
  });
}

export function useTypographyCopy(opts: {
  copyable: () => KTypographyCopyable | undefined;
  getText: () => string;
  onCopy?: (text: string) => void;
}) {
  const config = computed<KTypographyCopyableConfig | null>(() => {
    const value = opts.copyable();
    if (!value) return null;
    return typeof value === 'object' ? value : {};
  });
  const copied = ref(false);
  let timer: ReturnType<typeof setTimeout> | undefined;

  const tooltips = computed<[string, string] | false>(() => {
    if (config.value?.tooltips === false) return false;
    return config.value?.tooltips ?? ['复制', '已复制'];
  });

  async function copy() {
    const cfg = config.value;
    if (!cfg) return;
    const text =
      typeof cfg.text === 'function' ? cfg.text() : cfg.text ?? opts.getText();
    await writeClipboard(text).catch(() => {});
    copied.value = true;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      copied.value = false;
      timer = undefined;
    }, 3000);
    cfg.onCopy?.(text);
    opts.onCopy?.(text);
  }

  onBeforeUnmount(() => {
    if (timer) clearTimeout(timer);
  });

  return {
    copyable: computed(() => Boolean(config.value)),
    showIcon: computed(() => Boolean(config.value) && config.value?.trigger !== 'text'),
    textTrigger: computed(() => Boolean(config.value) && config.value?.trigger !== 'icon'),
    copied,
    tooltips,
    copy,
  };
}

export function useTypographyEllipsis(opts: {
  ellipsis: () => KTypographyEllipsis | undefined;
  contentRef: Ref<HTMLElement | undefined>;
  onExpand?: (expanded: boolean) => void;
}) {
  const config = computed<KTypographyEllipsisConfig | null>(() => {
    const value = opts.ellipsis();
    if (!value) return null;
    return typeof value === 'object' ? value : {};
  });

  const rows = computed(() => Math.max(1, Math.round(config.value?.rows ?? 1)));
  const expandable = computed(() => Boolean(config.value?.expandable));
  const controlled = computed(() => config.value?.expanded !== undefined);
  const innerExpanded = ref(Boolean(config.value?.defaultExpanded));
  const expanded = computed(() =>
    controlled.value ? Boolean(config.value?.expanded) : innerExpanded.value,
  );
  const canOverflow = ref(false);

  const showAction = computed(
    () => expandable.value && (canOverflow.value || expanded.value),
  );

  const symbol = computed(() => {
    const raw = config.value?.symbol;
    if (typeof raw === 'function') return raw(expanded.value);
    return raw || (expanded.value ? '收起' : '展开');
  });

  const contentClass = computed(() => {
    if (!config.value || expanded.value) return null;
    return rows.value > 1 ? 'is-ellipsis-multiline' : 'is-ellipsis-single';
  });

  const contentStyle = computed<CSSProperties | undefined>(() => {
    if (!config.value || rows.value <= 1) return undefined;
    return { '--k-typography-ellipsis-rows': String(rows.value) } as CSSProperties;
  });

  function measure() {
    const el = opts.contentRef.value;
    if (!config.value || !el) return;
    if (expanded.value) {
      canOverflow.value = true;
      return;
    }
    canOverflow.value = rows.value > 1
      ? el.scrollHeight > el.clientHeight + 1
      : el.scrollWidth > el.clientWidth + 1;
  }

  function toggle() {
    const next = !expanded.value;
    if (!controlled.value) innerExpanded.value = next;
    config.value?.onExpand?.(next);
    opts.onExpand?.(next);
    nextTick(measure);
  }

  let observer: ResizeObserver | undefined;

  onMounted(() => {
    nextTick(measure);
    if (typeof ResizeObserver !== 'undefined' && opts.contentRef.value) {
      observer = new ResizeObserver(() => measure());
      observer.observe(opts.contentRef.value);
    }
  });

  watch([expanded, rows, config], () => nextTick(measure));

  onBeforeUnmount(() => {
    observer?.disconnect();
    observer = undefined;
  });

  return {
    expanded,
    expandable,
    showAction,
    symbol,
    contentClass,
    contentStyle,
    toggle,
    measure,
  };
}

/** 点击内容区时是否应触发展开/复制：排除操作区、交互元素与文本选区 */
export function isTypographyClickableTarget(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (!target) return false;
  if (
    target.closest(
      '.k-typography-actions, button, a, input, textarea, select, [contenteditable="true"]',
    )
  ) {
    return false;
  }
  const selection = typeof window !== 'undefined' ? window.getSelection()?.toString() : '';
  return !selection;
}