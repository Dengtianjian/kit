import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h, nextTick } from 'vue';
import KTimeline from '../../components/data-display/Timeline/Timeline.vue';
import KStatistic from '../../components/other/Statistic/Statistic.vue';
import KImage from '../../components/data-display/Image/Image.vue';
import KCalendar from '../../components/data-entry/Calendar/Calendar.vue';
import KCarousel from '../../components/data-display/Carousel/Carousel.vue';
import KPinInput from '../../components/data-entry/PinInput/PinInput.vue';
import KChart from '../../components/data-display/Chart/Chart.vue';
import KProgress from '../../components/feedback/Progress/Progress.vue';
import KProgressGroup from '../../components/feedback/Progress/Group.vue';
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

  test('Progress supports info position, gradient, text slot and warning text', () => {
    const inside = mountIn(KProgress, { props: { percent: 40, infoPosition: 'inside' } });
    expect(inside.find('.k-progress').classes()).toContain('is-info-inside');

    const gradient = mountIn(KProgress, {
      props: { percent: 50, strokeColor: ['#000000', '#ffffff'] },
    });
    expect(gradient.find('.k-progress').attributes('style')).toContain('--k-progress-bar');

    const circleGradient = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, strokeColor: ['#000000', '#888888', '#ffffff'] },
    });
    expect(circleGradient.find('defs').exists()).toBe(true);
    expect(circleGradient.find('.k-progress__circle-bar').attributes('style')).toContain('url(#');
    expect(circleGradient.findAll('linearGradient stop')).toHaveLength(3);

    const warning = mountIn(KProgress, {
      props: { type: 'circle', percent: 42, status: 'warning' },
    });
    expect(warning.find('.k-progress__info-text').text()).toBe('42%');

    const slot = mountIn(KProgress, {
      props: { percent: 30 },
      slots: { content: '<span class="custom-info">自定义</span>' },
    });
    expect(slot.find('.custom-info').exists()).toBe(true);
  });

  test('Progress supports linecap, gap position, mini, inside info, tooltip and steps gap', () => {
    const butt = mountIn(KProgress, { props: { percent: 50, strokeLinecap: 'butt' } });
    expect(butt.find('.k-progress').classes()).toContain('is-cap-butt');

    const circle = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, strokeLinecap: 'square' },
    });
    expect(circle.find('.k-progress__circle-bar').attributes('stroke-linecap')).toBe('square');

    const plainCircle = mountIn(KProgress, { props: { type: 'circle', percent: 50 } });
    expect(plainCircle.find('.k-progress__circle-bar').attributes('transform')).toBe('rotate(-90 50 50)');

    const gapped = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, gapDegree: 90, gapPosition: 'right' },
    });
    expect(gapped.find('.k-progress__circle-bar').attributes('transform')).toBe('rotate(45 50 50)');

    const mini = mountIn(KProgress, { props: { size: 'xs', percent: 50 } });
    expect(mini.find('.k-progress').classes()).toContain('k-progress--xs');

    const inside = mountIn(KProgress, { props: { percent: 50, infoPosition: 'inside' } });
    expect(inside.find('.k-progress__track > .k-progress__info').exists()).toBe(true);
    expect(inside.findAll('.k-progress__info')).toHaveLength(1);

    const tooltipOff = mountIn(KProgress, { props: { type: 'circle', percent: 50 } });
    expect(tooltipOff.find('.k-tooltip__trigger').exists()).toBe(false);
    const tooltipOn = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, infoTooltip: true },
    });
    expect(tooltipOn.find('.k-tooltip__trigger').exists()).toBe(true);

    const width = mountIn(KProgress, { props: { percent: 50, strokeWidth: 16 } });
    expect(width.find('.k-progress').attributes('style')).toContain('--k-progress-height: 16px');

    const noTrack = mountIn(KProgress, { props: { percent: 40, showTrack: false } });
    expect(noTrack.find('.k-progress').classes()).toContain('is-no-track');
    const withTrack = mountIn(KProgress, { props: { percent: 40 } });
    expect(withTrack.find('.k-progress').classes()).not.toContain('is-no-track');

    const colored = mountIn(KProgress, { props: { percent: 50, color: '#123456' } });
    const coloredStyle = colored.find('.k-progress').attributes('style') ?? '';
    expect(coloredStyle).toContain('--k-progress-bar: #123456');
    expect(coloredStyle).toContain('--k-progress-trail');
    expect(coloredStyle).toContain('color-mix');

    const coloredGradient = mountIn(KProgress, {
      props: { percent: 50, color: ['#ff0000', '#00ff00', '#0000ff'] },
    });
    const coloredGradientStyle = coloredGradient.find('.k-progress').attributes('style') ?? '';
    expect(coloredGradientStyle).toContain('linear-gradient(90deg');
    expect(coloredGradientStyle).toContain('--k-progress-trail');

    const barPriority = mountIn(KProgress, {
      props: { percent: 50, color: ['#ff0000', '#00ff00'], strokeColor: '#123456' },
    });
    expect(barPriority.find('.k-progress').attributes('style')).toContain(
      '--k-progress-bar: #123456',
    );

    const trailPriority = mountIn(KProgress, {
      props: { percent: 50, color: '#123456', trailColor: ['#aaaaaa', '#bbbbbb'] },
    });
    const trailPriorityStyle = trailPriority.find('.k-progress').attributes('style') ?? '';
    expect(trailPriorityStyle).toContain('--k-progress-bar: #123456');
    expect(trailPriorityStyle).toContain('linear-gradient(90deg, #aaaaaa, #bbbbbb)');

    const circleColor = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, color: '#123456' },
    });
    expect(circleColor.find('.k-progress__circle-track').attributes('style')).toContain('color-mix');
    expect(circleColor.find('.k-progress__circle-bar').attributes('style')).toContain('#123456');

    const cappedLine = mountIn(KProgress, { props: { percent: 120 } });
    expect(cappedLine.find('.k-progress').classes()).not.toContain('is-overflow');
    expect(cappedLine.find('.k-progress__bar').attributes('style')).toContain('width: 100%');
    expect(cappedLine.find('.k-progress').attributes('aria-valuenow')).toBe('100');
    expect(cappedLine.find('.k-progress__status').exists()).toBe(true);

    const cappedCircle = mountIn(KProgress, { props: { type: 'circle', percent: 120 } });
    expect(cappedCircle.find('.k-progress__circle-overflow').exists()).toBe(false);
    expect(cappedCircle.find('.k-progress__circle-overflow-shadow').exists()).toBe(false);

    const cappedSteps = mountIn(KProgress, {
      props: { type: 'steps', percent: 120, steps: 6 },
    });
    expect(cappedSteps.findAll('.k-progress__step.is-filled')).toHaveLength(6);

    const cappedSegments = mountIn(KProgress, {
      props: { type: 'circle', segments: 8, percent: 120 },
    });
    expect(cappedSegments.findAll('.k-progress__circle-segment.is-filled')).toHaveLength(8);

    const steps = mountIn(KProgress, { props: { type: 'steps', percent: 50, stepsGap: 8 } });
    expect(steps.find('.k-progress__steps').attributes('style')).toContain('gap: 8px');

    const ringSegments = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, segments: 4, segmentGap: 0 },
    });
    const segments = ringSegments.findAll('.k-progress__circle-segment');
    expect(segments).toHaveLength(4);
    expect(segments.filter(item => item.classes().includes('is-filled'))).toHaveLength(2);
    expect(segments[0].attributes('transform')).toBe('rotate(-90 50 50)');
    expect(segments[1].attributes('transform')).toBe('rotate(0 50 50)');
    expect(ringSegments.find('.k-progress__circle-bar').exists()).toBe(false);

    const lineSegments = mountIn(KProgress, { props: { percent: 50, segments: 4 } });
    expect(lineSegments.find('.k-progress__circle-segment').exists()).toBe(false);
    expect(lineSegments.find('.k-progress__track').exists()).toBe(true);
  });

  test('Progress successPercent overlays steps and segmented ring', () => {
    const steps = mountIn(KProgress, {
      props: { type: 'steps', percent: 80, successPercent: 50, steps: 10 },
    });
    expect(steps.findAll('.k-progress__step.is-filled')).toHaveLength(8);
    expect(steps.findAll('.k-progress__step.is-success')).toHaveLength(5);

    const ring = mountIn(KProgress, {
      props: { type: 'circle', segments: 4, percent: 75, successPercent: 50 },
    });
    expect(ring.findAll('.k-progress__circle-segment.is-filled')).toHaveLength(3);
    expect(ring.findAll('.k-progress__circle-segment.is-success')).toHaveLength(2);

    const clamp = mountIn(KProgress, { props: { percent: 30, successPercent: 60 } });
    expect(clamp.find('.k-progress__success').attributes('style')).toContain('width: 30%');
  });

  test('Progress items stack multiple values and group arranges concentric rings', () => {
    const line = mountIn(KProgress, {
      props: {
        percent: 90,
        items: [{ percent: 30 }, { percent: 25 }, { percent: 20 }],
      },
    });
    const bands = line.findAll('.k-progress__item');
    expect(bands).toHaveLength(3);
    expect(bands[0].attributes('style')).toContain('--k-progress-item-w: 30%');
    expect(bands[1].attributes('style')).toContain('left: 30%');
    expect(bands[2].attributes('style')).toContain('--k-progress-item-w: 20%');

    const steps = mountIn(KProgress, {
      props: {
        type: 'steps',
        percent: 90,
        steps: 10,
        items: [{ percent: 30 }, { percent: 25 }, { percent: 20 }],
      },
    });
    expect(steps.find('.k-progress__step').attributes('style')).toContain('background');

    const circle = mountIn(KProgress, {
      props: {
        type: 'circle',
        percent: 90,
        items: [{ percent: 40 }, { percent: 30 }, { percent: 10 }],
      },
    });
    expect(circle.findAll('.k-progress__circle-item')).toHaveLength(3);
    expect(circle.find('.k-progress__circle-item').attributes('stroke-linecap')).toBe('round');

    const partial = mountIn(KProgress, {
      props: { percent: 15, items: [{ percent: 30 }, { percent: 30 }] },
    });
    const partialBand = partial.find('.k-progress__item');
    expect(partialBand.classes()).toContain('has-next');
    const partialBands = partial.findAll('.k-progress__item');
    expect(partialBands[1].classes()).toContain('is-hidden');

    /* items 的 color 同样支持数组渐变 */
    const gradientItems = mountIn(KProgress, {
      props: {
        percent: 90,
        items: [
          { percent: 30, color: ['#ff0000', '#0000ff'] },
          { percent: 25, color: '#00ff00' },
          { percent: 20 },
        ],
      },
    });
    const gradientBands = gradientItems.findAll('.k-progress__item');
    expect(gradientBands[0].attributes('style')).toContain('linear-gradient');
    expect(gradientBands[1].attributes('style')).toContain('#00ff00');

    const gradientCircle = mountIn(KProgress, {
      props: {
        type: 'circle',
        percent: 90,
        items: [
          { percent: 40, color: ['#ff0000', '#0000ff'] },
          { percent: 30, color: '#00ff00' },
        ],
      },
    });
    const circleItems = gradientCircle.findAll('.k-progress__circle-item');
    expect(circleItems.some(item => (item.attributes('style') ?? '').includes('url(#k-progress-item-'))).toBe(true);
    expect(circleItems.some(item => (item.attributes('style') ?? '').includes('#00ff00'))).toBe(true);
    expect(gradientCircle.findAll('linearGradient[id*="k-progress-item-"]')).toHaveLength(1);
    const stackStart = mountIn(KProgress, {
      props: { percent: 90, items: [{ percent: 30 }, { percent: 30 }] },
    });
    const startBands = stackStart.findAll('.k-progress__item');
    expect(startBands[0].attributes('style')).toContain('z-index: 2');
    expect(startBands[1].attributes('style')).toContain('z-index: 1');
    const stackEnd = mountIn(KProgress, {
      props: { percent: 90, itemsStack: 'end', items: [{ percent: 30 }, { percent: 30 }] },
    });
    expect(stackEnd.find('.k-progress').classes()).toContain('is-stack-end');
    const endBands = stackEnd.findAll('.k-progress__item');
    expect(endBands[0].attributes('style')).toContain('z-index: 1');
    expect(endBands[1].attributes('style')).toContain('z-index: 2');

    const circleStackStart = mountIn(KProgress, {
      props: { type: 'circle', percent: 90, items: [{ percent: 30 }, { percent: 30 }] },
    });
    const startCircleItems = circleStackStart.findAll('.k-progress__circle-item');
    expect(startCircleItems[0].attributes('style')).toContain('--k-color-success');
    const circleStackEnd = mountIn(KProgress, {
      props: {
        type: 'circle',
        percent: 90,
        itemsStack: 'end',
        items: [{ percent: 30 }, { percent: 30 }],
      },
    });
    const endCircleItems = circleStackEnd.findAll('.k-progress__circle-item');
    expect(endCircleItems[0].attributes('style')).toContain('--k-color-primary');

    const gradientSegments = mountIn(KProgress, {
      props: {
        type: 'circle',
        segments: 8,
        percent: 75,
        items: [
          { percent: 40, color: ['#ff0000', '#0000ff'] },
          { percent: 30, color: '#00ff00' },
        ],
      },
    });
    expect(gradientSegments.find('.k-progress__circle-segment').attributes('style')).toContain(
      'url(#k-progress-item-',
    );

    /* items 为显式多段：successPercent 无效，底层 bar 隐藏 */
    const ignoredSuccess = mountIn(KProgress, {
      props: {
        percent: 90,
        successPercent: 45,
        items: [
          { percent: 30, color: '#ff0000' },
          { percent: 30, color: '#00ff00' },
        ],
      },
    });
    expect(ignoredSuccess.find('.k-progress').classes()).toContain('is-with-items');
    expect(ignoredSuccess.find('.k-progress__success').exists()).toBe(false);
    expect(ignoredSuccess.findAll('.k-progress__item')[0].attributes('style')).toContain('left: 0%');
    const ignoredCircleSuccess = mountIn(KProgress, {
      props: {
        type: 'circle',
        percent: 90,
        successPercent: 45,
        items: [
          { percent: 30, color: '#ff0000' },
          { percent: 30, color: '#00ff00' },
        ],
      },
    });
    expect(ignoredCircleSuccess.find('.k-progress__circle-success').exists()).toBe(false);

    const gradientSteps = mountIn(KProgress, {
      props: {
        type: 'steps',
        percent: 90,
        steps: 10,
        items: [
          { percent: 30, color: ['#ff0000', '#0000ff'] },
          { percent: 25 },
          { percent: 20 },
        ],
      },
    });
    expect(gradientSteps.find('.k-progress__step').attributes('style')).toContain(
      'linear-gradient',
    );

    const group = mountIn(KProgressGroup, {
      props: { size: 160, strokeWidth: 10, gap: 8 },
      slots: {
        default: () => [
          h(KProgress, { percent: 70 }),
          h(KProgress, { percent: 50, strokeWidth: 16 }),
        ],
        content: () => '78%',
      },
    });
    const circles = group.findAll('.k-progress__circle');
    expect(circles).toHaveLength(2);
    expect(circles[0].attributes('style')).toContain('width: 160px');
    expect(circles[1].attributes('style')).toContain('width: 124px');
    expect(group.find('.k-progress-group__content').text()).toBe('78%');
    const bars = group.findAll('.k-progress__circle-bar');
    expect(Number(bars[0].attributes('r'))).toBeGreaterThan(46);
    expect(Number(bars[1].attributes('r'))).toBeLessThan(44);

    const touching = mountIn(KProgressGroup, {
      props: { size: 160, strokeWidth: 10, gap: 0 },
      slots: {
        default: () => [
          h(KProgress, { percent: 70, strokeWidth: 16 }),
          h(KProgress, { percent: 50 }),
          h(KProgress, { percent: 30 }),
        ],
      },
    });
    const widths = touching
      .findAll('.k-progress__circle')
      .map(item => item.attributes('style'));
    expect(widths[0]).toContain('width: 160px');
    expect(widths[1]).toContain('width: 128px');
    expect(widths[2]).toContain('width: 108px');

    const hideTrack = mountIn(KProgressGroup, {
      props: { showTrack: false },
      slots: {
        default: () => [
          h(KProgress, { percent: 60 }),
          h(KProgress, { percent: 40, showTrack: true }),
        ],
      },
    });
    const trackRoots = hideTrack.findAll('.k-progress');
    expect(trackRoots[0].classes()).toContain('is-no-track');
    expect(trackRoots[1].classes()).not.toContain('is-no-track');
  });

  test('Progress default round cap keeps gapped ring ends round and uses solid line icons', () => {
    const gapped = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, gapDegree: 90 },
    });
    expect(gapped.find('.k-progress__circle-bar').attributes('stroke-linecap')).toBe('round');
    expect(gapped.find('.k-progress__circle-track').attributes('stroke-linecap')).toBe('round');
    expect(gapped.find('.k-progress__circle-head').exists()).toBe(false);

    const buttCircle = mountIn(KProgress, {
      props: { type: 'circle', percent: 50, strokeLinecap: 'butt' },
    });
    expect(buttCircle.find('.k-progress__circle-head').exists()).toBe(false);
    expect(buttCircle.find('.k-progress__circle-bar').attributes('stroke-linecap')).toBe('butt');
    expect(buttCircle.find('.k-progress__circle-track').attributes('stroke-linecap')).toBe('butt');

    const lineSuccess = mountIn(KProgress, { props: { percent: 100 } });
    expect(lineSuccess.find('.k-progress__status circle').exists()).toBe(true);

    const circleSuccess = mountIn(KProgress, { props: { type: 'circle', percent: 100 } });
    expect(circleSuccess.find('.k-progress__status circle').exists()).toBe(false);

    const colored = mountIn(KProgress, {
      props: { percent: 100, strokeColor: '#123456' },
    });
    expect(colored.find('.k-progress__status').attributes('style')).toContain('color');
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