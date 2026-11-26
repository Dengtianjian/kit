import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import KMenu from '../../components/Menu/Menu.vue';
import type { KMenuItem } from '../../components/Menu/types';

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

const items: KMenuItem[] = [
  { key: 'overview', label: '概览' },
  {
    key: 'content',
    label: '内容',
    children: [{ key: 'article', label: '文章' }],
  },
  {
    key: 'system',
    label: '系统',
    children: [
      {
        key: 'system-log',
        label: '日志',
        children: [{ key: 'login', label: '登录日志' }],
      },
    ],
  },
];

const clickHeader = async (wrapper: ReturnType<typeof mount>, label: string) => {
  const header = wrapper.findAll('.k-menu__submenu').find(el => el.text().includes(label));
  expect(header).toBeTruthy();
  await header!.trigger('click');
};

describe('KMenu 手风琴 / 图标栏', () => {
  test('accordion 同级只保留一个展开项', async () => {
    const wrapper = mountIn(KMenu, { props: { items, mode: 'inline', accordion: true } });
    await clickHeader(wrapper, '内容');
    expect(wrapper.emitted('openChange')?.at(-1)?.[0]).toEqual(['content']);
    await clickHeader(wrapper, '系统');
    expect(wrapper.emitted('openChange')?.at(-1)?.[0]).toEqual(['system']);
  });

  test('accordion 打开深层项时保留祖先链', async () => {
    const wrapper = mountIn(KMenu, { props: { items, mode: 'inline', accordion: true } });
    await clickHeader(wrapper, '系统');
    await clickHeader(wrapper, '日志');
    expect(wrapper.emitted('openChange')?.at(-1)?.[0]).toEqual(['system', 'system-log']);
  });

  test('非 accordion 可同时展开多个', async () => {
    const wrapper = mountIn(KMenu, { props: { items, mode: 'inline' } });
    await clickHeader(wrapper, '内容');
    await clickHeader(wrapper, '系统');
    expect(wrapper.emitted('openChange')?.at(-1)?.[0]).toEqual(['content', 'system']);
  });

  test('group 渲染标题与平铺子项', () => {
    const wrapper = mountIn(KMenu, {
      props: {
        mode: 'vertical',
        items: [
          {
            key: 'content-group',
            type: 'group',
            label: '内容',
            children: [
              { key: 'article', label: '文章' },
              { key: 'category', label: '分类' },
            ],
          },
          { key: 'help', label: '帮助' },
        ],
      },
    });
    expect(wrapper.findAll('.k-menu__group-title').map(el => el.text())).toEqual(['内容']);
    const group = wrapper.find('.k-menu__group');
    expect(group.findAll('.k-menu__item')).toHaveLength(2);
    expect(group.find('.k-menu__submenu').exists()).toBe(false);
  });

  test('slots 覆盖图标 / 标题 / 行尾，item.extra 与 itemClick 可用', async () => {
    const wrapper = mountIn(KMenu, {
      props: {
        mode: 'vertical',
        items: [
          { key: 'a', label: '文章', extra: '9' },
          { key: 'b', label: '分类' },
        ],
      },
      slots: {
        icon: () => h('i', { class: 'custom-icon' }),
        label: ({ item }: { item: KMenuItem }) => h('em', { class: 'custom-label' }, `L:${item.label}`),
        extra: ({ item }: { item: KMenuItem }) =>
          h('b', { class: 'custom-extra' }, item.extra ?? (item.key === 'b' ? 'new' : '')),
      },
    });
    expect(wrapper.findAll('.k-menu__icon .custom-icon')).toHaveLength(2);
    expect(wrapper.find('.k-menu__label .custom-label').text()).toBe('L:文章');
    const extras = wrapper.findAll('.k-menu__extra').map(el => el.text());
    expect(extras).toEqual(['9', 'new']);

    await wrapper.findAll('.k-menu__item')[0]!.trigger('click');
    expect(wrapper.emitted('itemClick')?.at(-1)?.[0]).toBe('a');
    expect(wrapper.emitted('select')?.at(-1)?.[0]).toBe('a');
  });

  test('size / indent / disabled 生效', async () => {
    const wrapper = mountIn(KMenu, {
      props: {
        size: 'sm',
        indent: 24,
        openKeys: ['parent'],
        items: [
          {
            key: 'parent',
            label: '父级',
            children: [{ key: 'child', label: '子项' }],
          },
        ],
      },
    });
    expect(wrapper.classes()).toContain('k-menu--sm');
    const child = wrapper.findAll('.k-menu__item').find(el => el.text() === '子项');
    expect(child?.attributes('style')).toContain('--k-menu-indent: 24px');

    const disabled = mountIn(KMenu, { props: { items, mode: 'vertical', disabled: true } });
    expect(disabled.classes()).toContain('is-disabled');
    await disabled.findAll('.k-menu__item')[0]!.trigger('click');
    expect(disabled.emitted('select')).toBeUndefined();
  });

  test('collapsed 直接进入图标栏', () => {
    const wrapper = mountIn(KMenu, { props: { items, collapsed: true } });
    expect(wrapper.classes()).toContain('is-collapsed');
  });
});