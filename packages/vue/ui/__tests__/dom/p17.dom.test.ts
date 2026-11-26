import { afterEach, describe, expect, test } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import KRadioGroup from '../../components/data-entry/Radio/RadioGroup.vue';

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

const options = [
  { label: '按日', value: 'day' },
  { label: '按周', value: 'week' },
];

describe('KRadioGroup button variant', () => {
  test('defaults to outlined on button shape', () => {
    const wrapper = mountIn(KRadioGroup, {
      props: { modelValue: 'week', shape: 'button', options },
    });
    expect(wrapper.find('.k-radio').classes()).toContain('k-radio--button-outlined');
  });

  test('applies filled / tonal / text segment classes', () => {
    for (const variant of ['filled', 'tonal', 'text'] as const) {
      const wrapper = mountIn(KRadioGroup, {
        props: { modelValue: 'week', shape: 'button', variant, options },
      });
      const classes = wrapper.find('.k-radio').classes();
      expect(classes).toContain('k-radio--button');
      expect(classes).toContain(`k-radio--button-${variant}`);
    }
  });

  test('circle shape ignores variant', () => {
    const wrapper = mountIn(KRadioGroup, {
      props: { modelValue: 'week', variant: 'filled', options },
    });
    const classes = wrapper.find('.k-radio').classes();
    expect(classes).toContain('k-radio--circle');
    expect(classes.some(name => name.startsWith('k-radio--button'))).toBe(false);
  });

  test('group render scope exposes variant', () => {
    const wrapper = mountIn(KRadioGroup, {
      props: { modelValue: 'week', shape: 'button', variant: 'tonal' },
      slots: {
        render: (ctx: { variant: string }) => h('span', { class: 'probe' }, ctx.variant),
      },
    });
    expect(wrapper.find('.probe').text()).toBe('tonal');
  });
});