import { afterEach, describe, expect, test } from 'vitest';
import { nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import KInput from '../../components/data-entry/Input/Input.vue';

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

describe('KInput mask', () => {
  test('formats an unmasked model value on render', () => {
    const wrapper = mountIn(KInput, {
      props: { mask: '#### #### #### ####', modelValue: '4242424242424242' },
    });
    expect(wrapper.find('input').element.value).toBe('4242 4242 4242 4242');
  });

  test('typing emits the masked value by default', async () => {
    const wrapper = mountIn(KInput, { props: { mask: '##/##' } });
    const input = wrapper.find('input');
    await input.setValue('1234');
    expect(input.element.value).toBe('12/34');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['12/34']);
  });

  test('unmask stores only valid characters', async () => {
    const wrapper = mountIn(KInput, {
      props: { mask: '##/##', unmask: true, modelValue: '1234' },
    });
    const input = wrapper.find('input');
    expect(input.element.value).toBe('12/34');
    await input.setValue('5678');
    expect(input.element.value).toBe('56/78');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['5678']);
  });

  test('textarea ignores the mask', async () => {
    const wrapper = mountIn(KInput, { props: { type: 'textarea', mask: '##/##' } });
    const textarea = wrapper.find('textarea');
    await textarea.setValue('12/abc');
    expect(textarea.element.value).toBe('12/abc');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['12/abc']);
  });

  test('backspace on a literal removes the previous character', async () => {
    const wrapper = mountIn(KInput, { props: { mask: '##/##' } });
    const input = wrapper.find('input');
    await input.setValue('12');
    expect(input.element.value).toBe('12/');
    const el = input.element as HTMLInputElement;
    el.value = '12';
    el.setSelectionRange(2, 2);
    el.dispatchEvent(new InputEvent('input', { inputType: 'deleteContentBackward', bubbles: true }));
    await nextTick();
    expect(el.value).toBe('1');
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['1']);
  });
});