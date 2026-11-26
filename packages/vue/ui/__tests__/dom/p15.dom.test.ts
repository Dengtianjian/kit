import { afterEach, describe, expect, test, vi } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import KInputNumber from '../../components/data-entry/InputNumber/InputNumber.vue';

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

describe('KInputNumber affix passthrough', () => {
  test('renders before/after props as addons', () => {
    const wrapper = mountIn(KInputNumber, {
      props: { modelValue: 5, before: '¥', after: '元' },
    });
    const addons = wrapper.findAll('.k-input__addon');
    expect(addons.map(a => a.text())).toEqual(['¥', '元']);
  });

  test('forwards before/after/prefix/suffix slots', () => {
    const wrapper = mountIn(KInputNumber, {
      props: { modelValue: 2 },
      slots: {
        before: '总价',
        after: '元',
        prefix: '≈',
        suffix: '含税',
      },
    });
    expect(wrapper.find('.k-input__addon--before').text()).toBe('总价');
    expect(wrapper.find('.k-input__addon--after').text()).toBe('元');
    expect(wrapper.find('.k-input__prefix').text()).toBe('≈');
    expect(wrapper.find('.k-input__suffix').text()).toBe('含税');
  });

  test('provides no content slots by default', () => {
    const wrapper = mountIn(KInputNumber, { props: { modelValue: 1 } });
    expect(wrapper.find('.k-input__addon').exists()).toBe(false);
    expect(wrapper.find('input').element.value).toBe('1');
  });

  test('rolling animation is off by default', () => {
    const wrapper = mountIn(KInputNumber, { props: { modelValue: 1 } });
    expect(wrapper.find('.k-input-number__roll').exists()).toBe(false);
  });

  test('rolling animation shows on step and hides after the duration', async () => {
    vi.useFakeTimers();
    try {
      const wrapper = mountIn(KInputNumber, {
        props: { modelValue: 1, animated: true },
      });
      const overlay = () => wrapper.find('.k-input-number__roll');
      expect(overlay().exists()).toBe(true);
      expect(overlay().classes()).not.toContain('is-visible');

      await wrapper.find('.k-input-number__step button').trigger('mousedown');
      await nextTick();
      expect(overlay().classes()).toContain('is-visible');
      expect(wrapper.classes()).toContain('is-rolling');
      expect(wrapper.find('input').element.value).toBe('2');

      vi.advanceTimersByTime(500);
      await nextTick();
      expect(overlay().classes()).not.toContain('is-visible');
      expect(wrapper.classes()).not.toContain('is-rolling');
    } finally {
      vi.useRealTimers();
    }
  });

  test('rolling animation ignores external model updates', async () => {
    const wrapper = mountIn(KInputNumber, {
      props: { modelValue: 1, animated: true },
    });
    await wrapper.setProps({ modelValue: 9 });
    await nextTick();
    expect(wrapper.find('.k-input-number__roll').classes()).not.toContain('is-visible');
  });
});