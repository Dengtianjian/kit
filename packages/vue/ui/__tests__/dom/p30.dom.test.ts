import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { createMemoryHistory, createRouter } from 'vue-router';
import KTabs from '../../components/Tabs/Tabs.vue';
import KTabPane from '../../components/Tabs/TabPane.vue';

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

const Blank = { template: '<span />' };

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'home', component: Blank },
      { path: '/basic', name: 'basic', component: Blank },
      { path: '/security', name: 'security', component: Blank },
      { path: '/basic/detail', name: 'basicDetail', component: Blank },
      { path: '/disabled', name: 'disabled', component: Blank },
      { path: '/other', name: 'other', component: Blank },
    ],
  });
}

const items = [
  { name: 'basic', label: '基础', match: ['basicDetail'] },
  { name: 'security', label: '安全' },
  { name: 'disabled', label: '禁用', disabled: true },
];

async function mountRouterTabs(initial = 'basic', extra: Record<string, unknown> = {}) {
  const router = makeRouter();
  await router.push({ name: initial });
  await router.isReady();
  const wrapper = mountIn(KTabs, {
    props: { router: true, items, ...extra },
    global: { plugins: [router] },
  });
  await flushPromises();
  return { wrapper, router };
}

const activeText = (wrapper: ReturnType<typeof mount>) =>
  wrapper.find('.k-tabs__tab.is-active').text();

describe('KTabs router 模式', () => {
  test('初始高亮当前路由，点击切换并 push', async () => {
    const { wrapper, router } = await mountRouterTabs('security');
    expect(activeText(wrapper)).toBe('安全');

    await wrapper.findAll('.k-tabs__trigger')[0]!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('basic');
    expect(activeText(wrapper)).toBe('基础');
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toBe('basic');
  });

  test('子路由归父页签，未命中保持上一个，禁用不跳转', async () => {
    const { wrapper, router } = await mountRouterTabs('basic');
    await router.push({ name: 'basicDetail' });
    await flushPromises();
    expect(activeText(wrapper)).toBe('基础');

    await router.push({ name: 'other' });
    await flushPromises();
    expect(activeText(wrapper)).toBe('基础');

    await wrapper.findAll('.k-tabs__trigger')[2]!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('other');
  });

  test('routerMode=replace 走 replace', async () => {
    const { wrapper, router } = await mountRouterTabs('basic', { routerMode: 'replace' });
    const replaceSpy = vi.spyOn(router, 'replace');
    await wrapper.findAll('.k-tabs__trigger')[1]!.trigger('click');
    await flushPromises();
    expect(replaceSpy).toHaveBeenCalled();
    expect(router.currentRoute.value.name).toBe('security');
  });

  test('导航守卫拦截时页签与路由都保持不动', async () => {
    const { wrapper, router } = await mountRouterTabs('basic');
    router.beforeEach(to => (to.name === 'security' ? false : true));
    await wrapper.findAll('.k-tabs__trigger')[1]!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('basic');
    expect(activeText(wrapper)).toBe('基础');
  });

  test('根路径保持 / 时也能按路由 name 命中', async () => {
    const router = makeRouter();
    await router.push({ name: 'home' });
    await router.isReady();
    const wrapper = mountIn(KTabs, {
      props: {
        router: true,
        items: [
          { name: 'basic', label: '基础' },
          { name: 'home', label: '首页' },
        ],
      },
      global: { plugins: [router] },
    });
    await flushPromises();
    expect(activeText(wrapper)).toBe('首页');
  });

  test('KTabPane 模式首次打开也能按路由命中', async () => {
    const router = makeRouter();
    await router.push({ name: 'security' });
    await router.isReady();
    const wrapper = mountIn(KTabs, {
      props: { router: true },
      slots: {
        default: '<KTabPane name="basic" label="基础" /><KTabPane name="security" label="安全" />',
      },
      global: { plugins: [router], components: { KTabPane } },
    });
    await flushPromises();
    expect(activeText(wrapper)).toBe('安全');
  });

  test('挂载后路由才完成解析时也能命中（含根路径 /）', async () => {
    for (const target of ['security', 'home'] as const) {
      const router = makeRouter();
      const wrapper = mountIn(KTabs, {
        props: {
          router: true,
          items: [
            { name: 'basic', label: '基础' },
            { name: 'security', label: '安全' },
            { name: 'home', label: '首页' },
          ],
        },
        global: { plugins: [router] },
      });
      await router.push({ name: target });
      await router.isReady();
      await flushPromises();
      expect(activeText(wrapper)).toBe(target === 'security' ? '安全' : '首页');
      wrapper.unmount();
      wrappers.splice(wrappers.indexOf(wrapper), 1);
    }
  });

  test('非 router 模式不依赖路由', async () => {
    const wrapper = mountIn(KTabs, {
      props: { items, active: 'security' },
    });
    expect(activeText(wrapper)).toBe('安全');
  });
});