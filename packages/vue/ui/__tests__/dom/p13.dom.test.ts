import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import KFlex from '../../components/layouts/Flex/Flex.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(KFlex as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('KFlex layout', () => {
  test('defaults to inline-flex with sm gap', () => {
    const wrapper = mountIn({ slots: { default: () => [h('span', 'A'), h('span', 'B')] } });
    expect(wrapper.classes()).toContain('k-flex--inline');
    const el = wrapper.element as HTMLElement;
    expect(el.style.getPropertyValue('--k-flex-gap-row')).toBe('var(--k-size-sm)');
    expect(el.style.getPropertyValue('--k-flex-gap-column')).toBe('var(--k-size-sm)');
  });

  test('supports block, vertical, tuple and zero gap', () => {
    const wrapper = mountIn({
      props: { inline: false, vertical: true, gap: ['sm', 'lg'] },
      slots: { default: () => [h('span', 'A')] },
    });
    expect(wrapper.classes()).not.toContain('k-flex--inline');
    expect(wrapper.classes()).toContain('k-flex--vertical');
    const el = wrapper.element as HTMLElement;
    expect(el.style.getPropertyValue('--k-flex-gap-row')).toBe('var(--k-size-sm)');
    expect(el.style.getPropertyValue('--k-flex-gap-column')).toBe('var(--k-size-lg)');

    const zero = mountIn({ props: { gap: 0 }, slots: { default: () => [h('span', 'A')] } });
    expect((zero.element as HTMLElement).style.getPropertyValue('--k-flex-gap-row')).toBe('0px');
  });

  test('separator wraps items and inserts dividers', () => {
    const wrapper = mountIn({
      props: { separator: true },
      slots: { default: () => [h('span', 'A'), h('span', 'B'), h('span', 'C')] },
    });
    expect(wrapper.classes()).toContain('k-flex--separator');
    expect(wrapper.findAll('.k-flex__item')).toHaveLength(3);
    expect(wrapper.findAll('.k-flex__separator')).toHaveLength(2);
  });

  test('headless scope exposes gap and flattened children', () => {
    const scopes: any[] = [];
    mountIn({
      props: {
        gap: 'md',
        render: (scope: unknown) => {
          scopes.push(scope);
          return h('div');
        },
      },
      slots: { default: () => [h('span', 'A'), h('span', 'B')] },
    });
    expect(scopes[0].gap).toEqual(['var(--k-size)', 'var(--k-size)']);
    expect(scopes[0].children).toHaveLength(2);
    expect(scopes[0].inline).toBe(true);
  });
});