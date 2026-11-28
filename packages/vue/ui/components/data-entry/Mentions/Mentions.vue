<template>
  <template v-if="hasCustomRender">
    <slot v-if="$slots.render" name="render" v-bind="renderScope" />
    <component v-else :is="renderPropOutlet" />
  </template>
  <span
    v-else
    ref="rootEl"
    v-bind="rootAttrs"
    class="k-mentions"
    :class="classNames?.root"
    :style="styles?.root"
  >
    <slot
      v-if="$slots.trigger"
      name="trigger"
      :value="model"
      :attrs="triggerAriaAttrs"
      :focus="focusTrigger"
    />
    <KInput
      v-else
      ref="inputRef"
      class="k-mentions__control"
      :class="classNames?.textarea"
      :style="styles?.textarea"
      type="textarea"
      :model-value="model"
      :rows="rows"
      :placeholder="placeholder"
      :disabled="disabled"
      :readonly="readonly"
      :maxlength="maxlength"
      :size="size"
      :status="effectiveStatus"
      :variant="resolvedVariant"
    />
    <Teleport :to="teleportTarget" defer>
      <Transition name="k-mentions-drop">
        <div
          v-if="open"
          ref="popupEl"
          v-bind="popupAttrs"
          class="k-mentions__popup"
          :class="classNames?.popup"
          :style="[popupStyle, styles?.popup]"
        >
          <div v-if="$slots.header" class="k-mentions__header" :class="classNames?.header" :style="styles?.header">
            <slot name="header" />
          </div>
          <span
            ref="listEl"
            class="k-mentions__list k-scrollbar"
            :class="classNames?.list"
            :style="styles?.list"
            v-on="listOn"
          >
            <span
              v-if="!filteredOptions.length"
              class="k-mentions__empty"
              :class="classNames?.empty"
              :style="styles?.empty"
            >{{ isLoading ? '加载中…' : notFoundContent }}</span>
            <template v-else-if="virtualActive">
              <span class="k-mentions__virtual" :style="{ height: `${virtualLayout.total}px` }">
                <span
                  v-for="item in virtualWindow"
                  :key="item.index"
                  class="k-mentions__vrow"
                  :data-vrow-index="item.index"
                  :style="{ transform: `translateY(${item.top}px)` }"
                >
                  <span
                    v-bind="optionAttrs(item.option, item.index)"
                    class="k-mentions__option"
                    :class="[
                      { 'is-active': item.index === activeIndex, 'is-disabled': item.option.disabled },
                      classNames?.option,
                    ]"
                    :style="styles?.option"
                    v-on="optionOn(item.option, item.index)"
                  >
                    <slot name="option" :option="item.option" :active="item.index === activeIndex">
                      <span class="k-mentions__option-label">{{ item.option.label }}</span>
                      <span v-if="item.option.value !== item.option.label" class="k-mentions__option-value">{{ item.option.value }}</span>
                    </slot>
                  </span>
                </span>
              </span>
            </template>
            <template v-else>
              <span
                v-for="(option, i) in filteredOptions"
                :key="String(option.value)"
                v-bind="optionAttrs(option, i)"
                class="k-mentions__option"
                :class="[
                  { 'is-active': i === activeIndex, 'is-disabled': option.disabled },
                  classNames?.option,
                ]"
                :style="styles?.option"
                v-on="optionOn(option, i)"
              >
                <slot name="option" :option="option" :active="i === activeIndex">
                  <span class="k-mentions__option-label">{{ option.label }}</span>
                  <span v-if="option.value !== option.label" class="k-mentions__option-value">{{ option.value }}</span>
                </slot>
              </span>
            </template>
            <span v-if="isLoading && filteredOptions.length" class="k-mentions__loading" aria-hidden="true">加载中…</span>
          </span>
          <div v-if="$slots.footer" class="k-mentions__footer" :class="classNames?.footer" :style="styles?.footer">
            <slot name="footer" />
          </div>
        </div>
      </Transition>
    </Teleport>
  </span>
</template>

<script setup lang="ts">
import { computed, inject, nextTick, onBeforeUnmount, onMounted, ref, useId, useSlots, watch } from 'vue';
import type { CSSProperties, VNodeChild } from 'vue';
import { useOverlayPosition, usePopupDismiss, usePopupHost } from '../../../composables/usePopup';
import { useCustomRender } from '../../../composables/useCustomRender';
import type { KRenderFn, KOnPack } from '../../../composables/useCustomRender';
import { FORM_ITEM_KEY, FORM_KEY } from '../Form/context';
import type { KFormVariant } from '../Form/context';
import type { KSize } from '../../../utils/size';
import { buildVirtualOffsets, getVariableVirtualRange } from '../../../utils/virtual';
import KInput from '../Input/Input.vue';

defineOptions({ name: 'KMentions' });

export interface KMentionsOption {
  label: string;
  value: string;
  disabled?: boolean;
  [key: string]: unknown;
}

export type KMentionsSize = Extract<KSize, 'sm' | 'md' | 'lg'>;
export type KMentionsStatus = 'error' | 'warning';
type MentionsPart =
  | 'root'
  | 'textarea'
  | 'popup'
  | 'list'
  | 'header'
  | 'footer'
  | 'option'
  | 'empty';

export interface KMentionsRenderScope {
  value: string;
  pattern: string;
  open: boolean;
  loading: boolean;
  activeIndex: number;
  options: KMentionsOption[];
  disabled: boolean;
  readonly: boolean;
  size: KMentionsSize;
  status: KMentionsStatus | undefined;
  variant: 'outlined' | 'filled' | 'borderless' | 'underlined';
  rootAttrs: Record<string, unknown>;
  /** 默认触发器语义/aria 包（自绘触发器可 spread 到原生控件） */
  triggerAttrs: Record<string, unknown>;
  focusTrigger: () => void;
  textareaAttrs: Record<string, unknown>;
  textareaOn: KOnPack;
  popupAttrs: Record<string, unknown>;
  listAttrs: Record<string, unknown>;
  listOn: KOnPack;
  optionAttrs: (option: KMentionsOption, index: number) => Record<string, unknown>;
  optionOn: (option: KMentionsOption, index: number) => KOnPack;
  pick: (option: KMentionsOption) => void;
  setOpen: (value: boolean) => void;
  slots: ReturnType<typeof useSlots>;
}

interface KMentionsProps {
  options?: KMentionsOption[];
  trigger?: string;
  rows?: number;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  size?: KMentionsSize;
  status?: KMentionsStatus;
  maxlength?: number;
  notFoundContent?: string;
  filter?: (pattern: string, option: KMentionsOption) => boolean;
  /** 异步候选：提供后忽略 options，按触发词防抖请求，请求期间弹层显示加载中 */
  fetchOptions?: (pattern: string) => KMentionsOption[] | Promise<KMentionsOption[]>;
  /** fetchOptions 防抖毫秒数 */
  debounce?: number;
  /** 业务侧加载态：与 fetchOptions 内部请求合并，空列表显示「加载中…」、有候选时在列表末尾显示加载行 */
  loading?: boolean;
  /** 候选虚拟滚动：只渲染可视窗口内的选项（列表滚动容器需有确定高度，弹层默认 220px） */
  virtual?: boolean;
  ariaLabel?: string;
  render?: KRenderFn<KMentionsRenderScope>;
  classNames?: Partial<Record<MentionsPart, string>>;
  styles?: Partial<Record<MentionsPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KMentionsProps>(), {
  options: () => [],
  trigger: '@',
  rows: 3,
  placeholder: '',
  disabled: false,
  readonly: false,
  size: 'md',
  notFoundContent: '无匹配项',
  debounce: 200,
  loading: false,
  virtual: false,
  ariaLabel: '提及输入',
});

const emit = defineEmits<{
  change: [value: string];
  select: [option: KMentionsOption];
  search: [pattern: string];
  focus: [e: FocusEvent];
  blur: [e: FocusEvent];
  /** 列表滚动到底（进入底部状态时触发一次） */
  reachBottom: [];
}>();

const model = defineModel<string>({ default: '' });
const formItem = inject(FORM_ITEM_KEY, null);
const form = inject(FORM_KEY, null);
const resolvedVariant = computed<KFormVariant>(() => form?.variant.value ?? 'outlined');
const slots = useSlots();
const uid = useId();
const rootEl = ref<HTMLElement | null>(null);
const inputRef = ref<{ inputEl?: HTMLTextAreaElement | HTMLInputElement | null } | null>(null);
const popupEl = ref<HTMLElement | null>(null);
const open = ref(false);
const pattern = ref('');
const triggerStart = ref(-1);
const activeIndex = ref(-1);
const listEl = ref<HTMLElement | null>(null);
const loading = ref(false);
const remoteOptions = ref<KMentionsOption[]>([]);

const effectiveStatus = computed(() => props.status ?? formItem?.status.value);
const isLoading = computed(() => loading.value || props.loading);

/* ---------- 触发器：默认 KInput，或 #trigger 插槽里的原生控件 / contenteditable ---------- */
type MentionsNativeTrigger = HTMLInputElement | HTMLTextAreaElement;
type MentionsTrigger = MentionsNativeTrigger | HTMLElement;

function isNativeTrigger(el: Element | null): el is MentionsNativeTrigger {
  return !!el && (el instanceof HTMLTextAreaElement || el instanceof HTMLInputElement);
}
function isContentEditableTrigger(el: Element | null): el is HTMLElement {
  if (!el || !(el instanceof HTMLElement)) return false;
  const attr = el.getAttribute('contenteditable');
  return el.isContentEditable || attr === '' || attr === 'true' || attr === 'plaintext-only';
}
function isEditableTrigger(el: Element | null): el is MentionsTrigger {
  return isNativeTrigger(el) || isContentEditableTrigger(el);
}
function triggerElement(): MentionsTrigger | null {
  if (!slots.trigger) return (inputRef.value?.inputEl as MentionsNativeTrigger | undefined) ?? null;
  const root = rootEl.value;
  if (!root) return null;
  const found = root.querySelector<HTMLElement>('textarea, input, [contenteditable]:not([contenteditable="false"])');
  return isEditableTrigger(found) ? found : null;
}
function readTriggerValue(el: MentionsTrigger): string {
  return isNativeTrigger(el) ? el.value : (el.innerText ?? el.textContent ?? '');
}
function triggerText(): string {
  const el = triggerElement();
  if (!el) return model.value;
  return readTriggerValue(el);
}
function triggerOffset(el: MentionsTrigger | null): number | null {
  if (!el) return null;
  if (isNativeTrigger(el)) return el.selectionStart ?? null;
  try {
    const sel = window.getSelection();
    if (!sel || !sel.rangeCount) return null;
    const range = sel.getRangeAt(0);
    if (!el.contains(range.startContainer)) return null;
    const pre = range.cloneRange();
    pre.selectNodeContents(el);
    pre.setEnd(range.startContainer, range.startOffset);
    return pre.toString().length;
  } catch {
    return null;
  }
}
function focusTrigger() {
  triggerElement()?.focus();
}
const filteredOptions = computed(() => {
  if (props.fetchOptions) return remoteOptions.value;
  const p = pattern.value.toLowerCase();
  return props.options.filter((option) => {
    if (option.disabled) return true;
    if (!p) return true;
    return props.filter
      ? props.filter(pattern.value, option)
      : option.label.toLowerCase().includes(p) || option.value.toLowerCase().includes(p);
  });
});

/* ---------- 虚拟滚动：选项定高估算（含行间 1px 上下内边距），渲染后按实测修正 ---------- */
const OPTION_ESTIMATE = 38;
const virtualActive = computed(() => props.virtual && filteredOptions.value.length > 0);
const virtualHeights = ref<Record<number, number>>({});
const virtualScrollTop = ref(0);
const virtualViewport = ref(0);

const virtualRowHeights = computed(() => {
  const rows = filteredOptions.value;
  const heights = new Array<number>(rows.length);
  for (let i = 0; i < rows.length; i += 1) heights[i] = virtualHeights.value[i] ?? OPTION_ESTIMATE;
  return heights;
});
const virtualLayout = computed(() =>
  buildVirtualOffsets(virtualRowHeights.value, filteredOptions.value.length, OPTION_ESTIMATE),
);
const virtualRange = computed(() =>
  getVariableVirtualRange(
    virtualScrollTop.value,
    virtualViewport.value || 320,
    virtualLayout.value.offsets,
    4,
  ),
);
const virtualWindow = computed(() => {
  if (!virtualActive.value) return [];
  const start = virtualRange.value.start;
  return filteredOptions.value.slice(start, virtualRange.value.end).map((option, i) => ({
    option,
    index: start + i,
    top: virtualLayout.value.offsets[start + i] ?? 0,
  }));
});

function measureVirtualRows() {
  const el = listEl.value;
  if (!el) return;
  const nodes = el.querySelectorAll<HTMLElement>('[data-vrow-index]');
  if (!nodes.length) return;
  let changed = false;
  const next = { ...virtualHeights.value };
  nodes.forEach((node) => {
    const index = Number(node.dataset.vrowIndex);
    const height = node.offsetHeight;
    if (height > 0 && next[index] !== height) {
      next[index] = height;
      changed = true;
    }
  });
  if (changed) virtualHeights.value = next;
}

const atBottom = ref(false);
/** 同步滚动位置 / 视口高；进入底部状态时抛 reachBottom（打开时静默初始化） */
function syncListState(emitEdges = true) {
  const el = listEl.value;
  if (!el) return;
  virtualScrollTop.value = el.scrollTop;
  virtualViewport.value = el.clientHeight;
  const bottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 1;
  if (emitEdges && bottom && !atBottom.value) emit('reachBottom');
  atBottom.value = bottom;
}

function onListScroll() {
  syncListState();
  if (virtualActive.value) nextTick(measureVirtualRows);
}

let searchTimer: ReturnType<typeof setTimeout> | null = null;
let requestId = 0;

function cancelSearch() {
  if (searchTimer) {
    clearTimeout(searchTimer);
    searchTimer = null;
  }
  requestId += 1;
}

function runFetch(query: string) {
  cancelSearch();
  const id = requestId;
  loading.value = true;
  remoteOptions.value = [];
  activeIndex.value = -1;
  searchTimer = setTimeout(async () => {
    searchTimer = null;
    try {
      const result = await props.fetchOptions?.(query);
      if (id !== requestId) return;
      remoteOptions.value = Array.isArray(result) ? result : [];
      activeIndex.value = remoteOptions.value.findIndex((o) => !o.disabled);
    } catch {
      if (id === requestId) remoteOptions.value = [];
    } finally {
      if (id === requestId) loading.value = false;
    }
    nextTick(place);
  }, Math.max(0, props.debounce));
}

const { teleportTarget, popupClasses } = usePopupHost();
let mirrorEl: HTMLDivElement | null = null;

function caretRect(index: number): DOMRect | null {
  const ta = triggerElement();
  if (!ta || index < 0 || typeof document === 'undefined') return null;
  // 富文本触发器：选区矩形直接给光标位（锚定当前光标，不做镜像）
  if (!isNativeTrigger(ta)) {
    try {
      const sel = window.getSelection();
      if (sel && sel.rangeCount) {
        const range = sel.getRangeAt(0).cloneRange();
        if (ta.contains(range.startContainer)) {
          range.collapse(true);
          const rect = range.getBoundingClientRect();
          if (rect && (rect.width || rect.height)) return rect;
        }
      }
    } catch {
      // 选区 API 不可用时退回元素矩形
    }
    return ta.getBoundingClientRect();
  }
  if (!mirrorEl) {
    mirrorEl = document.createElement('div');
    mirrorEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(mirrorEl);
  }
  const cs = getComputedStyle(ta);
  const style = mirrorEl.style;
  const copy = [
    'fontFamily', 'fontSize', 'fontWeight', 'fontStyle', 'fontVariant',
    'letterSpacing', 'lineHeight', 'textTransform', 'textIndent', 'textAlign',
    'direction', 'tabSize', 'overflowWrap', 'wordBreak',
    'paddingTop', 'paddingRight', 'paddingBottom', 'paddingLeft',
  ] as const;
  for (const key of copy) style[key] = cs[key];
  style.position = 'fixed';
  style.top = '0';
  style.left = '0';
  style.visibility = 'hidden';
  style.pointerEvents = 'none';
  style.zIndex = '-1';
  style.margin = '0';
  style.boxSizing = 'border-box';
  style.whiteSpace = ta instanceof HTMLInputElement ? 'pre' : 'pre-wrap';
  style.borderStyle = 'solid';
  style.borderColor = 'transparent';
  style.borderWidth = `${cs.borderTopWidth} ${cs.borderRightWidth} ${cs.borderBottomWidth} ${cs.borderLeftWidth}`;
  style.width = `${ta.clientWidth + (parseFloat(cs.borderLeftWidth) || 0) + (parseFloat(cs.borderRightWidth) || 0)}px`;
  mirrorEl.replaceChildren(document.createTextNode(ta.value.slice(0, index)));
  const marker = document.createElement('span');
  marker.textContent = '\u200b';
  mirrorEl.appendChild(marker);

  const taRect = ta.getBoundingClientRect();
  const mirrorRect = mirrorEl.getBoundingClientRect();
  const markerRect = marker.getBoundingClientRect();
  const lineHeight = parseFloat(cs.lineHeight) || (parseFloat(cs.fontSize) || 14) * 1.2;
  return new DOMRect(
    taRect.left + markerRect.left - mirrorRect.left - ta.scrollLeft,
    taRect.top + markerRect.top - mirrorRect.top - ta.scrollTop,
    0,
    lineHeight,
  );
}

const { popupStyle: overlayStyle, place } = useOverlayPosition({
  anchor: rootEl,
  anchorRect: () => caretRect(triggerStart.value),
  popup: popupEl,
  visible: open,
  placement: () => 'bottomLeft',
  target: teleportTarget,
  gap: 4,
});
const popupStyle = computed<CSSProperties>(() => ({ ...overlayStyle.value }));
const popupAttrs = computed(() => ({
  class: popupClasses.value,
  'data-part': 'popup',
  role: 'listbox',
  id: `${uid}-listbox`,
}));

function detectTrigger() {
  const text = triggerText();
  const caret = triggerOffset(triggerElement()) ?? text.length;
  const before = text.slice(0, caret);
  const index = before.lastIndexOf(props.trigger);
  if (index < 0) {
    close();
    return;
  }
  const prev = before[index - 1];
  if (prev && !/[\s\n([{（]/.test(prev)) {
    close();
    return;
  }
  const query = before.slice(index + props.trigger.length);
  if (/[\s\n]/.test(query)) {
    close();
    return;
  }
  triggerStart.value = index;
  pattern.value = query;
  open.value = true;
  emit('search', query);
  if (props.fetchOptions) {
    runFetch(query);
  } else {
    activeIndex.value = filteredOptions.value.findIndex((o) => !o.disabled);
  }
  nextTick(place);
}

let suppressInput = false;

function onInput(e: Event) {
  if (suppressInput) {
    suppressInput = false;
    return;
  }
  const el = e.target as HTMLElement | null;
  if (!isEditableTrigger(el)) return;
  const value = readTriggerValue(el);
  model.value = value;
  emit('change', value);
  formItem?.onFieldChange();
  detectTrigger();
}

function setOpen(value: boolean) {
  if (props.disabled || props.readonly) return;
  open.value = value;
  if (!value) {
    cancelSearch();
    loading.value = false;
  }
}

function close() {
  open.value = false;
  pattern.value = '';
  triggerStart.value = -1;
  activeIndex.value = -1;
  cancelSearch();
  loading.value = false;
  remoteOptions.value = [];
  atBottom.value = false;
}

usePopupDismiss(open, close, () => [rootEl.value, popupEl.value]);

function setCaretOffset(el: HTMLElement, offset: number) {
  try {
    const sel = window.getSelection();
    if (!sel) return;
    const range = document.createRange();
    const node = el.firstChild;
    if (node && node.nodeType === Node.TEXT_NODE) {
      range.setStart(node, Math.min(offset, (node as Text).length));
      range.collapse(true);
    } else {
      range.selectNodeContents(el);
      range.collapse(false);
    }
    sel.removeAllRanges();
    sel.addRange(range);
  } catch {
    // 选区 API 不可用时只保留文本结果
  }
}

/** 回写触发器文本：原生控件走 value + 原生 input 事件，contenteditable 走 textContent */
function writeTriggerText(el: MentionsTrigger, nextText: string, caret: number, data: string) {
  suppressInput = true;
  try {
    if (isNativeTrigger(el)) {
      el.value = nextText;
      el.setSelectionRange(caret, caret);
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data }));
    } else {
      el.textContent = nextText;
      setCaretOffset(el, caret);
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data }));
    }
  } finally {
    suppressInput = false;
  }
}

function pick(option: KMentionsOption) {
  if (option.disabled) return;
  const el = triggerElement();
  const text = triggerText();
  const caret = triggerOffset(el) ?? text.length;
  const start = triggerStart.value >= 0 ? triggerStart.value : caret;
  const insert = `${props.trigger}${option.label} `;
  const nextText = text.slice(0, start) + insert + text.slice(caret);
  if (el) writeTriggerText(el, nextText, start + insert.length, insert);
  model.value = nextText;
  emit('change', nextText);
  emit('select', option);
  formItem?.onFieldChange();
  close();
  nextTick(focusTrigger);
}

function moveActive(dir: 1 | -1) {
  const list = filteredOptions.value;
  if (!list.length) return;
  let next = activeIndex.value;
  for (let i = 0; i < list.length; i += 1) {
    next = (next + dir + list.length) % list.length;
    if (!list[next].disabled) break;
  }
  activeIndex.value = next;
  if (virtualActive.value) {
    nextTick(() => {
      scrollActiveIntoView();
      measureVirtualRows();
    });
    return;
  }
  nextTick(() => {
    popupEl.value
      ?.querySelector<HTMLElement>('.k-mentions__option.is-active')
      ?.scrollIntoView({ block: 'nearest' });
  });
}

/** 键盘高亮行可能在虚拟窗口外：按偏移直接滚列表，不依赖该行已渲染 */
function scrollActiveIntoView() {
  const index = activeIndex.value;
  const el = listEl.value;
  if (index < 0 || !el) return;
  const top = virtualLayout.value.offsets[index] ?? 0;
  const height = virtualRowHeights.value[index] ?? OPTION_ESTIMATE;
  if (top < el.scrollTop) el.scrollTop = top;
  else if (top + height > el.scrollTop + el.clientHeight) {
    el.scrollTop = top + height - el.clientHeight;
  }
  syncListState(false);
}

function onKeydown(e: KeyboardEvent) {
  if (props.disabled) return;
  if (open.value) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      moveActive(1);
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      moveActive(-1);
      return;
    }
    if (e.key === 'Enter' || e.key === 'Tab') {
      const option = filteredOptions.value[activeIndex.value];
      if (option) {
        e.preventDefault();
        pick(option);
        return;
      }
    }
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
      return;
    }
  }
  if (e.key === 'Escape') close();
}

function onFocus(e: FocusEvent) {
  emit('focus', e);
}

function onBlur(e: FocusEvent) {
  const next = e.relatedTarget as Node | null;
  if (next && (rootEl.value?.contains(next) || popupEl.value?.contains(next))) return;
  close();
  emit('blur', e);
  formItem?.onFieldBlur();
}

watch(filteredOptions, (list) => {
  if (!open.value) return;
  if (activeIndex.value < 0 || activeIndex.value >= list.length) {
    activeIndex.value = list.findIndex((o) => !o.disabled);
  }
});

watch(pattern, () => {
  nextTick(() => {
    if (!listEl.value) return;
    listEl.value.scrollTop = 0;
    syncListState(false);
  });
});

watch([filteredOptions, virtualActive], () => {
  if (!open.value) return;
  // 选项集合变化：缓存行高按旧下标失效，重新实测
  virtualHeights.value = {};
  nextTick(() => {
    syncListState(false);
    if (virtualActive.value) measureVirtualRows();
  });
});

watch(open, (value) => {
  if (!value) return;
  nextTick(() => {
    syncListState(false);
    if (virtualActive.value) measureVirtualRows();
  });
});

const rootAttrs = { 'data-part': 'root' };
const triggerAriaAttrs = computed(() => ({
  role: 'combobox',
  'aria-label': props.ariaLabel,
  'aria-autocomplete': 'list',
  'aria-expanded': open.value,
  'aria-controls': open.value ? `${uid}-listbox` : undefined,
  'aria-activedescendant':
    open.value && activeIndex.value >= 0 ? `${uid}-option-${activeIndex.value}` : undefined,
}));
const textareaAttrs = computed(() => ({
  id: formItem?.controlId,
  ...triggerAriaAttrs.value,
  'aria-invalid': formItem?.invalid.value || undefined,
  'aria-describedby': formItem?.describedBy.value,
}));
const listAttrs = { 'data-part': 'list' };
const listOn: KOnPack = { scroll: onListScroll };
const textareaOn: KOnPack = {
  input: onInput,
  keydown: (e) => onKeydown(e as KeyboardEvent),
  focus: (e) => onFocus(e as FocusEvent),
  blur: (e) => onBlur(e as FocusEvent),
  click: detectTrigger,
  scroll: () => {
    if (open.value) place();
  },
};

/** 默认模板走根节点事件委托：内置 KInput 与插槽内的原生控件共用同一套监听 */
function syncTriggerAria() {
  const el = triggerElement();
  if (!el) return;
  for (const [key, value] of Object.entries(triggerAriaAttrs.value)) {
    if (value === undefined || value === null || value === false) el.removeAttribute(key);
    else el.setAttribute(key, String(value));
  }
}
function onTriggerKeydown(e: Event) {
  onKeydown(e as KeyboardEvent);
}
function onTriggerFocus(e: Event) {
  onFocus(e as FocusEvent);
}
function onTriggerBlur(e: Event) {
  onBlur(e as FocusEvent);
}
function onTriggerClick() {
  detectTrigger();
}
function onTriggerScroll() {
  if (open.value) place();
}
watch(triggerAriaAttrs, () => nextTick(syncTriggerAria));
watch(() => !!slots.trigger, () => nextTick(syncTriggerAria));

onMounted(() => {
  const root = rootEl.value;
  if (!root) return;
  root.addEventListener('input', onInput);
  root.addEventListener('keydown', onTriggerKeydown);
  root.addEventListener('focusin', onTriggerFocus);
  root.addEventListener('focusout', onTriggerBlur);
  root.addEventListener('click', onTriggerClick);
  root.addEventListener('scroll', onTriggerScroll, true);
  syncTriggerAria();
});
function optionAttrs(option: KMentionsOption, index: number) {
  return {
    id: `${uid}-option-${index}`,
    role: 'option',
    'aria-selected': index === activeIndex.value,
    'aria-disabled': option.disabled || undefined,
    'data-active': index === activeIndex.value || undefined,
  };
}
function optionOn(option: KMentionsOption, index: number): KOnPack {
  return {
    mousedown: (e) => {
      e.preventDefault();
      pick(option);
    },
    pointerenter: () => {
      if (!option.disabled) activeIndex.value = index;
    },
  };
}

const { renderScope, hasCustomRender, renderPropOutlet } = useCustomRender<KMentionsRenderScope>(
  () => props.render,
  () => ({
    value: model.value,
    pattern: pattern.value,
    open: open.value,
    loading: isLoading.value,
    activeIndex: activeIndex.value,
    options: filteredOptions.value,
    disabled: props.disabled,
    readonly: props.readonly,
    size: props.size,
    status: effectiveStatus.value,
    variant: resolvedVariant.value,
    rootAttrs,
    triggerAttrs: triggerAriaAttrs.value,
    focusTrigger,
    textareaAttrs: textareaAttrs.value,
    textareaOn,
    popupAttrs: popupAttrs.value,
    listAttrs,
    listOn,
    optionAttrs,
    optionOn,
    pick,
    setOpen,
    slots,
  }),
);

defineSlots<{
  /** 自定义触发器：内部自动探测原生 input/textarea/contenteditable 取光标 */
  trigger?(scope: { value: string; attrs: Record<string, unknown>; focus: () => void }): VNodeChild;
  header?(): VNodeChild;
  footer?(): VNodeChild;
  option?(scope: { option: KMentionsOption; active: boolean }): VNodeChild;
  render?(scope: KMentionsRenderScope): VNodeChild;
}>();

onBeforeUnmount(() => {
  close();
  const root = rootEl.value;
  if (root) {
    root.removeEventListener('input', onInput);
    root.removeEventListener('keydown', onTriggerKeydown);
    root.removeEventListener('focusin', onTriggerFocus);
    root.removeEventListener('focusout', onTriggerBlur);
    root.removeEventListener('click', onTriggerClick);
    root.removeEventListener('scroll', onTriggerScroll, true);
  }
  mirrorEl?.remove();
  mirrorEl = null;
});
</script>

<style>
.k-mentions {
  position: relative;
  display: inline-flex;
  width: 100%;
  min-width: 0;
  font-family: inherit;
  color: var(--k-color-text);
}
.k-mentions *,
.k-mentions *::before,
.k-mentions *::after {
  box-sizing: border-box;
}

.k-mentions__popup {
  z-index: var(--k-z-index-popup);
  /* 内容撑开：max-content 不受锚点右侧剩余空间影响，再由 max-width 收进视口 */
  display: flex;
  flex-direction: column;
  width: max-content;
  min-width: min(200px, calc(100vw - 16px));
  max-width: calc(100vw - 16px);
  max-height: 320px;
  padding: var(--k-popup-padding);
  font-size: var(--k-font-size);
  border: var(--k-line-width) solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow-secondary);
}
.k-mentions__list {
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
}
.k-mentions__header,
.k-mentions__footer {
  flex: none;
  padding: var(--k-size-xs) var(--k-popup-item-padding-x);
}
.k-mentions__header {
  border-bottom: var(--k-line-width) solid var(--k-color-split);
}
.k-mentions__footer {
  border-top: var(--k-line-width) solid var(--k-color-split);
}
/* 虚拟滚动：容器撑总高，窗口内行绝对定位（translateY 由行高前缀和算出） */
.k-mentions__virtual {
  position: relative;
  display: block;
}
.k-mentions__vrow {
  position: absolute;
  top: 0;
  inset-inline: 0;
  padding-block: 1px;
}
.k-mentions__option + .k-mentions__option {
  margin-block-start: 2px;
}
.k-mentions__option {
  display: flex;
  align-items: center;
  gap: var(--k-size-xs);
  min-height: 36px;
  padding: var(--k-size-xxs) var(--k-popup-item-padding-x);
  border-radius: var(--k-border-radius-sm);
  color: var(--k-color-text);
  line-height: var(--k-line-height);
  cursor: pointer;
}
.k-mentions__option:hover,
.k-mentions__option.is-active {
  background: var(--k-color-fill-secondary);
}
.k-mentions__option.is-disabled {
  color: var(--k-color-text-tertiary);
  cursor: not-allowed;
}
.k-mentions__option-label {
  flex: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-mentions__option-value {
  color: var(--k-color-text-tertiary);
}
.k-mentions__empty {
  display: block;
  padding: var(--k-size-xs);
  color: var(--k-color-text-tertiary);
  text-align: center;
}
/* 加载行吸在滚动区底部：虚拟模式下内容在占位高度之后，不吸底时用户看不到 */
.k-mentions__loading {
  position: sticky;
  bottom: 0;
  display: block;
  padding: var(--k-size-xs);
  color: var(--k-color-text-tertiary);
  text-align: center;
  background: var(--k-color-bg-elevated);
}
@media (max-width: 767px) {
  .k-mentions__popup {
    /* 软键盘弹出后可视高度变矮，按可视区比例留出输入框本身的位置 */
    max-height: min(220px, 40vh);
  }
}
</style>