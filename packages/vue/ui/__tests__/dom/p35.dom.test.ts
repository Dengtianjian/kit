import { afterEach, describe, expect, test } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import KListbox from '../../components/data-display/Listbox/Listbox.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(KListbox as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

function makeOptions(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    label: `选项 ${index + 1}`,
    value: index + 1,
    key: index + 1,
  }));
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('KListbox 虚拟滚动', () => {
  test('只渲染可视窗口，占位高度为总行高', async () => {
    const wrapper = mountIn({ props: { options: makeOptions(1000), virtual: true, maxHeight: 240 } });
    await flushPromises();

    const buttons = wrapper.findAll('.k-listbox__option');
    expect(buttons.length).toBeLessThan(30);
    expect(buttons[0].text()).toBe('选项 1');
    expect(wrapper.find('.k-listbox__spacer').attributes('style')).toContain('38000px');

    const list = wrapper.find('.k-listbox__list').element as HTMLElement;
    Object.defineProperty(list, 'scrollTop', { value: 38 * 500, writable: true, configurable: true });
    list.dispatchEvent(new Event('scroll'));
    await flushPromises();

    const labels = wrapper.findAll('.k-listbox__label').map(node => node.text());
    expect(labels).toContain('选项 501');
    expect(labels.length).toBeLessThan(30);
    const first = wrapper.findAll('.k-listbox__option')[0];
    expect(first.attributes('style')).toContain(`top: ${496 * 38}px`);
  });

  test('点击窗口内选项更新模型', async () => {
    const wrapper = mountIn({ props: { options: makeOptions(1000), virtual: true, maxHeight: 240 } });
    await flushPromises();

    await wrapper.findAll('.k-listbox__option')[2].trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([3]);
    expect(wrapper.emitted('change')?.[0]).toEqual([3]);
  });

  test('与触底加载组合：触底追加后占位高度与窗口同步', async () => {
    const wrapper = mountIn({ props: { options: makeOptions(100), virtual: true, maxHeight: 240 } });
    await flushPromises();

    const list = wrapper.find('.k-listbox__list').element as HTMLElement;
    Object.defineProperty(list, 'clientHeight', { value: 200, configurable: true });
    Object.defineProperty(list, 'scrollHeight', { value: 3800, configurable: true });
    Object.defineProperty(list, 'scrollTop', { value: 3600, writable: true, configurable: true });

    list.dispatchEvent(new Event('scroll'));
    await flushPromises();
    expect(wrapper.emitted('reachBottom')).toHaveLength(1);

    await wrapper.setProps({ options: makeOptions(200) });
    await flushPromises();
    expect(wrapper.find('.k-listbox__spacer').attributes('style')).toContain('7600px');
    const labels = wrapper.findAll('.k-listbox__label').map(node => node.text());
    expect(labels).toContain('选项 95');
    expect(labels).not.toContain('选项 200');
  });
});

describe('KListbox 触底加载', () => {
  test('滚动到底部触发 reachBottom，且短时间重复滚动只触发一次', async () => {
    const wrapper = mountIn({ props: { options: makeOptions(20), maxHeight: 120 } });
    await flushPromises();

    const list = wrapper.find('.k-listbox__list').element as HTMLElement;
    Object.defineProperty(list, 'clientHeight', { value: 100, configurable: true });
    Object.defineProperty(list, 'scrollHeight', { value: 400, configurable: true });
    Object.defineProperty(list, 'scrollTop', { value: 320, writable: true, configurable: true });

    list.dispatchEvent(new Event('scroll'));
    list.dispatchEvent(new Event('scroll'));
    await flushPromises();

    expect(wrapper.emitted('reachBottom')).toHaveLength(1);
  });
});