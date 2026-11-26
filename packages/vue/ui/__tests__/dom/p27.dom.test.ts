import { afterEach, describe, expect, test } from 'vitest';
import { mount } from '@vue/test-utils';
import KPagination from '../../components/navigation/Pagination/Pagination.vue';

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

describe('KPagination align', () => {
  test('defaults to left', () => {
    const wrapper = mountIn(KPagination, { props: { total: 100 } });
    expect(wrapper.classes()).toContain('is-left');
  });

  test('applies center and right classes', async () => {
    const wrapper = mountIn(KPagination, { props: { total: 100, align: 'center' } });
    expect(wrapper.classes()).toContain('is-center');
    await wrapper.setProps({ align: 'right' });
    expect(wrapper.classes()).toContain('is-right');
    expect(wrapper.classes()).not.toContain('is-center');
  });
});