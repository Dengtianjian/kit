<template>
  <nav
    ref="rootRef"
    data-part="root"
    class="k-nav-menu"
    :class="[`k-nav-menu--${orientation}`, `k-nav-menu--${size}`, { 'is-disabled': disabled }, classNames?.root]"
    :style="styles?.root"
    :aria-label="ariaLabel"
  >
    <ul
      data-part="list"
      class="k-nav-menu__list"
      :class="classNames?.list"
      :style="styles?.list"
      role="menubar"
      :aria-orientation="orientation"
      @keydown="onNavKeydown"
    >
      <li
        v-for="(item, index) in items"
        :key="keyOf(item, index)"
        class="k-nav-menu__item"
        :class="[
          classNames?.item,
          {
            'is-open': openKey === keyOf(item, index),
            'is-active': isActive(item),
            'is-disabled': disabled || item.disabled,
          },
        ]"
        :style="styles?.item"
        role="none"
        @mouseenter="onItemEnter(item, index)"
        @mouseleave="onItemLeave"
        @focusout="onItemFocusOut"
      >
        <button
          v-if="item.children?.length"
          :ref="(el) => setTriggerRef(el as HTMLElement | null, index)"
          type="button"
          data-part="trigger"
          class="k-nav-menu__trigger"
          :class="[classNames?.trigger, { 'is-open': openKey === keyOf(item, index) }]"
          :style="styles?.trigger"
          role="menuitem"
          aria-haspopup="menu"
          :aria-expanded="openKey === keyOf(item, index)"
          :tabindex="disabled || item.disabled ? -1 : index === activeTrigger ? 0 : -1"
          :disabled="disabled || item.disabled"
          @focus="activeTrigger = index"
          @click="toggle(item, index)"
          @keydown="onTriggerKeydown($event, item, index)"
        >
          <slot name="item" :item="item" :active="isActive(item)" :open="openKey === keyOf(item, index)">
            <span v-if="item.icon" data-part="icon" class="k-nav-menu__icon" :class="classNames?.icon" :style="styles?.icon">
              <component :is="item.icon" />
            </span>
            <span data-part="trigger-label" class="k-nav-menu__trigger-label" :class="classNames?.triggerLabel" :style="styles?.triggerLabel">
              {{ item.label }}
            </span>
            <span
              v-if="item.badge != null"
              data-part="badge"
              class="k-nav-menu__badge"
              :class="classNames?.badge"
              :style="styles?.badge"
            >{{ item.badge }}</span>
            <svg
              data-part="chevron"
              class="k-nav-menu__chevron"
              :class="classNames?.chevron"
              :style="styles?.chevron"
              viewBox="0 0 24 24"
              width="14"
              height="14"
              fill="none"
              stroke="currentColor"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
              aria-hidden="true"
            >
              <path d="M6 9l6 6 6-6" />
            </svg>
          </slot>
        </button>

        <a
          v-else
          :ref="(el) => setTriggerRef(el as HTMLElement | null, index)"
          data-part="trigger"
          class="k-nav-menu__trigger"
          :class="classNames?.trigger"
          :style="styles?.trigger"
          role="menuitem"
          :href="item.href"
          :target="item.target"
          :tabindex="disabled || item.disabled ? -1 : index === activeTrigger ? 0 : -1"
          :aria-current="value === keyOf(item, index) ? 'page' : undefined"
          :aria-disabled="item.disabled || undefined"
          @focus="activeTrigger = index"
          @click="onLeafClick($event, item, index)"
        >
          <slot name="item" :item="item" :active="isActive(item)" :open="false">
            <span v-if="item.icon" data-part="icon" class="k-nav-menu__icon" :class="classNames?.icon" :style="styles?.icon">
              <component :is="item.icon" />
            </span>
            <span data-part="trigger-label" class="k-nav-menu__trigger-label" :class="classNames?.triggerLabel" :style="styles?.triggerLabel">
              {{ item.label }}
            </span>
            <span
              v-if="item.badge != null"
              data-part="badge"
              class="k-nav-menu__badge"
              :class="classNames?.badge"
              :style="styles?.badge"
            >{{ item.badge }}</span>
          </slot>
        </a>

        <Transition name="k-nav-menu">
          <div
            v-if="item.children?.length && openKey === keyOf(item, index)"
            data-part="content"
            class="k-nav-menu__content"
            :class="classNames?.content"
            :style="styles?.content"
            role="menu"
            :aria-label="item.label"
          >
            <slot name="content" :item="item" :close="closeMenu">
              <component
                :is="child.href ? 'a' : 'button'"
                v-for="(child, childIndex) in item.children"
                :key="child.key ?? childIndex"
                data-part="link"
                class="k-nav-menu__link"
                :class="[
                  classNames?.link,
                  { 'is-active': value === keyOf(child, childIndex), 'is-disabled': child.disabled },
                ]"
                :style="styles?.link"
                role="menuitem"
                :type="child.href ? undefined : 'button'"
                :href="child.href"
                :target="child.target"
                :disabled="child.href ? undefined : Boolean(child.disabled)"
                :aria-disabled="child.disabled || undefined"
                :aria-current="value === keyOf(child, childIndex) ? 'page' : undefined"
                @click="onChildClick($event, child, item, childIndex)"
              >
                <span v-if="child.icon" data-part="link-icon" class="k-nav-menu__link-icon" :class="classNames?.linkIcon" :style="styles?.linkIcon">
                  <component :is="child.icon" />
                </span>
                <span class="k-nav-menu__link-main">
                  <span data-part="link-label" class="k-nav-menu__link-label" :class="classNames?.linkLabel" :style="styles?.linkLabel">
                    {{ child.label }}
                  </span>
                  <span
                    v-if="child.description"
                    data-part="link-description"
                    class="k-nav-menu__link-description"
                    :class="classNames?.linkDescription"
                    :style="styles?.linkDescription"
                  >{{ child.description }}</span>
                </span>
                <span v-if="child.badge != null" data-part="badge" class="k-nav-menu__badge">{{ child.badge }}</span>
              </component>
            </slot>
          </div>
        </Transition>
      </li>
    </ul>
  </nav>
</template>

<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue';
import type { CSSProperties, Component } from 'vue';

defineOptions({ name: 'KNavigationMenu' });

export interface KNavigationMenuItem {
  key?: string | number;
  label: string;
  icon?: Component;
  badge?: string | number;
  description?: string;
  href?: string;
  target?: string;
  disabled?: boolean;
  children?: KNavigationMenuItem[];
  [key: string]: unknown;
}

export type KNavigationMenuOrientation = 'horizontal' | 'vertical';
export type KNavigationMenuSize = 'sm' | 'md' | 'lg';
type NavigationMenuPart =
  | 'root'
  | 'list'
  | 'item'
  | 'trigger'
  | 'triggerLabel'
  | 'icon'
  | 'badge'
  | 'chevron'
  | 'content'
  | 'link'
  | 'linkIcon'
  | 'linkLabel'
  | 'linkDescription';

interface KNavigationMenuProps {
  items?: KNavigationMenuItem[];
  orientation?: KNavigationMenuOrientation;
  size?: KNavigationMenuSize;
  trigger?: 'hover' | 'click';
  closeOnSelect?: boolean;
  disabled?: boolean;
  ariaLabel?: string;
  classNames?: Partial<Record<NavigationMenuPart, string>>;
  styles?: Partial<Record<NavigationMenuPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KNavigationMenuProps>(), {
  items: () => [],
  orientation: 'horizontal',
  size: 'md',
  trigger: 'hover',
  closeOnSelect: true,
  disabled: false,
  ariaLabel: '主导航',
  classNames: undefined,
  styles: undefined,
});

const value = defineModel<string | number | null>('value', { default: null });

const emit = defineEmits<{
  select: [item: KNavigationMenuItem, parent?: KNavigationMenuItem];
  openChange: [key: string | number | null, open: boolean];
}>();

const openKey = ref<string | number | null>(null);
const triggerRefs = ref<(HTMLElement | null)[]>([]);
const activeTrigger = ref(0);
const rootRef = ref<HTMLElement | null>(null);
let closeTimer: ReturnType<typeof setTimeout> | undefined;

function keyOf(item: KNavigationMenuItem, index: number): string | number {
  return item.key ?? `${item.label}-${index}`;
}

function isActive(item: KNavigationMenuItem): boolean {
  if (value.value === item.key) return true;
  return Boolean(item.children?.some((child) => value.value === child.key));
}

function setTriggerRef(el: HTMLElement | null, index: number) {
  triggerRefs.value[index] = el;
}

function cancelClose() {
  if (closeTimer) clearTimeout(closeTimer);
  closeTimer = undefined;
}

function setOpen(item: KNavigationMenuItem, index: number, open: boolean) {
  const key = open ? keyOf(item, index) : null;
  if (openKey.value === key) return;
  openKey.value = key;
  emit('openChange', key, open);
}

function toggle(item: KNavigationMenuItem, index: number) {
  if (props.disabled || item.disabled) return;
  setOpen(item, index, openKey.value !== keyOf(item, index));
}

function closeMenu() {
  if (openKey.value !== null) {
    openKey.value = null;
    emit('openChange', null, false);
  }
}

function onItemEnter(item: KNavigationMenuItem, index: number) {
  if (props.trigger !== 'hover' || props.orientation === 'vertical') return;
  cancelClose();
  if (item.children?.length && !item.disabled) setOpen(item, index, true);
}

function onItemLeave() {
  if (props.trigger !== 'hover' || props.orientation === 'vertical') return;
  cancelClose();
  closeTimer = setTimeout(closeMenu, 120);
}

function onItemFocusOut(event: FocusEvent) {
  const item = event.currentTarget as HTMLElement;
  const nextTarget = event.relatedTarget as Node | null;
  if (!nextTarget || !item.contains(nextTarget)) closeMenu();
}

function onDocumentClick(event: MouseEvent) {
  if (openKey.value === null) return;
  const target = event.target as Node;
  if (rootRef.value && !rootRef.value.contains(target)) closeMenu();
}

function selectItem(item: KNavigationMenuItem, parent: KNavigationMenuItem | undefined, index: number) {
  if (item.disabled) return;
  value.value = keyOf(item, index);
  emit('select', item, parent);
  if (props.closeOnSelect) closeMenu();
}

function onLeafClick(event: MouseEvent, item: KNavigationMenuItem, index: number) {
  if (props.disabled || item.disabled) {
    event.preventDefault();
    return;
  }
  if (!item.href) event.preventDefault();
  selectItem(item, undefined, index);
}

function onChildClick(event: MouseEvent, child: KNavigationMenuItem, parent: KNavigationMenuItem, index: number) {
  if (child.disabled) {
    event.preventDefault();
    return;
  }
  if (!child.href) event.preventDefault();
  selectItem(child, parent, index);
}

function focusTrigger(index: number) {
  const count = props.items.length;
  if (!count) return;
  const next = (index + count) % count;
  activeTrigger.value = next;
  nextTick(() => triggerRefs.value[next]?.focus());
}

function focusFirstLink(index: number) {
  nextTick(() => {
    const container = triggerRefs.value[index]?.closest('.k-nav-menu__item');
    container?.querySelector<HTMLElement>('.k-nav-menu__link')?.focus();
  });
}

function onTriggerKeydown(event: KeyboardEvent, item: KNavigationMenuItem, index: number) {
  const hasChildren = Boolean(item.children?.length);
  if (event.key === 'ArrowDown' && hasChildren) {
    event.preventDefault();
    setOpen(item, index, true);
    focusFirstLink(index);
    return;
  }
  if ((event.key === 'Enter' || event.key === ' ') && hasChildren) {
    event.preventDefault();
    toggle(item, index);
    return;
  }
  if (event.key === 'Escape') {
    event.preventDefault();
    closeMenu();
    return;
  }
  if (props.orientation === 'horizontal') {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      focusTrigger(index + 1);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      focusTrigger(index - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      focusTrigger(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      focusTrigger(props.items.length - 1);
    }
  }
}

function onNavKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    closeMenu();
    return;
  }
  const target = event.target as HTMLElement;
  if (!target.classList.contains('k-nav-menu__link')) return;
  const container = target.closest('.k-nav-menu__item');
  if (!container) return;
  const links = Array.from(container.querySelectorAll<HTMLElement>('.k-nav-menu__link'));
  const current = links.indexOf(target);
  if (event.key === 'ArrowDown') {
    event.preventDefault();
    links[(current + 1) % links.length]?.focus();
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    links[(current - 1 + links.length) % links.length]?.focus();
  }
}

onMounted(() => {
  document.addEventListener('click', onDocumentClick);
});

onBeforeUnmount(() => {
  document.removeEventListener('click', onDocumentClick);
  cancelClose();
});
</script>

<style>
.k-nav-menu {
  --k-nav-menu-height: 36px;
  --k-nav-menu-font-size: var(--k-font-size);
  --k-nav-menu-gap: 4px;

  width: 100%;
  min-width: 0;
  color: var(--k-color-text);
  font-size: var(--k-nav-menu-font-size);
}
.k-nav-menu--sm {
  --k-nav-menu-height: 30px;
  --k-nav-menu-font-size: var(--k-font-size-sm);
}
.k-nav-menu--lg {
  --k-nav-menu-height: 42px;
  --k-nav-menu-font-size: var(--k-font-size-lg);
}
.k-nav-menu.is-disabled {
  opacity: 0.5;
  pointer-events: none;
}
.k-nav-menu__list {
  display: flex;
  gap: var(--k-nav-menu-gap);
  margin: 0;
  padding: 0;
  list-style: none;
}
.k-nav-menu--horizontal .k-nav-menu__list {
  align-items: center;
  overflow-x: auto;
  scrollbar-width: none;
}
.k-nav-menu--horizontal .k-nav-menu__list::-webkit-scrollbar {
  display: none;
}
.k-nav-menu--vertical .k-nav-menu__list {
  flex-direction: column;
  align-items: stretch;
}
.k-nav-menu__item {
  position: relative;
  min-width: 0;
}
.k-nav-menu--vertical .k-nav-menu__item {
  border-bottom: 1px solid var(--k-color-border-secondary);
}
.k-nav-menu__trigger {
  display: flex;
  align-items: center;
  gap: 6px;
  width: 100%;
  height: var(--k-nav-menu-height);
  padding: 0 10px;
  border: none;
  border-radius: var(--k-border-radius);
  background: transparent;
  color: var(--k-color-text-secondary);
  font: inherit;
  text-decoration: none;
  cursor: pointer;
  white-space: nowrap;
  transition: background var(--k-motion-duration-fast) var(--k-motion-ease-out), color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-nav-menu__trigger:hover,
.k-nav-menu__trigger.is-open {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-nav-menu__item.is-active > .k-nav-menu__trigger {
  color: var(--k-color-primary);
  font-weight: var(--k-font-weight-strong);
}
.k-nav-menu__trigger:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-nav-menu__item.is-disabled .k-nav-menu__trigger,
.k-nav-menu__trigger:disabled {
  color: var(--k-color-text-disabled);
  cursor: not-allowed;
}
.k-nav-menu__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
}
.k-nav-menu__badge {
  display: inline-flex;
  align-items: center;
  height: 16px;
  padding: 0 5px;
  border-radius: var(--k-border-radius-full);
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text-secondary);
  font-size: 11px;
  line-height: 1;
}
.k-nav-menu__chevron {
  flex: none;
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-nav-menu__trigger.is-open .k-nav-menu__chevron {
  transform: rotate(180deg);
}
.k-nav-menu__content {
  position: absolute;
  top: calc(100% + 6px);
  left: 0;
  z-index: var(--k-z-index-popover);
  min-width: 220px;
  padding: 6px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow-secondary);
}
.k-nav-menu--vertical .k-nav-menu__content {
  position: static;
  min-width: 0;
  margin: 0 0 8px 16px;
  padding: 0;
  border: none;
  border-left: 1px solid var(--k-color-border-secondary);
  border-radius: 0;
  background: transparent;
  box-shadow: none;
}
.k-nav-menu__link {
  display: flex;
  align-items: flex-start;
  gap: 10px;
  width: 100%;
  padding: 8px 10px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font: inherit;
  text-align: left;
  text-decoration: none;
  cursor: pointer;
}
.k-nav-menu__link:hover {
  background: var(--k-color-fill-secondary);
}
.k-nav-menu__link:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-nav-menu__link.is-active {
  color: var(--k-color-primary);
}
.k-nav-menu__link.is-disabled {
  opacity: 0.45;
  cursor: not-allowed;
}
.k-nav-menu__link-icon {
  display: inline-flex;
  flex: none;
  margin-top: 2px;
  color: var(--k-color-text-secondary);
}
.k-nav-menu__link-main {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.k-nav-menu__link-label {
  font-size: var(--k-nav-menu-font-size);
  line-height: 1.4;
}
.k-nav-menu__link-description {
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  line-height: 1.4;
}
.k-nav-menu-enter-active,
.k-nav-menu-leave-active {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out), transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-nav-menu-enter-from,
.k-nav-menu-leave-to {
  opacity: 0;
  transform: translateY(-4px);
}
@media (prefers-reduced-motion: reduce) {
  .k-nav-menu__trigger,
  .k-nav-menu__chevron,
  .k-nav-menu-enter-active,
  .k-nav-menu-leave-active {
    transition: none;
  }
}
</style>
