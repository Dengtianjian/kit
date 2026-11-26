import { afterEach, describe, expect, test } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import KAnchor from '../../components/navigation/Anchor/Anchor.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountAnchor(props: Record<string, unknown>) {
  const wrapper = mount(KAnchor, { attachTo: document.body, props });
  wrappers.push(wrapper);
  return wrapper;
}

const sizes = (el: HTMLElement, values: Record<string, number>) => {
  Object.entries(values).forEach(([key, value]) => {
    Object.defineProperty(el, key, { value, configurable: true });
  });
};

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('KAnchor 线条', () => {
  test('纵向高亮段跟随当前项', async () => {
    const wrapper = mountAnchor({
      items: [
        { key: 'a', href: '#a', title: 'A' },
        { key: 'b', href: '#b', title: 'B' },
      ],
    });
    await flushPromises();

    const current = wrapper.find('.k-anchor__item.is-current').element as HTMLElement;
    sizes(current, { offsetTop: 20, offsetHeight: 16 });
    window.dispatchEvent(new Event('resize'));
    await flushPromises();

    const list = wrapper.find('.k-anchor__list');
    expect(list.attributes('style')).toContain('--k-anchor-line-start: 20px');
    expect(list.attributes('style')).toContain('--k-anchor-line-size: 16px');
  });

  test('横向高亮段跟随当前项', async () => {
    const wrapper = mountAnchor({
      direction: 'horizontal',
      items: [
        { key: 'a', href: '#a', title: 'A' },
        { key: 'b', href: '#b', title: 'B' },
      ],
    });
    await flushPromises();

    expect(wrapper.classes()).toContain('k-anchor--horizontal');
    const current = wrapper.find('.k-anchor__item.is-current').element as HTMLElement;
    sizes(current, { offsetLeft: 10, offsetWidth: 40 });
    window.dispatchEvent(new Event('resize'));
    await flushPromises();

    expect(wrapper.find('.k-anchor__list').attributes('style')).toContain('--k-anchor-line-start: 10px');
    expect(wrapper.find('.k-anchor__list').attributes('style')).toContain('--k-anchor-line-size: 40px');
  });
});