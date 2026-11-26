import { afterEach, describe, expect, test } from 'vitest';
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

const dayCell = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('.k-datepicker__cell:not(.is-outside)')].find(
    cell => cell.textContent?.trim() === label,
  )!;

const rangeDay = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('.k-daterange__cell:not(.is-outside)')].find(
    cell => cell.textContent?.trim() === label,
  )!;

describe('date picker valueFormat', () => {
  test('KDatePicker parses string v-model and separates display format', async () => {
    const wrapper = mountIn(KDatePicker, {
      props: {
        modelValue: '2026-11-01',
        valueFormat: 'YYYY-MM-DD',
        format: 'YYYY年M月D日',
      },
    });
    const input = wrapper.find('input');
    expect((input.element as HTMLInputElement).value).toBe('2026年11月1日');

    await input.trigger('click');
    await wrapper.vm.$nextTick();
    dayCell('15').click();
    await wrapper.vm.$nextTick();

    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted?.at(-1)?.[0]).toBe('2026-11-15');
  });

  test('KDatePicker display falls back to valueFormat', () => {
    const wrapper = mountIn(KDatePicker, {
      props: { modelValue: '2026/11/01', valueFormat: 'YYYY/MM/DD' },
    });
    expect((wrapper.find('input').element as HTMLInputElement).value).toBe('2026/11/01');
  });

  test('KDateRangePicker writes strings with valueFormat', async () => {
    const wrapper = mountIn(KDateRangePicker, {
      props: {
        modelValue: ['2026/11/01', '2026/11/05'],
        valueFormat: 'YYYY/MM/DD',
        format: 'YYYY年M月D日',
      },
    });
    const inputs = wrapper.findAll('.k-daterange__input');
    expect((inputs[0].element as HTMLInputElement).value).toBe('2026年11月1日');
    expect((inputs[1].element as HTMLInputElement).value).toBe('2026年11月5日');

    await inputs[0].trigger('click');
    await wrapper.vm.$nextTick();
    rangeDay('10').click();
    await wrapper.vm.$nextTick();
    rangeDay('15').click();
    await wrapper.vm.$nextTick();

    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted?.at(-1)?.[0]).toEqual(['2026/11/10', '2026/11/15']);
  });
});