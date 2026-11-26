import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KTabs from '../../components/navigation/Tabs/Tabs.vue';
import KTabPane from '../../components/navigation/Tabs/TabPane.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(component: unknown, options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('KTabs 新能力', () => {
  test('items 模式无需 KTabPane，内容插槽按页签渲染', async () => {
    const wrapper = mountIn(KTabs, {
      props: {
        items: [
          { name: 'overview', label: '概览' },
          { name: 'detail', label: '详情' },
        ],
        active: 'overview',
      },
      slots: { content: '<div class="pane">{{ params.item.label }}</div>' },
    });
    expect(wrapper.findAll('.k-tabs__trigger')).toHaveLength(2);
    const panes = wrapper.findAll('.k-tab-pane');
    expect(panes).toHaveLength(2);
    expect((panes[1]!.element as HTMLElement).style.display).toBe('none');
    expect(panes[0]!.text()).toBe('概览');

    await wrapper.findAll('.k-tabs__trigger')[1]!.trigger('click');
    const emitted = wrapper.emitted('update:active');
    expect(emitted?.at(-1)?.[0]).toBe('detail');
  });

  test('prefix / suffix / add 按顺序渲染并派发 add', async () => {
    const wrapper = mountIn(KTabs, {
      props: { addable: true },
      slots: {
        default: '<KTabPane name="a" label="A" /><KTabPane name="b" label="B" />',
        prefix: '<span class="pf">pre</span>',
        suffix: '<span class="sf">suf</span>',
      },
      global: { components: { KTabPane } },
    });
    const list = wrapper.find('.k-tabs__list');
    const html = list.element.innerHTML;
    expect(html.indexOf('k-tabs__prefix')).toBeLessThan(html.indexOf('k-tabs__tab'));
    expect(html.indexOf('k-tabs__suffix')).toBeGreaterThan(html.indexOf('k-tabs__tab'));

    const add = wrapper.find('.k-tabs__add');
    expect(add.exists()).toBe(true);
    await add.trigger('click');
    expect(wrapper.emitted('add')).toHaveLength(1);
  });

  test('line / simple / segment 渲染滑动指示条，card 不渲染', async () => {
    const line = mountIn(KTabs, {
      slots: { default: '<KTabPane name="a" label="A" />' },
      global: { components: { KTabPane } },
    });
    expect(line.find('.k-tabs__ink').exists()).toBe(true);

    const simple = mountIn(KTabs, {
      props: { type: 'simple' },
      slots: { default: '<KTabPane name="a" label="A" />' },
      global: { components: { KTabPane } },
    });
    expect(simple.classes()).toContain('k-tabs--simple');
    expect(simple.find('.k-tabs__ink').exists()).toBe(true);

    const segment = mountIn(KTabs, {
      props: { type: 'segment' },
      slots: { default: '<KTabPane name="a" label="A" />' },
      global: { components: { KTabPane } },
    });
    expect(segment.classes()).toContain('k-tabs--segment');
    expect(segment.find('.k-tabs__ink').exists()).toBe(true);

    const card = mountIn(KTabs, {
      props: { type: 'card' },
      slots: { default: '<KTabPane name="a" label="A" />' },
      global: { components: { KTabPane } },
    });
    expect(card.find('.k-tabs__ink').exists()).toBe(false);
  });

  test('leftExtra / rightExtra 固定在滚动区外，prefix / suffix 在滚动区内', () => {
    const wrapper = mountIn(KTabs, {
      slots: {
        default: '<KTabPane name="a" label="A" /><KTabPane name="b" label="B" />',
        leftExtra: '<span class="le">左侧固定</span>',
        rightExtra: '<span class="re">右侧固定</span>',
        prefix: '<span class="pf">pre</span>',
        suffix: '<span class="sf">suf</span>',
      },
      global: { components: { KTabPane } },
    });
    const nav = wrapper.find('.k-tabs__nav');
    expect(nav.find('.k-tabs__left-extra').exists()).toBe(true);
    expect(nav.find('.k-tabs__right-extra').exists()).toBe(true);
    const scroller = wrapper.find('.k-tabs__scroller');
    expect(scroller.find('.k-tabs__left-extra').exists()).toBe(false);
    expect(scroller.find('.k-tabs__right-extra').exists()).toBe(false);
    expect(scroller.find('.k-tabs__prefix').exists()).toBe(true);
    expect(scroller.find('.k-tabs__suffix').exists()).toBe(true);
  });

  test('animated 开启时内容切换带方向动画类', async () => {
    const render = (animated: boolean) =>
      mountIn(KTabs, {
        props: { animated },
        slots: {
          default: '<KTabPane name="a" label="A" /><KTabPane name="b" label="B" /><KTabPane name="c" label="C" />',
        },
        global: { components: { KTabPane } },
      });

    const wrapper = render(true);
    expect(wrapper.classes()).toContain('is-animated');
    expect(wrapper.find('.k-tabs__content').classes()).not.toContain('is-switch-next');

    await wrapper.findAll('.k-tabs__trigger')[1]!.trigger('click');
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.k-tabs__content').classes()).toContain('is-switch-next');

    await wrapper.findAll('.k-tabs__trigger')[0]!.trigger('click');
    await wrapper.vm.$nextTick();
    expect(wrapper.find('.k-tabs__content').classes()).toContain('is-switch-prev');

    const plain = render(false);
    await plain.findAll('.k-tabs__trigger')[1]!.trigger('click');
    await plain.vm.$nextTick();
    const classes = plain.find('.k-tabs__content').classes();
    expect(classes.some(name => name.startsWith('is-switch'))).toBe(false);
  });

  test('align 控制导航位置，溢出时出现辅助滚动按钮', async () => {
    const centered = mountIn(KTabs, {
      props: { align: 'center' },
      slots: { default: '<KTabPane name="a" label="A" />' },
      global: { components: { KTabPane } },
    });
    expect(centered.find('.k-tabs__scroller').classes()).toContain('is-center');
    expect(centered.findAll('.k-tabs__scroll')).toHaveLength(0);

    const spaced = mountIn(KTabs, {
      props: { align: 'space-between' },
      slots: { default: '<KTabPane name="a" label="A" /><KTabPane name="b" label="B" />' },
      global: { components: { KTabPane } },
    });
    expect(spaced.find('.k-tabs__scroller').classes()).toContain('is-space');
    expect(spaced.find('.k-tabs__scroller').classes()).toContain('is-space-between');

    Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList?.contains('k-tabs__scroller') ? 600 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList?.contains('k-tabs__scroller') ? 200 : 0;
      },
    });
    try {
      const scroller = mountIn(KTabs, {
        slots: { default: '<KTabPane name="a" label="A" />' },
        global: { components: { KTabPane } },
      });
      await scroller.vm.$nextTick();
      expect(scroller.findAll('.k-tabs__scroll')).toHaveLength(2);
      expect(scroller.find('.k-tabs__scroller').classes()).not.toContain('is-center');
    } finally {
      delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth;
      delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
    }
  });
});