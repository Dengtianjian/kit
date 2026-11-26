import { afterEach, describe, expect, test } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import KDatePicker from '../../components/data-entry/DatePicker/DatePicker.vue';
import KDateRangePicker from '../../components/data-entry/DateRangePicker/DateRangePicker.vue';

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

const text = (selector: string) => document.querySelector(selector)?.textContent?.trim();

describe('date picker header/footer slots', () => {
  test('KDatePicker puts header above nav and footer after built-in actions', async () => {
    const wrapper = mountIn(KDatePicker, {
      props: { modelValue: null },
      slots: {
        header: () => h('span', { id: 'dp-header' }, 'header'),
        footer: () => h('span', { id: 'dp-footer' }, 'footer'),
      },
    });
    await wrapper.find('input').trigger('click');
    await wrapper.vm.$nextTick();

    const panel = document.querySelector('.k-datepicker__popup')!;
    const order = [...panel.children].map(el => el.classList[0]);
    expect(order.indexOf('k-datepicker__header-extra')).toBeLessThan(
      order.indexOf('k-datepicker__header'),
    );
    expect(order.indexOf('k-datepicker__extra-footer')).toBeGreaterThan(
      order.indexOf('k-datepicker__footer'),
    );
    expect(text('.k-datepicker__header-extra')).toBe('header');
    expect(text('.k-datepicker__extra-footer')).toBe('footer');
  });

  test('KDatePicker keeps the extraFooter alias', async () => {
    const wrapper = mountIn(KDatePicker, {
      props: { modelValue: null },
      slots: { extraFooter: () => h('span', 'legacy') },
    });
    await wrapper.find('input').trigger('click');
    await wrapper.vm.$nextTick();
    expect(text('.k-datepicker__extra-footer')).toBe('legacy');
  });

  test('KDateRangePicker puts header first and footer last', async () => {
    const wrapper = mountIn(KDateRangePicker, {
      props: { modelValue: null },
      slots: {
        header: () => h('span', 'header'),
        footer: () => h('span', 'footer'),
      },
    });
    await wrapper.find('input').trigger('click');
    await wrapper.vm.$nextTick();

    const panel = document.querySelector('.k-daterange__popup')!;
    const children = [...panel.children];
    expect(children[0].classList.contains('k-daterange__header-extra')).toBe(true);
    expect(children.at(-1)!.classList.contains('k-daterange__footer-extra')).toBe(true);
    expect(text('.k-daterange__header-extra')).toBe('header');
    expect(text('.k-daterange__footer-extra')).toBe('footer');
  });
});