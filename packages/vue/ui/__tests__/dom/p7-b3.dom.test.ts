import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import KCommandPalette from '../../components/CommandPalette/CommandPalette.vue';
import KNavigationMenu from '../../components/NavigationMenu/NavigationMenu.vue';
import type { KNavigationMenuItem } from '../../components/NavigationMenu/NavigationMenu.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(component: unknown, options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component as never, {
    attachTo: document.body,
    global: { stubs: { teleport: true, Teleport: true } },
    ...options,
  });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('P7 batch 3 DOM regression', () => {
  test('CommandPalette groups items, filters, selects and closes with Escape', async () => {
    const wrapper = mountIn(KCommandPalette, {
      props: {
        open: true,
        items: [
          { key: 'a', label: '新建项目', group: '操作', shortcut: 'N' },
          { key: 'b', label: '打开设置', group: '操作' },
          { key: 'c', label: '工作台', group: '页面' },
        ],
      },
    });
    expect(wrapper.findAll('.k-command-palette__group')).toHaveLength(2);
    expect(wrapper.findAll('[role="option"]')).toHaveLength(3);

    const input = wrapper.find('input');
    await input.setValue('设置');
    expect(wrapper.findAll('[role="option"]')).toHaveLength(1);
    expect(wrapper.find('[role="option"]').text()).toContain('打开设置');

    await input.setValue('不存在的命令');
    expect(wrapper.find('.k-command-palette__empty').text()).toContain('不存在');

    await input.setValue('设置');
    await input.trigger('keydown', { key: 'Enter' });
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'b' });

    await input.trigger('keydown', { key: 'Escape' });
    expect(wrapper.emitted('update:open')?.[0]?.[0]).toBe(false);
  });

  test('CommandPalette global hotkey opens palette', async () => {
    const wrapper = mountIn(KCommandPalette, {
      props: { hotkey: 'mod+k', items: [{ label: '命令' }] },
    });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', metaKey: true }));
    expect(wrapper.emitted('update:open')?.[0]?.[0]).toBe(true);
  });

  test('NavigationMenu opens dropdown, selects child and closes', async () => {
    const items: KNavigationMenuItem[] = [
      {
        key: 'product',
        label: '产品',
        children: [
          { key: 'button', label: '按钮', description: '基础交互' },
          { key: 'table', label: '表格' },
        ],
      },
      { key: 'pricing', label: '定价' },
    ];
    const wrapper = mountIn(KNavigationMenu, {
      props: { items, trigger: 'click' },
    });
    const triggers = wrapper.findAll('.k-nav-menu__trigger');
    expect(triggers).toHaveLength(2);
    expect(wrapper.find('.k-nav-menu__content').exists()).toBe(false);

    await triggers[0].trigger('click');
    expect(wrapper.find('.k-nav-menu__content').exists()).toBe(true);
    expect(triggers[0].attributes('aria-expanded')).toBe('true');
    expect(wrapper.findAll('.k-nav-menu__link')).toHaveLength(2);

    await wrapper.findAll('.k-nav-menu__link')[1].trigger('click');
    expect(wrapper.emitted('update:value')?.[0]?.[0]).toBe('table');
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'table' });
    expect(wrapper.emitted('select')?.[0]?.[1]).toMatchObject({ key: 'product' });
    await nextTick();
    expect(wrapper.find('.k-nav-menu__content').exists()).toBe(false);
  });

  test('NavigationMenu supports keyboard roaming and Escape', async () => {
    const wrapper = mountIn(KNavigationMenu, {
      props: {
        items: [
          { key: 'a', label: '甲', children: [{ key: 'a1', label: '甲一' }] },
          { key: 'b', label: '乙', children: [{ key: 'b1', label: '乙一' }] },
        ],
        trigger: 'click',
      },
    });
    const triggers = wrapper.findAll('.k-nav-menu__trigger');
    await triggers[0].trigger('keydown', { key: 'ArrowRight' });
    await nextTick();
    expect(wrapper.findAll('.k-nav-menu__trigger')[1].attributes('tabindex')).toBe('0');

    await triggers[0].trigger('click');
    await wrapper.find('.k-nav-menu__list').trigger('keydown', { key: 'Escape' });
    await nextTick();
    expect(wrapper.find('.k-nav-menu__content').exists()).toBe(false);
  });
});
