import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KInput from '../../components/Input/Input.vue';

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

describe('KInput autofill suppression', () => {
  test('leaves native autofill untouched by default', () => {
    const wrapper = mountIn(KInput, { props: { type: 'password' } });
    const input = wrapper.find('input');
    expect(input.attributes('autocomplete')).toBeUndefined();
    expect(input.attributes('data-lpignore')).toBeUndefined();
    expect(wrapper.classes()).not.toContain('k-input--no-autofill');
  });

  test('password uses new-password plus extension opt-outs', () => {
    const wrapper = mountIn(KInput, { props: { type: 'password', disableAutofill: true } });
    const input = wrapper.find('input');
    expect(input.attributes('autocomplete')).toBe('new-password');
    expect(input.attributes('data-lpignore')).toBe('true');
    expect(input.attributes('data-1p-ignore')).toBe('true');
    expect(input.attributes('data-bwignore')).toBe('true');
    expect(wrapper.classes()).toContain('k-input--no-autofill');
  });

  test('other types fall back to off and textarea is covered', () => {
    const text = mountIn(KInput, { props: { disableAutofill: true } });
    expect(text.find('input').attributes('autocomplete')).toBe('off');

    const textarea = mountIn(KInput, { props: { type: 'textarea', disableAutofill: true } });
    const el = textarea.find('textarea');
    expect(el.attributes('autocomplete')).toBe('off');
    expect(el.attributes('data-lpignore')).toBe('true');
  });

  test('explicit autocomplete wins over disableAutofill', () => {
    const wrapper = mountIn(KInput, {
      props: { type: 'password', disableAutofill: true, autocomplete: 'current-password' },
    });
    expect(wrapper.find('input').attributes('autocomplete')).toBe('current-password');
  });
});