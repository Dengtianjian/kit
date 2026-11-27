<template>
  <nav
    ref="rootEl"
    data-part="root"
    class="k-tabbar"
    :class="[
      {
        'is-fixed': fixed,
        'has-safe-area': safeArea,
        'is-floating': mode === 'floating',
      },
      classNames?.root,
    ]"
    :style="rootStyle"
    aria-label="底部导航"
    role="tablist"
  >
    <button
      v-for="(item, index) in items"
      :key="item.key"
      :ref="el => setItemEl(el, index)"
      type="button"
      role="tab"
      data-part="item"
      :disabled="item.disabled"
      :aria-label="item.ariaLabel"
      :aria-disabled="item.disabled || undefined"
      :aria-selected="item.key === active ? 'true' : 'false'"
      :tabindex="item.key === active ? 0 : -1"
      :class="[
        'k-tabbar__item',
        {
          'is-active': item.key === active,
          'is-disabled': item.disabled,
          'is-tabbar-bouncing': bouncingKey === item.key,
          'is-icon-only':
            !item.render && Boolean(itemIcon(item)) && item.title === undefined && item.activeTitle === undefined,
          'is-text-only': !item.render && !item.icon && (item.title !== undefined || item.activeTitle !== undefined),
          'is-hide-label': item.key === active && activeHideOf(item) === 'label',
          'is-hide-icon': item.key === active && activeHideOf(item) === 'icon',
        },
        classNames?.item,
        item.key === active ? classNames?.itemActive : undefined,
      ]"
      :style="[styles?.item, item.key === active ? styles?.itemActive : null]"
      @click="selectItem(item, index)"
      @keydown="onKeydown($event, index)"
    >
      <slot name="item" :item="item" :index="index" :active="item.key === active">
        <ItemRenderHost
          v-if="item.render"
          :render="item.render"
          :scope="{ item, index, active: item.key === active }"
        />
        <template v-else>
          <span v-if="itemIcon(item)" data-part="icon" class="k-tabbar__icon" :class="classNames?.icon" :style="styles?.icon" aria-hidden="true">
            <component :is="itemIcon(item)" />
          </span>
          <span
            v-if="item.title !== undefined || item.activeTitle !== undefined || !item.icon"
            data-part="label"
            class="k-tabbar__label"
            :class="classNames?.label"
            :style="styles?.label"
          >
            <KNode :node="itemLabel(item)" />
          </span>
          <span
            v-if="item.badge"
            data-part="badge"
            class="k-tabbar__badge"
            :class="[
              { 'is-dot': item.badge === true },
              classNames?.badge,
            ]"
            :style="styles?.badge"
          >
            {{ item.badge === true ? '' : item.badge }}
          </span>
        </template>
      </slot>
    </button>
    <Transition name="k-tabbar-pop">
      <div v-if="panelItem" ref="panelEl" class="k-tabbar__panel" :class="{ 'is-bubble': menuVariant === 'bubble' }" :style="panelStyle" role="menu" aria-label="子菜单">
        <div class="k-tabbar__panel-inner">
          <button
            v-for="(child, ci) in panelItem.children"
            :key="child.key"
            type="button"
            role="menuitem"
            class="k-tabbar__panel-item"
            :class="{ 'is-disabled': child.disabled }"
            :disabled="child.disabled"
            @click="selectChild(panelItem, child)"
          >
            <slot name="children" :item="panelItem" :child="child" :index="ci">
              <span
                v-if="child.icon"
                class="k-tabbar__panel-icon"
                :style="child.iconColor ? { color: child.iconColor } : undefined"
                aria-hidden="true"
              >
                <component :is="child.icon" />
              </span>
              <KNode :node="child.title ?? child.key" />
            </slot>
          </button>
        </div>
      </div>
    </Transition>
  </nav>
</template>

<script setup lang="ts">
import { computed, defineComponent, nextTick, onBeforeUnmount, ref, watch } from 'vue';
import type { CSSProperties, PropType, VNodeChild } from 'vue';
import { KNode } from '../../../utils/vnode';
import type { KTabBarChild, KTabBarItem, KTabBarItemRenderScope, KTabBarPart } from './types';

defineOptions({ name: 'KTabBar' });

/* 单项自定义渲染宿主：组件类型稳定，scope 变更只触发重渲染，不重建节点 */
const ItemRenderHost = defineComponent({
  name: 'KTabBarItemRenderHost',
  props: {
    render: { type: Function as PropType<(scope: KTabBarItemRenderScope) => VNodeChild>, required: true },
    scope: { type: Object as PropType<KTabBarItemRenderScope>, required: true },
  },
  setup(props) {
    return () => props.render(props.scope);
  },
});

interface KTabBarProps {
  items: KTabBarItem[];
  active?: string;
  fixed?: boolean;
  safeArea?: boolean;
  /** 外观模式：default = 贴底通栏；floating = 悬浮卡片 */
  mode?: 'default' | 'floating';
  /** 圆角；数字按 px 处理，缺省 default 0 / floating 全圆 */
  radius?: number | string;
  /** 子菜单形态：full = 铺满栏上方；bubble = 锚定点击项的气泡 */
  menuVariant?: 'full' | 'bubble';
  /** 点击切换时的缩放回弹；单项可用 item.bounce 覆盖 */
  bounce?: boolean;
  /** 选中时隐藏文案或图标；单项可用 item.activeHide 覆盖 */
  activeHide?: 'label' | 'icon';
  classNames?: Partial<Record<KTabBarPart, string>>;
  styles?: Partial<Record<KTabBarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KTabBarProps>(), {
  items: () => [],
  active: undefined,
  fixed: true,
  safeArea: true,
  mode: 'default',
  radius: undefined,
  menuVariant: 'full',
  bounce: false,
  activeHide: undefined,
});

const rootStyle = computed<CSSProperties>(() => ({
  ...(props.styles?.root ?? {}),
  ...(props.radius != null
    ? { '--k-tabbar-radius': typeof props.radius === 'number' ? `${props.radius}px` : props.radius }
    : {}),
}));

const emit = defineEmits<{
  change: [key: string, item: KTabBarItem];
  'update:active': [key: string];
  childClick: [key: string, child: KTabBarChild, item: KTabBarItem];
}>();

const rootEl = ref<HTMLElement | null>(null);
const panelEl = ref<HTMLElement | null>(null);
const panelLeft = ref(0);
const arrowLeft = ref(0);
const openKey = ref<string>('');
const bouncingKey = ref<string>('');

const panelStyle = computed<CSSProperties | undefined>(() => {
  if (props.menuVariant !== 'bubble') return undefined;
  return {
    left: `${panelLeft.value}px`,
    '--k-tabbar-arrow-left': `${arrowLeft.value}px`,
  } as CSSProperties;
});
const itemEls: (HTMLElement | null)[] = [];
const innerActive = ref('');

const panelItem = computed(() =>
  openKey.value
    ? props.items.find(item => item.key === openKey.value && item.children?.length)
    : undefined,
);

const active = computed(() => {
  const value = props.active ?? innerActive.value;
  if (value && props.items.some(item => item.key === value && !item.disabled)) return value;
  return props.items.find(item => !item.disabled)?.key ?? '';
});

function setItemEl(el: unknown, index: number) {
  itemEls[index] = el as HTMLElement | null;
}

/* 点击回弹：先缩后放再回落；state 驱动 class，避免 Vue 重渲染把命令式 class 冲掉 */
function bounceItem(item: KTabBarItem, index: number) {
  const el = itemEls[index];
  bouncingKey.value = '';
  nextTick(() => {
    if (el) void el.offsetWidth;
    bouncingKey.value = item.key;
    if (!el) return;
    const clear = () => {
      if (bouncingKey.value === item.key) bouncingKey.value = '';
      el.removeEventListener('animationend', clear);
    };
    el.addEventListener('animationend', clear);
  });
}

function itemIcon(item: KTabBarItem) {
  return item.key === active.value && item.activeIcon ? item.activeIcon : item.icon;
}

function itemLabel(item: KTabBarItem) {
  if (item.key === active.value && item.activeTitle !== undefined) return item.activeTitle;
  return item.title ?? item.key;
}

function activeHideOf(item: KTabBarItem) {
  return item.activeHide ?? props.activeHide;
}

function selectItem(item: KTabBarItem, index: number) {
  if (item.disabled) return;
  if (item.bounce ?? props.bounce) bounceItem(item, index);
  if (item.children?.length) {
    openKey.value = openKey.value === item.key ? '' : item.key;
  } else if (openKey.value) {
    openKey.value = '';
  }
  if (item.key === active.value) return;
  if (props.active === undefined) innerActive.value = item.key;
  emit('update:active', item.key);
  emit('change', item.key, item);
}

function selectChild(parent: KTabBarItem, child: KTabBarChild) {
  if (child.disabled) return;
  emit('childClick', child.key, child, parent);
  openKey.value = '';
}

function syncPanelPosition() {
  if (props.menuVariant !== 'bubble' || !openKey.value || !rootEl.value || !panelEl.value) return;
  const index = props.items.findIndex(item => item.key === openKey.value);
  const itemEl = itemEls[index];
  if (!itemEl) return;
  const bar = rootEl.value.getBoundingClientRect();
  const rect = itemEl.getBoundingClientRect();
  const width = panelEl.value.offsetWidth;
  const margin = 8;
  const center = rect.left - bar.left + rect.width / 2;
  const left = center - width / 2;
  panelLeft.value = Math.min(Math.max(left, margin), Math.max(margin, bar.width - width - margin));
  arrowLeft.value = Math.min(Math.max(center - panelLeft.value, 14), Math.max(14, width - 14));
}

function onDocPointerDown(e: PointerEvent) {
  if (!rootEl.value || !rootEl.value.contains(e.target as Node)) openKey.value = '';
}

function onDocKeydown(e: KeyboardEvent) {
  if (e.key !== 'Escape') return;
  e.stopPropagation();
  openKey.value = '';
}

watch(openKey, value => {
  if (typeof document === 'undefined') return;
  if (value) {
    document.addEventListener('pointerdown', onDocPointerDown, true);
    document.addEventListener('keydown', onDocKeydown, true);
    window.addEventListener('resize', syncPanelPosition);
    nextTick(syncPanelPosition);
  } else {
    document.removeEventListener('pointerdown', onDocPointerDown, true);
    document.removeEventListener('keydown', onDocKeydown, true);
    window.removeEventListener('resize', syncPanelPosition);
  }
});

watch(active, value => {
  if (openKey.value && value !== openKey.value) openKey.value = '';
});

onBeforeUnmount(() => {
  if (typeof document === 'undefined') return;
  document.removeEventListener('pointerdown', onDocPointerDown, true);
  document.removeEventListener('keydown', onDocKeydown, true);
  window.removeEventListener('resize', syncPanelPosition);
});

function onKeydown(e: KeyboardEvent, index: number) {
  const horizontal = ['ArrowLeft', 'ArrowRight', 'Home', 'End'];
  if (!horizontal.includes(e.key)) return;
  e.preventDefault();
  const len = props.items.length;
  let next = index;
  if (e.key === 'ArrowLeft') next = (index - 1 + len) % len;
  else if (e.key === 'ArrowRight') next = (index + 1) % len;
  else if (e.key === 'Home') next = 0;
  else next = len - 1;
  for (let step = 0; step < len; step += 1) {
    const target = (next + step) % len;
    if (!props.items[target].disabled) {
      const item = props.items[target];
      selectItem(item, target);
      nextTick(() => itemEls[target]?.focus());
      return;
    }
  }
}

defineSlots<{
  item?(scope: { item: KTabBarItem; index: number; active: boolean }): unknown;
  children?(scope: { item: KTabBarItem; child: KTabBarChild; index: number }): unknown;
}>();
</script>

<style>
.k-tabbar {
  position: relative;
  display: flex;
  align-items: stretch;
  box-sizing: border-box;
  width: 100%;
  border-top: var(--k-line-width) solid var(--k-color-border-secondary);
  border-radius: var(--k-tabbar-radius, 0);
  background: var(--k-color-bg-container);
  color: var(--k-color-text-secondary);
}
.k-tabbar.is-floating {
  width: auto;
  margin-inline: var(--k-size-sm);
  margin-bottom: var(--k-size-sm);
  border: var(--k-line-width) solid var(--k-color-border-secondary);
  border-radius: var(--k-tabbar-radius, 999px);
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
}
.k-tabbar.is-fixed {
  position: fixed;
  inset-inline: 0;
  bottom: 0;
  z-index: var(--k-z-index-affix, 10);
}
.k-tabbar.is-fixed.is-floating {
  margin: 0;
  inset-inline: var(--k-size-sm);
  bottom: var(--k-size-sm);
}
.k-tabbar.has-safe-area {
  padding-bottom: env(safe-area-inset-bottom, 0px);
}
.k-tabbar__item {
  position: relative;
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 2px;
  min-width: 0;
  height: auto;
  min-height: var(--k-control-height-lg);
  padding: 6px 0 8px;
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-tabbar__item.is-active {
  color: var(--k-color-primary);
}
.k-tabbar__item.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-tabbar__item:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-tabbar__item.is-tabbar-bouncing > *:not([data-part='badge']) {
  animation: k-tabbar-bounce var(--k-motion-duration-slow) var(--k-motion-ease-out);
}
@keyframes k-tabbar-bounce {
  0% {
    scale: 1;
  }
  30% {
    scale: 0.88;
  }
  62% {
    scale: 1.08;
  }
  100% {
    scale: 1;
  }
}
.k-tabbar__icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 24px;
  line-height: 1;
}
.k-tabbar__icon svg {
  width: 1em;
  height: 1em;
}
/* 仅图标：更松的上下留白 + 更大图标 */
.k-tabbar__item.is-icon-only {
  padding-block: 10px 12px;
}
.k-tabbar__item.is-icon-only .k-tabbar__icon {
  font-size: 26px;
}
/* 仅文字：更松的上下留白 + 更大字号；上略多于下，补偿字体基线让文字光学居中 */
.k-tabbar__item.is-text-only {
  padding-block: 14px 12px;
}
.k-tabbar__item.is-text-only .k-tabbar__label {
  font-size: var(--k-font-size);
}
/* 选中隐藏：默认瞬时隐藏；演示可基于这两个类自行加过渡 */
.k-tabbar__item.is-hide-label .k-tabbar__label,
.k-tabbar__item.is-hide-icon .k-tabbar__icon {
  display: none;
}
.k-tabbar__label {
  overflow: hidden;
  max-width: 100%;
  font-size: var(--k-font-size-sm);
  line-height: 1.2;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.k-tabbar__badge {
  position: absolute;
  top: 4px;
  inset-inline-start: calc(50% + 8px);
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 999px;
  background: var(--k-color-error);
  color: var(--k-color-text-light-solid);
  font-size: 10px;
  line-height: 16px;
  text-align: center;
  box-sizing: border-box;
}
.k-tabbar__badge.is-dot {
  min-width: 8px;
  width: 8px;
  height: 8px;
  padding: 0;
  inset-inline-start: calc(50% + 8px);
}
.k-tabbar__panel {
  position: absolute;
  inset-inline: 0;
  bottom: 100%;
  border-top: var(--k-line-width) solid var(--k-color-border-secondary);
  background: var(--k-color-bg-container);
  transform-origin: bottom center;
}
/* 向上投影：光从底部打来，面板上方落影；裁掉向下溢出的阴影 */
.k-tabbar__panel::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  box-shadow:
    0 -1px 2px rgba(0, 0, 0, 0.03),
    0 -4px 10px rgba(0, 0, 0, 0.04);
  clip-path: inset(-16px -16px 0 -16px);
  pointer-events: none;
}
.k-tabbar__panel.is-bubble {
  inset-inline: auto;
  bottom: calc(100% + 6px);
  width: max-content;
  min-width: 112px;
  max-width: calc(100% - 16px);
  border: var(--k-line-width) solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius);
}
/* 气泡指向前一项的箭头：底部小菱形，只露下半截 */
.k-tabbar__panel.is-bubble::after {
  content: '';
  position: absolute;
  bottom: -4.5px;
  left: var(--k-tabbar-arrow-left, 50%);
  width: 9px;
  height: 9px;
  background: var(--k-color-bg-container);
  border-right: var(--k-line-width) solid var(--k-color-border-secondary);
  border-bottom: var(--k-line-width) solid var(--k-color-border-secondary);
  transform: translateX(-50%) rotate(45deg);
  pointer-events: none;
}
.k-tabbar__panel.is-bubble .k-tabbar__panel-item:first-child {
  border-start-start-radius: var(--k-border-radius);
  border-start-end-radius: var(--k-border-radius);
}
.k-tabbar__panel.is-bubble .k-tabbar__panel-item:last-child {
  border-end-start-radius: var(--k-border-radius);
  border-end-end-radius: var(--k-border-radius);
}
.k-tabbar__panel-item {
  display: flex;
  align-items: center;
  gap: var(--k-size-xs);
  box-sizing: border-box;
  width: 100%;
  height: 40px;
  padding: 0 var(--k-padding-md);
  border: 0;
  background: transparent;
  color: var(--k-color-text);
  font: inherit;
  font-size: var(--k-font-size);
  text-align: left;
  cursor: pointer;
}
.k-tabbar__panel-item + .k-tabbar__panel-item {
  border-top: var(--k-line-width) solid var(--k-color-border-secondary);
}
/* 铺满形态给子项更多上下呼吸，气泡保持紧凑 */
.k-tabbar__panel:not(.is-bubble) .k-tabbar__panel-item {
  height: 48px;
  padding-block: 10px;
}
.k-tabbar__panel-item:hover:not(.is-disabled) {
  background: var(--k-color-bg-hover);
}
.k-tabbar__panel-item.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
}
.k-tabbar__panel-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 16px;
  line-height: 1;
}
/* 子菜单统一动效：缩放上移出现，缩小下沉隐藏（full / bubble 同款） */
.k-tabbar-pop-enter-active,
.k-tabbar-pop-leave-active {
  transition:
    opacity var(--k-motion-duration-mid) var(--k-motion-ease-out),
    transform var(--k-motion-duration-mid) var(--k-motion-ease-out);
}
.k-tabbar-pop-enter-from {
  opacity: 0;
  transform: translateY(8px) scale(0.97);
}
.k-tabbar-pop-leave-to {
  opacity: 0;
  transform: translateY(6px) scale(0.96);
}
</style>