import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KDateRangePicker from '../../components/DateRangePicker/DateRangePicker.vue';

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

function pickDays(count: number) {
  const days = [...document.querySelectorAll<HTMLElement>('.k-daterange__cell')].filter(
    cell => !cell.classList.contains('is-outside') && !cell.classList.contains('is-disabled'),
  );
  return days.slice(0, count);
}

describe('KDateRangePicker time columns', () => {
  test('renders start/end column groups instead of native selects', async () => {
    const wrapper = mountIn(KDateRangePicker, { props: { modelValue: null, showTime: true } });
    await wrapper.find('input').trigger('click');
    await wrapper.vm.$nextTick();

    const groups = document.querySelectorAll('.k-daterange__time-group');
    expect(groups.length).toBe(2);
    expect(document.querySelectorAll('.k-daterange__time-select').length).toBe(0);
    expect(groups[0].querySelectorAll('.k-daterange__time-column').length).toBe(3);
    expect(
      groups[0].querySelector('.k-daterange__time-column[aria-label="开始小时"]')!
        .querySelectorAll('.k-daterange__time-cell').length,
    ).toBe(24);
  });

  test('disables columns until dates are picked and commits selected time', async () => {
    const wrapper = mountIn(KDateRangePicker, { props: { modelValue: null, showTime: true } });
    await wrapper.find('input').trigger('click');
    await wrapper.vm.$nextTick();

    const startHour = () =>
      document.querySelector<HTMLButtonElement>(
        '.k-daterange__time-column[aria-label="开始小时"] .k-daterange__time-cell',
      )!;
    expect(startHour().disabled).toBe(true);

    const [first, second] = pickDays(2);
    first.click();
    await wrapper.vm.$nextTick();
    expect(startHour().disabled).toBe(false);
    second.click();
    await wrapper.vm.$nextTick();

    // 开始列默认 00 点，结束列默认 23 点
    const startCells = [
      ...document.querySelectorAll<HTMLButtonElement>(
        '.k-daterange__time-column[aria-label="开始小时"] .k-daterange__time-cell',
      ),
    ];
    const endSelected = document.querySelector(
      '.k-daterange__time-column[aria-label="结束小时"] .is-selected',
    );
    expect(endSelected?.textContent).toBe('23');

    startCells[9].click();
    await wrapper.vm.$nextTick();
    expect(startCells[9].classList.contains('is-selected')).toBe(true);

    document.querySelector<HTMLButtonElement>('.k-daterange__confirm')!.click();
    await wrapper.vm.$nextTick();
    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted?.length).toBeGreaterThan(0);
    const range = (emitted!.at(-1) as [number, number][])[0];
    expect(range.length).toBe(2);
    expect(new Date(range[0]).getHours()).toBe(9);
    expect(new Date(range[1]).getHours()).toBe(23);
  });

  test('adds has-time width class on the popup', async () => {
    const wrapper = mountIn(KDateRangePicker, { props: { modelValue: null, showTime: true } });
    await wrapper.find('input').trigger('click');
    await wrapper.vm.$nextTick();
    expect(document.querySelector('.k-daterange__popup')!.classList.contains('has-time')).toBe(true);
  });
});