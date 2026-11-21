import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import KTimeline from '../../components/Timeline/Timeline.vue';
import KStatistic from '../../components/Statistic/Statistic.vue';
import KImage from '../../components/Image/Image.vue';
import KChart from '../../components/Chart/Chart.vue';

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

describe('P7 batch 1 DOM regression', () => {
  test('Timeline renders items, pending state and click event', async () => {
    const wrapper = mountIn(KTimeline, {
      props: {
        pending: '等待结果',
        items: [
          { label: '创建', content: '项目初始化', color: 'primary', time: '09:00' },
          { label: '完成', content: '构建通过', color: 'success', disabled: true },
        ],
      },
    });
    expect(wrapper.findAll('.k-timeline-item')).toHaveLength(2);
    expect(wrapper.find('.k-timeline__pending-text').text()).toBe('等待结果');
    await wrapper.find('.k-timeline-item').trigger('click');
    expect(wrapper.emitted('itemClick')?.[0]?.[1]).toBe(0);
    await wrapper.findAll('.k-timeline-item')[1].trigger('click');
    expect(wrapper.emitted('itemClick')).toHaveLength(1);
  });

  test('Statistic formats precision, separators and loading state', async () => {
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

  test('Image switches to fallback on error and exposes preview button semantics', async () => {
    const wrapper = mountIn(KImage, {
      props: { src: 'https://invalid.invalid/missing.png', alt: '风景', fallback: '图片加载失败', preview: true },
    });
    await wrapper.find('img').trigger('error');
    expect(wrapper.findAll('.k-image__error')).toHaveLength(1);
    expect(wrapper.find('.k-image__error').text()).toContain('图片加载失败');
    expect(wrapper.attributes('role')).toBe('button');
    expect(wrapper.attributes('tabindex')).toBe('0');

    const normal = mountIn(KImage, { props: { src: 'https://example.com/a.png', alt: '普通图' } });
    expect(normal.find('.k-image__placeholder').exists()).toBe(true);
    await normal.find('img').trigger('load');
    expect(normal.find('.k-image__placeholder').exists()).toBe(false);
    expect(normal.attributes('role')).toBeUndefined();
  });

  test('Chart renders line series, legend and pointClick', async () => {
    const wrapper = mountIn(KChart, {
      props: {
        type: 'line',
        categories: ['一', '二', '三'],
        series: [
          { name: '访问', data: [10, 20, 30] },
          { name: '下单', data: [2, 4, 6] },
        ],
      },
    });
    expect(wrapper.findAll('.k-chart__dot')).toHaveLength(6);
    expect(wrapper.findAll('.k-chart__legend-item')).toHaveLength(2);
    await wrapper.findAll('.k-chart__dot')[1].trigger('click');
    expect(wrapper.emitted('pointClick')?.[0]?.[0]).toBe(1);
    expect(wrapper.emitted('pointClick')?.[0]?.[1]).toMatchObject({ category: '二', value: 20 });
  });

  test('Chart renders pie arcs, empty state and custom chart slot', async () => {
    const pie = mountIn(KChart, {
      props: { type: 'pie', categories: ['A', 'B', 'C'], data: [10, 20, 30] },
    });
    expect(pie.findAll('.k-chart__arc')).toHaveLength(3);

    const empty = mountIn(KChart, { props: { data: [], emptyText: '没有数据' } });
    expect(empty.find('.k-chart__empty').text()).toBe('没有数据');

    const custom = mountIn(KChart, {
      props: { data: [1, 2], categories: ['A', 'B'], showLegend: false },
      slots: { chart: ({ categories }: { categories: string[] }) => h('div', { class: 'custom-chart' }, categories.join('/')) },
    });
    await nextTick();
    expect(custom.find('.custom-chart').text()).toBe('A/B');
  });
});
