<template>
  <Teleport :to="teleportTarget" :disabled="!teleport || inGroup">
    <div
        ref="rootRef"
        data-part="root"
        class="k-float-button"
        :class="[
          `k-float-button--${shape}`,
          `k-float-button--${size}`,
          `k-float-button--${type}`,
          `is-${placement}`,
          {
            'is-draggable': draggable,
            'is-dragging': dragging,
            'is-disabled': disabled,
          },
          classNames?.root,
        ]"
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

      <component
        :is="isLink ? 'a' : 'button'"
        ref="buttonRef"
        data-part="button"
        :type="isLink ? undefined : htmlType"
        :href="isLink ? href : undefined"
        :target="isLink ? target : undefined"
        :rel="isLink && target === '_blank' ? 'noopener noreferrer' : undefined"
        class="k-float-button__button"
        :class="[classNames?.button, { 'is-open': isOpen, 'is-disabled': disabled }]"
        :style="styles?.button"
        :aria-label="ariaLabel"
        :aria-expanded="items.length ? isOpen : undefined"
        :aria-haspopup="items.length ? 'menu' : undefined"
        :aria-disabled="isLink && disabled ? 'true' : undefined"
        :tabindex="isLink && disabled ? -1 : undefined"
        :disabled="isLink ? undefined : disabled"
        @click="onClick"
        @pointerdown="onPointerDown"
      >
        <span data-part="icon" class="k-float-button__icon" :class="classNames?.icon" :style="styles?.icon">
          <slot name="icon">
            <svg v-if="items.length" viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
            <svg v-else viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </slot>
        </span>
        <span v-if="contentText" data-part="description" class="k-float-button__description" :class="classNames?.description" :style="styles?.description">
          {{ contentText }}
        </span>
        <span v-if="badgeView" data-part="badge" class="k-float-button__badge" :class="[classNames?.badge, { 'is-dot': badgeView.dot }]" :style="[badgeView.color ? { background: badgeView.color } : undefined, styles?.badge]">
          {{ badgeView.text }}
        </span>
      </component>
      </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, inject, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import type { CSSProperties, Component } from 'vue';
import { usePopupHost } from '../../../composables/usePopup';
import { K_FLOAT_BUTTON_GROUP_KEY } from './context';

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
export type KFloatButtonAxis = 'both' | 'x' | 'y';
export interface KFloatButtonCoordinate {
  x: number;
  y: number;
}
export interface KFloatButtonBadge {
  count?: number;
  dot?: boolean;
  color?: string;
  overflowCount?: number;
  showZero?: boolean;
}
type FloatButtonPart = 'root' | 'button' | 'icon' | 'description' | 'badge' | 'menu' | 'menuItem' | 'tooltip';

interface KFloatButtonProps {
  items?: KFloatButtonItem[];
  position?: KFloatButtonPosition;
  offset?: [number, number] | number;
  shape?: KFloatButtonShape;
  size?: KFloatButtonSize;
  type?: KFloatButtonType;
  content?: string | number;
  /** @deprecated Use content instead. */
  description?: string;
  tooltip?: string;
  badge?: string | number | KFloatButtonBadge;
  href?: string;
  target?: string;
  htmlType?: 'button' | 'submit' | 'reset';
  draggable?: boolean;
  magnetic?: boolean;
  axis?: KFloatButtonAxis;
  gap?: number;
  disabled?: boolean;
  safeArea?: boolean;
  /** 传送到 popup 容器；false 时原地渲染 */
  teleport?: boolean;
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
  content: undefined,
  description: undefined,
  tooltip: undefined,
  badge: undefined,
  href: undefined,
  target: undefined,
  htmlType: 'button',
  draggable: false,
  magnetic: true,
  axis: 'both',
  gap: undefined,
  disabled: false,
  safeArea: true,
  teleport: true,
  ariaLabel: '快捷操作',
  menuAriaLabel: '快捷操作菜单',
});

const emit = defineEmits<{
  click: [event: MouseEvent];
  select: [item: KFloatButtonItem];
  openChange: [open: boolean];
  dragStart: [coordinate: KFloatButtonCoordinate];
  dragEnd: [coordinate: KFloatButtonCoordinate];
}>();

const coordinate = defineModel<KFloatButtonCoordinate | null>('coordinate', { default: null });
const { teleportTarget, popupTheme } = usePopupHost();
const group = inject(K_FLOAT_BUTTON_GROUP_KEY, null);
const inGroup = computed(() => Boolean(group));
const rootRef = ref<HTMLElement | null>(null);
const buttonRef = ref<HTMLElement | null>(null);
const isOpen = ref(false);
const dragging = ref(false);
const viewport = ref({
  width: typeof window === 'undefined' ? 0 : window.innerWidth,
  height: typeof window === 'undefined' ? 0 : window.innerHeight,
});
const buttonSize = ref({ width: props.size === 'sm' ? 40 : props.size === 'lg' ? 56 : 48, height: 0 });
const pos = ref<KFloatButtonCoordinate | null>(coordinate.value ? { ...coordinate.value } : null);
let startPointer = { x: 0, y: 0 };
let startRect = { x: 0, y: 0 };
let moved = false;
let suppressClick = false;

const isLink = computed(() => !!props.href && !props.items.length);
const contentText = computed(() => props.content ?? props.description);
const badgeView = computed<{ text: string; dot: boolean; color?: string } | null>(() => {
  const badge = props.badge;
  if (badge === undefined || badge === null || badge === '') return null;
  if (typeof badge === 'object') {
    if (badge.dot) return { text: '', dot: true, color: badge.color };
    const count = badge.count ?? 0;
    if (count === 0 && !badge.showZero) return null;
    const overflow = badge.overflowCount ?? 99;
    return {
      text: count > overflow ? `${overflow}+` : String(count),
      dot: false,
      color: badge.color,
    };
  }
  return { text: String(badge), dot: false };
});

const offsets = computed<[number, number]>(() =>
  Array.isArray(props.offset) ? props.offset : [props.offset, props.offset],
);
const effectiveGap = computed(() => props.gap ?? offsets.value[0]);

const placement = computed<KFloatButtonPosition>(() => {
  if (group) return group.position.value;
  if (!pos.value) return props.position;
  const centerX = pos.value.x + buttonSize.value.width / 2;
  const centerY = pos.value.y + (buttonSize.value.height || buttonSize.value.width) / 2;
  return `${centerX < viewport.value.width / 2 ? 'left' : 'right'}-${centerY < viewport.value.height / 2 ? 'top' : 'bottom'}`;
});

function clampCoordinate(value: KFloatButtonCoordinate): KFloatButtonCoordinate {
  if (typeof window === 'undefined') return value;
  const width = buttonSize.value.width || 48;
  const height = buttonSize.value.height || width;
  return {
    x: Math.min(Math.max(value.x, effectiveGap.value), Math.max(viewport.value.width - width - effectiveGap.value, effectiveGap.value)),
    y: Math.min(Math.max(value.y, effectiveGap.value), Math.max(viewport.value.height - height - effectiveGap.value, effectiveGap.value)),
  };
}

const rootStyle = computed<CSSProperties>(() => {
  if (inGroup.value) return { position: 'relative' };
  const [x, y] = offsets.value;
  const style: CSSProperties = { position: 'fixed', zIndex: 'var(--k-z-index-float-button)' };
  if (pos.value) {
    style.left = `${Math.round(pos.value.x)}px`;
    style.top = `${Math.round(pos.value.y)}px`;
    if (!dragging.value) {
      style.transition = 'left 220ms var(--k-motion-ease-out), top 220ms var(--k-motion-ease-out)';
    }
    return style;
  }
  if (props.position.includes('right')) style.right = `${x}px`;
  else style.left = `${x}px`;
  if (props.position.includes('bottom')) {
    style.bottom = props.safeArea ? `calc(${y}px + env(safe-area-inset-bottom, 0px))` : `${y}px`;
  } else {
    style.top = props.safeArea ? `calc(${y}px + env(safe-area-inset-top, 0px))` : `${y}px`;
  }
  return style;
});

function setOpen(next: boolean) {
  if (isOpen.value === next) return;
  isOpen.value = next;
  emit('openChange', next);
}

function onClick(event: MouseEvent) {
  if (suppressClick || props.disabled) {
    event.preventDefault();
    return;
  }
  if (props.items.length) {
    setOpen(!isOpen.value);
    return;
  }
  emit('click', event);
}

function syncButtonSize() {
  const width = buttonRef.value?.offsetWidth;
  const height = buttonRef.value?.offsetHeight;
  if (width) buttonSize.value.width = width;
  if (height) buttonSize.value.height = height;
  else if (!buttonSize.value.height) {
    buttonSize.value.height = props.shape === 'circle'
      ? buttonSize.value.width
      : props.size === 'sm' ? 40 : props.size === 'lg' ? 56 : 48;
  }
}

function onPointerDown(event: PointerEvent) {
  if (!props.draggable || props.disabled || event.button !== 0) return;
  const el = buttonRef.value;
  if (!el) return;
  syncButtonSize();
  const rect = el.getBoundingClientRect();
  startPointer = { x: event.clientX, y: event.clientY };
  startRect = { x: rect.left, y: rect.top };
  moved = false;
  try {
    el.setPointerCapture?.(event.pointerId);
  } catch {
    // 测试环境或非活动指针不支持 pointer capture
  }
  window.addEventListener('pointermove', onPointerMove, { passive: false });
  window.addEventListener('pointerup', onPointerUp);
  window.addEventListener('pointercancel', onPointerUp);
}

function onPointerMove(event: PointerEvent) {
  if (props.disabled) return;
  const deltaX = event.clientX - startPointer.x;
  const deltaY = event.clientY - startPointer.y;
  if (!moved) {
    if (Math.abs(deltaX) + Math.abs(deltaY) < 5) return;
    moved = true;
    dragging.value = true;
    setOpen(false);
    if (!pos.value) {
      pos.value = clampCoordinate({ x: startRect.x, y: startRect.y });
    }
    emit('dragStart', { ...pos.value });
  }
  event.preventDefault();
  const next = clampCoordinate({
    x: props.axis === 'y' ? startRect.x : startRect.x + deltaX,
    y: props.axis === 'x' ? startRect.y : startRect.y + deltaY,
  });
  pos.value = next;
}

function detachDrag() {
  window.removeEventListener('pointermove', onPointerMove);
  window.removeEventListener('pointerup', onPointerUp);
  window.removeEventListener('pointercancel', onPointerUp);
}

function onPointerUp() {
  if (!moved) {
    detachDrag();
    return;
  }
  dragging.value = false;
  detachDrag();
  suppressClick = true;
  setTimeout(() => {
    suppressClick = false;
  }, 0);
  let next = { ...(pos.value ?? clampCoordinate(startRect)) };
  if (props.magnetic && props.axis !== 'y') {
    const center = next.x + buttonSize.value.width / 2;
    next = {
      ...next,
      x: center < viewport.value.width / 2
        ? effectiveGap.value
        : viewport.value.width - buttonSize.value.width - effectiveGap.value,
    };
  }
  pos.value = clampCoordinate(next);
  coordinate.value = { ...pos.value };
  emit('dragEnd', { ...pos.value });
}

function reset() {
  pos.value = null;
  coordinate.value = null;
  setOpen(false);
}

function onResize() {
  if (typeof window === 'undefined') return;
  viewport.value = { width: window.innerWidth, height: window.innerHeight };
  syncButtonSize();
  if (pos.value) {
    pos.value = clampCoordinate(pos.value);
    coordinate.value = { ...pos.value };
  }
}

onMounted(() => {
  if (typeof window === 'undefined') return;
  viewport.value = { width: window.innerWidth, height: window.innerHeight };
  syncButtonSize();
  if (pos.value) pos.value = clampCoordinate(pos.value);
  window.addEventListener('resize', onResize);
});

watch(
  coordinate,
  value => {
    pos.value = value ? clampCoordinate({ ...value }) : null;
  },
  { deep: true },
);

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
    window.removeEventListener('resize', onResize);
    detachDrag();
  });
}

defineExpose({ open: () => setOpen(true), close: () => setOpen(false), reset });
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
  text-decoration: none;
  -webkit-tap-highlight-color: transparent;
  transition: transform var(--k-motion-duration-fast) var(--k-motion-ease-out), box-shadow var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-float-button--square .k-float-button__button {
  width: auto;
  min-width: var(--k-float-button-size);
  padding: 0 14px;
  border-radius: var(--k-border-radius);
}
@media (hover: hover) {
  .k-float-button__button:hover {
    transform: translateY(-1px);
    box-shadow: var(--k-box-shadow);
  }
}
.k-float-button.is-draggable .k-float-button__button {
  cursor: grab;
  touch-action: none;
  user-select: none;
}
.k-float-button.is-dragging .k-float-button__button,
.k-float-button.is-dragging .k-float-button__button:hover {
  cursor: grabbing;
  transform: none;
  box-shadow: var(--k-box-shadow);
}
.k-float-button__button:disabled,
.k-float-button__button.is-disabled {
  cursor: not-allowed;
  opacity: 0.5;
}
.k-float-button__button:active {
  transform: translateY(0) scale(0.96);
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
.k-float-button__badge.is-dot {
  top: 0;
  right: 0;
  width: 8px;
  min-width: 8px;
  height: 8px;
  padding: 0;
}
.k-float-button__tooltip {
  position: absolute;
  top: 50%;
  z-index: 1;
  max-width: min(240px, 45vw);
  transform: translateY(-50%) scale(0.98);
  padding: 4px 8px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-sm);
  background: var(--k-color-bg-elevated);
  box-shadow: var(--k-box-shadow-tertiary);
  color: var(--k-color-text);
  font-size: var(--k-font-size-sm);
  line-height: 1.4;
  white-space: nowrap;
  opacity: 0;
  visibility: hidden;
  pointer-events: none;
  transition: opacity var(--k-motion-duration-fast) var(--k-motion-ease-out), transform var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-float-button.is-right-top .k-float-button__tooltip,
.k-float-button.is-right-bottom .k-float-button__tooltip {
  right: calc(100% + 8px);
}
.k-float-button.is-left-top .k-float-button__tooltip,
.k-float-button.is-left-bottom .k-float-button__tooltip {
  left: calc(100% + 8px);
}
.k-float-button:hover .k-float-button__tooltip,
.k-float-button:focus-within .k-float-button__tooltip {
  transform: translateY(-50%) scale(1);
  opacity: 1;
  visibility: visible;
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
@media (pointer: coarse) {
  .k-float-button--sm {
    --k-float-button-size: 44px;
  }
  .k-float-button__menu-item {
    min-height: 44px;
  }
}
</style>