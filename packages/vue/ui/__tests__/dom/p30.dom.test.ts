import { afterEach, describe, expect, test, vi } from 'vitest';
import { flushPromises, mount } from '@vue/test-utils';
import { reactive } from 'vue';
import { createMemoryHistory, createRouter } from 'vue-router';
import KRouterTabs from '../../components/navigation/RouterTabs/RouterTabs.vue';
import KRouterMenu from '../../components/navigation/RouterMenu/RouterMenu.vue';
import { buildMenusFromOptions, buildMenusFromRoutes } from '../../components/navigation/RouterMenu/route-menu';

const wrappers: ReturnType<typeof mount>[] = [];
const Blank = { setup: () => () => null };

function mountIn(component: unknown, options: Parameters<typeof mount>[1] = {}) {
  const wrapper = mount(component as never, { attachTo: document.body, ...options });
  wrappers.push(wrapper);
  return wrapper;
}

function makeRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      {
        path: '/',
        component: Blank,
        children: [
          { path: 'dashboard', name: 'dashboard', component: Blank, meta: { title: '总览' } },
          { path: 'basic', name: 'basic', component: Blank, meta: { title: '基础设置' } },
          {
            path: 'settings',
            name: 'settings',
            component: Blank,
            meta: { title: '设置' },
            children: [
              { path: 'profile', name: 'settingsProfile', component: Blank, meta: { title: '个人资料' } },
              { path: 'security', name: 'settingsSecurity', component: Blank, meta: { title: '安全' } },
            ],
          },
          { path: 'basic/detail', name: 'basicDetail', component: Blank },
          { path: 'other', name: 'other', component: Blank },
        ],
      },
    ],
  });
}

async function mountTabs(initial = 'dashboard', extra: Record<string, unknown> = {}) {
  const router = makeRouter();
  await router.push({ name: initial });
  await router.isReady();
  const wrapper = mountIn(KRouterTabs, {
    props: {
      items: [
        { name: 'dashboard', label: '总览' },
        { name: 'basic', label: '基础设置', match: ['basicDetail'] },
        { name: 'settings', label: '设置' },
      ],
      ...extra,
    },
    global: { plugins: [router] },
  });
  await flushPromises();
  return { wrapper, router };
}

afterEach(() => {
  wrappers.splice(0).forEach(wrapper => wrapper.unmount());
  document.body.innerHTML = '';
});

describe('KRouterTabs', () => {
  test('激活项跟随路由，子路由归到父页签', async () => {
    const { wrapper, router } = await mountTabs('settings');
    expect(wrapper.find('.k-tabs__tab.is-active .k-tabs__label').text()).toBe('设置');

    await router.push({ name: 'basicDetail' });
    await flushPromises();
    expect(wrapper.find('.k-tabs__tab.is-active .k-tabs__label').text()).toBe('基础设置');
  });

  test('首次渲染即命中当前路由', async () => {
    const router = makeRouter();
    await router.push({ name: 'settings' });
    await router.isReady();
    const wrapper = mountIn(KRouterTabs, {
      props: {
        items: [
          { name: 'dashboard', label: '总览' },
          { name: 'basic', label: '基础设置' },
          { name: 'settings', label: '设置' },
        ],
      },
      global: { plugins: [router] },
    });

    /* 不等待 nextTick / mounted，直接看首次渲染结果 */
    expect(wrapper.find('.k-tabs__tab.is-active .k-tabs__label').text()).toBe('设置');
  });

  test('点击页签导航，change 在路由切换后触发', async () => {
    const { wrapper, router } = await mountTabs('dashboard');
    expect(wrapper.emitted('change')).toBeUndefined();

    await wrapper.findAll('.k-tabs__trigger')[2]!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('settings');
    expect(wrapper.find('.k-tabs__tab.is-active .k-tabs__label').text()).toBe('设置');
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toBe('settings');
  });

  test('未命中页签的路由保持上一个激活项', async () => {
    const { wrapper, router } = await mountTabs('dashboard');
    await router.push({ name: 'other' });
    await flushPromises();
    expect(wrapper.find('.k-tabs__tab.is-active .k-tabs__label').text()).toBe('总览');
  });

  test('导航被守卫拦下时页签不动', async () => {
    const { wrapper, router } = await mountTabs('dashboard');
    router.beforeEach(to => (to.name === 'settings' ? false : true));

    await wrapper.findAll('.k-tabs__trigger')[2]!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('dashboard');
    expect(wrapper.find('.k-tabs__tab.is-active .k-tabs__label').text()).toBe('总览');
    expect(wrapper.emitted('change')).toBeUndefined();
  });

  test('routerMode=replace 走 replace', async () => {
    const { wrapper, router } = await mountTabs('dashboard', { routerMode: 'replace' });
    const replaceSpy = vi.spyOn(router, 'replace');

    await wrapper.findAll('.k-tabs__trigger')[1]!.trigger('click');
    await flushPromises();
    expect(replaceSpy).toHaveBeenCalled();
    expect(router.currentRoute.value.name).toBe('basic');
  });

  test('items 默认标题正常渲染（不因插槽转发丢失）', async () => {
    const { wrapper } = await mountTabs('dashboard');
    expect(wrapper.findAll('.k-tabs__label').map(node => node.text())).toEqual(['总览', '基础设置', '设置']);
  });
});

async function mountMenu(props: Record<string, unknown>, initial = 'dashboard') {
  const router = makeRouter();
  await router.push({ name: initial });
  await router.isReady();
  const wrapper = mountIn(KRouterMenu, {
    props: props.routes === true ? { ...props, routes: router.options.routes } : props,
    global: { plugins: [router] },
  });
  await flushPromises();
  return { wrapper, router };
}

describe('KRouterMenu', () => {
  test('首次渲染即命中当前路由', async () => {
    const router = makeRouter();
    await router.push({ name: 'settingsSecurity' });
    await router.isReady();
    const wrapper = mountIn(KRouterMenu, {
      props: { routes: router.options.routes },
      global: { plugins: [router] },
    });

    /* 不等待 nextTick / mounted，直接看首次渲染结果 */
    expect(wrapper.find('[aria-current="page"]').text()).toBe('安全');
    expect(wrapper.find('.k-menu__submenu[aria-expanded="true"]').exists()).toBe(true);
  });

  test('路由表生成菜单，子路由激活时父级展开', async () => {
    const router = makeRouter();
    await router.push({ name: 'settingsSecurity' });
    await router.isReady();
    const wrapper = mountIn(KRouterMenu, {
      props: { routes: router.options.routes },
      global: { plugins: [router] },
    });
    await flushPromises();

    expect(wrapper.find('[aria-current="page"]').text()).toBe('安全');
    expect(wrapper.find('.k-menu__submenu[aria-expanded="true"]').exists()).toBe(true);
  });

  test('点击菜单项导航并更新激活项', async () => {
    const { wrapper, router } = await mountMenu({ routes: true });
    const target = wrapper.findAll('.k-menu__item').find(node => node.text() === '个人资料');
    expect(target).toBeTruthy();

    await target!.trigger('click');
    await flushPromises();
    expect(router.currentRoute.value.name).toBe('settingsProfile');
    expect(wrapper.find('[aria-current="page"]').text()).toBe('个人资料');
  });

  test('定位到父级路由时父项高亮', async () => {
    const router = makeRouter();
    await router.push({ name: 'settings' });
    await router.isReady();
    const wrapper = mountIn(KRouterMenu, {
      props: { routes: router.options.routes },
      global: { plugins: [router] },
    });
    await flushPromises();

    expect(wrapper.find('.k-menu__submenu.is-active').exists()).toBe(true);
  });

  test('menus 原地修改会重建菜单', async () => {
    const menus = reactive([{ key: 'dashboard', label: '总览', path: '/dashboard' }]);
    const { wrapper } = await mountMenu({ menus });
    expect(wrapper.findAll('.k-menu__item')).toHaveLength(1);

    menus.push({ key: 'docs', label: '文档', path: '/docs' });
    await flushPromises();
    expect(wrapper.findAll('.k-menu__item')).toHaveLength(2);
  });

  test('手写菜单补齐相对路径并识别外链', () => {
    const items = buildMenusFromOptions([
      { key: 'docs', path: '/docs' },
      {
        key: 'tools',
        path: '/tools',
        children: [{ key: 'github', path: 'https://github.com/ruyi' }],
      },
    ]);
    expect(items[0]!.to).toBe('/docs');
    expect(items[1]!.children?.[0]!.href).toBe('https://github.com/ruyi');
    expect(items[1]!.children?.[0]!.external).toBe(true);
  });

  test('filter 支持父级定位与剥离子级', () => {
    const router = makeRouter();
    const routes = router.options.routes;
    const fromParent = buildMenusFromRoutes(routes, { name: 'settings' });
    expect(fromParent.map(item => item.key)).toEqual(['settingsProfile', 'settingsSecurity']);

    const levelRoutes = [
      {
        path: '/a',
        name: 'a',
        meta: { menu: { level: 1, label: 'A' } },
        children: [{ path: 'a1', name: 'a1', meta: { menu: { level: 2, label: 'A1' } } }],
      },
    ] as never;
    const full = buildMenusFromRoutes(levelRoutes, { level: 1 });
    expect(full[0]!.children?.map(item => item.key)).toEqual(['a1']);

    const flat = buildMenusFromRoutes(levelRoutes, { level: 1, includeChildren: false });
    expect(flat.map(item => item.key)).toEqual(['a']);
    expect(flat[0]!.children).toBeUndefined();
  });
});