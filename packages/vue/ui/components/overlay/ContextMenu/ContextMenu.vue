<template>
  <div
    data-part="trigger"
    class="k-context-menu__trigger"
    @contextmenu="onContextMenu"
    @keydown="onTriggerKeydown"
  >
    <slot />
  </div>

  <Teleport :to="teleportTarget">
    <Transition name="k-context-menu">
      <div
        v-if="visible"
        class="k-context-menu__overlay"
        :class="popupClasses"
        :data-k-theme="popupTheme"
        @mousedown.self="close"
      >
        <div
          ref="menuRef"
          data-part="root"
          class="k-context-menu"
          :class="classNames?.root"
          :style="[menuStyle, styles?.root]"
          role="menu"
          :aria-label="ariaLabel"
          @keydown="onMenuKeydown"
        >
          <div v-if="$slots.header" data-part="header" class="k-context-menu__header" :class="classNames?.header" :style="styles?.header">
            <slot name="header" />
          </div>
          <template v-for="(item, index) in items" :key="item.key ?? index">
            <div
              v-if="item.divider"
              data-part="divider"
              class="k-context-menu__divider"
              :class="classNames?.divider"
              :style="styles?.divider"
              role="separator"
            />
            <button
              v-else
              :ref="(el) => setItemRef(el as HTMLButtonElement | null, index)"
              data-part="item"
              type="button"
              class="k-context-menu__item"
              :class="[
                classNames?.item,
                { 'is-danger': item.danger, 'is-disabled': item.disabled },
              ]"
              :style="styles?.item"
              role="menuitem"
              :tabindex="item.disabled ? -1 : 0"
              :disabled="item.disabled"
              @click="select(item, $event)"
              @mouseenter="activeIndex = index"
            >
              <span v-if="item.icon || $slots.icon" data-part="item-icon" class="k-context-menu__item-icon" :class="classNames?.itemIcon" :style="styles?.itemIcon">
                <slot name="icon" :item="item">
                  <component :is="item.icon" />
                </slot>
              </span>
              <span data-part="label" class="k-context-menu__label" :class="classNames?.label" :style="styles?.label">
                <slot name="item" :item="item">{{ item.label }}</slot>
              </span>
              <span v-if="item.shortcut" data-part="shortcut" class="k-context-menu__shortcut" :class="classNames?.shortcut" :style="styles?.shortcut">{{ item.shortcut }}</span>
            </button>
          </template>
          <div v-if="$slots.footer" data-part="footer" class="k-context-menu__footer" :class="classNames?.footer" :style="styles?.footer">
            <slot name="footer" />
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, ref } from 'vue';
import type { CSSProperties, Component } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';

defineOptions({ name: 'KContextMenu' });

export interface KContextMenuItem {
  key?: string | number;
  label?: string;
  icon?: Component;
  shortcut?: string;
  disabled?: boolean;
  danger?: boolean;
  divider?: boolean;
  [key: string]: unknown;
}

type ContextMenuPart =
  | 'root' | 'trigger' | 'header' | 'item' | 'itemIcon' | 'label'
  | 'shortcut' | 'divider' | 'footer';

interface KContextMenuProps {
  items?: KContextMenuItem[];
  disabled?: boolean;
  ariaLabel?: string;
  classNames?: Partial<Record<ContextMenuPart, string>>;
  styles?: Partial<Record<ContextMenuPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KContextMenuProps>(), {
  items: () => [],
  disabled: false,
  ariaLabel: '上下文菜单',
});

const emit = defineEmits<{
  select: [item: KContextMenuItem, event: MouseEvent | KeyboardEvent];
  open: [position: { x: number; y: number }];
  close: [];
}>();

const { teleportTarget, popupClasses, popupTheme } = usePopupHost();
const visible = ref(false);
const menuRef = ref<HTMLElement | null>(null);
const itemRefs = ref<HTMLButtonElement[]>([]);
const point = ref({ x: 0, y: 0 });
const menuSize = ref({ width: 0, height: 0 });
const activeIndex = ref(-1);

const menuStyle = {
  get left() {
    const max = typeof window === 'undefined' ? 0 : window.innerWidth - menuSize.value.width - 8;
    return `${Math.max(8, Math.min(point.value.x, max || point.value.x))}px`;
  },
  get top() {
    const max = typeof window === 'undefined' ? 0 : window.innerHeight - menuSize.value.height - 8;
    return `${Math.max(8, Math.min(point.value.y, max || point.value.y))}px`;
  },
};

function setItemRef(el: HTMLButtonElement | null, index: number) {
  if (el) itemRefs.value[index] = el;
}

function resetRefs() {
  itemRefs.value = [];
  activeIndex.value = -1;
}

async function openAt(x: number, y: number) {
  if (props.disabled) return;
  point.value = { x, y };
  visible.value = true;
  emit('open', { x, y });
  await nextTick();
  if (menuRef.value) {
    const rect = menuRef.value.getBoundingClientRect();
    menuSize.value = { width: rect.width, height: rect.height };
  }
  focusFirst();
}

function close() {
  if (!visible.value) return;
  visible.value = false;
  resetRefs();
  emit('close');
}

function onContextMenu(event: MouseEvent) {
  if (props.disabled) return;
  event.preventDefault();
  event.stopPropagation();
  openAt(event.clientX, event.clientY);
}

function onTriggerKeydown(event: KeyboardEvent) {
  if (event.key !== 'ContextMenu' && !(event.shiftKey && event.key === 'F10')) return;
  if (props.disabled) return;
  event.preventDefault();
  const target = event.currentTarget as HTMLElement | null;
  const rect = target?.getBoundingClientRect();
  openAt(rect?.left ?? 0, (rect?.bottom ?? 0) + 4);
}

function enabledIndexes() {
  return props.items
    .map((item, index) => ({ item, index }))
    .filter(entry => !entry.item.divider && !entry.item.disabled)
    .map(entry => entry.index);
}

function focusFirst() {
  const first = enabledIndexes()[0];
  if (first === undefined) return;
  activeIndex.value = first;
  itemRefs.value[first]?.focus();
}

function moveFocus(step: 1 | -1) {
  const indexes = enabledIndexes();
  if (!indexes.length) return;
  const current = indexes.indexOf(activeIndex.value);
  const next = current === -1
    ? (step === 1 ? 0 : indexes.length - 1)
    : (current + step + indexes.length) % indexes.length;
  activeIndex.value = indexes[next];
  itemRefs.value[indexes[next]]?.focus();
}

function onMenuKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    close();
    return;
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveFocus(1);
    return;
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveFocus(-1);
    return;
  }
  if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    const indexes = enabledIndexes();
    const index = event.key === 'Home' ? indexes[0] : indexes[indexes.length - 1];
    if (index !== undefined) {
      activeIndex.value = index;
      itemRefs.value[index]?.focus();
    }
    return;
  }
  if (event.key === 'Enter' || event.key === ' ') {
    const item = props.items[activeIndex.value];
    if (item && !item.disabled && !item.divider) {
      event.preventDefault();
      select(item, event);
    }
  }
}

function select(item: KContextMenuItem, event: MouseEvent | KeyboardEvent) {
  if (item.disabled || item.divider) return;
  emit('select', item, event);
  close();
}

function onWindowPointerDown(event: PointerEvent) {
  if (!visible.value) return;
  const target = event.target as Node | null;
  if (target && menuRef.value?.contains(target)) return;
  close();
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', onWindowPointerDown, true);
  onBeforeUnmount(() => window.removeEventListener('pointerdown', onWindowPointerDown, true));
}

defineExpose({ openAt, close });
</script>

<style>
.k-context-menu__trigger {
  display: contents;
}
.k-context-menu__overlay {
  position: fixed;
  z-index: var(--k-z-index-popover);
  inset: 0;
}
.k-context-menu {
  --k-context-menu-min-width: 180px;
  --k-context-menu-padding: 4px;
  --k-context-menu-item-height: 34px;

  position: fixed;
  min-width: var(--k-context-menu-min-width);
  padding: var(--k-context-menu-padding);
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow-secondary);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  font-size: var(--k-font-size);
  outline: none;
}
.k-context-menu__header,
.k-context-menu__footer {
  padding: 6px 10px;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
.k-context-menu__item {
  display: flex;
  width: 100%;
  min-height: var(--k-context-menu-item-height);
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: inherit;
  text-align: left;
  cursor: pointer;
  outline: none;
}
.k-context-menu__item:hover:not(:disabled),
.k-context-menu__item:focus-visible {
  background: var(--k-color-fill-secondary);
}
.k-context-menu__item:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-context-menu__item.is-danger {
  color: var(--k-color-error);
}
.k-context-menu__item.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-context-menu__item-icon {
  display: inline-flex;
  width: 16px;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-tertiary);
}
.k-context-menu__item.is-danger .k-context-menu__item-icon {
  color: inherit;
}
.k-context-menu__label {
  min-width: 0;
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-context-menu__shortcut {
  flex: none;
  margin-left: 16px;
  color: var(--k-color-text-tertiary);
  font-family: var(--k-font-family-mono);
  font-size: 11px;
}
.k-context-menu__item + .k-context-menu__item {
  margin-block-start: 2px;
}
.k-context-menu__divider {
  height: 1px;
  margin: 4px 6px;
  background: var(--k-color-border-secondary);
}
.k-context-menu-enter-active,
.k-context-menu-leave-active {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-context-menu-enter-from,
.k-context-menu-leave-to {
  opacity: 0;
}
.k-context-menu-enter-active .k-context-menu,
.k-context-menu-leave-active .k-context-menu {
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-context-menu-enter-from .k-context-menu,
.k-context-menu-leave-to .k-context-menu {
  transform: scale(0.97);
}
@media (prefers-reduced-motion: reduce) {
  .k-context-menu-enter-active,
  .k-context-menu-leave-active {
    transition: none;
  }
}
</style>