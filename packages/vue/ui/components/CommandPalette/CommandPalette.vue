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
          <div
            data-part="header"
            class="k-command-palette__header"
            :class="classNames?.header"
            :style="styles?.header"
          >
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
                :aria-activedescendant="activeItem ? itemId(activeIndex) : undefined"
                :placeholder="placeholder"
                :value="query"
                @input="onInput"
                @keydown="onInputKeydown"
              />
              <button
                v-if="query"
                type="button"
                class="k-command-palette__clear"
                aria-label="清空搜索"
                @click="clearQuery"
              >
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
              <button type="button" class="k-command-palette__close" aria-label="关闭" @click="close">
                <kbd>Esc</kbd>
              </button>
            </slot>
          </div>

          <div
            :id="listId"
            data-part="list"
            class="k-command-palette__list"
            :class="classNames?.list"
            :style="styles?.list"
            role="listbox"
            :aria-label="`${ariaLabel}结果`"
          >
            <template v-for="group in filteredGroups" :key="group.label">
              <div class="k-command-palette__group" role="group" :aria-label="group.label">
                <div
                  data-part="group-label"
                  class="k-command-palette__group-label"
                  :class="classNames?.groupLabel"
                  :style="styles?.groupLabel"
                >{{ group.label }}</div>
                <button
                  v-for="entry in group.items"
                  :id="itemId(entry.index)"
                  :key="entry.item.key ?? entry.item.label"
                  data-part="item"
                  type="button"
                  class="k-command-palette__item"
                  :class="[
                    classNames?.item,
                    { 'is-active': entry.index === activeIndex, 'is-disabled': entry.item.disabled },
                  ]"
                  :style="styles?.item"
                  role="option"
                  :aria-selected="entry.index === activeIndex"
                  :disabled="entry.item.disabled"
                  @mousemove="activeIndex = entry.index"
                  @click="select(entry.item)"
                >
                  <slot name="item" :item="entry.item" :active="entry.index === activeIndex" :query="query">
                    <span
                      v-if="entry.item.icon"
                      data-part="item-icon"
                      class="k-command-palette__item-icon"
                      :class="classNames?.itemIcon"
                    >
                      <component :is="entry.item.icon" />
                    </span>
                    <span class="k-command-palette__item-main">
                      <span data-part="label" class="k-command-palette__label" :class="classNames?.label">
                        {{ entry.item.label }}
                      </span>
                      <span
                        v-if="entry.item.description"
                        data-part="description"
                        class="k-command-palette__description"
                        :class="classNames?.description"
                      >{{ entry.item.description }}</span>
                    </span>
                    <kbd
                      v-if="entry.item.shortcut"
                      data-part="shortcut"
                      class="k-command-palette__shortcut"
                      :class="classNames?.shortcut"
                      :style="styles?.shortcut"
                    >{{ entry.item.shortcut }}</kbd>
                  </slot>
                </button>
              </div>
            </template>

            <div
              v-if="!filteredItems.length"
              data-part="empty"
              class="k-command-palette__empty"
              :class="classNames?.empty"
              :style="styles?.empty"
            >
              <slot name="empty">{{ query ? `没有与「${query}」匹配的命令` : emptyText }}</slot>
            </div>
            <div v-else-if="loading" data-part="loading" class="k-command-palette__loading">
              <span class="k-command-palette__spinner" aria-hidden="true" />
              正在搜索…
            </div>
          </div>

          <div
            v-if="$slots.footer"
            data-part="footer"
            class="k-command-palette__footer"
            :class="classNames?.footer"
            :style="styles?.footer"
          >
            <slot name="footer" />
          </div>
          <div v-else class="k-command-palette__footer k-command-palette__hints" aria-hidden="true">
            <span><kbd>↑</kbd><kbd>↓</kbd> 选择</span>
            <span><kbd>↵</kbd> 执行</span>
            <span><kbd>esc</kbd> 关闭</span>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue';
import type { CSSProperties, Component } from 'vue';
import { usePopupHost } from '../../composables/usePopup';

defineOptions({ name: 'KCommandPalette' });

export interface KCommandPaletteItem {
  key?: string | number;
  label: string;
  group?: string;
  description?: string;
  icon?: Component;
  shortcut?: string;
  keywords?: string[];
  disabled?: boolean;
  action?: () => void;
  [key: string]: unknown;
}

export type KCommandPaletteSize = 'sm' | 'md' | 'lg';
type CommandPalettePart =
  | 'root'
  | 'header'
  | 'input'
  | 'list'
  | 'groupLabel'
  | 'item'
  | 'itemIcon'
  | 'label'
  | 'description'
  | 'shortcut'
  | 'empty'
  | 'footer';

interface KCommandPaletteProps {
  items?: KCommandPaletteItem[];
  placeholder?: string;
  emptyText?: string;
  closeOnSelect?: boolean;
  hotkey?: string;
  loading?: boolean;
  size?: KCommandPaletteSize;
  ariaLabel?: string;
  classNames?: Partial<Record<CommandPalettePart, string>>;
  styles?: Partial<Record<CommandPalettePart, CSSProperties>>;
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
  classNames: undefined,
  styles: undefined,
});

const open = defineModel<boolean>('open', { default: false });

const emit = defineEmits<{
  select: [item: KCommandPaletteItem];
  search: [query: string];
}>();

const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
const listId = `k-command-list-${uid}`;
const query = ref('');
const activeIndex = ref(0);
const inputRef = ref<HTMLInputElement | null>(null);
const dialogRef = ref<HTMLElement | null>(null);
let previousFocus: HTMLElement | null = null;

function normalize(text: string) {
  return text.trim().toLowerCase();
}

function matches(item: KCommandPaletteItem, keyword: string): number {
  if (!keyword) return 0;
  const haystack = normalize([item.label, item.group, item.description, ...(item.keywords ?? [])].filter(Boolean).join(' '));
  const direct = haystack.indexOf(keyword);
  if (direct >= 0) return direct;
  // 子序列模糊匹配：cpm -> Command Palette
  let cursor = 0;
  let first = -1;
  for (const char of keyword) {
    const found = haystack.indexOf(char, cursor);
    if (found < 0) return -1;
    if (first < 0) first = found;
    cursor = found + 1;
  }
  return 100 + first;
}

const filteredItems = computed(() => {
  const keyword = normalize(query.value);
  return props.items
    .map((item) => ({ item, score: matches(item, keyword) }))
    .filter((entry) => entry.score >= 0)
    .sort((a, b) => a.score - b.score)
    .map((entry) => entry.item);
});

const filteredGroups = computed(() => {
  const groups: { label: string; items: { item: KCommandPaletteItem; index: number }[] }[] = [];
  const map = new Map<string, { item: KCommandPaletteItem; index: number }[]>();
  let index = 0;
  filteredItems.value.forEach((item) => {
    const label = item.group || '命令';
    if (!map.has(label)) {
      map.set(label, []);
      groups.push({ label, items: map.get(label)! });
    }
    const entry = { item, index };
    map.get(label)!.push(entry);
    index += 1;
  });
  return groups;
});

const activeItem = computed(() => filteredItems.value[activeIndex.value]);

function itemId(index: number) {
  return `k-command-item-${uid}-${index}`;
}

watch(
  () => filteredItems.value.length,
  (length) => {
    if (!length) {
      activeIndex.value = 0;
      return;
    }
    activeIndex.value = Math.min(activeIndex.value, length - 1);
  },
);

watch(open, async (value) => {
  if (value) {
    previousFocus = document.activeElement as HTMLElement | null;
    query.value = '';
    activeIndex.value = 0;
    await nextTick();
    inputRef.value?.focus();
  } else {
    previousFocus?.focus?.();
    previousFocus = null;
  }
});

function onInput(event: Event) {
  query.value = (event.target as HTMLInputElement).value;
  activeIndex.value = 0;
  emit('search', query.value);
}

function clearQuery() {
  query.value = '';
  activeIndex.value = 0;
  emit('search', '');
  inputRef.value?.focus();
}

function close() {
  open.value = false;
}

function select(item: KCommandPaletteItem) {
  if (item.disabled) return;
  item.action?.();
  emit('select', item);
  if (props.closeOnSelect) close();
}

function move(delta: number) {
  const count = filteredItems.value.length;
  if (!count) return;
  activeIndex.value = (activeIndex.value + delta + count) % count;
  const node = document.getElementById(itemId(activeIndex.value));
  node?.scrollIntoView?.({ block: 'nearest' });
}

function onInputKeydown(event: KeyboardEvent) {
  const key = event.key;
  if (key === 'ArrowDown') {
    event.preventDefault();
    move(1);
  } else if (key === 'ArrowUp') {
    event.preventDefault();
    move(-1);
  } else if (key === 'Enter') {
    event.preventDefault();
    if (activeItem.value) select(activeItem.value);
  } else if (key === 'Escape') {
    event.preventDefault();
    close();
  } else if (key === 'Home' && !query.value) {
    event.preventDefault();
    activeIndex.value = 0;
  } else if (key === 'End' && !query.value) {
    event.preventDefault();
    activeIndex.value = Math.max(0, filteredItems.value.length - 1);
  }
}

function onDialogKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
    return;
  }
  if (event.key === 'Tab') {
    event.preventDefault();
    inputRef.value?.focus();
  }
}

function matchHotkey(event: KeyboardEvent): boolean {
  if (!props.hotkey) return false;
  const parts = props.hotkey.toLowerCase().split('+').map((part) => part.trim()).filter(Boolean);
  const key = parts.at(-1);
  if (!key) return false;
  const modifiers = parts.slice(0, -1);
  const wantsMod = modifiers.includes('mod') || modifiers.includes('cmd') || modifiers.includes('meta');
  const wantsCtrl = modifiers.includes('ctrl');
  const wantsAlt = modifiers.includes('alt');
  const wantsShift = modifiers.includes('shift');
  if (wantsMod && !(event.metaKey || event.ctrlKey)) return false;
  if (wantsCtrl && !event.ctrlKey) return false;
  if (wantsAlt && !event.altKey) return false;
  if (wantsShift && !event.shiftKey) return false;
  return event.key.toLowerCase() === key;
}

function onGlobalKeydown(event: KeyboardEvent) {
  if (!matchHotkey(event)) return;
  event.preventDefault();
  open.value = true;
}

onMounted(() => {
  if (props.hotkey) window.addEventListener('keydown', onGlobalKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onGlobalKeydown);
});
</script>

<style>
.k-command-palette-overlay {
  position: fixed;
  inset: 0;
  z-index: var(--k-z-index-modal);
  display: flex;
  align-items: flex-start;
  justify-content: center;
  padding: 12vh 16px 16px;
  background: var(--k-color-bg-mask);
}
.k-command-palette {
  display: flex;
  flex-direction: column;
  width: 100%;
  max-width: 560px;
  max-height: min(70vh, 640px);
  overflow: hidden;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-lg);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow);
  color: var(--k-color-text);
}
.k-command-palette-overlay--sm .k-command-palette { max-width: 440px; }
.k-command-palette-overlay--lg .k-command-palette { max-width: 680px; }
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
  flex: 1;
  min-width: 0;
  padding: 2px 0;
  border: none;
  outline: none;
  background: transparent;
  color: var(--k-color-text);
  font: inherit;
  font-size: 15px;
}
.k-command-palette__input::placeholder {
  color: var(--k-color-text-quaternary);
}
.k-command-palette__clear,
.k-command-palette__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  padding: 2px 6px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text-tertiary);
  font: inherit;
  cursor: pointer;
}
.k-command-palette__clear:hover,
.k-command-palette__close:hover {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-command-palette__close:focus-visible,
.k-command-palette__clear:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-command-palette__list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  padding: 6px;
  overscroll-behavior: contain;
}
.k-command-palette__group + .k-command-palette__group {
  margin-top: 4px;
}
.k-command-palette__group-label {
  padding: 6px 10px 4px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-command-palette__item {
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 9px 10px;
  border: none;
  border-radius: var(--k-border-radius);
  background: transparent;
  color: var(--k-color-text);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
.k-command-palette__item.is-active {
  background: var(--k-color-fill-secondary);
}
.k-command-palette__item.is-disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.k-command-palette__item:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px var(--k-color-primary);
}
.k-command-palette__item-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-secondary);
}
.k-command-palette__item-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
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
.k-command-palette__hints span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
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
  .k-command-palette__spinner {
    animation: none;
  }
}
</style>
