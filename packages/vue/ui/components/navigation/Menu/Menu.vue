<template>
  <ul
    ref="rootEl"
    data-part="root"
    role="menu"
    :aria-label="menuLabel"
    :aria-orientation="mode === 'horizontal' ? 'horizontal' : 'vertical'"
    :aria-disabled="disabled || undefined"
    tabindex="0"
    class="k-menu"
    :class="[
      `k-menu--${mode}`,
      `k-menu--${size}`,
      {
        'is-collapsed': collapsed,
        'is-disabled': disabled,
      },
      classNames?.root,
    ]"
    :style="styles?.root"
    @focus="onRootFocus"
    @keydown="onRootKeydown"
  >
    <component :is="MenuList" :items="items" :level="0" :path="''" :inline="inlineTree" />
  </ul>
</template>

<script setup lang="ts">
import {
  Fragment,
  Teleport,
  Transition,
  computed,
  defineComponent,
  getCurrentInstance,
  h,
  inject,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  useId,
  watch,
  useSlots,
} from 'vue';
import type { CSSProperties, Component, ComputedRef, InjectionKey, PropType, Ref, Slots, VNode } from 'vue';
import { RouterLink } from 'vue-router';
import type { RouteLocationRaw } from 'vue-router';
import { usePopupDismiss, useOverlayPosition, usePopupHost } from '../../../composables/usePopup';
import { onProps } from '../../../composables/useCustomRender';
import { K_SIDER_KEY } from '../../layouts/Layout/context';
import { KNode } from '../../../utils/vnode';
import type { KOverlayPlacement } from '../../../utils/overlay';
import type { KMenuItem, KMenuMode, KMenuPart, KMenuSize, KMenuSubmenuTrigger } from './types';

defineOptions({ name: 'KMenu' });

interface KMenuProps {
  items: KMenuItem[];
  mode?: KMenuMode;
  /** 尺寸：sm / md / lg */
  size?: KMenuSize;
  /** 每级缩进 px */
  indent?: number;
  /** 整菜单禁用 */
  disabled?: boolean;
  /** 溢出收起：水平收进「更多」，纵向超出高度也收进「更多」 */
  overflow?: boolean;
  /** 多选：点击切换选中项 */
  multiple?: boolean;
  /** 折叠态（图标栏）；不传则自动读父级 KLayoutSider */
  collapsed?: boolean;
  /** inline 模式手风琴：同级子菜单只展开一个 */
  accordion?: boolean;
  submenuTrigger?: KMenuSubmenuTrigger;
  menuLabel?: string;
  classNames?: Partial<Record<KMenuPart, string>>;
  styles?: Partial<Record<KMenuPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KMenuProps>(), {
  items: () => [],
  mode: 'inline',
  size: 'md',
  indent: 16,
  disabled: false,
  overflow: false,
  multiple: false,
  collapsed: undefined,
  accordion: false,
  submenuTrigger: 'hover',
  menuLabel: undefined,
});

const emit = defineEmits<{
  select: [key: string, item: KMenuItem];
  itemClick: [key: string, item: KMenuItem];
  openChange: [keys: string[]];
  'update:selectedKeys': [keys: string[]];
  'update:openKeys': [keys: string[]];
}>();

const selectedKeys = defineModel<string[]>('selectedKeys', { default: () => [] });
const openKeys = defineModel<string[]>('openKeys', { default: () => [] });

const slots = useSlots();
const instance = getCurrentInstance()!;
const sider = inject(K_SIDER_KEY, undefined);
const hasCollapsedProp = 'collapsed' in (instance.vnode.props ?? {});
const collapsed = computed(() =>
  hasCollapsedProp ? Boolean(props.collapsed) : Boolean(sider?.collapsed.value),
);
const inlineTree = computed(() => props.mode === 'inline' && !collapsed.value);

const uid = useId();
const rootEl = ref<HTMLElement | null>(null);
const activePopup = ref<string | null>(null);
const activePopupHeader = ref<HTMLElement | null>(null);

const MENU_OVERFLOW_KEY = '__k-menu-overflow__';
const overflowHidden = ref<Set<string>>(new Set());
const overflowSizes = new Map<string, number>();
let overflowFrame: number | undefined;
let overflowObserver: ResizeObserver | null = null;

function itemId(path: string) {
  return `${uid}-item-${path || 'root'}`;
}
function submenuId(path: string) {
  return `${uid}-sub-${path || 'root'}`;
}
function submenuListId(path: string) {
  return `${uid}-sublist-${path || 'root'}`;
}
function popupId(path: string) {
  return `${uid}-popup-${path || 'root'}`;
}

function hasSelected(item: KMenuItem): boolean {
  if (selectedKeys.value.includes(item.key)) return true;
  if (!item.children?.length) return false;
  return item.children.some(hasSelected);
}

function selectItem(item: KMenuItem) {
  if (props.disabled || item.disabled) return;
  if (props.multiple) {
    const set = new Set(selectedKeys.value);
    if (set.has(item.key)) set.delete(item.key);
    else set.add(item.key);
    selectedKeys.value = [...set];
  } else {
    selectedKeys.value = [item.key];
  }
  emit('select', item.key, item);
  const popupHeader = activePopupHeader.value;
  activePopup.value = null;
  activePopupHeader.value = null;
  if (popupHeader) nextTick(() => popupHeader.focus());
}

function findKeyPath(list: KMenuItem[], key: string, trail: string[] = []): string[] | null {
  for (const item of list) {
    const next = [...trail, item.key];
    if (item.key === key) return next;
    if (item.children?.length) {
      const found = findKeyPath(item.children, key, next);
      if (found) return found;
    }
  }
  return null;
}

function collectKeys(item: KMenuItem, out: Set<string>) {
  out.add(item.key);
  item.children?.forEach(child => collectKeys(child, out));
}

function toggleOpen(key: string) {
  if (props.disabled) return;
  const has = openKeys.value.includes(key);
  if (has) {
    /* 收起时连后代一起关掉，避免下次展开遗留状态 */
    const item = findItemByKey(props.items, key);
    const remove = new Set<string>(key ? [key] : []);
    if (item) collectKeys(item, remove);
    openKeys.value = openKeys.value.filter(item => !remove.has(item));
  } else if (props.accordion) {
    /* 手风琴：保留祖先链，同级其它开项全部收起 */
    const path = findKeyPath(props.items, key) ?? [key];
    openKeys.value = path;
  } else {
    openKeys.value = [...openKeys.value, key];
  }
  emit('openChange', openKeys.value);
}

function findItemByKey(list: KMenuItem[], key: string): KMenuItem | undefined {
  for (const item of list) {
    if (item.key === key) return item;
    if (item.children?.length) {
      const found = findItemByKey(item.children, key);
      if (found) return found;
    }
  }
  return undefined;
}

function scheduleOverflowMeasure() {
  if (overflowFrame !== undefined) return;
  const run = () => {
    overflowFrame = undefined;
    measureOverflow();
  };
  overflowFrame =
    typeof requestAnimationFrame === 'function' ? requestAnimationFrame(run) : (window.setTimeout(run, 16) as unknown as number);
}

function measureOverflow() {
  const el = rootEl.value;
  if (!props.overflow) {
    if (overflowHidden.value.size) overflowHidden.value = new Set();
    return;
  }
  if (!el) return;
  const horizontal = props.mode === 'horizontal';
  const list = Array.from(el.children).filter(
    (child): child is HTMLElement => child instanceof HTMLElement && Boolean(child.dataset.key),
  );
  const moreEl = list.find(li => li.dataset.key === MENU_OVERFLOW_KEY);
  for (const li of list) {
    const key = li.dataset.key;
    if (!key || key === MENU_OVERFLOW_KEY) continue;
    const size = horizontal ? li.offsetWidth : li.offsetHeight;
    if (size > 0) overflowSizes.set(key, size);
  }
  const estimate = horizontal ? 56 : props.size === 'sm' ? 34 : props.size === 'lg' ? 42 : 38;
  const moreSize = moreEl
    ? horizontal
      ? moreEl.offsetWidth
      : moreEl.offsetHeight
    : horizontal
      ? 48
      : estimate;
  const gap = horizontal ? 0 : Number.parseFloat(getComputedStyle(el).rowGap) || 0;
  const available = horizontal ? el.clientWidth : el.clientHeight;
  if (!available) return;
  const sizes = props.items.map(item => overflowSizes.get(item.key) ?? estimate);
  const total = sizes.reduce((sum, size) => sum + size, 0) + gap * Math.max(0, props.items.length - 1);
  let hidden = new Set<string>();
  if (total > available) {
    let used = 0;
    let cut = false;
    props.items.forEach((item, index) => {
      if (cut) {
        hidden.add(item.key);
        return;
      }
      const size = sizes[index];
      const extraGap = index > 0 ? gap : 0;
      if (used + extraGap + size + gap + moreSize > available) {
        cut = true;
        hidden.add(item.key);
        return;
      }
      used += extraGap + size;
    });
    if (!hidden.size) hidden = new Set<string>();
  }
  const current = overflowHidden.value;
  const changed =
    hidden.size !== current.size || [...hidden].some(key => !current.has(key));
  if (changed) {
    overflowHidden.value = hidden;
    scheduleOverflowMeasure();
  }
}

watch(
  () => [props.items, props.mode, props.overflow, props.collapsed, props.size, props.indent],
  scheduleOverflowMeasure,
  { deep: true },
);

onMounted(() => {
  if (typeof ResizeObserver !== 'undefined' && rootEl.value) {
    overflowObserver = new ResizeObserver(() => scheduleOverflowMeasure());
    overflowObserver.observe(rootEl.value);
  }
  scheduleOverflowMeasure();
});

onUpdated(scheduleOverflowMeasure);

onBeforeUnmount(() => {
  if (overflowFrame !== undefined) {
    if (typeof cancelAnimationFrame === 'function') cancelAnimationFrame(overflowFrame);
    else window.clearTimeout(overflowFrame);
    overflowFrame = undefined;
  }
  overflowObserver?.disconnect();
  overflowObserver = null;
});

interface KMenuContext {
  mode: ComputedRef<KMenuMode>;
  size: ComputedRef<KMenuSize>;
  indent: ComputedRef<number>;
  disabled: ComputedRef<boolean>;
  overflowEnabled: ComputedRef<boolean>;
  overflowHidden: Ref<Set<string>>;
  slots: Slots;
  collapsed: ComputedRef<boolean>;
  selectedKeys: Ref<string[]>;
  openKeys: Ref<string[]>;
  activePopup: Ref<string | null>;
  activePopupHeader: Ref<HTMLElement | null>;
  submenuTrigger: ComputedRef<KMenuSubmenuTrigger>;
  classNames: KMenuProps['classNames'];
  styles: KMenuProps['styles'];
  hasSelected: (item: KMenuItem) => boolean;
  selectItem: (item: KMenuItem) => void;
  emitItemClick: (item: KMenuItem) => void;
  toggleOpen: (key: string) => void;
  itemId: (path: string) => string;
  submenuId: (path: string) => string;
  submenuListId: (path: string) => string;
  popupId: (path: string) => string;
}

const K_MENU_KEY: InjectionKey<KMenuContext> = Symbol('k-menu');

provide(K_MENU_KEY, {
  mode: computed(() => props.mode),
  size: computed(() => props.size),
  indent: computed(() => Math.max(0, props.indent)),
  disabled: computed(() => props.disabled),
  overflowEnabled: computed(() => props.overflow),
  overflowHidden,
  slots,
  collapsed,
  selectedKeys,
  openKeys,
  activePopup,
  activePopupHeader,
  submenuTrigger: computed(() => props.submenuTrigger),
  classNames: props.classNames,
  styles: props.styles,
  hasSelected,
  selectItem,
  emitItemClick: (item: KMenuItem) => emit('itemClick', item.key, item),
  toggleOpen,
  itemId,
  submenuId,
  submenuListId,
  popupId,
});

function menuItemElements(container: HTMLElement | null): HTMLElement[] {
  if (!container) return [];
  return [...container.querySelectorAll<HTMLElement>('[role="menuitem"]')].filter(
    el =>
      !el.hasAttribute('disabled') &&
      el.getAttribute('aria-disabled') !== 'true' &&
      el.getClientRects().length > 0,
  );
}

function focusItem(el: HTMLElement | undefined) {
  el?.focus();
}

function moveFocus(container: HTMLElement | null, current: HTMLElement | Element | null, dir: 1 | -1) {
  const els = menuItemElements(container);
  if (!els.length) return;
  const index = els.indexOf(current as HTMLElement);
  if (index < 0) {
    focusItem(dir === 1 ? els[0] : els[els.length - 1]);
    return;
  }
  focusItem(els[(index + dir + els.length) % els.length]);
}

function focusEdge(container: HTMLElement | null, edge: 'first' | 'last') {
  const els = menuItemElements(container);
  if (!els.length) return;
  focusItem(edge === 'first' ? els[0] : els[els.length - 1]);
}

function onRootFocus(e: FocusEvent) {
  if (e.target !== rootEl.value) return;
  focusEdge(rootEl.value, 'first');
}

function onRootKeydown(e: KeyboardEvent) {
  const horizontal = props.mode === 'horizontal';
  const nextKey = horizontal ? 'ArrowRight' : 'ArrowDown';
  const prevKey = horizontal ? 'ArrowLeft' : 'ArrowUp';
  if (e.key === nextKey || e.key === prevKey) {
    e.preventDefault();
    moveFocus(rootEl.value, document.activeElement, e.key === nextKey ? 1 : -1);
  } else if (e.key === 'Home') {
    e.preventDefault();
    focusEdge(rootEl.value, 'first');
  } else if (e.key === 'End') {
    e.preventDefault();
    focusEdge(rootEl.value, 'last');
  }
}

async function nextFrame() {
  await nextTick();
  await new Promise<void>(resolve => {
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => resolve());
    else setTimeout(resolve, 0);
  });
  await nextTick();
}

const MenuItemNode = defineComponent({
  name: 'KMenuItemNode',
  props: {
    item: { type: Object as PropType<KMenuItem>, required: true },
    level: { type: Number, required: true },
    path: { type: String, required: true },
  },
  setup(itemProps) {
    const ctx = inject(K_MENU_KEY)!;
    return () => {
      const item = itemProps.item;
      const active = ctx.selectedKeys.value.includes(item.key);
      const classes = [
        'k-menu__item',
        {
          'is-active': active,
          'is-disabled': item.disabled,
          'is-danger': item.danger,
        },
        ctx.classNames?.item,
        active ? ctx.classNames?.itemActive : undefined,
        item.danger ? ctx.classNames?.itemDanger : undefined,
      ];
      const style = [
        { '--k-menu-indent': `${itemProps.level * ctx.indent.value}px` } as CSSProperties,
        ctx.styles?.item,
        active ? ctx.styles?.itemActive : undefined,
      ];
      const iconNode =
        item.icon || ctx.slots.icon
          ? h(
              'span',
              {
                'data-part': 'icon',
                class: ['k-menu__icon', ctx.classNames?.icon],
                style: ctx.styles?.icon,
                'aria-hidden': 'true',
              },
              ctx.slots.icon
                ? ctx.slots.icon({ item, level: itemProps.level, active })
                : [h(item.icon!)],
            )
          : null;
      const labelNode = h(
        'span',
        {
          'data-part': 'label',
          class: ['k-menu__label', ctx.classNames?.label],
          style: ctx.styles?.label,
        },
        ctx.slots.label
          ? ctx.slots.label({ item, level: itemProps.level, active })
          : [h(KNode, { node: item.label ?? item.key })],
      );
      const extraNode =
        item.extra || ctx.slots.extra
          ? h(
              'span',
              {
                'data-part': 'extra',
                class: ['k-menu__extra', ctx.classNames?.extra],
                style: ctx.styles?.extra,
              },
              ctx.slots.extra
                ? ctx.slots.extra({ item, level: itemProps.level })
                : [h(KNode, { node: item.extra })],
            )
          : null;
      /* #item 整项渲染：只替换内容，外层 item/链接与交互仍由 KMenu 负责 */
      const content = ctx.slots.item
        ? [
            ctx.slots.item({
              item,
              level: itemProps.level,
              active,
              open: false,
              isSubmenu: false,
              isGroup: false,
              collapsed: ctx.collapsed.value,
            }),
          ]
        : [iconNode, labelNode, extraNode];
      const common = {
        id: ctx.itemId(itemProps.path),
        role: 'menuitem',
        tabindex: '-1',
        'data-part': 'item',
        'aria-disabled': item.disabled || undefined,
        'aria-current': active ? 'page' : undefined,
        class: classes,
        style,
        title:
          item.title ??
          (ctx.collapsed.value && itemProps.level === 0 && typeof item.label === 'string'
            ? item.label
            : undefined),
        onClick: () => {
          ctx.emitItemClick(item);
          ctx.selectItem(item);
        },
      };

      if (item.disabled) {
        return h('span', { ...common, 'aria-disabled': 'true' }, content);
      }
      if (item.to) {
        /* RouterLink 自带 onClick 导航；选中逻辑挂 capture，避免覆盖导航 */
        const { onClick, ...linkCommon } = common;
        return h(
          RouterLink,
          {
            ...linkCommon,
            onClickCapture: onClick,
            to: item.to as RouteLocationRaw,
          },
          { default: () => content },
        );
      }
      if (item.href) {
        return h(
          'a',
          {
            ...common,
            href: item.href,
            target: item.external ? '_blank' : undefined,
            rel: item.external ? 'noopener noreferrer' : undefined,
          },
          content,
        );
      }
      return h('button', { ...common, type: 'button' }, content);
    };
  },
});

const MenuSubmenu = defineComponent({
  name: 'KMenuSubmenu',
  props: {
    item: { type: Object as PropType<KMenuItem>, required: true },
    level: { type: Number, required: true },
    path: { type: String, required: true },
    inline: { type: Boolean, default: false },
  },
  setup(subProps) {
    const ctx = inject(K_MENU_KEY)!;
    const headerEl = ref<HTMLElement | null>(null);
    const popupEl = ref<HTMLElement | null>(null);
    const popupOpen = ref(false);
    const listEl = ref<HTMLElement | null>(null);
    const popupHeld = ref(false);
    let hoverTimer: ReturnType<typeof setTimeout> | null = null;

    /* 单项可覆盖展开方式：inline 菜单里的父级可改为 popup */
    const inlineMode = computed(() => subProps.inline && subProps.item.submenuMode !== 'popup');
    const inlineOpen = computed(
      () => inlineMode.value && ctx.openKeys.value.includes(subProps.item.key),
    );
    /* 展开/收起用高度过渡（naive-ui 折叠效果），DOM 保留 */
    const listVisible = ref(inlineOpen.value);
    let collapseTimer: ReturnType<typeof setTimeout> | undefined;

    function clearCollapseTimer() {
      if (collapseTimer !== undefined) {
        clearTimeout(collapseTimer);
        collapseTimer = undefined;
      }
    }

    function collapseDuration(el: HTMLElement) {
      const raw = getComputedStyle(el).transitionDuration.split(',')[0]?.trim() ?? '';
      const value = Number.parseFloat(raw);
      if (!Number.isFinite(value)) return 200;
      return raw.endsWith('ms') ? value : value * 1000;
    }

    async function runCollapse(open: boolean) {
      clearCollapseTimer();
      const el = listEl.value;
      if (!el) {
        listVisible.value = open;
        return;
      }
      el.classList.remove('is-entering', 'is-leaving');
      if (open) {
        listVisible.value = true;
        await nextTick();
        el.style.maxHeight = '0px';
        el.style.opacity = '0';
        el.style.marginBlockStart = '0px';
        el.classList.add('is-entering');
        void el.offsetHeight;
        el.style.maxHeight = `${el.scrollHeight}px`;
        el.style.opacity = '1';
        el.style.marginBlockStart = '';
        collapseTimer = setTimeout(() => {
          el.classList.remove('is-entering');
          el.style.maxHeight = '';
          el.style.opacity = '';
          el.style.marginBlockStart = '';
          collapseTimer = undefined;
        }, collapseDuration(el));
      } else {
        el.classList.add('is-leaving');
        el.style.maxHeight = `${el.offsetHeight}px`;
        el.style.opacity = '1';
        el.style.marginBlockStart = getComputedStyle(el).marginBlockStart;
        void el.offsetHeight;
        el.style.maxHeight = '0px';
        el.style.opacity = '0';
        el.style.marginBlockStart = '0px';
        collapseTimer = setTimeout(() => {
          el.classList.remove('is-leaving');
          el.style.maxHeight = '';
          el.style.opacity = '';
          el.style.marginBlockStart = '';
          listVisible.value = false;
          collapseTimer = undefined;
        }, collapseDuration(el));
      }
    }

    watch(inlineOpen, open => {
      runCollapse(open);
    });
    const active = computed(() => ctx.hasSelected(subProps.item));
    const triggerMode = computed(() => subProps.item.submenuTrigger ?? ctx.submenuTrigger.value);
    const popupVisible = computed(() => !inlineMode.value && popupOpen.value);
    const placement = computed<KOverlayPlacement>(() =>
      ctx.mode.value === 'horizontal' ? 'bottomLeft' : 'rightTop',
    );

    const { teleportTarget, popupClasses, popupTheme } = usePopupHost(() => ['k-menu__popup']);
    const { popupStyle, actualPlacement } = useOverlayPosition({
      anchor: headerEl,
      popup: popupEl,
      visible: popupVisible,
      placement: () => placement.value,
      target: teleportTarget,
      gap: 2,
    });

    function clearHoverTimer() {
      if (hoverTimer) {
        clearTimeout(hoverTimer);
        hoverTimer = null;
      }
    }
    function scheduleHover(action: () => void, delay: number) {
      clearHoverTimer();
      hoverTimer = setTimeout(action, delay * 1000);
    }

    function focusPopupFirst() {
      const first = menuItemElements(popupEl.value)[0];
      first?.focus();
    }

    async function focusPopupWhenReady() {
      for (let attempt = 0; attempt < 10; attempt += 1) {
        await nextFrame();
        if (!popupVisible.value) return;
        if (menuItemElements(popupEl.value).length) {
          focusPopupFirst();
          return;
        }
      }
    }

    function openPopup(focus = false) {
      if (ctx.disabled.value || subProps.item.disabled) return;
      popupHeld.value = true;
      popupOpen.value = true;
      ctx.activePopup.value = subProps.item.key;
      ctx.activePopupHeader.value = headerEl.value;
      if (focus) void focusPopupWhenReady();
    }
    function closePopup(focusHeader = false) {
      popupOpen.value = false;
      if (ctx.activePopup.value === subProps.item.key) {
        ctx.activePopup.value = null;
        ctx.activePopupHeader.value = null;
      }
      if (focusHeader) nextTick(() => headerEl.value?.focus());
    }

    watch(
      () => ctx.activePopup.value,
      value => {
        if (value !== subProps.item.key && popupOpen.value) popupOpen.value = false;
      },
    );

    usePopupDismiss(popupVisible, () => closePopup(), () => [headerEl.value, popupEl.value]);

    function onHeaderClick() {
      if (subProps.item.disabled) return;
      if (inlineMode.value) {
        ctx.toggleOpen(subProps.item.key);
        return;
      }
      if (popupOpen.value) closePopup();
      else openPopup();
    }

    function onHeaderKeydown(e: KeyboardEvent) {
      if (subProps.item.disabled) return;
      const horizontal = ctx.mode.value === 'horizontal';
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        e.stopPropagation();
        if (inlineMode.value) ctx.toggleOpen(subProps.item.key);
        else if (popupOpen.value) closePopup(true);
        else openPopup(true);
        return;
      }
      if (inlineMode.value) {
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          e.stopPropagation();
          if (!inlineOpen.value) ctx.toggleOpen(subProps.item.key);
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          e.stopPropagation();
          if (inlineOpen.value) ctx.toggleOpen(subProps.item.key);
        }
        return;
      }
      if ((horizontal && e.key === 'ArrowDown') || (!horizontal && e.key === 'ArrowRight')) {
        e.preventDefault();
        e.stopPropagation();
        openPopup(true);
      } else if (!horizontal && e.key === 'ArrowLeft' && popupOpen.value) {
        e.preventDefault();
        e.stopPropagation();
        closePopup(true);
      }
    }

    const headerOn = {
      mouseenter: () => {
        if (!inlineMode.value && triggerMode.value === 'hover' && !subProps.item.disabled && !ctx.disabled.value) {
          scheduleHover(() => openPopup(), 0.1);
        }
      },
      mouseleave: () => {
        if (!inlineMode.value && triggerMode.value === 'hover') {
          scheduleHover(() => closePopup(), 0.15);
        }
      },
    };
    const popupOn = {
      mouseenter: () => clearHoverTimer(),
      mouseleave: () => {
        if (triggerMode.value === 'hover') scheduleHover(() => closePopup(), 0.15);
      },
    };

    function onPopupKeydown(e: KeyboardEvent) {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        moveFocus(popupEl.value, document.activeElement, e.key === 'ArrowDown' ? 1 : -1);
      } else if (e.key === 'Home') {
        e.preventDefault();
        focusEdge(popupEl.value, 'first');
      } else if (e.key === 'End') {
        e.preventDefault();
        focusEdge(popupEl.value, 'last');
      } else if (e.key === 'Escape' || e.key === 'ArrowLeft') {
        e.preventDefault();
        e.stopPropagation();
        closePopup(true);
      } else if (e.key === 'Tab') {
        closePopup();
      }
    }

    onBeforeUnmount(() => clearHoverTimer());
    onBeforeUnmount(() => clearCollapseTimer());

    return () => {
      const item = subProps.item;
      const headerClasses = [
        'k-menu__submenu',
        {
          'is-active': active.value,
          'is-open': inlineOpen.value || popupOpen.value,
          'is-disabled': item.disabled,
          'is-danger': item.danger,
        },
        ctx.classNames?.submenu,
        active.value ? ctx.classNames?.submenuActive : undefined,
      ];
      const headerStyle = [
        { '--k-menu-indent': `${subProps.level * ctx.indent.value}px` } as CSSProperties,
        ctx.styles?.submenu,
        active.value ? ctx.styles?.submenuActive : undefined,
      ];
      const expanded = inlineOpen.value || popupOpen.value;
      const controls = inlineOpen.value
        ? ctx.submenuListId(subProps.path)
        : popupOpen.value
          ? ctx.popupId(subProps.path)
          : undefined;

      const iconNode =
          item.icon || ctx.slots.icon
            ? h(
                'span',
                {
                  'data-part': 'icon',
                  class: ['k-menu__icon', ctx.classNames?.icon],
                  style: ctx.styles?.icon,
                  'aria-hidden': 'true',
                },
                ctx.slots.icon
                  ? ctx.slots.icon({ item, level: subProps.level, active: active.value })
                  : [h(item.icon!)],
              )
            : null;
        const labelNode = h(
          'span',
          {
            'data-part': 'label',
            class: ['k-menu__label', ctx.classNames?.label],
            style: ctx.styles?.label,
          },
          ctx.slots.label
            ? ctx.slots.label({ item, level: subProps.level, active: active.value })
            : [h(KNode, { node: item.label ?? item.key })],
        );
        const extraNode =
          item.extra || ctx.slots.extra
            ? h(
                'span',
                {
                  'data-part': 'extra',
                  class: ['k-menu__extra', ctx.classNames?.extra],
                  style: ctx.styles?.extra,
                },
                ctx.slots.extra
                  ? ctx.slots.extra({ item, level: subProps.level })
                  : [h(KNode, { node: item.extra })],
              )
            : null;
        /* #item 替换父项内容，子菜单箭头仍保留 */
        const mainContent = ctx.slots.item
          ? [
              ctx.slots.item({
                item,
                level: subProps.level,
                active: active.value,
                open: expanded,
                isSubmenu: true,
                isGroup: false,
                collapsed: ctx.collapsed.value,
              }),
            ]
          : [iconNode, labelNode, extraNode];

        const header = h(
          'div',
          {
          key: `${subProps.path}-header`,
          ref: headerEl,
          id: ctx.submenuId(subProps.path),
          role: 'menuitem',
          'data-part': 'submenu',
          'aria-haspopup': 'menu',
          'aria-expanded': expanded ? 'true' : 'false',
          'aria-controls': controls,
          'aria-disabled': item.disabled || undefined,
          tabindex: '-1',
          class: headerClasses,
          style: headerStyle,
          title:
            item.title ??
            (ctx.collapsed.value && subProps.level === 0 && typeof item.label === 'string'
              ? item.label
              : undefined),
          onClick: () => {
            ctx.emitItemClick(item);
            onHeaderClick();
          },
          onKeydown: onHeaderKeydown,
          ...onProps(headerOn),
        },
        [
          ...mainContent,
          h(
            'span',
            {
              'data-part': 'arrow',
              class: ['k-menu__arrow', ctx.classNames?.arrow],
              style: ctx.styles?.arrow,
              'aria-hidden': 'true',
            },
            ctx.slots.arrow
              ? ctx.slots.arrow({ item, open: expanded })
              : [
                  h(
                    'svg',
                    {
                      viewBox: '0 0 16 16',
                      width: '1em',
                      height: '1em',
                      fill: 'none',
                      stroke: 'currentColor',
                      'stroke-width': 1.6,
                      'stroke-linecap': 'round',
                      'stroke-linejoin': 'round',
                    },
                    [h('path', { d: 'M6 3.5 10.5 8 6 12.5' })],
                  ),
                ],
          ),
        ],
      );

      const nodes: VNode[] = [header];

      if (inlineMode.value) {
        nodes.push(
          h(
            'ul',
            {
              key: `${subProps.path}-sublist`,
              ref: listEl,
              id: ctx.submenuListId(subProps.path),
              role: 'group',
              class: ['k-menu__sub-list', ctx.classNames?.subList],
              style: [
                { display: listVisible.value ? undefined : 'none' } as CSSProperties,
                ctx.styles?.subList,
              ],
            },
            [
              h(MenuList, {
                items: item.children ?? [],
                level: subProps.level + 1,
                path: `${subProps.path}-c`,
                inline: true,
              }),
            ],
          ),
        );
      } else if (popupHeld.value) {
        nodes.push(
          h(Teleport, { key: `${subProps.path}-popup-host`, to: teleportTarget.value }, [
            h(
              Transition,
              {
                name: 'k-menu-popup',
                appear: true,
                onAfterLeave: () => {
                  if (!popupOpen.value) popupHeld.value = false;
                },
              },
              {
                default: () =>
                  popupOpen.value
                    ? h(
                        'ul',
                        {
                          key: `${subProps.path}-popup`,
                          ref: popupEl,
                          id: ctx.popupId(subProps.path),
                          role: 'menu',
                          tabindex: '-1',
                          class: [...popupClasses.value, `k-menu--${ctx.size.value}`, ctx.classNames?.popup],
                          style: [popupStyle.value, ctx.styles?.popup],
                          'data-k-theme': popupTheme.value,
                          'data-placement': actualPlacement.value,
                          'aria-label': typeof item.label === 'string' ? item.label : undefined,
                          onKeydown: onPopupKeydown,
                          ...onProps(popupOn),
                        },
                        [
                          h(MenuList, {
                            items: item.children ?? [],
                            level: 0,
                            path: `${subProps.path}-c`,
                            inline: true,
                          }),
                        ],
                      )
                    : null,
              },
            ),
          ]),
        );
      }

      return h(Fragment, nodes);
    };
  },
});

const MenuList = defineComponent({
  name: 'KMenuList',
  props: {
    items: { type: Array as PropType<KMenuItem[]>, required: true },
    level: { type: Number, required: true },
    path: { type: String, required: true },
    inline: { type: Boolean, default: false },
  },
  setup(listProps) {
    const ctx = inject(K_MENU_KEY)!;
    return () => {
      const nodes: VNode[] = [];
      const isOverflowRoot = listProps.path === '' && ctx.overflowEnabled.value;
      const hidden = isOverflowRoot ? ctx.overflowHidden.value : null;
      listProps.items.forEach((item, index) => {
        if (hidden?.has(item.key)) return;
        const path = listProps.path ? `${listProps.path}-${index}` : String(index);
        if (item.type === 'group') {
          nodes.push(
            h(
              'li',
              {
                key: item.key,
                'data-key': item.key,
                role: 'presentation',
                class: ['k-menu__group', ctx.classNames?.group],
                style: ctx.styles?.group,
              },
              [
                h(
                  'div',
                  {
                    class: ['k-menu__group-title', ctx.classNames?.groupTitle],
                    style: ctx.styles?.groupTitle,
                  },
                  ctx.slots.item
                    ? [
                        ctx.slots.item({
                          item,
                          level: listProps.level,
                          active: false,
                          open: false,
                          isSubmenu: false,
                          isGroup: true,
                          collapsed: ctx.collapsed.value,
                        }),
                      ]
                    : [h(KNode, { node: item.label ?? item.key })],
                ),
                h(
                  'ul',
                  {
                    role: 'group',
                    class: ['k-menu__group-list', ctx.classNames?.groupList],
                    style: ctx.styles?.groupList,
                  },
                  [
                    h(MenuList, {
                      items: item.children ?? [],
                      level: listProps.level,
                      path: `${path}-g`,
                      inline: listProps.inline,
                    }),
                  ],
                ),
              ],
            ),
          );
          return;
        }
        if (item.divided && index > 0) {
          nodes.push(
            h('li', {
              key: `divider-${path}`,
              role: 'separator',
              class: ['k-menu__divider', ctx.classNames?.divider],
              style: ctx.styles?.divider,
            }),
          );
        }
        nodes.push(
          h(
            'li',
            { key: item.key, 'data-key': item.key, role: 'none', class: 'k-menu__li' },
            [
              item.children?.length
                ? h(MenuSubmenu, {
                    item,
                    level: listProps.level,
                    path,
                    inline: listProps.inline,
                  })
                : h(MenuItemNode, { item, level: listProps.level, path }),
            ],
          ),
        );
      });
      if (hidden?.size) {
        const moreItem: KMenuItem = {
          key: MENU_OVERFLOW_KEY,
          label: '…',
          title: '更多',
          submenuMode: 'popup',
          children: listProps.items.filter(item => hidden.has(item.key)),
        };
        nodes.push(
          h(
            'li',
            {
              key: MENU_OVERFLOW_KEY,
              'data-key': MENU_OVERFLOW_KEY,
              role: 'none',
              class: ['k-menu__li', 'k-menu__overflow', ctx.classNames?.overflow],
            },
            [
              h(MenuSubmenu, {
                item: moreItem,
                level: listProps.level,
                path: `${listProps.path}-more`,
                inline: listProps.inline,
              }),
            ],
          ),
        );
      }
      return h(Fragment, nodes);
    };
  },
});

</script>

<style>
.k-menu {
  --k-menu-item-height: var(--k-control-height-lg);
  --k-menu-font-size: var(--k-font-size);
  --k-menu-radius: var(--k-border-radius);
  --k-menu-popup-min-width: 200px;

  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  margin: 0;
  padding: var(--k-size-xxs);
  list-style: none;
  color: var(--k-color-text);
  font-size: var(--k-menu-font-size);
  line-height: var(--k-line-height);
  outline: none;
  user-select: none;
}
.k-menu--sm {
  --k-menu-item-height: var(--k-control-height);
  --k-menu-font-size: var(--k-font-size-sm);
}
.k-menu--lg {
  --k-menu-item-height: calc(var(--k-control-height-lg) + var(--k-size-xxs));
  --k-menu-font-size: var(--k-font-size-lg);
}
.k-menu.is-disabled {
  opacity: 0.6;
}
.k-menu.is-disabled .k-menu__item,
.k-menu.is-disabled .k-menu__submenu {
  cursor: not-allowed;
}
.k-menu:focus-visible {
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
  border-radius: var(--k-border-radius);
}
.k-menu--horizontal {
  flex-direction: row;
  align-items: center;
  padding: 0;
}
/* 纵向 / inline 菜单项之间留 4px 间距 */
.k-menu:not(.k-menu--horizontal) {
  gap: var(--k-size-xxs);
}
.k-menu__sub-list,
.k-menu__popup {
  display: flex;
  flex-direction: column;
  gap: var(--k-size-xxs);
}
.k-menu__li {
  list-style: none;
  position: relative;
}
.k-menu__item,
.k-menu__submenu {
  position: relative;
  display: flex;
  align-items: center;
  gap: var(--k-size-xs);
  box-sizing: border-box;
  width: 100%;
  min-height: var(--k-menu-item-height);
  padding: 0 var(--k-size-sm);
  padding-inline-start: calc(var(--k-size-sm) + var(--k-menu-indent, 0px));
  border: 0;
  border-radius: var(--k-menu-radius);
  background: transparent;
  color: var(--k-color-text-secondary);
  font: inherit;
  text-align: start;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition:
    background var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-menu--horizontal .k-menu__item,
.k-menu--horizontal .k-menu__submenu {
  width: auto;
  padding: 0 var(--k-size);
}
.k-menu__item:hover:not(.is-disabled),
.k-menu__submenu:hover:not(.is-disabled) {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-menu__item:focus-visible,
.k-menu__submenu:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-menu__item.is-active {
  background: var(--k-color-primary-bg);
  color: var(--k-color-primary);
}
.k-menu__submenu.is-active {
  color: var(--k-color-primary);
}
/* 选中项（含子级命中时的父级）hover 仍保持高亮文字 */
.k-menu__item.is-active:hover:not(.is-disabled),
.k-menu__submenu.is-active:hover:not(.is-disabled) {
  color: var(--k-color-primary);
}
.k-menu--horizontal .k-menu__item.is-active,
.k-menu--horizontal .k-menu__submenu.is-active {
  background: transparent;
}
.k-menu--horizontal .k-menu__item.is-active::after,
.k-menu--horizontal .k-menu__submenu.is-active::after {
  position: absolute;
  inset-inline: var(--k-size-sm);
  bottom: 0;
  height: 2px;
  border-radius: 1px;
  background: var(--k-color-primary);
  content: '';
}
/* 展开的父级不铺底色；hover / 子级选中只体现在文字与临时背景上 */
.k-menu__item.is-danger,
.k-menu__submenu.is-danger {
  color: var(--k-color-error);
}
.k-menu__item.is-danger:hover:not(.is-disabled),
.k-menu__submenu.is-danger:hover:not(.is-disabled) {
  background: var(--k-color-error-bg);
}
.k-menu__item.is-disabled,
.k-menu__submenu.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
  background: transparent;
}
.k-menu.is-collapsed .k-menu__item,
.k-menu.is-collapsed .k-menu__submenu {
  justify-content: center;
  gap: 0;
  padding-inline: 0;
}
/* 对齐 naive-ui：文字/箭头原地淡出并收窄，图标随侧栏收窄平滑居中 */
.k-menu.is-collapsed .k-menu__label {
  max-width: 0;
  opacity: 0;
  pointer-events: none;
}
.k-menu.is-collapsed .k-menu__arrow,
.k-menu.is-collapsed .k-menu__extra {
  max-width: 0;
  margin: 0;
  opacity: 0;
  overflow: hidden;
  pointer-events: none;
}
.k-menu.is-collapsed .k-menu__group-title {
  max-height: 0;
  padding-block: 0;
  opacity: 0;
  overflow: hidden;
}
.k-menu__label {
  max-width: 100%;
  transition:
    opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.k-menu__arrow {
  max-width: 40px;
  transition:
    color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    transform var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    margin 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.k-menu__extra {
  max-width: 120px;
  transition:
    opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    max-width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.k-menu__group-title {
  max-height: 80px;
  transition:
    opacity 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    padding 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.k-menu__item,
.k-menu__submenu {
  transition:
    background var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    padding-inline 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    gap 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.k-menu__icon {
  transition:
    font-size 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-menu__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  font-size: var(--k-font-size-lg);
  line-height: 1;
}
.k-menu.is-collapsed .k-menu__icon {
  font-size: var(--k-font-size-xl);
}
.k-menu__label {
  flex: 1;
  overflow: hidden;
  text-overflow: ellipsis;
}
.k-menu__extra {
  display: inline-flex;
  flex: none;
  align-items: center;
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
}
/* 溢出「更多」项：居中省略号，不显示箭头 */
.k-menu__overflow > .k-menu__submenu {
  justify-content: center;
}
.k-menu__overflow .k-menu__arrow {
  display: none;
}
.k-menu.is-collapsed .k-menu__overflow .k-menu__label {
  max-width: 40px;
  opacity: 1;
}
.k-menu__arrow {
  display: inline-flex;
  flex: none;
  align-items: center;
  margin-inline-start: auto;
  color: var(--k-color-text-tertiary);
}
.k-menu__submenu.is-open .k-menu__arrow {
  transform: rotate(90deg);
}
.k-menu__sub-list {
  margin: 0;
  /* 与父项之间留出间距 */
  margin-block-start: var(--k-size-xxs);
  padding: 0;
  list-style: none;
}
/* 展开/收起：对齐 naive-ui fade-in-height-expand（max-height + opacity + 间距） */
.k-menu__sub-list.is-entering,
.k-menu__sub-list.is-leaving {
  overflow: hidden;
  pointer-events: none;
}
.k-menu__sub-list.is-entering {
  transition:
    max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.3s cubic-bezier(0.4, 0, 1, 1),
    margin-block-start 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
.k-menu__sub-list.is-leaving {
  transition:
    max-height 0.3s cubic-bezier(0.4, 0, 0.2, 1),
    opacity 0.3s cubic-bezier(0, 0, 0.2, 1),
    margin-block-start 0.3s cubic-bezier(0.4, 0, 0.2, 1);
}
@media (prefers-reduced-motion: reduce) {
  .k-menu__sub-list.is-entering,
  .k-menu__sub-list.is-leaving {
    transition: none;
  }
}
.k-menu__group {
  list-style: none;
}
.k-menu__group-title {
  padding: var(--k-size-xs) var(--k-size-sm);
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  font-weight: var(--k-font-weight-strong);
  line-height: var(--k-line-height);
}
.k-menu__group-list {
  display: flex;
  flex-direction: column;
  gap: var(--k-size-xxs);
  margin: 0;
  padding: 0;
  list-style: none;
}
.k-menu.is-collapsed .k-menu__group-title {
  display: none;
}
.k-menu__divider {
  flex: none;
  height: var(--k-line-width);
  margin: var(--k-size-xxs) var(--k-size-xxs);
  list-style: none;
  background: var(--k-color-border-secondary);
}
.k-menu--horizontal .k-menu__divider {
  align-self: center;
  width: var(--k-line-width);
  height: 1.2em;
  margin: 0 var(--k-size-xs);
}
.k-menu__popup {
  /* 弹层子菜单行高与父级菜单保持一致 */
  --k-menu-item-height: var(--k-control-height-lg);
  --k-menu-radius: var(--k-border-radius);
  --k-menu-popup-min-width: 200px;

  position: fixed;
  z-index: var(--k-z-index-dropdown);
  box-sizing: border-box;
  min-width: var(--k-menu-popup-min-width);
  max-height: min(70vh, 480px);
  margin: 0;
  padding: var(--k-popup-padding);
  overflow-y: auto;
  border-radius: var(--k-border-radius);
  background: var(--k-color-bg-elevated);
  color: var(--k-color-text);
  font-family: inherit;
  font-size: var(--k-menu-font-size, var(--k-font-size));
  line-height: var(--k-line-height);
  box-shadow: var(--k-box-shadow-secondary);
  list-style: none;
}
.k-menu__popup.k-menu--sm {
  --k-menu-item-height: var(--k-control-height);
  --k-menu-font-size: var(--k-font-size-sm);
}
.k-menu__popup.k-menu--md {
  --k-menu-item-height: var(--k-control-height-lg);
}
.k-menu__popup.k-menu--lg {
  --k-menu-item-height: calc(var(--k-control-height-lg) + var(--k-size-xxs));
  --k-menu-font-size: var(--k-font-size-lg);
}
/* 弹层进出场：对齐 antd 的 slide-up（scaleY 0.8 + 淡入，原点左上） */
.k-menu-popup-enter-active {
  animation: k-menu-popup-in 0.3s cubic-bezier(0.08, 0.82, 0.17, 1) both;
}
.k-menu-popup-leave-active {
  animation: k-menu-popup-out 0.3s cubic-bezier(0.08, 0.82, 0.17, 1) both;
}
@keyframes k-menu-popup-in {
  0% {
    opacity: 0;
    transform: scaleY(0.8);
    transform-origin: 0 0;
  }
  100% {
    opacity: 1;
    transform: scaleY(1);
    transform-origin: 0 0;
  }
}
@keyframes k-menu-popup-out {
  0% {
    opacity: 1;
    transform: scaleY(1);
    transform-origin: 0 0;
  }
  100% {
    opacity: 0;
    transform: scaleY(0.8);
    transform-origin: 0 0;
  }
}
@media (prefers-reduced-motion: reduce) {
  .k-menu-popup-enter-active,
  .k-menu-popup-leave-active {
    animation: none;
  }
}
.k-menu__popup .k-menu__item,
.k-menu__popup .k-menu__submenu {
  width: 100%;
  padding-inline-end: var(--k-popup-item-padding-x);
  padding-inline-start: calc(var(--k-popup-item-padding-x) + var(--k-menu-indent, 0px));
}
</style>