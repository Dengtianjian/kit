import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KMenu from '../../components/navigation/Menu/Menu.vue';
import type { KMenuItem } from '../../components/navigation/Menu/types';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(component: unknown, options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
  delete (HTMLElement.prototype as { clientWidth?: number }).clientWidth;
  delete (HTMLElement.prototype as { clientHeight?: number }).clientHeight;
  delete (HTMLElement.prototype as { offsetWidth?: number }).offsetWidth;
  delete (HTMLElement.prototype as { offsetHeight?: number }).offsetHeight;
});

const items: KMenuItem[] = Array.from({ length: 5 }, (_, index) => ({
  key: `i${index}`,
  label: `项 ${index + 1}`,
}));

const settle = async (wrapper: ReturnType<typeof mount>) => {
  await new Promise(resolve => setTimeout(resolve, 60));
  await wrapper.vm.$nextTick();
  await wrapper.vm.$nextTick();
};

const topKeys = (wrapper: ReturnType<typeof mount>) =>
  wrapper.findAll('.k-menu > li[data-key]').map(el => el.attributes('data-key'));

describe('KMenu 溢出收起', () => {
  test('水平宽度不够时收进「更多」', async () => {
    Object.defineProperty(HTMLElement.prototype, 'clientWidth', {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList?.contains('k-menu') && !this.classList.contains('k-menu__popup') ? 200 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetWidth', {
      configurable: true,
      get(this: HTMLElement) {
        if (!this.dataset?.key) return 0;
        return this.dataset.key === '__k-menu-overflow__' ? 48 : 60;
      },
    });

    const wrapper = mountIn(KMenu, { props: { mode: 'horizontal', overflow: true, items } });
    await settle(wrapper);

    expect(topKeys(wrapper)).toEqual(['i0', 'i1', '__k-menu-overflow__']);
    const more = wrapper.find('.k-menu__overflow');
    expect(more.exists()).toBe(true);
    await more.find('.k-menu__submenu').trigger('click');
    await wrapper.vm.$nextTick();
    expect(document.querySelectorAll('.k-menu__popup .k-menu__item')).toHaveLength(3);
  });

  test('纵向高度不够时收进「更多」', async () => {
    Object.defineProperty(HTMLElement.prototype, 'clientHeight', {
      configurable: true,
      get(this: HTMLElement) {
        return this.classList?.contains('k-menu') && !this.classList.contains('k-menu__popup') ? 120 : 0;
      },
    });
    Object.defineProperty(HTMLElement.prototype, 'offsetHeight', {
      configurable: true,
      get(this: HTMLElement) {
        return this.dataset?.key ? 38 : 0;
      },
    });

    const wrapper = mountIn(KMenu, { props: { mode: 'vertical', overflow: true, items } });
    await settle(wrapper);

    const keys = topKeys(wrapper);
    expect(keys.at(-1)).toBe('__k-menu-overflow__');
    expect(keys.length).toBeLessThan(items.length + 1);
  });

  test('关闭 overflow 时展示全部项', async () => {
    const wrapper = mountIn(KMenu, { props: { mode: 'horizontal', items } });
    await settle(wrapper);
    expect(topKeys(wrapper)).toEqual(['i0', 'i1', 'i2', 'i3', 'i4']);
  });
});