<template>
  <Teleport :to="teleportTarget">
    <div
      ref="rootRef"
      data-part="root"
      class="k-float-button"
      :class="[`k-float-button--${shape}`, `k-float-button--${size}`, `k-float-button--${type}`, `is-${position}`, classNames?.root]"
      :style="[rootStyle, styles?.root]"
      :data-k-theme="popupTheme"
    >
      <Transition name="k-float-button-menu">
        <div
          v-if="isOpen && items.length"
          data-part="menu"
          class="k-float-button__menu"
          :class="classNames?.menu"
          :style="styles?.menu"
          role="menu"
          :aria-label="menuAriaLabel"
        >
          <button
            v-for="item in items"
            :key="item.key ?? item.label"
            data-part="menu-item"
            type="button"
            class="k-float-button__menu-item"
            :class="[classNames?.menuItem, { 'is-danger': item.danger, 'is-disabled': item.disabled }]"
            :style="styles?.menuItem"
            role="menuitem"
            :disabled="item.disabled"
            @click="select(item)"
          >
            <span v-if="item.icon || $slots['menu-item']" data-part="menu-item-icon" class="k-float-button__menu-item-icon">
              <slot name="menu-item" :item="item">
                <component :is="item.icon" />
              </slot>
            </span>
            <span data-part="menu-item-label" class="k-float-button__menu-item-label">{{ item.label }}</span>
          </button>
        </div>
      </Transition>

      <span v-if="tooltip && !isOpen" data-part="tooltip" class="k-float-button__tooltip" :class="classNames?.tooltip" :style="styles?.tooltip">
        {{ tooltip }}
      </span>

      <button
        ref="buttonRef"
        data-part="button"
        type="button"
        class="k-float-button__button"
        :class="[classNames?.button, { 'is-open': isOpen }]"
        :style="styles?.button"
        :aria-label="ariaLabel"
        :aria-expanded="items.length ? isOpen : undefined"
        :aria-haspopup="items.length ? 'menu' : undefined"
        @click="onClick"
      >
        <span data-part="icon" class="k-float-button__icon" :class="classNames?.icon" :style="styles?.icon">
          <slot name="icon">
            <svg v-if="items.length" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </slot>
        </span>
        <span v-if="description" data-part="description" class="k-float-button__description" :class="classNames?.description" :style="styles?.description">
          {{ description }}
        </span>
        <span v-if="badge !== undefined && badge !== ''" data-part="badge" class="k-float-button__badge" :class="classNames?.badge" :style="styles?.badge">
          {{ badge }}
        </span>
      </button>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import type { CSSProperties, Component } from 'vue';
import { usePopupHost } from '../../composables/usePopup';

defineOptions({ name: 'KFloatButton' });

export interface KFloatButtonItem {
  key?: string | number;
  label: string;
  icon?: Component;
  disabled?: boolean;
  danger?: boolean;
  [key: string]: unknown;
}

export type KFloatButtonPosition = 'right-bottom' | 'left-bottom' | 'right-top' | 'left-top';
export type KFloatButtonSize = 'sm' | 'md' | 'lg';
export type KFloatButtonShape = 'circle' | 'square';
export type KFloatButtonType = 'default' | 'primary';
type FloatButtonPart = 'root' | 'button' | 'icon' | 'description' | 'badge' | 'menu' | 'menuItem' | 'tooltip';

interface KFloatButtonProps {
  items?: KFloatButtonItem[];
  position?: KFloatButtonPosition;
  offset?: [number, number] | number;
  shape?: KFloatButtonShape;
  size?: KFloatButtonSize;
  type?: KFloatButtonType;
  description?: string;
  tooltip?: string;
  badge?: string | number;
  ariaLabel?: string;
  menuAriaLabel?: string;
  classNames?: Partial<Record<FloatButtonPart, string>>;
  styles?: Partial<Record<FloatButtonPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KFloatButtonProps>(), {
  items: () => [],
  position: 'right-bottom',
  offset: () => [24, 24],
  shape: 'circle',
  size: 'md',
  type: 'primary',
  description: undefined,
  tooltip: undefined,
  badge: undefined,
  ariaLabel: '快捷操作',
  menuAriaLabel: '快捷操作菜单',
});

const emit = defineEmits<{
  click: [event: MouseEvent];
  select: [item: KFloatButtonItem];
  openChange: [open: boolean];
}>();

const { teleportTarget, popupTheme } = usePopupHost();
const rootRef = ref<HTMLElement | null>(null);
const buttonRef = ref<HTMLButtonElement | null>(null);
const isOpen = ref(false);

const offsets = computed<[number, number]>(() =>
  Array.isArray(props.offset) ? props.offset : [props.offset, props.offset],
);

const rootStyle = computed<CSSProperties>(() => {
  const [x, y] = offsets.value;
  const style: CSSProperties = { position: 'fixed', zIndex: 'var(--k-z-index-affix)' };
  if (props.position.includes('right')) style.right = `${x}px`;
  else style.left = `${x}px`;
  if (props.position.includes('bottom')) style.bottom = `${y}px`;
  else style.top = `${y}px`;
  return style;
});

function setOpen(next: boolean) {
  if (isOpen.value === next) return;
  isOpen.value = next;
  emit('openChange', next);
}

function onClick(event: MouseEvent) {
  if (props.items.length) {
    setOpen(!isOpen.value);
    return;
  }
  emit('click', event);
}

function select(item: KFloatButtonItem) {
  if (item.disabled) return;
  emit('select', item);
  setOpen(false);
}

function onWindowPointerDown(event: PointerEvent) {
  if (!isOpen.value) return;
  const target = event.target as Node | null;
  if (target && rootRef.value?.contains(target)) return;
  setOpen(false);
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' && isOpen.value) {
    event.preventDefault();
    setOpen(false);
    buttonRef.value?.focus();
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', onWindowPointerDown, true);
  window.addEventListener('keydown', onKeydown);
  onBeforeUnmount(() => {
    window.removeEventListener('pointerdown', onWindowPointerDown, true);
    window.removeEventListener('keydown', onKeydown);
  });
}

defineExpose({ open: () => setOpen(true), close: () => setOpen(false) });
</script>

<style>
.k-float-button {
  --k-float-button-size: 48px;
  --k-float-button-bg: var(--k-color-primary);
  --k-float-button-color: var(--k-color-white, #fff);
  --k-float-button-shadow: var(--k-box-shadow-secondary);

  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 10px;
  font-family: var(--k-font-family);
}
.k-float-button--sm { --k-float-button-size: 40px; }
.k-float-button--lg { --k-float-button-size: 56px; }
.k-float-button--default {
  --k-float-button-bg: var(--k-color-bg-elevated);
  --k-float-button-color: var(--k-color-text);
}
.k-float-button.is-left-bottom,
.k-float-button.is-left-top {
  align-items: flex-start;
}
.k-float-button.is-right-top,
.k-float-button.is-left-top {
  flex-direction: column-reverse;
}
.k-float-button__button {
  position: relative;
  display: flex;
  width: var(--k-float-button-size);
  height: var(--k-float-button-size);
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 0;
  border: 1px solid color-mix(in oklab, var(--k-float-button-bg) 82%, var(--k-color-border));
  border-radius: var(--k-border-radius-full);
  background: var(--k-float-button-bg);
  box-shadow: var(--k-float-button-shadow);
  color: var(--k-float-button-color);
  cursor: pointer;
  outline: none;
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out), box-shadow var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-float-button--square .k-float-button__button {
  width: auto;
  min-width: var(--k-float-button-size);
  padding: 0 14px;
  border-radius: var(--k-border-radius);
}
.k-float-button__button:hover {
  transform: translateY(-1px);
  box-shadow: var(--k-box-shadow);
}
.k-float-button__button:active {
  transform: translateY(0);
}
.k-float-button__button:focus-visible {
  box-shadow: var(--k-box-shadow-primary);
}
.k-float-button__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-float-button__button.is-open .k-float-button__icon {
  transform: rotate(45deg);
}
.k-float-button__description {
  font-size: var(--k-font-size-sm);
  font-weight: 500;
  white-space: nowrap;
}
.k-float-button--circle .k-float-button__description {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
}
.k-float-button__badge {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  border: 2px solid var(--k-color-bg-container);
  border-radius: var(--k-border-radius-full);
  background: var(--k-color-error);
  color: #fff;
  font-size: 10px;
  font-weight: 600;
  line-height: 14px;
  text-align: center;
}
.k-float-button__tooltip {
  padding: 4px 8px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-sm);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow-tertiary);
  color: var(--k-color-text);
  font-size: var(--k-font-size-sm);
  white-space: nowrap;
}
.k-float-button__menu {
  display: flex;
  min-width: 160px;
  flex-direction: column;
  gap: 2px;
  padding: 6px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow-secondary);
}
.k-float-button__menu-item {
  display: flex;
  width: 100%;
  min-height: 34px;
  align-items: center;
  gap: 8px;
  padding: 0 10px;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-font-size);
  text-align: left;
  cursor: pointer;
}
.k-float-button__menu-item:hover:not(:disabled) {
  background: var(--k-color-fill-secondary);
}
.k-float-button__menu-item:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-float-button__menu-item.is-danger { color: var(--k-color-error); }
.k-float-button__menu-item.is-disabled { opacity: 0.45; cursor: not-allowed; }
.k-float-button__menu-item-icon {
  display: inline-flex;
  width: 16px;
  flex: none;
  align-items: center;
  justify-content: center;
  color: var(--k-color-text-tertiary);
}
.k-float-button__menu-item.is-danger .k-float-button__menu-item-icon { color: inherit; }
.k-float-button-menu-enter-active,
.k-float-button-menu-leave-active {
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out), transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
  transform-origin: bottom center;
}
.k-float-button-menu-enter-from,
.k-float-button-menu-leave-to {
  opacity: 0;
  transform: scale(0.94) translateY(6px);
}
@media (prefers-reduced-motion: reduce) {
  .k-float-button-menu-enter-active,
  .k-float-button-menu-leave-active {
    transition: none;
  }
}
</style>