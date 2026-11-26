import { afterEach, describe, expect, test, vi } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import KButton from '../../components/general/Button/Button.vue';

const wrappers: ReturnType<typeof mount>[] = [];

function mountIn(options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(KButton as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
  vi.restoreAllMocks();
});

describe('KButton gradient', () => {
  test('is off by default', () => {
    const wrapper = mountIn({ props: { type: 'primary' } });
    expect(wrapper.classes()).not.toContain('k-button--gradient');
    expect(wrapper.attributes('style')).toBeUndefined();
  });

  test('true and preset strings add the matching class', () => {
    const primary = mountIn({ props: { type: 'primary', gradient: true } });
    expect(primary.classes()).toContain('k-button--gradient');
    expect(primary.classes()).toContain('k-button--gradient-primary');

    const sunset = mountIn({ props: { type: 'danger', gradient: 'sunset' } });
    expect(sunset.classes()).toContain('k-button--gradient-sunset');
  });

  test('custom object exposes gradient variables', () => {
    const wrapper = mountIn({
      props: { type: 'primary', gradient: { from: '#f00', to: '#00f', angle: 90 } },
    });
    expect(wrapper.classes()).toContain('k-button--gradient');
    expect(wrapper.classes()).toContain('k-button--gradient-custom');
    const el = wrapper.element as HTMLElement;
    expect(el.style.getPropertyValue('--k-button-gradient-from')).toBe('#f00');
    expect(el.style.getPropertyValue('--k-button-gradient-to')).toBe('#00f');
    expect(el.style.getPropertyValue('--k-button-gradient-angle')).toBe('90deg');
  });

  test('unsupported type or variant is ignored', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const plain = mountIn({ props: { type: 'default', gradient: true } });
    expect(plain.classes()).not.toContain('k-button--gradient');

    const dashed = mountIn({ props: { type: 'primary', variant: 'dashed', gradient: true } });
    expect(dashed.classes()).not.toContain('k-button--gradient');
    expect(warn).toHaveBeenCalled();
  });

  test('render scope reports the effective value', () => {
    const scopes: unknown[] = [];
    mountIn({
      props: {
        type: 'primary',
        gradient: 'ocean',
        render: (scope: unknown) => {
          scopes.push(scope);
          return h('span');
        },
      },
    });
    expect((scopes[0] as { gradient: unknown }).gradient).toBe('ocean');
  });
});