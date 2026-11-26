import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KAlert from '../../components/feedback/Alert/Alert.vue';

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

describe('KAlert variants', () => {
  test('defaults to outlined', () => {
    const wrapper = mountIn(KAlert, { props: { message: '提示' } });
    expect(wrapper.find('.k-alert--outlined').exists()).toBe(true);
  });

  test('applies each variant class', () => {
    for (const variant of ['filled', 'tonal', 'text', 'plain', 'soft'] as const) {
      const wrapper = mountIn(KAlert, { props: { message: '提示', variant } });
      expect(wrapper.find(`.k-alert--${variant}`).exists()).toBe(true);
    }
  });

  test('boolean banner stays compatible and merges with variant', () => {
    const alias = mountIn(KAlert, { props: { message: '提示', banner: true } });
    expect(alias.find('.k-alert--banner').exists()).toBe(true);
    expect(alias.find('.k-alert--outlined').exists()).toBe(true);

    const merged = mountIn(KAlert, { props: { message: '提示', variant: 'filled', banner: true } });
    expect(merged.find('.k-alert--filled').exists()).toBe(true);
    expect(merged.find('.k-alert--banner').exists()).toBe(true);
  });
});