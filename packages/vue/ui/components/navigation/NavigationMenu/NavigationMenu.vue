<template>
  <nav
    ref="rootRef"
    data-part="root"
    class="k-navigation-menu"
    :class="[`k-navigation-menu--${orientation}`, `k-navigation-menu--${size}`, classNames?.root]"
    :style="styles?.root"
    :aria-label="ariaLabel"
  >
    <ul data-part="list" class="k-navigation-menu__list" :class="classNames?.list" :style="styles?.list" role="menubar" :aria-orientation="orientation">
      <li
        v-for="(item, index) in items"
        :key="item.key ?? item.label"
        data-part="item"
        class="k-navigation-menu__item"
        :class="[classNames?.item, { 'is-open': isOpen(item), 'is-active': isActive(item), 'is-disabled': item.disabled }]"
        :style="styles?.item"
        role="none"
        @mouseenter="onItemEnter(item)"
        @mouseleave="onItemLeave(item)"
      >
        <component
          :is="item.href ? 'a' : 'button'"
          :ref="el => setTriggerRef(el as HTMLElement | null, index)"
          data-part="trigger"
          class="k-navigation-menu__trigger"
          :class="[classNames?.trigger, { 'is-open': isOpen(item), 'is-active': isActive(item) }]"
          :style="styles?.trigger"
          :href="item.href"
          :type="item.href ? undefined : 'button'"
          role="menuitem"
          :aria-haspopup="item.children?.length ? 'menu' : undefined"
          :aria-expanded="item.children?.length ? isOpen(item) : undefined"
          :aria-disabled="item.disabled || undefined"
          :tabindex="item.disabled ? -1 : 0"
          @click="onTriggerClick(item)"
          @keydown="onTriggerKeydown(item, index, $event)"
          @focus="onTriggerFocus(item)"
        >
          <slot name="trigger" :item="item" :open="isOpen(item)">
            <span v-if="item.icon" data-part="icon" class="k-navigation-menu__icon" :class="classNames?.icon" :style="styles?.icon">
              <component :is="item.icon" />
            </span>
            <span data-part="label" class="k-navigation-menu__label" :class="classNames?.label" :style="styles?.label">{{ item.label }}</span>
            <svg
              v-if="item.children?.length"
              data-part="chevron"
              class="k-navigation-menu__chevron"
              :class="[classNames?.chevron, { 'is-open': isOpen(item) }]"
              :style="styles?.chevron"
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="1"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </slot>
        </component>

        <Transition :name="orientation === 'horizontal' ? 'k-navigation-menu-pop' : 'k-navigation-menu-collapse'">
          <div
            v-if="item.children?.length && isOpen(item)"
            data-part="panel"
            class="k-navigation-menu__panel"
            :class="classNames?.panel"
            :style="styles?.panel"
            role="menu"
            :aria-label="item.label"
            @mouseenter="cancelClose()"
            @mouseleave="onItemLeave(item)"
            @keydown="onPanelKeydown(item, index, $event)"
          >
            <slot name="panel" :item="item" :close="closeAll">
              <component
                :is="child.href ? 'a' : 'button'"
                v-for="(child, childIndex) in item.children"
                :key="child.key ?? child.label"
                :ref="el => setChildRef(el as HTMLElement | null, index, childIndex)"
                data-part="panel-item"
                class="k-navigation-menu__panel-item"
                :class="[
                  classNames?.panelItem,
                  { 'is-active': model === child.key, 'is-disabled': child.disabled },
                ]"
                :style="styles?.panelItem"
                :href="child.href"
                :type="child.href ? undefined : 'button'"
                role="menuitem"
                :tabindex="child.disabled ? -1 : 0"
                :aria-disabled="child.disabled || undefined"
                @click="selectChild(item, child, $event)"
                @keydown="onChildKeydown(item, index, childIndex, $event)"
              >
                <slot name="item" :item="child" :parent="item">
                  <span v-if="child.icon" data-part="panel-icon" class="k-navigation-menu__panel-icon" :class="classNames?.panelIcon" :style="styles?.panelIcon">
                    <component :is="child.icon" />
                  </span>
                  <span class="k-navigation-menu__panel-body">
                    <span data-part="panel-label" class="k-navigation-menu__panel-label" :class="classNames?.panelLabel" :style="styles?.panelLabel">{{ child.label }}</span>
                    <span v-if="child.description" data-part="panel-description" class="k-navigation-menu__panel-description" :class="classNames?.panelDescription" :style="styles?.panelDescription">
                      {{ child.description }}
                    </span>
                  </span>
                </slot>
              </component>
            </slot>
          </div>
        </Transition>
      </li>
    </ul>
    <slot name="footer" />
  </nav>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties, Component } from 'vue';

defineOptions({ name: 'KNavigationMenu' });

export type KNavigationMenuOrientation = 'horizontal' | 'vertical';
export type KNavigationMenuSize = 'sm' | 'md' | 'lg';
export type KNavigationMenuKey = string | number;

export interface KNavigationMenuItem {
  key?: KNavigationMenuKey;
  label: string;
  href?: string;
  icon?: Component;
  description?: string;
  disabled?: boolean;
  children?: KNavigationMenuItem[];
  [key: string]: unknown;
}

type NavigationPart =
  | 'root' | 'list' | 'item' | 'trigger' | 'icon' | 'label' | 'chevron'
  | 'panel' | 'panelItem' | 'panelIcon' | 'panelLabel' | 'panelDescription';

interface KNavigationMenuProps {
  items?: KNavigationMenuItem[];
  orientation?: KNavigationMenuOrientation;
  size?: KNavigationMenuSize;
  openOnHover?: boolean;
  hoverDelay?: number;
  defaultOpenKeys?: KNavigationMenuKey[];
  ariaLabel?: string;
  classNames?: Partial<Record<NavigationPart, string>>;
  styles?: Partial<Record<NavigationPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KNavigationMenuProps>(), {
  items: () => [],
  orientation: 'horizontal',
  size: 'md',
  openOnHover: true,
  hoverDelay: 120,
  defaultOpenKeys: () => [],
  ariaLabel: '主导航',
});

const model = defineModel<KNavigationMenuKey | null>({ default: null });
const emit = defineEmits<{
  select: [item: KNavigationMenuItem, path: KNavigationMenuItem[]];
  openChange: [keys: KNavigationMenuKey[]];
}>();

const rootRef = ref<HTMLElement | null>(null);
const triggerRefs = ref<HTMLElement[]>([]);
const childRefs = ref<Record<number, HTMLElement[]>>({});
const openKeys = ref<KNavigationMenuKey[]>([...props.defaultOpenKeys]);
let closeTimer: ReturnType<typeof setTimeout> | null = null;

const keyOf = (item: KNavigationMenuItem) => item.key ?? item.label;

const isActive = (item: KNavigationMenuItem) =>
  model.value !== null
  && (keyOf(item) === model.value || Boolean(item.children?.some(child => keyOf(child) === model.value)));

function isOpen(item: KNavigationMenuItem) {
  return openKeys.value.some(key => key === keyOf(item));
}

function setTriggerRef(el: HTMLElement | null, index: number) {
  if (el) triggerRefs.value[index] = el;
}

function setChildRef(el: HTMLElement | null, parentIndex: number, index: number) {
  if (!el) return;
  const list = childRefs.value[parentIndex] ?? [];
  list[index] = el;
  childRefs.value[parentIndex] = list;
}

function cancelClose() {
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = null;
}

function emitOpen(next: KNavigationMenuKey[]) {
  openKeys.value = next;
  emit('openChange', [...next]);
}

function openItem(item: KNavigationMenuItem) {
  const key = keyOf(item);
  if (isOpen(item)) return;
  emitOpen(props.orientation === 'horizontal' ? [key] : [...openKeys.value, key]);
}

function closeItem(item: KNavigationMenuItem) {
  const key = keyOf(item);
  emitOpen(openKeys.value.filter(entry => entry !== key));
}

function toggleItem(item: KNavigationMenuItem) {
  if (isOpen(item)) closeItem(item);
  else openItem(item);
}

function closeAll() {
  if (openKeys.value.length) emitOpen([]);
}

function onItemEnter(item: KNavigationMenuItem) {
  cancelClose();
  if (props.orientation !== 'horizontal' || !props.openOnHover || item.disabled) return;
  if (item.children?.length) openItem(item);
}

function onItemLeave(item: KNavigationMenuItem) {
  if (props.orientation !== 'horizontal' || !props.openOnHover) return;
  cancelClose();
  closeTimer = setTimeout(() => closeItem(item), Math.max(props.hoverDelay, 0));
}

function onTriggerFocus(item: KNavigationMenuItem) {
  cancelClose();
  if (props.orientation === 'horizontal' && item.children?.length) {
    const key = keyOf(item);
    const others = openKeys.value.filter(entry => entry !== key);
    if (others.length) emitOpen(others);
  }
}

function onTriggerClick(item: KNavigationMenuItem) {
  if (item.disabled) return;
  if (item.children?.length) {
    toggleItem(item);
    return;
  }
  selectItem(item, [item]);
}

function selectItem(item: KNavigationMenuItem, path: KNavigationMenuItem[]) {
  model.value = keyOf(item);
  emit('select', item, path);
  if (props.orientation === 'horizontal') closeAll();
}

function selectChild(parent: KNavigationMenuItem, child: KNavigationMenuItem, event: MouseEvent) {
  if (child.disabled) {
    event.preventDefault();
    return;
  }
  if (!child.href) event.preventDefault();
  selectItem(child, [parent, child]);
}

function focusTrigger(index: number) {
  const normalized = (index + props.items.length) % Math.max(props.items.length, 1);
  triggerRefs.value[normalized]?.focus();
}

function focusChild(parentIndex: number, childIndex: number) {
  const target = childRefs.value[parentIndex]?.[childIndex];
  target?.focus();
}

function onTriggerKeydown(item: KNavigationMenuItem, index: number, event: KeyboardEvent) {
  if (item.disabled) return;
  const horizontal = props.orientation === 'horizontal';
  if (!horizontal && event.key === 'ArrowRight' && item.children?.length) {
    event.preventDefault();
    openItem(item);
    nextTick(() => focusChild(index, 0));
  } else if (!horizontal && event.key === 'ArrowLeft') {
    event.preventDefault();
    closeItem(item);
    focusTrigger(index);
  } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    if (!horizontal) return;
    event.preventDefault();
    focusTrigger(index + (event.key === 'ArrowRight' ? 1 : -1));
  } else if (event.key === 'ArrowDown') {
    if (horizontal) {
      event.preventDefault();
      if (item.children?.length) {
        openItem(item);
        nextTick(() => focusChild(index, 0));
      } else {
        focusTrigger(index + 1);
      }
    } else {
      event.preventDefault();
      focusTrigger(index + 1);
    }
  } else if (event.key === 'ArrowUp') {
    if (horizontal) {
      event.preventDefault();
      focusTrigger(index - 1);
    } else {
      event.preventDefault();
      focusTrigger(index - 1);
    }
  } else if (event.key === 'Home' || event.key === 'End') {
    event.preventDefault();
    focusTrigger(event.key === 'Home' ? 0 : props.items.length - 1);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    closeAll();
  } else if (event.key === 'Enter' || event.key === ' ') {
    if (item.children?.length) {
      event.preventDefault();
      toggleItem(item);
    }
  }
}

function onPanelKeydown(item: KNavigationMenuItem, index: number, event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault();
    closeItem(item);
    focusTrigger(index);
  }
}

function onChildKeydown(parent: KNavigationMenuItem, parentIndex: number, childIndex: number, event: KeyboardEvent) {
  const children = parent.children ?? [];
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    focusChild(parentIndex, (childIndex + 1) % children.length);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    focusChild(parentIndex, (childIndex - 1 + children.length) % children.length);
  } else if (event.key === 'Home') {
    event.preventDefault();
    focusChild(parentIndex, 0);
  } else if (event.key === 'End') {
    event.preventDefault();
    focusChild(parentIndex, children.length - 1);
  } else if (event.key === 'Escape') {
    event.preventDefault();
    event.stopPropagation();
    closeItem(parent);
    focusTrigger(parentIndex);
  }
}

function onWindowPointerDown(event: PointerEvent) {
  const target = event.target as Node | null;
  if (target && rootRef.value?.contains(target)) return;
  closeAll();
}

watch(
  () => props.orientation,
  () => closeAll(),
);

onMounted(() => {
  if (typeof window !== 'undefined') window.addEventListener('pointerdown', onWindowPointerDown, true);
});

onBeforeUnmount(() => {
  cancelClose();
  if (typeof window !== 'undefined') window.removeEventListener('pointerdown', onWindowPointerDown, true);
});

defineExpose({ close: closeAll, open: openItem });
</script>

<style>
.k-navigation-menu {
  --k-nav-menu-height: 40px;
  --k-nav-menu-panel-width: 240px;

  position: relative;
  width: 100%;
  min-width: 0;
  font-family: var(--k-font-family);
  color: var(--k-color-text);
}
.k-navigation-menu--sm { --k-nav-menu-height: 34px; }
.k-navigation-menu--lg { --k-nav-menu-height: 46px; }
.k-navigation-menu__list {
  display: flex;
  margin: 0;
  padding: 0;
  gap: 2px;
  list-style: none;
}
.k-navigation-menu--horizontal .k-navigation-menu__list {
  justify-content: center;
}
.k-navigation-menu--vertical .k-navigation-menu__list {
  flex-direction: column;
  width: 100%;
}
.k-navigation-menu__item {
  position: relative;
  min-width: 0;
}
.k-navigation-menu__trigger {
  display: flex;
  width: 100%;
  min-height: var(--k-nav-menu-height);
  align-items: center;
  gap: 8px;
  padding: 0 12px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  outline: none;
}
.k-navigation-menu__trigger:hover:not([aria-disabled='true']),
.k-navigation-menu__trigger.is-open {
  background: var(--k-color-fill-secondary);
}
.k-navigation-menu__trigger.is-active {
  color: var(--k-color-primary-text);
  font-weight: 600;
}
.k-navigation-menu__trigger:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-navigation-menu__trigger[aria-disabled='true'] {
  opacity: 0.45;
  cursor: not-allowed;
}
.k-navigation-menu__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-tertiary);
}
.k-navigation-menu__label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
}
.k-navigation-menu__chevron {
  flex: none;
  margin-left: auto;
  color: var(--k-color-text-tertiary);
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-navigation-menu--vertical .k-navigation-menu__chevron {
  transform: rotate(-90deg);
}
.k-navigation-menu__chevron.is-open {
  transform: rotate(180deg);
}
.k-navigation-menu--vertical .k-navigation-menu__chevron.is-open {
  transform: rotate(0deg);
}
.k-navigation-menu__panel {
  position: absolute;
  top: calc(100% + 4px);
  left: 0;
  z-index: var(--k-z-index-popover);
  display: flex;
  width: var(--k-nav-menu-panel-width);
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow-secondary);
}
.k-navigation-menu--vertical .k-navigation-menu__panel {
  position: static;
  width: 100%;
  margin: 2px 0 4px;
  padding: 4px 0 4px 18px;
  border: none;
  background: transparent;
  box-shadow: none;
}
.k-navigation-menu__panel-item {
  display: flex;
  width: 100%;
  min-height: 36px;
  align-items: flex-start;
  gap: 8px;
  padding: 7px 10px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size);
  text-align: left;
  text-decoration: none;
  cursor: pointer;
  outline: none;
}
.k-navigation-menu__panel-item:hover:not([aria-disabled='true']),
.k-navigation-menu__panel-item.is-active {
  background: var(--k-color-fill-secondary);
}
.k-navigation-menu__panel-item.is-active {
  color: var(--k-color-primary-text);
}
.k-navigation-menu__panel-item:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-navigation-menu__panel-item[aria-disabled='true'] {
  opacity: 0.45;
  cursor: not-allowed;
}
.k-navigation-menu__panel-icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-tertiary);
}
.k-navigation-menu__panel-body {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;
  gap: 2px;
}
.k-navigation-menu__panel-label {
  overflow: hidden;
  line-height: 1.4;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-navigation-menu__panel-description {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: 1.4;
}
.k-navigation-menu-pop-enter-active,
.k-navigation-menu-pop-leave-active {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out), transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
  transform-origin: top left;
}
.k-navigation-menu-pop-enter-from,
.k-navigation-menu-pop-leave-to {
  opacity: 0;
  transform: translateY(-4px) scale(0.98);
}
.k-navigation-menu-collapse-enter-active,
.k-navigation-menu-collapse-leave-active {
  overflow: hidden;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out), max-height var(--k-motion-duration-normal) var(--k-motion-ease-out);
}
.k-navigation-menu-collapse-enter-from,
.k-navigation-menu-collapse-leave-to {
  max-height: 0;
  opacity: 0;
}
.k-navigation-menu-collapse-enter-to,
.k-navigation-menu-collapse-leave-from {
  max-height: 420px;
}
@media (prefers-reduced-motion: reduce) {
  .k-navigation-menu-pop-enter-active,
  .k-navigation-menu-pop-leave-active,
  .k-navigation-menu-collapse-enter-active,
  .k-navigation-menu-collapse-leave-active,
  .k-navigation-menu__chevron {
    transition: none;
  }
}
</style>