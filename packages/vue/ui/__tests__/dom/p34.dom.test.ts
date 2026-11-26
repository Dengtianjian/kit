import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { h } from 'vue';
import KFloatButton from '../../components/other/FloatButton/FloatButton.vue';
import KFloatButtonGroup from '../../components/other/FloatButton/FloatButtonGroup.vue';
import KFloatButtonBackTop from '../../components/other/FloatButton/FloatButtonBackTop.vue';

const wrappers: ReturnType<typeof mount>[] = [];
const targets: HTMLElement[] = [];

function mountIn(component: unknown, options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

function makeTarget() {
  const target = document.createElement('div');
  Object.defineProperty(target, 'scrollTop', { value: 0, writable: true });
  target.scrollTo = vi.fn();
  document.body.appendChild(target);
  targets.push(target);
  return target;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  targets.splice(0).forEach(target => target.remove());
  document.body.innerHTML = '';
});

describe('KFloatButtonBackTop', () => {
  test('滚动超过阈值后出现，点击回到顶部', async () => {
    const target = makeTarget();
    const wrapper = mountIn(KFloatButtonBackTop, {
      props: { target, visibilityHeight: 100, teleport: false },
    });
    await flushPromises();
    expect(wrapper.find('.k-float-button-backtop').classes()).toContain('is-hidden');

    target.scrollTop = 200;
    target.dispatchEvent(new Event('scroll'));
    await flushPromises();

    const bt = wrapper.find('.k-float-button-backtop');
    expect(bt.classes()).not.toContain('is-hidden');
    expect(wrapper.find('.k-float-button--default').exists()).toBe(true);

    await bt.find('.k-float-button__button').trigger('click');
    expect(target.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
    expect(wrapper.emitted('click')).toHaveLength(1);
  });
});

describe('KFloatButtonGroup', () => {
  test('常驻堆叠，KFloatButtonBackTop 放组内随滚动出现', async () => {
    const target = makeTarget();
    const wrapper = mountIn(KFloatButtonGroup, {
      props: {
        offset: [12, 20],
        safeArea: false,
        teleport: false,
      },
      slots: {
        default: () => [
          h(KFloatButton, { tooltip: '帮助', 'aria-label': '帮助' }),
          h(KFloatButtonBackTop, { target, visibilityHeight: 100 }),
        ],
      },
    });
    await flushPromises();

    const root = wrapper.find('.k-float-button-group');
    expect(root.attributes('style')).toContain('right: 12px');
    expect(root.attributes('style')).toContain('bottom: 20px');
    expect(root.findAll('.k-float-button')).toHaveLength(2);
    expect(root.find('.k-float-button-backtop').classes()).toContain('is-hidden');
    expect(root.find('.k-float-button').attributes('style')).toContain('position: relative');

    target.scrollTop = 200;
    target.dispatchEvent(new Event('scroll'));
    await flushPromises();

    expect(root.findAll('.k-float-button')).toHaveLength(2);
    const backTopWrapper = root.find('.k-float-button-backtop');
    expect(backTopWrapper.classes()).not.toContain('is-hidden');
    await backTopWrapper.find('.k-float-button__button').trigger('click');
    expect(target.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0 }));
  });
});

describe('KFloatButton 普通模式', () => {
  test('默认 primary，items 点击展开菜单', async () => {
    const wrapper = mountIn(KFloatButton, {
      props: { items: [{ label: '新建' }], teleport: false },
    });
    await flushPromises();

    const root = wrapper.find('.k-float-button');
    expect(root.classes()).toContain('k-float-button--primary');
    await wrapper.find('.k-float-button__button').trigger('click');
    expect(wrapper.find('.k-float-button__menu').exists()).toBe(true);
  });
});