import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import KCalendar from '../../components/Calendar/Calendar.vue';
import KCarousel from '../../components/Carousel/Carousel.vue';
import KPinInput from '../../components/PinInput/PinInput.vue';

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

describe('P7 batch 2 DOM regression', () => {
  test('Calendar renders 42 cells, marks selection and emits on click', async () => {
    const value = new Date(2026, 10, 15).getTime();
    const wrapper = mountIn(KCalendar, {
      props: { modelValue: value, fullscreen: false },
    });
    const cells = wrapper.findAll('.k-calendar__cell');
    expect(cells).toHaveLength(42);
    expect(wrapper.find('.k-calendar__cell.is-selected').text()).toBe('15');

    const target = cells.find((cell) => cell.text() === '20');
    await target!.trigger('click');
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe(new Date(2026, 10, 20).getTime());
    expect(wrapper.emitted('change')?.[0]?.[1]).toMatchObject({ source: 'select' });
  });

  test('Calendar honors disabledDate and month type', async () => {
    const wrapper = mountIn(KCalendar, {
      props: {
        modelValue: new Date(2026, 10, 15).getTime(),
        disabledDate: (date: { date: () => number }) => date.date() === 18,
      },
    });
    const disabled = wrapper.findAll('.k-calendar__cell').filter((cell) => cell.attributes('disabled') !== undefined);
    expect(disabled.length).toBeGreaterThan(0);
    expect(disabled.some((cell) => cell.text() === '18')).toBe(true);

    const months = mountIn(KCalendar, {
      props: { type: 'month', modelValue: new Date(2026, 5, 1).getTime() },
    });
    expect(months.findAll('.k-calendar__month')).toHaveLength(12);
    expect(months.find('.k-calendar__cell.is-selected').text()).toBe('6月');
  });

  test('Calendar keyboard arrows move selection', async () => {
    const wrapper = mountIn(KCalendar, {
      props: { modelValue: new Date(2026, 10, 15).getTime() },
    });
    await wrapper.find('.k-calendar__grid').trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe(new Date(2026, 10, 16).getTime());
    expect(wrapper.emitted('change')?.[0]?.[1]).toMatchObject({ source: 'keyboard' });
  });

  test('Carousel counts slides, exposes indicators and switches', async () => {
    const wrapper = mountIn(KCarousel, {
      props: { arrows: true, autoplay: false },
      slots: {
        default: () => [h('div', { class: 's' }, 'A'), h('div', { class: 's' }, 'B'), h('div', { class: 's' }, 'C')],
      },
    });
    expect(wrapper.findAll('.k-carousel__slide')).toHaveLength(3);
    expect(wrapper.findAll('.k-carousel__indicator')).toHaveLength(3);
    expect(wrapper.findAll('.k-carousel__indicator')[0].attributes('aria-selected')).toBe('true');

    await wrapper.find('.k-carousel__arrow--next').trigger('click');
    expect(wrapper.emitted('update:activeIndex')?.[0]?.[0]).toBe(1);
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe(1);

    await wrapper.find('.k-carousel__viewport').trigger('keydown', { key: 'ArrowLeft' });
    expect(wrapper.emitted('update:activeIndex')?.[1]?.[0]).toBe(0);
  });

  test('PinInput fills values, emits complete and supports backspace', async () => {
    const wrapper = mountIn(KPinInput, {
      props: { modelValue: '12', length: 4, groupSize: 2 },
    });
    const inputs = wrapper.findAll('input');
    expect(inputs).toHaveLength(4);
    expect(wrapper.findAll('.k-pin-input__separator')).toHaveLength(1);

    await inputs[2].setValue('3');
    await inputs[3].setValue('4');
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('1234');
    expect(wrapper.emitted('complete')?.[0]?.[0]).toBe('1234');

    await inputs[3].trigger('keydown', { key: 'Backspace' });
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('123');
  });

  test('PinInput distributes pasted code and exposes focus/clear', async () => {
    const wrapper = mountIn(KPinInput, { props: { length: 6 } });
    const input = wrapper.find('input');
    await input.trigger('paste', { clipboardData: { getData: () => '987654' } });
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('987654');

    const exposed = wrapper.vm as unknown as { clear: () => void };
    exposed.clear();
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe('');
  });
});
