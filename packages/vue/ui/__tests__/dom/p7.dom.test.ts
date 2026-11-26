import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { nextTick } from 'vue';
import KTimeline from '../../components/data-display/Timeline/Timeline.vue';
import KStatistic from '../../components/other/Statistic/Statistic.vue';
import KImage from '../../components/data-display/Image/Image.vue';
import KCalendar from '../../components/data-entry/Calendar/Calendar.vue';
import KCarousel from '../../components/data-display/Carousel/Carousel.vue';
import KPinInput from '../../components/data-entry/PinInput/PinInput.vue';
import KChart from '../../components/data-display/Chart/Chart.vue';
import KProgress from '../../components/feedback/Progress/Progress.vue';
import KCommandPalette from '../../components/overlay/CommandPalette/CommandPalette.vue';
import KNavigationMenu from '../../components/navigation/NavigationMenu/NavigationMenu.vue';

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

describe('P7 timeline and statistic', () => {
  test('Timeline renders items, alternate mode and pending state', async () => {
    const wrapper = mountIn(KTimeline, {
      props: {
        mode: 'alternate',
        pending: '等待审批',
        items: [
          { label: '提交', time: '09:20', content: '发起申请', color: 'primary' },
          { label: '完成', content: '审批通过', color: 'success', disabled: true },
        ],
      },
    });
    expect(wrapper.findAll('.k-timeline-item')).toHaveLength(2);
    expect(wrapper.classes()).toContain('k-timeline--alternate');
    expect(wrapper.find('.k-timeline__pending-text').text()).toBe('等待审批');
    await wrapper.find('.k-timeline-item').trigger('click');
    expect(wrapper.emitted('itemClick')?.[0]?.[1]).toBe(0);
    await wrapper.findAll('.k-timeline-item')[1].trigger('click');
    expect(wrapper.emitted('itemClick')).toHaveLength(1);
  });

  test('Statistic formats precision, separators and loading', () => {
    const wrapper = mountIn(KStatistic, {
      props: { title: '金额', value: 1234567.891, precision: 2, prefix: '¥', suffix: '元' },
    });
    expect(wrapper.find('.k-statistic__number').text()).toBe('1,234,567.89');
    expect(wrapper.find('.k-statistic__prefix').text()).toBe('¥');
    expect(wrapper.find('.k-statistic__suffix').text()).toBe('元');

    const custom = mountIn(KStatistic, {
      props: { value: 9876543.21, precision: 2, groupSeparator: ' ', decimalSeparator: ',' },
    });
    expect(custom.find('.k-statistic__number').text()).toBe('9 876 543,21');

    const loading = mountIn(KStatistic, { props: { value: 1, loading: true } });
    expect(loading.find('.k-statistic__skeleton').exists()).toBe(true);
    expect(loading.find('.k-statistic__number').exists()).toBe(false);
  });

  test('Statistic rolling delegates digit animation to RollingText', () => {
    const wrapper = mountIn(KStatistic, {
      props: { title: '设备', value: 1234, prefix: '¥', suffix: '元', animation: 'rolling' },
    });
    expect(wrapper.find('.k-statistic__rolling').exists()).toBe(true);
    expect(wrapper.findAll('.k-rolling-text__char:not(.is-static)')).toHaveLength(4);
    expect(wrapper.find('.k-rolling-text__char.is-static').text()).toBe(',');
    expect(wrapper.find('.k-statistic__prefix').text()).toBe('¥');
    expect(wrapper.find('.k-statistic__suffix').text()).toBe('元');
  });
});

describe('P7 media and calendar', () => {
  test('Image falls back on error and exposes preview semantics', async () => {
    const wrapper = mountIn(KImage, {
      props: { src: 'https://invalid.invalid/missing.png', alt: '风景', fallback: '图片加载失败', preview: true },
    });
    await wrapper.find('img').trigger('error');
    expect(wrapper.find('.k-image__error').text()).toContain('图片加载失败');
    expect(wrapper.attributes('role')).toBeUndefined();

    const normal = mountIn(KImage, { props: { src: 'https://example.com/a.png', alt: '普通图', preview: true } });
    expect(normal.attributes('role')).toBe('button');
    expect(normal.attributes('tabindex')).toBe('0');
    expect(normal.find('.k-image__placeholder').exists()).toBe(true);
    await normal.find('img').trigger('load');
    expect(normal.find('.k-image__placeholder').exists()).toBe(false);
  });

  test('Calendar navigates dates and months with keyboard and click', async () => {
    const wrapper = mountIn(KCalendar, { props: { modelValue: '2026-11-21' } });
    expect(wrapper.findAll('.k-calendar__cell')).toHaveLength(42);
    expect(wrapper.find('.k-calendar__cell.is-selected').text()).toBe('21');
    expect(wrapper.find('.k-calendar__title').text()).toBe('2026年11月');

    await wrapper.find('.k-calendar__grid').trigger('keydown', { key: 'PageDown' });
    expect(wrapper.find('.k-calendar__title').text()).toBe('2026年12月');

    const month = mountIn(KCalendar, { props: { type: 'month', modelValue: '2026-11-01' } });
    expect(month.findAll('.k-calendar__cell')).toHaveLength(12);
    expect(month.find('.k-calendar__cell.is-selected').text()).toBe('11月');
  });

  test('Carousel switches slides through controls and keyboard', async () => {
    const wrapper = mountIn(KCarousel, {
      props: {
        items: [
          { content: '第一张' },
          { content: '第二张' },
          { content: '第三张' },
        ],
        modelValue: 0,
      },
    });
    expect(wrapper.findAll('.k-carousel__slide')).toHaveLength(3);
    expect(wrapper.findAll('.k-carousel__indicator')).toHaveLength(3);
    await wrapper.find('.k-carousel__arrow--next').trigger('click');
    await nextTick();
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([1]);
    expect(wrapper.findAll('.k-carousel__slide')[1].classes()).toContain('is-active');

    await wrapper.trigger('keydown', { key: 'ArrowRight' });
    expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([2]);
  });
});

describe('P7 input and data visualization', () => {
  test('PinInput distributes input and paste, then reports completion', async () => {
    const wrapper = mountIn(KPinInput, { props: { length: 6 } });
    const inputs = wrapper.findAll('input');
    expect(inputs).toHaveLength(6);
    inputs[0].element.value = '123456';
    await inputs[0].trigger('input');
    expect(wrapper.emitted('complete')?.[0]).toEqual(['123456']);
    expect(inputs[5].element.value).toBe('6');

    const single = mountIn(KPinInput, { props: { length: 4, modelValue: '12' } });
    await single.findAll('input')[1].trigger('keydown', { key: 'Backspace' });
    expect(single.emitted('update:modelValue')?.[0]).toEqual(['1']);

    const masked = mountIn(KPinInput, { props: { length: 4, mask: true } });
    const maskedInput = masked.findAll('input')[0];
    expect(maskedInput.attributes('autocomplete')).toBe('one-time-code');
    expect(maskedInput.attributes('data-lpignore')).toBe('true');
    expect(maskedInput.attributes('data-1p-ignore')).toBe('true');
    expect(maskedInput.attributes('data-bwignore')).toBe('true');
  });

  test('Progress circle radius accounts for stroke width', () => {
    const circle = mountIn(KProgress, { props: { type: 'circle', percent: 60 } });
    expect(circle.find('.k-progress__circle-bar').attributes('r')).toBe('46');
    const thick = mountIn(KProgress, { props: { type: 'circle', strokeWidth: 12 } });
    expect(thick.find('.k-progress__circle-bar').attributes('r')).toBe('44');
  });

  test('Chart renders line, bar and pie variants plus pointClick', async () => {
    const line = mountIn(KChart, {
      props: {
        type: 'line',
        categories: ['一', '二', '三'],
        series: [
          { name: '访问', data: [10, 20, 30] },
          { name: '下单', data: [2, 4, 6] },
        ],
      },
    });
    expect(line.findAll('.k-chart__dot')).toHaveLength(6);
    expect(line.findAll('.k-chart__legend-item')).toHaveLength(2);
    await line.findAll('.k-chart__dot')[1].trigger('click');
    expect(line.emitted('pointClick')?.[0]?.[0]).toMatchObject({
      seriesIndex: 0,
      pointIndex: 1,
      category: '二',
      value: 20,
    });

    const bar = mountIn(KChart, {
      props: {
        type: 'bar',
        categories: ['A', 'B'],
        series: [
          { name: '线上', data: [4, 8] },
          { name: '线下', data: [2, 6] },
        ],
      },
    });
    expect(bar.findAll('.k-chart__bar')).toHaveLength(4);

    const pie = mountIn(KChart, {
      props: { type: 'pie', categories: ['A', 'B', 'C'], data: [10, 20, 30] },
    });
    expect(pie.findAll('.k-chart__arc')).toHaveLength(3);

    const empty = mountIn(KChart, { props: { data: [], emptyText: '没有数据' } });
    expect(empty.find('.k-chart__empty').text()).toBe('没有数据');
  });
});

describe('P7 navigation surfaces', () => {
  test('CommandPalette filters, selects with keyboard and opens by hotkey', async () => {
    const items = [
      { key: 'dashboard', label: '工作台', group: '页面', description: '总览', keywords: ['home'] },
      { key: 'settings', label: '偏好设置', group: '页面' },
      { key: 'create', label: '新建项目', group: '操作', shortcut: 'N' },
    ];
    const wrapper = mountIn(KCommandPalette, { props: { open: true, items } });
    await nextTick();

    const input = document.querySelector('.k-command-palette__input') as HTMLInputElement;
    expect(input).not.toBeNull();
    expect(document.querySelectorAll('.k-command-palette__item')).toHaveLength(3);

    input.value = '设置';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await nextTick();
    expect(document.querySelectorAll('.k-command-palette__item')).toHaveLength(1);

    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await nextTick();
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'settings' });
    expect(wrapper.emitted('close')).toHaveLength(1);

    const hotkey = mountIn(KCommandPalette, { props: { items, hotkey: 'mod+k' } });
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
    await nextTick();
    expect(hotkey.emitted('update:open')?.[0]).toEqual([true]);
    expect(document.querySelector('.k-command-palette')).not.toBeNull();
  });

  test('NavigationMenu opens panels, selects children and supports vertical toggle', async () => {
    const items = [
      {
        key: 'design',
        label: '设计',
        children: [
          { key: 'tokens', label: '主题 Token', description: '色彩与圆角' },
          { key: 'language', label: '设计语言' },
        ],
      },
      { key: 'docs', label: '文档' },
    ];
    const wrapper = mountIn(KNavigationMenu, { props: { items } });
    const triggers = wrapper.findAll('.k-navigation-menu__trigger');
    expect(triggers).toHaveLength(2);
    await triggers[0].trigger('click');
    expect(wrapper.find('.k-navigation-menu__panel').exists()).toBe(true);
    expect(triggers[0].attributes('aria-expanded')).toBe('true');

    await wrapper.findAll('.k-navigation-menu__panel-item')[0].trigger('click');
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'tokens' });
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['tokens']);
    expect(wrapper.find('.k-navigation-menu__panel').exists()).toBe(false);

    const exclusive = mountIn(KNavigationMenu, {
      props: {
        items: [
          ...items,
          { key: 'components', label: '组件', children: [{ key: 'button', label: '按钮' }] },
        ],
      },
    });
    const exclusiveTriggers = exclusive.findAll('.k-navigation-menu__trigger');
    await exclusiveTriggers[0].trigger('click');
    await exclusiveTriggers[2].trigger('click');
    expect(exclusiveTriggers[0].attributes('aria-expanded')).toBe('false');
    expect(exclusiveTriggers[2].attributes('aria-expanded')).toBe('true');
    expect(exclusive.findAll('.k-navigation-menu__panel')).toHaveLength(1);

    const vertical = mountIn(KNavigationMenu, { props: { items, orientation: 'vertical', openOnHover: false } });
    const verticalTrigger = vertical.findAll('.k-navigation-menu__trigger')[0];
    await verticalTrigger.trigger('click');
    expect(verticalTrigger.attributes('aria-expanded')).toBe('true');
    expect(vertical.find('.k-navigation-menu__panel').exists()).toBe(true);
    await vertical.findAll('.k-navigation-menu__panel-item')[0].trigger('click');
    expect(vertical.emitted('select')?.[0]?.[0]).toMatchObject({ key: 'tokens' });
    expect(verticalTrigger.attributes('aria-expanded')).toBe('true');
    expect(vertical.find('.k-navigation-menu__panel').exists()).toBe(true);
    await verticalTrigger.trigger('keydown', { key: 'Escape' });
    expect(vertical.find('.k-navigation-menu__panel').exists()).toBe(false);
  });
});