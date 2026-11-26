import { afterEach, describe, expect, test } from 'vitest';
import { h } from 'vue';
import { mount } from '@vue/test-utils';
import KSpin from '../../components/feedback/Spin/Spin.vue';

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

describe('KSpin percent progress', () => {
  test('renders the ring and percent text', () => {
    const wrapper = mountIn(KSpin, { props: { percent: 42 } });
    expect(wrapper.find('.k-spin__progress').exists()).toBe(true);
    expect(wrapper.find('.k-spin__percent').text()).toBe('42%');
    expect(wrapper.find('.k-spin__progress-bar').attributes('stroke-dashoffset')).toBe('58');
    expect(wrapper.find('.k-spin__dot').exists()).toBe(false);
  });

  test('clamps and rounds percent', () => {
    const over = mountIn(KSpin, { props: { percent: 120 } });
    expect(over.find('.k-spin__percent').text()).toBe('100%');
    const under = mountIn(KSpin, { props: { percent: -5 } });
    expect(under.find('.k-spin__percent').text()).toBe('0%');
    const rounded = mountIn(KSpin, { props: { percent: 33.6 } });
    expect(rounded.find('.k-spin__percent').text()).toBe('34%');
  });

  test('marks 0% empty to avoid a round-cap dot', () => {
    const wrapper = mountIn(KSpin, { props: { percent: 0 } });
    expect(wrapper.find('.k-spin__progress').classes()).toContain('is-empty');
  });

  test('marks 100% as complete to close the ring seam', () => {
    const wrapper = mountIn(KSpin, { props: { percent: 100 } });
    expect(wrapper.find('.k-spin__progress').classes()).toContain('is-complete');
    expect(wrapper.find('.k-spin__progress-bar').attributes('stroke-dashoffset')).toBe('0');
  });

  test('applies indicator placement classes', () => {
    const def = mountIn(KSpin, { props: { tip: '加载中' } });
    expect(def.find('.k-spin').classes()).toContain('k-spin--indicator-top');
    for (const placement of ['bottom', 'left', 'right'] as const) {
      const wrapper = mountIn(KSpin, { props: { tip: '加载中', indicatorPlacement: placement } });
      expect(wrapper.find('.k-spin').classes()).toContain(`k-spin--indicator-${placement}`);
    }
  });

  test('falls back to the dot without percent', () => {
    const wrapper = mountIn(KSpin, {});
    expect(wrapper.find('.k-spin__dot').exists()).toBe(true);
    expect(wrapper.find('.k-spin__progress').exists()).toBe(false);
  });

  test('indicator slot overrides the progress ring', () => {
    const wrapper = mountIn(KSpin, {
      props: { percent: 50 },
      slots: { indicator: () => h('span', { class: 'custom-indicator' }) },
    });
    expect(wrapper.find('.custom-indicator').exists()).toBe(true);
    expect(wrapper.find('.k-spin__progress').exists()).toBe(false);
  });

  test('render scope exposes the normalized percent', () => {
    const wrapper = mountIn(KSpin, {
      props: { percent: 41.7 },
      slots: {
        render: (ctx: { percent: number | null }) => h('span', { class: 'probe' }, String(ctx.percent)),
      },
    });
    expect(wrapper.find('.probe').text()).toBe('42');
  });
});