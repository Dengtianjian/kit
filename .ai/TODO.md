# K UI 组件待办

> 更新：2026-11-21
> 现状：P1–P9 共 120 个组件已落地；移动端专项 17 组全部完成。
> 勾选状态以 `.ai/COMPONENTS.md` 为准。

## P6 基础补齐（已完成）

- [x] `KAvatar` / `KAvatarGroup`
- [x] `KList` / `KCell`
- [x] `KCollapse`
- [x] `KDescriptions`
- [x] `KSegmented` / `KToggleGroup`
- [x] `KTree`
- [x] `KFieldGroup`
- [x] `KInputTags`

## P7 数据与导航（已完成）

- [x] `KCalendar`
- [x] `KTimeline` / `KTimelineItem`
- [x] `KStatistic`（千分位 + countUp）
- [x] `KImage`（复用 KPreview）
- [x] `KCarousel`
- [x] `KPinInput`
- [x] `KChart`（零依赖 SVG + `#chart` 插槽）
- [x] `KCommandPalette`
- [x] `KNavigationMenu`

## P8 增强件（已完成）

- [x] `KContextMenu`
- [x] `KScrollArea`
- [x] `KKbd`
- [x] `KUser`
- [x] `KBanner`
- [x] `KMarquee`
- [x] `KSplitter`
- [x] `KQRCode`（零依赖 byte 模式 + SVG）
- [x] `KWatermark`
- [x] `KMasonry`
- [x] `KTour`
- [x] `KFloatButton`
- [x] `KBorderBeam`
- [x] `KListbox`

## P9 移动端专项（已完成）

- [x] `KActionSheet` / `KShareSheet`
- [x] `KPicker` / `KPickerView`
- [x] `KPullToRefresh`
- [x] `KInfiniteScroll`
- [x] `KSwipeCell` / `KSwipeAction`
- [x] `KSearchBar`
- [x] `KNoticeBar`
- [x] `KIndexBar` / `KIndexAnchor`
- [x] `KSideBar`
- [x] `KNumberKeyboard` / `KPasscodeInput` / `KPasswordInput`
- [x] `KFloatingBubble`
- [x] `KFloatingPanel`
- [x] `KSubmitBar` / `KActionBar`
- [x] `KCountDown` / `KRollingText`
- [x] `KPopup` / `KCenterPopup`
- [x] `KSafeArea`
- [x] `KSignature`

## P10 发布收口

- [x] barrel / Resolver 一致性审计：142 个组件导出、0 个文件缺失
- [x] 修复 Resolver 分组：`KControlGroupItem`、`KCardAction`
- [x] 文档侧边栏链接审计：131 个链接、0 个缺失
- [x] 清理组件清单过期项（Segmented / Ellipsis / Listbox 备注）
- [x] 新增 Resolver 回归测试
- [x] P1–P5 页面暗色与移动端逐页回归：82 页 / 390×844 / dark；修复 Card demo reset、Table column-layout pressMode、Breadcrumb router 注入告警；KTable 合并回退 warning 属设计性提示
- [x] headless 双通道覆盖评估：56/142 支持；P6–P9 暂不批量补，结论已写入 docs/vue/ui/headless.md
- [ ] 分批提交（待明确范围）

## 每件落地标准

- [ ] Props / Slots / Events 与 `classNames` / `styles` 部件齐全
- [ ] token 化样式，亮暗与 sm/md/lg 档可用
- [ ] 键盘、焦点、ARIA 与 disabled 态
- [ ] 文档页 + 演示 + 组件索引 / 侧边栏同步
- [ ] 数据/交互类补 DOM 回归测试
- [ ] 真实浏览器验收交互与视觉

## 暂不纳入基础库

- [ ] Nuxt UI `Page*` / `Pricing*` / `Blog*` / `AuthForm` 页面区块
- [ ] Nuxt UI `Dashboard*` / `Chat*` / `Editor*` / `Content*` 领域套件
- [ ] Nuxt UI `ColorMode*` / `LocaleSelect`（转为主题 / i18n 能力项）
- [ ] Vant `Address*` / `Coupon*` / `Contact*` / `Area` / `Barrage` 业务垂直件