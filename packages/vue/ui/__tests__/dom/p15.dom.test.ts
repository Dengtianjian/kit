import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KInputNumber from '../../components/InputNumber/InputNumber.vue';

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
});