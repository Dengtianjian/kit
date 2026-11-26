<template>
  <Teleport :to="teleportTarget">
    <Transition name="k-command-palette">
      <div
        v-if="open"
        class="k-command-palette-overlay"
        :class="[popupClasses, `k-command-palette-overlay--${size}`]"
        :data-k-theme="popupTheme"
        @mousedown.self="close"
      >
        <div
          ref="dialogRef"
          data-part="root"
          class="k-command-palette"
          :class="classNames?.root"
          :style="styles?.root"
          role="dialog"
          aria-modal="true"
          :aria-label="ariaLabel"
          @keydown="onDialogKeydown"
        >
          <div data-part="header" class="k-command-palette__header" :class="classNames?.header" :style="styles?.header">
            <slot name="header">
              <svg class="k-command-palette__search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
                <circle cx="11" cy="11" r="7" />
                <path d="M16 16l4.5 4.5" />
              </svg>
              <input
                ref="inputRef"
                data-part="input"
                class="k-command-palette__input"
                :class="classNames?.input"
                :style="styles?.input"
                type="text"
                role="combobox"
                aria-autocomplete="list"
                aria-expanded="true"
                :aria-controls="listId"
                :aria-activedescendant="flatItems.length ? itemId(activeIndex) : undefined"
                :placeholder="placeholder"
                :value="query"
                @input="onInput"
              />
              <button v-if="query" type="button" class="k-command-palette__clear" aria-label="清空搜索" @click="clearQuery">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <button type="button" class="k-command-palette__close" aria-label="关闭" @click="close">
                <kbd>Esc</kbd>
              </button>
            </slot>
          </div>

          <div :id="listId" data-part="list" class="k-command-palette__list" :class="classNames?.list" :style="styles?.list" role="listbox" :aria-label="`${ariaLabel}结果`">
            <div v-if="loading" data-part="loading" class="k-command-palette__loading" :class="classNames?.loading" :style="styles?.loading">
              <span class="k-command-palette__spinner" aria-hidden="true" />
              正在搜索…
            </div>

            <template v-else-if="flatItems.length">
              <div v-for="group in groups" :key="group.label" class="k-command-palette__group" role="group" :aria-label="group.label">
                <div v-if="group.label" data-part="group-label" class="k-command-palette__group-label" :class="classNames?.groupLabel" :style="styles?.groupLabel">
                  {{ group.label }}
                </div>
                <button
                  v-for="entry in group.items"
                  :id="itemId(entry.index)"
                  :key="entry.item.key ?? entry.item.label"
                  :ref="el => setItemRef(el as HTMLButtonElement | null, entry.index)"
                  data-part="item"
                  type="button"
                  class="k-command-palette__item"
                  :class="[classNames?.item, { 'is-active': entry.index === activeIndex, 'is-disabled': entry.item.disabled }]"
                  :style="styles?.item"
                  role="option"
                  :aria-selected="entry.index === activeIndex"
                  :disabled="entry.item.disabled"
                  @mousemove="activeIndex = entry.index"
                  @click="select(entry.item)"
                >
                  <span v-if="entry.item.icon || $slots.icon" data-part="item-icon" class="k-command-palette__item-icon">
                    <slot name="icon" :item="entry.item">
                      <component :is="entry.item.icon" />
                    </slot>
                  </span>
                  <slot name="item" :item="entry.item" :active="entry.index === activeIndex" :query="query">
                    <span class="k-command-palette__text">
                      <span data-part="label" class="k-command-palette__label" :class="classNames?.label">{{ entry.item.label }}</span>
                      <span v-if="entry.item.description" data-part="description" class="k-command-palette__description" :class="classNames?.description">
                        {{ entry.item.description }}
                      </span>
                    </span>
                    <span v-if="entry.item.shortcut" data-part="shortcut" class="k-command-palette__shortcut" :class="classNames?.shortcut">
                      {{ entry.item.shortcut }}
                    </span>
                  </slot>
                </button>
              </div>
            </template>

            <div v-else data-part="empty" class="k-command-palette__empty" :class="classNames?.empty" :style="styles?.empty">
              <slot name="empty" :query="query">{{ emptyText }}</slot>
            </div>
          </div>

          <div data-part="footer" class="k-command-palette__footer" :class="classNames?.footer" :style="styles?.footer">
            <slot name="footer" :count="flatItems.length">
              <span>{{ flatItems.length }} 个结果</span>
              <span class="k-command-palette__hints">
                <span><kbd>↑</kbd><kbd>↓</kbd> 导航</span>
                <span><kbd>↵</kbd> 选择</span>
                <span><kbd>Esc</kbd> 关闭</span>
              </span>
            </slot>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { CSSProperties, Component } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';

defineOptions({ name: 'KCommandPalette' });

export type KCommandPaletteSize = 'sm' | 'md' | 'lg';

export interface KCommandPaletteItem {
  key?: string | number;
  label: string;
  group?: string;
  description?: string;
  keywords?: string[];
  shortcut?: string;
  disabled?: boolean;
  icon?: Component;
  [key: string]: unknown;
}

type CommandPart =
  | 'root' | 'header' | 'input' | 'list' | 'groupLabel' | 'item'
  | 'itemIcon' | 'label' | 'description' | 'shortcut' | 'loading'
  | 'empty' | 'footer';

interface KCommandPaletteProps {
  items?: KCommandPaletteItem[];
  placeholder?: string;
  emptyText?: string;
  closeOnSelect?: boolean;
  hotkey?: string;
  loading?: boolean;
  size?: KCommandPaletteSize;
  ariaLabel?: string;
  classNames?: Partial<Record<CommandPart, string>>;
  styles?: Partial<Record<CommandPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCommandPaletteProps>(), {
  items: () => [],
  placeholder: '搜索命令或页面…',
  emptyText: '没有可用的命令',
  closeOnSelect: true,
  hotkey: undefined,
  loading: false,
  size: 'md',
  ariaLabel: '命令面板',
});

const emit = defineEmits<{
  select: [item: KCommandPaletteItem];
  search: [query: string];
  close: [];
}>();

const open = defineModel<boolean>('open', { default: false });
const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const uid = useId();
const listId = `k-command-palette-${uid}`;
const dialogRef = ref<HTMLElement | null>(null);
const inputRef = ref<HTMLInputElement | null>(null);
const itemRefs = ref<HTMLButtonElement[]>([]);
const query = ref('');
const activeIndex = ref(0);

const isMac = typeof navigator !== 'undefined' && /mac|iphone|ipad/i.test(navigator.platform || navigator.userAgent);

function normalize(text: string) {
  return text.toLowerCase().replace(/\s+/g, '');
}

function matches(item: KCommandPaletteItem, text: string) {
  if (!text) return true;
  const haystack = normalize([
    item.label,
    item.group,
    item.description,
    ...(item.keywords ?? []),
  ].filter(Boolean).join(' '));
  if (haystack.includes(text)) return true;
  const label = normalize(item.label);
  let cursor = 0;
  for (const char of text) {
    cursor = label.indexOf(char, cursor);
    if (cursor < 0) return false;
    cursor += 1;
  }
  return true;
}

const filtered = computed(() => props.items.filter(item => matches(item, normalize(query.value))));

const groups = computed(() => {
  const order: string[] = [];
  const map = new Map<string, Array<{ item: KCommandPaletteItem; index: number }>>();
  filtered.value.forEach(item => {
    const label = item.group ?? '命令';
    if (!map.has(label)) {
      map.set(label, []);
      order.push(label);
    }
    const bucket = map.get(label)!;
    bucket.push({ item, index: 0 });
  });
  let index = 0;
  return order.map(label => ({
    label,
    items: (map.get(label) ?? []).map(entry => ({ ...entry, index: index++ })),
  }));
});

const flatItems = computed(() => groups.value.flatMap(group => group.items));

function itemId(index: number) {
  return `${listId}-item-${index}`;
}

function setItemRef(el: HTMLButtonElement | null, index: number) {
  if (el) itemRefs.value[index] = el;
}

function activeEntry() {
  return flatItems.value[activeIndex.value]?.item;
}

function ensureActiveVisible() {
  nextTick(() => itemRefs.value[activeIndex.value]?.scrollIntoView?.({ block: 'nearest' }));
}

function moveActive(step: 1 | -1) {
  if (!flatItems.value.length) return;
  activeIndex.value = (activeIndex.value + step + flatItems.value.length) % flatItems.value.length;
  ensureActiveVisible();
}

function selectItem(item: KCommandPaletteItem) {
  if (item.disabled) return;
  emit('select', item);
  if (props.closeOnSelect) close();
}

function select(item: KCommandPaletteItem) {
  selectItem(item);
}

function onInput(event: Event) {
  query.value = (event.target as HTMLInputElement).value;
  activeIndex.value = 0;
  emit('search', query.value);
}

function clearQuery() {
  query.value = '';
  activeIndex.value = 0;
  emit('search', '');
  nextTick(() => inputRef.value?.focus());
}

function close() {
  if (!open.value) return;
  open.value = false;
  emit('close');
}

function openPalette() {
  open.value = true;
}

function onDialogKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveActive(1);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveActive(-1);
  } else if (event.key === 'Enter') {
    event.preventDefault();
    const item = activeEntry();
    if (item) selectItem(item);
  } else if (event.key === 'Home') {
    event.preventDefault();
    activeIndex.value = 0;
    ensureActiveVisible();
  } else if (event.key === 'End') {
    event.preventDefault();
    activeIndex.value = Math.max(flatItems.value.length - 1, 0);
    ensureActiveVisible();
  }
}

function hotkeyMatches(event: KeyboardEvent) {
  if (!props.hotkey) return false;
  const parts = props.hotkey.toLowerCase().split('+').map(part => part.trim()).filter(Boolean);
  const key = parts.pop();
  if (!key) return false;
  const normalizedKey = event.key.toLowerCase();
  if (normalizedKey !== key && event.code.toLowerCase() !== `key${key}`) return false;
  const needCtrl = parts.includes('ctrl') || (parts.includes('mod') && !isMac);
  const needMeta = parts.includes('meta') || (parts.includes('mod') && isMac);
  const needShift = parts.includes('shift');
  const needAlt = parts.includes('alt');
  return event.ctrlKey === needCtrl
    && event.metaKey === needMeta
    && event.shiftKey === needShift
    && event.altKey === needAlt;
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (!hotkeyMatches(event)) return;
  event.preventDefault();
  open.value = !open.value;
}

watch(open, async value => {
  if (!value) return;
  query.value = '';
  activeIndex.value = 0;
  await nextTick();
  inputRef.value?.focus();
});

watch(
  () => props.items,
  () => {
    activeIndex.value = 0;
  },
  { deep: true },
);

onMounted(() => {
  if (typeof window !== 'undefined') window.addEventListener('keydown', onGlobalKeydown);
});

onBeforeUnmount(() => {
  if (typeof window !== 'undefined') window.removeEventListener('keydown', onGlobalKeydown);
});

defineExpose({ open: openPalette, close, focus: () => inputRef.value?.focus() });
</script>

<style>
.k-command-palette-overlay {
  position: fixed;
  z-index: var(--k-z-index-modal);
  inset: 0;
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 16px 16px;
  background: color-mix(in oklab, #000, transparent 55%);
}
.k-command-palette {
  --k-command-palette-width: 560px;
  --k-command-palette-item-height: 38px;

  display: flex;
  width: min(var(--k-command-palette-width), 100%);
  max-height: 70vh;
  flex-direction: column;
  overflow: hidden;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-lg);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
}
.k-command-palette-overlay--sm .k-command-palette {
  --k-command-palette-width: 460px;
  --k-command-palette-item-height: 34px;
}
.k-command-palette-overlay--lg .k-command-palette {
  --k-command-palette-width: 660px;
  --k-command-palette-item-height: 42px;
}
.k-command-palette__header {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--k-color-border-secondary);
  color: var(--k-color-text-tertiary);
}
.k-command-palette__search-icon {
  flex: none;
}
.k-command-palette__input {
  min-width: 0;
  flex: 1;
  border: none;
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size-lg);
  outline: none;
}
.k-command-palette__input::placeholder {
  color: var(--k-color-text-quaternary);
}
.k-command-palette__clear,
.k-command-palette__close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text-tertiary);
  cursor: pointer;
}
.k-command-palette__clear {
  width: 22px;
  height: 22px;
}
.k-command-palette__close {
  height: 24px;
  padding: 0 6px;
}
.k-command-palette__clear:hover,
.k-command-palette__close:hover {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-command-palette__list {
  min-height: 80px;
  flex: 1;
  padding: 6px;
  overflow-y: auto;
}
.k-command-palette__group + .k-command-palette__group {
  margin-top: 4px;
}
.k-command-palette__group-label {
  padding: 8px 10px 4px;
  color: var(--k-color-text-tertiary);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 0.04em;
  text-transform: uppercase;
}
.k-command-palette__item {
  display: flex;
  width: 100%;
  min-height: var(--k-command-palette-item-height);
  align-items: center;
  gap: 10px;
  padding: 6px 10px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size);
  text-align: left;
  cursor: pointer;
  outline: none;
}
.k-command-palette__item + .k-command-palette__item {
  margin-block-start: 2px;
}
.k-command-palette__item.is-active {
  background: var(--k-color-primary-bg);
  color: var(--k-color-primary-text);
}
.k-command-palette__item:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-command-palette__item.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-command-palette__item-icon {
  display: inline-flex;
  width: 18px;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-tertiary);
}
.k-command-palette__text {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}
.k-command-palette__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-command-palette__description {
  overflow: hidden;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-command-palette__shortcut,
.k-command-palette__close kbd,
.k-command-palette__hints kbd {
  flex: none;
  padding: 1px 5px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-sm);
  background: var(--k-color-fill-quaternary);
  color: var(--k-color-text-tertiary);
  font-family: var(--k-font-family-mono);
  font-size: 11px;
  line-height: 16px;
}
.k-command-palette__empty {
  padding: 32px 16px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  text-align: center;
}
.k-command-palette__loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-command-palette__spinner {
  width: 14px;
  height: 14px;
  border: 2px solid var(--k-color-border-secondary);
  border-top-color: var(--k-color-primary);
  border-radius: 50%;
  animation: k-command-spin 0.8s linear infinite;
}
.k-command-palette__footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 8px 14px;
  border-top: 1px solid var(--k-color-border-secondary);
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-command-palette__hints {
  display: inline-flex;
  gap: 10px;
}
.k-command-palette__hints span {
  display: inline-flex;
  align-items: center;
  gap: 3px;
}
.k-command-palette-enter-active,
.k-command-palette-leave-active {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-command-palette-enter-active .k-command-palette,
.k-command-palette-leave-active .k-command-palette {
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out), opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-command-palette-enter-from,
.k-command-palette-leave-to {
  opacity: 0;
}
.k-command-palette-enter-from .k-command-palette,
.k-command-palette-leave-to .k-command-palette {
  opacity: 0;
  transform: translateY(-8px) scale(0.98);
}
@keyframes k-command-spin {
  to { transform: rotate(360deg); }
}
@media (prefers-reduced-motion: reduce) {
  .k-command-palette-enter-active,
  .k-command-palette-leave-active,
  .k-command-palette-enter-active .k-command-palette,
  .k-command-palette-leave-active .k-command-palette {
    transition: none;
  }
  .k-command-palette__spinner { animation: none; }
}
</style>