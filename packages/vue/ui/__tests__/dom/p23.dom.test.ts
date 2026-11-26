import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KDatePicker from '../../components/data-entry/DatePicker/DatePicker.vue';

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

async function openPanel(wrapper: ReturnType<typeof mount>) {
  await wrapper.find('input').trigger('click');
  await wrapper.vm.$nextTick();
}

describe('KDatePicker time columns', () => {
  test('renders hour/minute/second listboxes instead of native selects', async () => {
    const wrapper = mountIn(KDatePicker, { props: { modelValue: null, showTime: true } });
    await openPanel(wrapper);
    const columns = document.querySelectorAll('.k-datepicker__time-column');
    expect(columns.length).toBe(3);
    expect(document.querySelectorAll('.k-datepicker__time-select').length).toBe(0);
    expect(columns[0].querySelectorAll('.k-datepicker__time-cell').length).toBe(24);
    expect(columns[1].querySelectorAll('.k-datepicker__time-cell').length).toBe(60);
    expect(columns[2].querySelectorAll('.k-datepicker__time-cell').length).toBe(60);
  });

  test('picking a date enables the columns and confirm commits the time', async () => {
    const wrapper = mountIn(KDatePicker, { props: { modelValue: null, showTime: true } });
    await openPanel(wrapper);
    const day = [...document.querySelectorAll<HTMLElement>('.k-datepicker__cell')].find(
      cell => !cell.classList.contains('is-outside') && !cell.classList.contains('is-disabled'),
    )!;
    day.click();
    await wrapper.vm.$nextTick();

    const hourCells = [
      ...document.querySelectorAll<HTMLButtonElement>('.k-datepicker__time-column[aria-label="小时"] .k-datepicker__time-cell'),
    ];
    expect(hourCells[0].disabled).toBe(false);
    hourCells[10].click();
    await wrapper.vm.$nextTick();
    expect(hourCells[10].classList.contains('is-selected')).toBe(true);

    document.querySelector<HTMLButtonElement>('.k-datepicker__confirm')!.click();
    await wrapper.vm.$nextTick();
    const emitted = wrapper.emitted('update:modelValue');
    expect(emitted?.length).toBeGreaterThan(0);
    const ts = (emitted!.at(-1) as number[])[0] as number;
    expect(new Date(ts).getHours()).toBe(10);
  });

  test('minuteStep filters the minute column', async () => {
    const wrapper = mountIn(KDatePicker, {
      props: { modelValue: null, showTime: true, minuteStep: 15 },
    });
    await openPanel(wrapper);
    const minutes = document.querySelectorAll(
      '.k-datepicker__time-column[aria-label="分钟"] .k-datepicker__time-cell',
    );
    expect(minutes.length).toBe(4);
  });
});