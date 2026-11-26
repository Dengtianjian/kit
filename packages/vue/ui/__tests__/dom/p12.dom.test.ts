import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import { h } from 'vue';
import KGrid from '../../components/layouts/Grid/Grid.vue';
import KGridItem from '../../components/layouts/Grid/GridItem.vue';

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

describe('KGrid CSS grid', () => {
  test('defaults to 24 columns with zero gap', () => {
    const wrapper = mountIn(KGrid, {
      slots: { default: () => h(KGridItem, null, { default: () => 'A' }) },
    });
    const el = wrapper.element as HTMLElement;
    expect(el.style.gridTemplateColumns).toBe('repeat(24, minmax(0, 1fr))');
    expect(el.style.getPropertyValue('--k-grid-gap-row')).toBe('0px');
    expect(el.style.getPropertyValue('--k-grid-gap-column')).toBe('0px');
    expect(wrapper.classes()).toContain('k-grid');
  });

  test('columns, gap and item placement are reflected in inline style', () => {
    const wrapper = mountIn(KGrid, {
      props: { columns: 3, gap: [16, 8], align: 'center', justify: 'end' },
      slots: {
        default: () => [
          h(KGridItem, { span: 2 }, { default: () => 'wide' }),
          h(KGridItem, { span: 1, start: 3, rowSpan: 2, order: 1 }, { default: () => 'start' }),
        ],
      },
    });
    const el = wrapper.element as HTMLElement;
    expect(el.style.gridTemplateColumns).toBe('repeat(3, minmax(0, 1fr))');
    expect(el.style.getPropertyValue('--k-grid-gap-row')).toBe('16px');
    expect(el.style.getPropertyValue('--k-grid-gap-column')).toBe('8px');
    expect(wrapper.classes()).toContain('k-grid--align-center');
    expect(wrapper.classes()).toContain('k-grid--justify-end');

    const items = wrapper.findAll('.k-grid__item');
    expect((items[0].element as HTMLElement).style.gridColumn).toBe('span 2');
    const second = items[1].element as HTMLElement;
    expect(second.style.gridColumn).toBe('3 / span 1');
    expect(second.style.gridRow).toBe('span 2');
    expect(second.style.order).toBe('1');
  });

  test('responsive columns resolve at the current breakpoint', () => {
    const wrapper = mountIn(KGrid, {
      props: { columns: { xs: 1, md: 3 } },
      slots: { default: () => h(KGridItem, null, { default: () => 'A' }) },
    });
    expect((wrapper.element as HTMLElement).style.gridTemplateColumns).toBe(
      'repeat(3, minmax(0, 1fr))',
    );
  });

  test('headless scopes expose resolved values and layout attrs', () => {
    const gridScopes: any[] = [];
    const itemScopes: any[] = [];
    mountIn(KGrid, {
      props: {
        columns: 4,
        gap: 'md',
        render: (scope: unknown) => {
          gridScopes.push(scope);
          return h('div');
        },
      },
      slots: { default: () => h('span') },
    });
    expect(gridScopes[0].columns).toBe(4);
    expect(gridScopes[0].gap).toEqual(['var(--k-size)', 'var(--k-size)']);

    mountIn(KGridItem, {
      props: {
        span: 2,
        start: 3,
        render: (scope: unknown) => {
          itemScopes.push(scope);
          return h('div');
        },
      },
      slots: { default: () => h('span') },
    });
    expect(itemScopes[0].span).toBe(2);
    expect(itemScopes[0].start).toBe(3);
    expect(itemScopes[0].rootAttrs.style.gridColumn).toBe('3 / span 2');
  });
});