<script lang="ts">
import {
  Comment,
  Fragment,
  Text,
  computed,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onMounted,
  onUpdated,
  provide,
  ref,
  useId,
  useSlots,
  watch,
} from 'vue';
import type { CSSProperties, Component, PropType, VNode, VNodeChild } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import type { RouteLocationNormalizedLoaded, RouteLocationRaw } from 'vue-router';
import KTabPane from './TabPane.vue';
import { K_TAB_PANE_KEY } from './context';
import type {
  KTabsAlign,
  KTabsItem,
  KTabsPart,
  KTabsPlacement,
  KTabsSize,
  KTabsType,
} from './context';

interface KTabsProps {
  /** 当前页签 key；受控时用 v-model:active */
  active?: string | number;
  type?: KTabsType;
  placement?: KTabsPlacement;
  size?: KTabsSize;
  /** 页签整体居中（等价于 align="center"） */
  centered?: boolean;
  /** 页签在导航内的水平位置 */
  align?: KTabsAlign;
  /** 页签等分铺满 */
  stretch?: boolean;
  /** 不用 KTabPane 时直接传数据 */
  items?: KTabsItem[];
  /** 导航尾部“新增页签”按钮，点击只触发 add */
  addable?: boolean;
  /** 页签溢出时显示左右辅助滚动按钮 */
  scrollButtons?: boolean;
  /** 激活项跟随路由（页签 key = 路由 name），点击时跳转 */
  router?: boolean;
  /** router 模式的跳转方式 */
  routerMode?: 'push' | 'replace';
  /** 内容切换动画（淡入 + 轻微位移） */
  animated?: boolean;
  classNames?: Partial<Record<KTabsPart, string>>;
  styles?: Partial<Record<KTabsPart, CSSProperties>>;
}

interface TabMeta {
  node?: VNode;
  item?: KTabsItem;
  key: string | number;
  label: VNodeChild;
  icon: Component | undefined;
  disabled: boolean;
  closable: boolean;
  to: RouteLocationRaw | undefined;
  match: KTabsItem['match'];
  index: number;
  tabId: string;
  paneId: string;
}

function flattenTabs(nodes: VNode[]): VNode[] {
  const out: VNode[] = [];
  for (const node of nodes) {
    if (node.type === Fragment) {
      if (Array.isArray(node.children)) out.push(...flattenTabs(node.children as VNode[]));
      continue;
    }
    if (node.type === Comment) continue;
    if (node.type === Text && typeof node.children === 'string' && !node.children.trim()) continue;
    if (node.type === KTabPane) out.push(node);
  }
  return out;
}

/** VNode props 是原始值：裸写布尔属性时为空串，需复刻 Vue 的布尔转换 */
function boolProp(value: unknown, name: string): boolean {
  return value === '' || value === name ? true : Boolean(value);
}

function findEnabled(panes: TabMeta[], from: number, dir: 1 | -1): number {
  const len = panes.length;
  for (let step = 1; step <= len; step += 1) {
    const index = ((from + dir * step) % len + len) % len;
    if (!panes[index].disabled) return index;
  }
  return -1;
}

const svgIcon = (paths: string[], width = 1.6) =>
  h(
    'svg',
    {
      viewBox: '0 0 16 16',
      width: '1em',
      height: '1em',
      fill: 'none',
      stroke: 'currentColor',
      'stroke-width': width,
      'stroke-linecap': 'round',
      'aria-hidden': 'true',
    },
    paths.map(d => h('path', { d })),
  );

const PaneHost = defineComponent({
  name: 'KTabPaneHost',
  props: {
    node: { type: Object as PropType<VNode>, required: true },
    active: { type: Boolean, default: false },
    tabId: { type: String, required: true },
    paneId: { type: String, required: true },
  },
  setup(hostProps) {
    provide(K_TAB_PANE_KEY, {
      active: computed(() => hostProps.active),
      tabId: hostProps.tabId,
      paneId: hostProps.paneId,
    });
    return () => hostProps.node;
  },
});

export default defineComponent({
  name: 'KTabs',
  props: {
    active: { type: [String, Number] as PropType<string | number>, default: undefined },
    type: { type: String as PropType<KTabsType>, default: 'line' },
    placement: { type: String as PropType<KTabsPlacement>, default: 'top' },
    size: { type: String as PropType<KTabsSize>, default: 'md' },
    centered: { type: Boolean, default: false },
    align: { type: String as PropType<KTabsAlign>, default: 'left' },
    stretch: { type: Boolean, default: false },
    items: { type: Array as PropType<KTabsItem[]>, default: undefined },
    addable: { type: Boolean, default: false },
    scrollButtons: { type: Boolean, default: true },
    router: { type: Boolean, default: false },
    routerMode: { type: String as PropType<'push' | 'replace'>, default: 'push' },
    animated: { type: Boolean, default: false },
    classNames: { type: Object as PropType<KTabsProps['classNames']>, default: undefined },
    styles: { type: Object as PropType<KTabsProps['styles']>, default: undefined },
  },
  emits: {
    'update:active': (_key: string | number) => true,
    change: (_key: string | number) => true,
    close: (_key: string | number, _index: number) => true,
    add: () => true,
  },
  setup(props, { emit }) {
    const slots = useSlots();
    const uid = useId();
    const innerActive = ref<string | number | undefined>(undefined);
    const triggerEls: (HTMLElement | null)[] = [];
    let activeItemEl: HTMLElement | null = null;
    let currentKey: string | number | undefined;
    let lastActiveKey: string | number | undefined;

    const listEl = ref<HTMLElement | null>(null);
    const scrollerEl = ref<HTMLElement | null>(null);
    const contentEl = ref<HTMLElement | null>(null);
    let prevContentKey: string | number | undefined;
    let contentDirection: 1 | -1 | 0 = 0;
    const inkStyle = ref<CSSProperties | null>(null);
    const inkReady = ref(false);
    const canScroll = ref(false);
    const atStart = ref(true);
    const atEnd = ref(true);

    /* router 模式：路由是唯一数据源，props.active 不参与 */
    const routerEnabled = Boolean(props.router);
    const router = routerEnabled ? useRouter() : null;
    /* useRoute 返回注入的响应式 route 对象；没有 app.use(router) 时退回 currentRoute（Ref） */
    const injectedRoute = routerEnabled ? useRoute() : undefined;
    function currentRoute(): RouteLocationNormalizedLoaded | undefined {
      return injectedRoute ?? router?.currentRoute.value;
    }
    const routeKey = ref<string | number | undefined>(undefined);
    let renderedMetas: TabMeta[] = [];
    let routeInitialized = false;

    const activeValue = computed(() =>
      routerEnabled ? routeKey.value : props.active ?? innerActive.value,
    );
    const horizontal = computed(() => props.placement === 'top' || props.placement === 'bottom');
    const alignValue = computed<KTabsAlign>(() => (props.centered ? 'center' : props.align));
    const showScrollButtons = computed(() => props.scrollButtons && canScroll.value);

    function routeTargets() {
      if (props.items && props.items.length) {
        return props.items.map((item, index) => ({
          key: (item.name ?? item.key ?? index) as string | number,
          match: item.match,
        }));
      }
      return renderedMetas.map(meta => ({ key: meta.key, match: meta.match }));
    }

    /** 从 route.matched 最内层向外找：先命中子页签，找不到再归到父页签 */
    function resolveRouteKey(): string | number | undefined {
      const current = currentRoute();
      if (!current) return undefined;
      const targets = routeTargets();
      for (let index = current.matched.length - 1; index >= 0; index -= 1) {
        const name = current.matched[index]?.name;
        if (name == null) continue;
        const text = String(name);
        const hit = targets.find(target => {
          if (String(target.key) === text) return true;
          const match = target.match;
          if (typeof match === 'function') return match(current);
          return Array.isArray(match) && match.includes(text);
        });
        if (hit) return hit.key;
      }
      return undefined;
    }

    function syncRouteKey() {
      const next = resolveRouteKey();
      /* 未命中（404 / 临时页）保持上一个页签 */
      if (next === undefined || next === routeKey.value) return;
      routeKey.value = next;
      if (routeInitialized) {
        emit('update:active', next);
        emit('change', next);
      }
    }

    if (routerEnabled) {
      /* fullPath 在根路径下可能不变（/ → /），name 一起纳入才能命中首次解析 */
      watch(
        () => `${currentRoute()?.fullPath ?? ''}\u0000${String(currentRoute()?.name ?? '')}`,
        syncRouteKey,
      );
      watch(() => props.items, syncRouteKey, { deep: true });
      syncRouteKey();
      onMounted(() => {
        syncRouteKey();
        routeInitialized = true;
      });
    }

    let rafId: number | undefined;
    const raf =
      typeof requestAnimationFrame === 'function'
        ? (cb: () => void) => requestAnimationFrame(cb)
        : (cb: () => void) => window.setTimeout(cb, 16);
    const cancelRaf = (id: number) =>
      typeof cancelAnimationFrame === 'function' ? cancelAnimationFrame(id) : window.clearTimeout(id);

    function scrollAxis(el: HTMLElement) {
      return horizontal.value
        ? { size: el.scrollWidth, view: el.clientWidth, pos: el.scrollLeft }
        : { size: el.scrollHeight, view: el.clientHeight, pos: el.scrollTop };
    }

    function measureScroll() {
      const el = scrollerEl.value;
      if (!el) {
        canScroll.value = false;
        return;
      }
      const { size, view, pos } = scrollAxis(el);
      canScroll.value = size - view > 1;
      atStart.value = pos <= 1;
      atEnd.value = pos + view >= size - 1;
    }

    function setInkStyle(next: CSSProperties | null) {
      const prev = inkStyle.value;
      if (prev === null || next === null) {
        if (prev !== next) inkStyle.value = next;
        return;
      }
      const changed = (['insetInlineStart', 'width', 'top', 'height'] as const).some(
        key => prev[key] !== next[key],
      );
      if (changed) inkStyle.value = next;
    }

    function measureInk() {
      const tab = activeItemEl;
      if (props.type === 'card' || !tab || !tab.isConnected) {
        setInkStyle(null);
        return;
      }
      setInkStyle(
        horizontal.value
          ? { insetInlineStart: `${tab.offsetLeft}px`, width: `${tab.offsetWidth}px` }
          : { top: `${tab.offsetTop}px`, height: `${tab.offsetHeight}px` },
      );
      if (!inkReady.value) {
        raf(() => {
          inkReady.value = true;
        });
      }
    }

    function measureAll() {
      measureScroll();
      measureInk();
    }

    function scheduleMeasure() {
      if (rafId !== undefined) return;
      rafId = raf(() => {
        rafId = undefined;
        measureAll();
      });
    }

    function ensureActiveVisible() {
      const el = scrollerEl.value;
      const tab = activeItemEl;
      if (!el || !tab || !canScroll.value) return;
      const horizontalAxis = horizontal.value;
      const start = horizontalAxis ? tab.offsetLeft : tab.offsetTop;
      const end = start + (horizontalAxis ? tab.offsetWidth : tab.offsetHeight);
      const pos = horizontalAxis ? el.scrollLeft : el.scrollTop;
      const view = horizontalAxis ? el.clientWidth : el.clientHeight;
      if (start < pos) {
        if (horizontalAxis) el.scrollTo({ left: Math.max(0, start - 8), behavior: 'smooth' });
        else el.scrollTo({ top: Math.max(0, start - 8), behavior: 'smooth' });
      } else if (end > pos + view) {
        if (horizontalAxis) el.scrollTo({ left: end - view + 8, behavior: 'smooth' });
        else el.scrollTo({ top: end - view + 8, behavior: 'smooth' });
      }
    }

    function scrollStep(dir: 1 | -1) {
      const el = scrollerEl.value;
      if (!el) return;
      const horizontalAxis = horizontal.value;
      const step = Math.max(120, (horizontalAxis ? el.clientWidth : el.clientHeight) * 0.7);
      if (horizontalAxis) el.scrollBy({ left: dir * step, behavior: 'smooth' });
      else el.scrollBy({ top: dir * step, behavior: 'smooth' });
    }

    function navigateTo(pane: TabMeta) {
      if (!router) return;
      const target = pane.to ?? { name: String(pane.key) };
      const navigation =
        props.routerMode === 'replace' ? router.replace(target) : router.push(target);
      /* 被导航守卫拦下时静默保持当前页签 */
      Promise.resolve(navigation).catch(() => {});
    }

    function selectPane(pane: TabMeta) {
      if (routerEnabled) {
        if (pane.disabled) return;
        /* 已在目标路由上不重复导航；子路由（详情页）下点父页签会回到父路由 */
        const currentName = currentRoute()?.name;
        if (
          !pane.to &&
          currentName != null &&
          String(currentName) === String(pane.key)
        ) {
          return;
        }
        navigateTo(pane);
        return;
      }
      if (pane.disabled || pane.key === activeValue.value) return;
      if (props.active === undefined) innerActive.value = pane.key;
      emit('update:active', pane.key);
      emit('change', pane.key);
      nextTick(() => {
        ensureActiveVisible();
        scheduleMeasure();
      });
    }

    function focusTab(index: number) {
      nextTick(() => triggerEls[index]?.focus());
    }

    function onTabKeydown(e: KeyboardEvent, panes: TabMeta[], index: number) {
      const vertical = props.placement === 'left' || props.placement === 'right';
      const nextKey = vertical ? 'ArrowDown' : 'ArrowRight';
      const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft';
      let target = -1;

      if (e.key === nextKey) target = findEnabled(panes, index, 1);
      else if (e.key === prevKey) target = findEnabled(panes, index, -1);
      else if (e.key === 'Home') target = panes.findIndex(pane => !pane.disabled);
      else if (e.key === 'End') {
        for (let i = panes.length - 1; i >= 0; i -= 1) {
          if (!panes[i].disabled) {
            target = i;
            break;
          }
        }
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        selectPane(panes[index]);
        return;
      }

      if (target >= 0) {
        e.preventDefault();
        selectPane(panes[target]);
        focusTab(target);
      }
    }

    const closeIcon = svgIcon(['M4.5 4.5l7 7M11.5 4.5l-7 7'], 1.5);
    const addIcon = svgIcon(['M8 3.5v9M3.5 8h9'], 1.6);

    function scrollIcon(dir: 1 | -1) {
      if (horizontal.value) {
        return svgIcon([dir < 0 ? 'M10 3.5 5.5 8l4.5 4.5' : 'M6 3.5 10.5 8 6 12.5']);
      }
      return svgIcon([dir < 0 ? 'M3.5 10 8 5.5l4.5 4.5' : 'M3.5 6 8 10.5 12.5 6']);
    }

    let listObserver: ResizeObserver | null = null;
    let scrollerObserver: ResizeObserver | null = null;

    onMounted(() => {
      if (typeof ResizeObserver !== 'undefined') {
        listObserver = new ResizeObserver(() => scheduleMeasure());
        if (listEl.value) listObserver.observe(listEl.value);
        scrollerObserver = new ResizeObserver(() => scheduleMeasure());
        if (scrollerEl.value) scrollerObserver.observe(scrollerEl.value);
      }
      measureAll();
    });

    function playContentAnimation(direction: 1 | -1) {
      const el = contentEl.value;
      if (!el) return;
      el.classList.remove('is-switch-next', 'is-switch-prev');
      /* 读一次布局，保证同名动画能重新触发 */
      void el.offsetWidth;
      el.classList.add(direction > 0 ? 'is-switch-next' : 'is-switch-prev');
    }

    onUpdated(() => {
      scheduleMeasure();
      if (contentDirection !== 0) {
        if (props.animated) playContentAnimation(contentDirection);
        contentDirection = 0;
      }
      if (currentKey !== lastActiveKey) {
        lastActiveKey = currentKey;
        nextTick(ensureActiveVisible);
      }
    });

    onBeforeUnmount(() => {
      if (rafId !== undefined) cancelRaf(rafId);
      rafId = undefined;
      listObserver?.disconnect();
      listObserver = null;
      scrollerObserver?.disconnect();
      scrollerObserver = null;
    });

    return () => {
      const fromItems = Array.isArray(props.items) && props.items.length > 0;
      const metas: TabMeta[] = fromItems
        ? props.items!.map((item, index) => ({
            item,
            key: (item.name ?? item.key ?? index) as string | number,
            label: item.label,
            icon: item.icon,
            disabled: Boolean(item.disabled),
            closable: Boolean(item.closable),
            to: item.to,
            match: item.match,
            index,
            tabId: `${uid}-tab-${index}`,
            paneId: `${uid}-panel-${index}`,
          }))
        : flattenTabs((slots.default?.() ?? []) as VNode[]).map((node, index) => {
            const paneProps = (node.props ?? {}) as Record<string, unknown>;
            return {
              node,
              key: (node.key ?? paneProps.name ?? index) as string | number,
              label: paneProps.label as VNodeChild,
              icon: paneProps.icon as Component | undefined,
              disabled: boolProp(paneProps.disabled, 'disabled'),
              closable: boolProp(paneProps.closable, 'closable'),
              to: undefined,
              match: undefined,
              index,
              tabId: `${uid}-tab-${index}`,
              paneId: `${uid}-panel-${index}`,
            };
          });

      renderedMetas = metas;
      let key = activeValue.value;
      if (!metas.some(pane => pane.key === key && !pane.disabled)) {
        key = metas.find(pane => !pane.disabled)?.key;
      }
      if (key !== undefined) {
        if (prevContentKey !== undefined && key !== prevContentKey) {
          const prevIndex = metas.findIndex(pane => pane.key === prevContentKey);
          const nextIndex = metas.findIndex(pane => pane.key === key);
          contentDirection = nextIndex >= prevIndex ? 1 : -1;
        }
        prevContentKey = key;
      }
      currentKey = key;
      const hasPanes = !fromItems || Boolean(slots.content);

      const tabNodes = metas.map((pane, index) => {
        const isActive = pane.key === key;
        const trigger = h(
          'button',
          {
            type: 'button',
            role: 'tab',
            id: pane.tabId,
            'aria-selected': isActive ? 'true' : 'false',
            'aria-controls': hasPanes ? pane.paneId : undefined,
            'aria-disabled': pane.disabled || undefined,
            tabindex: isActive ? 0 : -1,
            disabled: pane.disabled,
            class: 'k-tabs__trigger',
            ref: (el: unknown) => {
              triggerEls[index] = el as HTMLElement | null;
            },
            onClick: () => {
              if (pane.disabled) return;
              selectPane(pane);
              focusTab(index);
            },
            onKeydown: (e: KeyboardEvent) => onTabKeydown(e, metas, index),
          },
          [
            pane.icon
              ? h('span', { class: 'k-tabs__icon', 'aria-hidden': 'true' }, [h(pane.icon)])
              : null,
            h('span', { class: 'k-tabs__label' }, [
              slots.label
                ? slots.label({ item: pane, index, active: isActive })
                : pane.label ?? String(pane.key),
            ]),
          ],
        );

        const close = pane.closable && !pane.disabled
          ? h(
              'button',
              {
                type: 'button',
                'data-part': 'close',
                class: ['k-tabs__close', props.classNames?.close],
                style: props.styles?.close,
                'aria-label': '关闭标签',
                onClick: (e: MouseEvent) => {
                  e.stopPropagation();
                  emit('close', pane.key, index);
                },
              },
              [closeIcon],
            )
          : null;

        return h(
          'div',
          {
            key: pane.key,
            ref: (el: unknown) => {
              if (isActive && el) activeItemEl = el as HTMLElement;
            },
            'data-part': 'tab',
            class: [
              'k-tabs__tab',
              {
                'is-active': isActive,
                'is-disabled': pane.disabled,
                'is-closable': Boolean(close),
              },
              props.classNames?.tab,
              isActive ? props.classNames?.tabActive : undefined,
            ],
            style: [props.styles?.tab, isActive ? props.styles?.tabActive : undefined],
          },
          [trigger, close],
        );
      });

      const ink = props.type !== 'card'
        ? h('span', {
            'data-part': 'ink',
            'aria-hidden': 'true',
            class: ['k-tabs__ink', { 'is-ready': inkReady.value }, props.classNames?.ink],
            style: [inkStyle.value, props.styles?.ink],
          })
        : null;

      const addButton = props.addable
        ? h(
            'button',
            {
              type: 'button',
              'data-part': 'add',
              class: ['k-tabs__add', props.classNames?.add],
              style: props.styles?.add,
              'aria-label': '新增标签页',
              onClick: () => emit('add'),
            },
            [addIcon],
          )
        : null;

      const prefix = slots.prefix
        ? h(
            'div',
            {
              'data-part': 'prefix',
              class: ['k-tabs__prefix', props.classNames?.prefix],
              style: props.styles?.prefix,
            },
            slots.prefix(),
          )
        : null;

      const suffix = slots.suffix
        ? h(
            'div',
            {
              'data-part': 'suffix',
              class: ['k-tabs__suffix', props.classNames?.suffix],
              style: props.styles?.suffix,
            },
            slots.suffix(),
          )
        : null;

      /* leftExtra / rightExtra 在滚动区外，不随页签滚动 */
      const leftExtra = slots.leftExtra
        ? h(
            'div',
            {
              'data-part': 'left-extra',
              class: ['k-tabs__left-extra', props.classNames?.leftExtra],
              style: props.styles?.leftExtra,
            },
            slots.leftExtra(),
          )
        : null;

      const rightExtra = slots.rightExtra
        ? h(
            'div',
            {
              'data-part': 'right-extra',
              class: ['k-tabs__right-extra', props.classNames?.rightExtra],
              style: props.styles?.rightExtra,
            },
            slots.rightExtra(),
          )
        : null;

      const list = h(
        'div',
        {
          ref: listEl,
          'data-part': 'list',
          class: [
            'k-tabs__list',
            { 'is-stretch': props.stretch },
            props.classNames?.list,
          ],
          style: props.styles?.list,
        },
        [prefix, ...tabNodes, addButton, suffix, ink],
      );

      const scroller = h(
        'div',
        {
          ref: scrollerEl,
          'data-part': 'scroller',
          class: [
            'k-tabs__scroller',
            {
              'is-center': horizontal.value && !canScroll.value && alignValue.value === 'center',
              'is-end': horizontal.value && !canScroll.value && alignValue.value === 'right',
              'is-space':
                horizontal.value && !canScroll.value && alignValue.value.startsWith('space-'),
              [`is-space-${alignValue.value.slice(6)}`]:
                horizontal.value && !canScroll.value && alignValue.value.startsWith('space-'),
            },
            props.classNames?.scroller,
          ],
          style: props.styles?.scroller,
          onScroll: scheduleMeasure,
        },
        [list],
      );

      const prevButton = showScrollButtons.value
        ? h(
            'button',
            {
              type: 'button',
              'data-part': 'scroll-button',
              class: ['k-tabs__scroll', 'is-prev', props.classNames?.scrollButton],
              style: props.styles?.scrollButton,
              disabled: atStart.value,
              'aria-label': horizontal.value ? '向左滚动标签' : '向上滚动标签',
              onClick: () => scrollStep(-1),
            },
            [scrollIcon(-1)],
          )
        : null;

      const nextButton = showScrollButtons.value
        ? h(
            'button',
            {
              type: 'button',
              'data-part': 'scroll-button',
              class: ['k-tabs__scroll', 'is-next', props.classNames?.scrollButton],
              style: props.styles?.scrollButton,
              disabled: atEnd.value,
              'aria-label': horizontal.value ? '向右滚动标签' : '向下滚动标签',
              onClick: () => scrollStep(1),
            },
            [scrollIcon(1)],
          )
        : null;

      const nav = h(
        'div',
        {
          'data-part': 'nav',
          role: 'tablist',
          'aria-orientation':
            props.placement === 'left' || props.placement === 'right' ? 'vertical' : 'horizontal',
          class: ['k-tabs__nav', props.classNames?.nav],
          style: props.styles?.nav,
        },
        [
          leftExtra,
          prevButton,
          scroller,
          nextButton,
          rightExtra,
          slots.extra
            ? h(
                'div',
                { class: ['k-tabs__extra', props.classNames?.extra], style: props.styles?.extra },
                slots.extra(),
              )
            : null,
        ],
      );

      let content: VNode | null = null;
      if (metas.length && hasPanes) {
        content = h(
          'div',
          {
            ref: contentEl,
            'data-part': 'content',
            class: ['k-tabs__content', props.classNames?.content],
            style: props.styles?.content,
          },
          fromItems
            ? metas.map(pane =>
                h(
                  'div',
                  {
                    key: pane.key,
                    id: pane.paneId,
                    role: 'tabpanel',
                    'aria-labelledby': pane.tabId,
                    tabindex: 0,
                    class: 'k-tab-pane',
                    style: pane.key === key ? undefined : { display: 'none' },
                  },
                  slots.content?.({ item: pane.item!, index: pane.index, active: pane.key === key }),
                ),
              )
            : metas.map(pane =>
                h(PaneHost, {
                  key: pane.key,
                  node: pane.node!,
                  active: pane.key === key,
                  tabId: pane.tabId,
                  paneId: pane.paneId,
                }),
              ),
        );
      }

      return h(
        'div',
        {
          'data-part': 'root',
          class: [
            'k-tabs',
            `k-tabs--${props.type}`,
            `k-tabs--${props.placement}`,
            `k-tabs--${props.size}`,
            { 'is-scrollable': canScroll.value, 'is-animated': props.animated },
            props.classNames?.root,
          ],
          style: props.styles?.root,
        },
        [nav, content],
      );
    };
  },
});
</script>

<style>
.k-tabs {
  --k-tabs-pad-y: var(--k-size-xs);
  --k-tabs-pad-x: var(--k-size);
  --k-tabs-font-size: var(--k-font-size);

  display: flex;
  box-sizing: border-box;
  min-width: 0;
  color: var(--k-color-text-secondary);
  font-size: var(--k-tabs-font-size);
}
.k-tabs--sm {
  --k-tabs-pad-y: var(--k-size-xxs);
  --k-tabs-pad-x: var(--k-size-sm);
  --k-tabs-font-size: var(--k-font-size-sm);
}
.k-tabs--lg {
  --k-tabs-pad-y: var(--k-size-sm);
  --k-tabs-pad-x: var(--k-size-md);
  --k-tabs-font-size: var(--k-font-size-lg);
}
.k-tabs--top,
.k-tabs--bottom {
  flex-direction: column;
}
.k-tabs--left,
.k-tabs--right {
  flex-direction: row;
}
.k-tabs--bottom .k-tabs__nav,
.k-tabs--right .k-tabs__nav {
  order: 2;
}
.k-tabs--bottom .k-tabs__content,
.k-tabs--right .k-tabs__content {
  order: 1;
}
.k-tabs__nav {
  position: relative;
  display: flex;
  flex: none;
  box-sizing: border-box;
  min-width: 0;
}
.k-tabs--top .k-tabs__nav {
  border-block-end: var(--k-line-width) solid var(--k-color-border-secondary);
}
.k-tabs--bottom .k-tabs__nav {
  border-block-start: var(--k-line-width) solid var(--k-color-border-secondary);
}
.k-tabs--left .k-tabs__nav {
  flex-direction: column;
  border-inline-end: var(--k-line-width) solid var(--k-color-border-secondary);
}
.k-tabs--right .k-tabs__nav {
  flex-direction: column;
  border-inline-start: var(--k-line-width) solid var(--k-color-border-secondary);
}
.k-tabs--left .k-tabs__nav,
.k-tabs--right .k-tabs__nav {
  width: max-content;
  min-width: 160px;
}
.k-tabs__scroller {
  position: relative;
  display: flex;
  flex: 1 1 auto;
  min-width: 0;
  overflow-x: auto;
  overflow-y: hidden;
  scrollbar-width: none;
}
.k-tabs__scroller::-webkit-scrollbar {
  display: none;
}
.k-tabs__scroller.is-center {
  justify-content: center;
}
.k-tabs__scroller.is-end {
  justify-content: flex-end;
}
.k-tabs__scroller.is-space .k-tabs__list {
  width: 100%;
}
.k-tabs__scroller.is-space-between .k-tabs__list {
  justify-content: space-between;
}
.k-tabs__scroller.is-space-around .k-tabs__list {
  justify-content: space-around;
}
.k-tabs__scroller.is-space-evenly .k-tabs__list {
  justify-content: space-evenly;
}
.k-tabs--left .k-tabs__scroller,
.k-tabs--right .k-tabs__scroller {
  flex-direction: column;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
}
.k-tabs__list {
  position: relative;
  display: flex;
  flex: none;
  align-items: stretch;
  /* 各形态页签之间统一留 4px 间距 */
  gap: var(--k-size-xxs);
}
.k-tabs--left .k-tabs__list,
.k-tabs--right .k-tabs__list {
  flex-direction: column;
  width: 100%;
}
.k-tabs__list.is-stretch {
  width: 100%;
}
.k-tabs__list.is-stretch .k-tabs__tab {
  flex: 1 1 0;
}
.k-tabs__list.is-stretch .k-tabs__trigger {
  flex: 1;
  justify-content: center;
}
.k-tabs__tab {
  position: relative;
  display: inline-flex;
  align-items: center;
  box-sizing: border-box;
  color: var(--k-color-text-secondary);
  font-size: var(--k-tabs-font-size);
  line-height: var(--k-line-height);
  white-space: nowrap;
  transition: color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-tabs--left .k-tabs__tab,
.k-tabs--right .k-tabs__tab {
  width: 100%;
}
.k-tabs__trigger {
  display: inline-flex;
  flex: 1 1 auto;
  align-items: center;
  gap: var(--k-size-xs);
  box-sizing: border-box;
  padding: var(--k-tabs-pad-y) var(--k-tabs-pad-x);
  border: 0;
  background: transparent;
  color: inherit;
  font: inherit;
  line-height: inherit;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
}
.k-tabs__tab.is-closable .k-tabs__trigger {
  padding-inline-end: var(--k-size-xs);
}
.k-tabs__tab:hover:not(.is-disabled):not(.is-active) {
  color: var(--k-color-primary-hover);
}
.k-tabs__tab.is-active {
  color: var(--k-color-primary);
}
.k-tabs__tab.is-disabled {
  color: var(--k-color-text-quaternary);
}
.k-tabs__trigger:disabled {
  cursor: not-allowed;
}
.k-tabs__trigger:focus-visible {
  z-index: 2;
  outline: none;
  border-radius: var(--k-border-radius-sm);
  box-shadow: inset 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-tabs__icon {
  display: inline-flex;
  flex: none;
  align-items: center;
  line-height: 1;
}
.k-tabs__label {
  overflow: hidden;
  text-overflow: ellipsis;
}
.k-tabs__close {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 16px;
  padding: 0;
  margin-inline: 0 var(--k-tabs-pad-y);
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: inherit;
  font-size: 12px;
  opacity: 0.7;
  cursor: pointer;
  transition:
    background var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    opacity var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-tabs__close:hover {
  background: var(--k-color-fill-secondary);
  opacity: 1;
}
.k-tabs__close:focus-visible {
  outline: 2px solid var(--k-color-primary);
  outline-offset: 1px;
  opacity: 1;
}
.k-tabs__content {
  flex: 1;
  min-width: 0;
}
.k-tabs.is-animated .k-tabs__content.is-switch-next {
  animation: k-tabs-content-next var(--k-motion-duration-mid) var(--k-motion-ease-out-cubic);
}
.k-tabs.is-animated .k-tabs__content.is-switch-prev {
  animation: k-tabs-content-prev var(--k-motion-duration-mid) var(--k-motion-ease-out-cubic);
}
@keyframes k-tabs-content-next {
  from {
    opacity: 0;
    transform: translateX(12px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
@keyframes k-tabs-content-prev {
  from {
    opacity: 0;
    transform: translateX(-12px);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .k-tabs.is-animated .k-tabs__content {
    animation: none !important;
  }
}
.k-tabs__extra {
  display: flex;
  align-items: center;
  margin-inline-start: auto;
  padding-inline-start: var(--k-size);
}
.k-tabs--left .k-tabs__extra,
.k-tabs--right .k-tabs__extra {
  margin-top: var(--k-size-sm);
  margin-inline-start: 0;
  padding-inline-start: 0;
}
.k-tabs__prefix,
.k-tabs__suffix {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: var(--k-size-xs);
}
.k-tabs__prefix {
  padding-inline-end: var(--k-size-sm);
}
.k-tabs__suffix {
  padding-inline-start: var(--k-size-sm);
}
.k-tabs--left .k-tabs__prefix,
.k-tabs--right .k-tabs__prefix,
.k-tabs--left .k-tabs__suffix,
.k-tabs--right .k-tabs__suffix {
  padding: var(--k-size-xs) 0;
}
.k-tabs__left-extra,
.k-tabs__right-extra {
  display: flex;
  flex: none;
  align-items: center;
  gap: var(--k-size-xs);
}
.k-tabs__left-extra {
  padding-inline-end: var(--k-size-sm);
}
.k-tabs__right-extra {
  padding-inline-start: var(--k-size-sm);
}
.k-tabs--left .k-tabs__left-extra,
.k-tabs--right .k-tabs__left-extra,
.k-tabs--left .k-tabs__right-extra,
.k-tabs--right .k-tabs__right-extra {
  width: 100%;
  padding: var(--k-size-xs) 0;
}
.k-tabs__add {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  align-self: center;
  width: 24px;
  height: 24px;
  margin-inline: var(--k-size-xs) var(--k-size-xs);
  padding: 0;
  border: 0;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text-tertiary);
  font-size: 14px;
  cursor: pointer;
  transition:
    background var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-tabs__add:hover {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-tabs__add:focus-visible {
  outline: 2px solid var(--k-color-primary);
  outline-offset: 1px;
}
.k-tabs__scroll {
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 24px;
  padding: 0;
  border: 0;
  background: transparent;
  color: var(--k-color-text-tertiary);
  font-size: 14px;
  cursor: pointer;
  transition:
    background var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic),
    color var(--k-motion-duration-fast) var(--k-motion-ease-in-out-cubic);
}
.k-tabs__scroll:hover:not(:disabled) {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-tabs__scroll:disabled {
  opacity: 0.35;
  cursor: default;
}
.k-tabs__scroll:focus-visible {
  outline: 2px solid var(--k-color-primary);
  outline-offset: -1px;
}
.k-tabs--left .k-tabs__scroll,
.k-tabs--right .k-tabs__scroll {
  width: 100%;
  height: 24px;
}

/* line / simple：激活指示条随切换滑动 */
.k-tabs__ink {
  position: absolute;
  z-index: 1;
  border-radius: calc(var(--k-line-width) * 2);
  background: var(--k-color-primary);
  pointer-events: none;
}
.k-tabs__ink.is-ready {
  transition:
    inset-inline-start var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic),
    width var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic),
    top var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic),
    height var(--k-motion-duration-mid) var(--k-motion-ease-in-out-cubic);
}
.k-tabs--top .k-tabs__ink {
  bottom: 0;
  height: calc(var(--k-line-width) * 2);
}
.k-tabs--bottom .k-tabs__ink {
  top: 0;
  height: calc(var(--k-line-width) * 2);
}
.k-tabs--left .k-tabs__ink {
  inset-inline-end: 0;
  width: calc(var(--k-line-width) * 2);
}
.k-tabs--right .k-tabs__ink {
  inset-inline-start: 0;
  width: calc(var(--k-line-width) * 2);
}

/* simple：无底线文字页签 */
.k-tabs--simple.k-tabs--top .k-tabs__nav,
.k-tabs--simple.k-tabs--bottom .k-tabs__nav,
.k-tabs--simple.k-tabs--left .k-tabs__nav,
.k-tabs--simple.k-tabs--right .k-tabs__nav {
  border: 0;
}
.k-tabs--simple .k-tabs__trigger {
  padding-inline: var(--k-size-sm);
}
.k-tabs--simple.k-tabs--top .k-tabs__ink {
  height: 2px;
}
.k-tabs--simple.k-tabs--bottom .k-tabs__ink {
  height: 2px;
}
.k-tabs--simple.k-tabs--left .k-tabs__ink {
  width: 2px;
}
.k-tabs--simple.k-tabs--right .k-tabs__ink {
  width: 2px;
}

/* segment：灰底分段控件，高度 / 白块 / 激活色与 KSegmented 对齐 */
.k-tabs--segment {
  --k-tabs-segment-height: 36px;
  --k-tabs-segment-padding: 3px;
}
.k-tabs--segment.k-tabs--sm {
  --k-tabs-segment-height: 28px;
}
.k-tabs--segment.k-tabs--lg {
  --k-tabs-segment-height: 44px;
}
.k-tabs--segment .k-tabs__nav {
  border: 0;
  padding: var(--k-tabs-segment-padding);
  border-radius: var(--k-border-radius);
  background: var(--k-color-fill-tertiary);
}
.k-tabs--segment.k-tabs--top .k-tabs__nav,
.k-tabs--segment.k-tabs--bottom .k-tabs__nav {
  height: var(--k-tabs-segment-height);
}
.k-tabs--segment.k-tabs--top .k-tabs__scroller,
.k-tabs--segment.k-tabs--bottom .k-tabs__scroller {
  height: 100%;
}
.k-tabs--segment.k-tabs--top .k-tabs__trigger,
.k-tabs--segment.k-tabs--bottom .k-tabs__trigger {
  height: 100%;
  padding-block: 0;
}
.k-tabs--segment .k-tabs__tab {
  z-index: 1;
  color: var(--k-color-text-secondary);
}
.k-tabs--segment .k-tabs__tab:hover:not(.is-disabled):not(.is-active) {
  color: var(--k-color-text);
}
.k-tabs--segment .k-tabs__tab.is-active {
  color: var(--k-color-text);
  font-weight: var(--k-font-weight-strong);
}
.k-tabs--segment .k-tabs__ink {
  z-index: 0;
  border-radius: calc(var(--k-border-radius) - 2px);
  background: var(--k-color-bg-container);
  box-shadow: var(--k-box-shadow-tertiary);
}
.k-tabs--segment.k-tabs--top .k-tabs__ink,
.k-tabs--segment.k-tabs--bottom .k-tabs__ink {
  top: 0;
  bottom: 0;
  height: auto;
}
.k-tabs--segment.k-tabs--left .k-tabs__ink,
.k-tabs--segment.k-tabs--right .k-tabs__ink {
  inset-inline: 0;
  width: auto;
}

/* card：激活项与内容区同底 */
.k-tabs--card .k-tabs__nav {
  border: 0;
}
.k-tabs--card .k-tabs__tab {
  border: var(--k-line-width) solid var(--k-color-border-secondary);
  background: var(--k-color-fill-tertiary);
}
.k-tabs--card .k-tabs__tab.is-active {
  z-index: 1;
  background: var(--k-color-bg-container);
}
.k-tabs--card.k-tabs--top .k-tabs__tab {
  border-start-start-radius: var(--k-border-radius-sm);
  border-start-end-radius: var(--k-border-radius-sm);
}
.k-tabs--card.k-tabs--bottom .k-tabs__tab {
  border-end-start-radius: var(--k-border-radius-sm);
  border-end-end-radius: var(--k-border-radius-sm);
}
.k-tabs--card.k-tabs--left .k-tabs__tab {
  border-start-start-radius: var(--k-border-radius-sm);
  border-end-start-radius: var(--k-border-radius-sm);
}
.k-tabs--card.k-tabs--right .k-tabs__tab {
  border-start-end-radius: var(--k-border-radius-sm);
  border-end-end-radius: var(--k-border-radius-sm);
}
.k-tabs--card.k-tabs--top .k-tabs__tab.is-active {
  border-block-end-color: var(--k-color-bg-container);
}
.k-tabs--card.k-tabs--bottom .k-tabs__tab.is-active {
  border-block-start-color: var(--k-color-bg-container);
}
.k-tabs--card.k-tabs--left .k-tabs__tab.is-active {
  border-inline-end-color: var(--k-color-bg-container);
}
.k-tabs--card.k-tabs--right .k-tabs__tab.is-active {
  border-inline-start-color: var(--k-color-bg-container);
}
</style>