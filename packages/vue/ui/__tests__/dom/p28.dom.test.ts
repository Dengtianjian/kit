import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KVirtualList from '../../components/data-display/VirtualList/VirtualList.vue';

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

const items = Array.from({ length: 100 }, (_, index) => ({ id: index + 1, label: `第 ${index + 1} 条` }));

describe('KVirtualList 动态高度', () => {
  test('固定行高保持原实现', () => {
    const wrapper = mountIn(KVirtualList, {
      props: { items, itemHeight: 40, height: 320, itemKey: 'id' },
      slots: { default: '<div class="row">{{ params.item.label }}</div>' },
    });
    const content = wrapper.find('.k-virtual-list__content');
    expect((content.element as HTMLElement).style.height).toBe('4000px');
    expect(wrapper.find('.k-virtual-list__window').exists()).toBe(true);
    expect(wrapper.findAll('.k-virtual-list__item')[0]!.attributes('style')).toContain('height: 40px');
  });

  test('省略 itemHeight 时按估算高度排布并可编程滚动', async () => {
    const wrapper = mountIn(KVirtualList, {
      props: { items, estimatedItemHeight: 50, height: 320, overscan: 2, itemKey: 'id' },
    });
    const content = wrapper.find('.k-virtual-list__content');
    expect((content.element as HTMLElement).style.height).toBe('5000px');
    expect(wrapper.find('.k-virtual-list__window').exists()).toBe(false);
    const rows = wrapper.findAll('.k-virtual-list__item');
    expect(rows[0]!.classes()).toContain('is-dynamic');
    expect(rows[0]!.attributes('style')).toContain('top: 0px');
    expect(rows[1]!.attributes('style')).toContain('top: 50px');

    const viewport = wrapper.find('.k-virtual-list').element as HTMLElement;
    (wrapper.vm as unknown as { scrollToIndex: (index: number) => void }).scrollToIndex(50);
    expect(viewport.scrollTop).toBe(2500);
  });

  test('渲染后按真实高度回写并按锚点行补偿', async () => {
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get() {
        return 64;
      },
    });
    try {
      const wrapper = mountIn(KVirtualList, {
        props: { items, estimatedItemHeight: 40, height: 320, overscan: 2, itemKey: 'id' },
      });
      await wrapper.vm.$nextTick();
      await wrapper.vm.$nextTick();
      const rows = wrapper.findAll('.k-virtual-list__item');
      expect(rows[1]!.attributes('style')).toContain('top: 64px');
      const content = wrapper.find('.k-virtual-list__content').element as HTMLElement;
      expect(Number.parseFloat(content.style.height)).toBeGreaterThan(4000);
    } finally {
      delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight;
    }
  });
});