import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import KTabBar from '../../components/navigation/TabBar/TabBar.vue';
import KTabBarCapsule from '../../components/navigation/TabBar/Capsule.vue';
import type { KTabBarItem } from '../../components/navigation/TabBar/types';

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

const items: KTabBarItem[] = [
  { key: 'home', title: '首页' },
  {
    key: 'service',
    title: '服务',
    children: [
      { key: 'course', title: '课程预约' },
      { key: 'download', title: '资料下载' },
    ],
  },
];

describe('KTabBar children panel', () => {
  test('opens on item click, toggles closed, emits childClick', async () => {
    const wrapper = mountIn(KTabBar, { props: { items, fixed: false } });
    const tabs = wrapper.findAll('.k-tabbar__item');
    await tabs[1].trigger('click');
    await nextTick();

    expect(wrapper.find('.k-tabbar__panel').exists()).toBe(true);
    expect(wrapper.findAll('.k-tabbar__panel-item').length).toBe(2);
    expect(wrapper.emitted('update:active')?.[0]).toEqual(['service']);

    await tabs[1].trigger('click');
    await nextTick();
    expect(wrapper.find('.k-tabbar__panel').exists()).toBe(false);

    await tabs[1].trigger('click');
    await nextTick();
    await wrapper.findAll('.k-tabbar__panel-item')[1].trigger('click');
    await nextTick();
    expect(wrapper.emitted('childClick')?.[0]?.[0]).toBe('download');
    expect(wrapper.find('.k-tabbar__panel').exists()).toBe(false);
  });

  test('bubble variant marks panel and anchors to item', async () => {
    const wrapper = mountIn(KTabBar, { props: { items, fixed: false, menuVariant: 'bubble' } });
    await wrapper.findAll('.k-tabbar__item')[1].trigger('click');
    await nextTick();
    expect(wrapper.find('.k-tabbar__panel').classes()).toContain('is-bubble');
  });

  test('item render replaces default content and receives active scope', async () => {
    const seen: boolean[] = [];
    const renderItems: KTabBarItem[] = [
      { key: 'a', title: 'A' },
      {
        key: 'b',
        title: 'B',
        render: scope => {
          seen.push(scope.active);
          return h('span', { class: 'custom-b' }, `B${scope.active ? '!' : ''}`);
        },
      },
    ];
    const wrapper = mountIn(KTabBar, { props: { items: renderItems, fixed: false } });
    expect(wrapper.findAll('.custom-b').length).toBe(1);
    expect(wrapper.findAll('.k-tabbar__label').length).toBe(1);

    await wrapper.findAll('.k-tabbar__item')[1].trigger('click');
    await nextTick();
    expect(wrapper.find('.custom-b').text()).toBe('B!');
    expect(seen).toContain(true);
  });

  test('activeTitle switches label only while active', async () => {
    const labelItems: KTabBarItem[] = [
      { key: 'a', title: 'A', activeTitle: 'A+' },
      { key: 'b', title: 'B' },
    ];
    const wrapper = mountIn(KTabBar, { props: { items: labelItems, fixed: false } });
    const labels = () => wrapper.findAll('.k-tabbar__label').map(el => el.text());
    expect(labels()).toEqual(['A+', 'B']);

    await wrapper.findAll('.k-tabbar__item')[1].trigger('click');
    await nextTick();
    expect(labels()).toEqual(['A', 'B']);
  });

  test('floating mode and radius are applied on root', () => {
    const wrapper = mountIn(KTabBar, { props: { items, fixed: false, mode: 'floating', radius: 20 } });
    const el = wrapper.element as HTMLElement;
    expect(wrapper.classes()).toContain('is-floating');
    expect(el.style.getPropertyValue('--k-tabbar-radius')).toBe('20px');
  });

  test('bounce defaults off and item can enable it', async () => {
    const wrapper = mountIn(KTabBar, { props: { items, fixed: false } });
    await wrapper.findAll('.k-tabbar__item')[1].trigger('click');
    await nextTick();
    await nextTick();
    expect(wrapper.findAll('.k-tabbar__item')[1].classes()).not.toContain('is-tabbar-bouncing');

    const overrideItems: KTabBarItem[] = [
      { key: 'a', title: 'A' },
      { key: 'b', title: 'B', bounce: true },
    ];
    const override = mountIn(KTabBar, { props: { items: overrideItems, fixed: false } });
    await override.findAll('.k-tabbar__item')[1].trigger('click');
    await nextTick();
    await nextTick();
    expect(override.findAll('.k-tabbar__item')[1].classes()).toContain('is-tabbar-bouncing');
  });

  test('activeHide marks active item with hide classes', async () => {
    const Icon = () => h('i');
    const labelItems: KTabBarItem[] = [
      { key: 'a', title: 'A', icon: Icon },
      { key: 'b', title: 'B', icon: Icon },
    ];
    const hideLabel = mountIn(KTabBar, { props: { items: labelItems, fixed: false, activeHide: 'label' } });
    expect(hideLabel.findAll('.k-tabbar__item')[0].classes()).toContain('is-hide-label');
    expect(hideLabel.findAll('.k-tabbar__item')[1].classes()).not.toContain('is-hide-label');
    expect(hideLabel.findAll('.k-tabbar__label').length).toBe(2);

    await hideLabel.findAll('.k-tabbar__item')[1].trigger('click');
    await nextTick();
    expect(hideLabel.findAll('.k-tabbar__item')[0].classes()).not.toContain('is-hide-label');
    expect(hideLabel.findAll('.k-tabbar__item')[1].classes()).toContain('is-hide-label');

    const hideIcon = mountIn(KTabBar, { props: { items: labelItems, fixed: false, activeHide: 'icon' } });
    expect(hideIcon.findAll('.k-tabbar__item')[0].classes()).toContain('is-hide-icon');
    expect(hideIcon.findAll('.k-tabbar__icon').length).toBe(2);
  });

  test('capsule composition: floating bar and accessory slot', async () => {
    const Icon = () => h('i');
    const capsuleItems: KTabBarItem[] = [
      { key: 'a', title: 'A', icon: Icon },
      { key: 'b', title: 'B', icon: Icon },
    ];
    const wrapper = mountIn(KTabBarCapsule, {
      props: { items: capsuleItems },
      slots: { accessory: () => h('span', { class: 'acc' }, 'AI') },
    });
    expect(wrapper.classes()).toContain('k-tabbar-capsule');
    expect(wrapper.find('.k-tabbar.is-floating').exists()).toBe(true);
    expect(wrapper.find('.acc').exists()).toBe(true);
    expect(wrapper.findAll('.k-tabbar__label').length).toBe(2);
  });

  test('closes on Escape and on outside pointerdown', async () => {
    const wrapper = mountIn(KTabBar, { props: { items, fixed: false } });
    const tabs = wrapper.findAll('.k-tabbar__item');

    await tabs[1].trigger('click');
    await nextTick();
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    await nextTick();
    expect(wrapper.find('.k-tabbar__panel').exists()).toBe(false);

    await tabs[1].trigger('click');
    await nextTick();
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await nextTick();
    expect(wrapper.find('.k-tabbar__panel').exists()).toBe(false);
  });
});