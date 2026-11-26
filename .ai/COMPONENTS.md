# K UI 组件对照清单

> 更新：2026-11-26
> P1–P9 已落地 119 个基础组件；另有 4 个二次封装组件（`KRouterTabs` / `KRouterMenu` / `KFloatButtonBackTop` / `KFloatButtonGroup`）。
> `✓` = kit 已落地且有文档页；`☐` = 未落地。

## 参考组件库

- Ant Design `6.7.1`
- Ant Design Mobile `5.43.0`
- Vant `4.10.2`
- Nuxt UI `4.13.0`

## 布局与主题

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KApp` | App | Ant Design、Nuxt UI |
| ✓ | `KConfigProvider` | ConfigProvider / Theme | 四套 |
| ✓ | `KSpace` | Space | Ant Design、Ant Design Mobile、Vant |
| ✓ | `KFlex` | Flex | Ant Design |
| ✓ | `KGrid`（KRow / KCol） | Grid / Row / Col | 四套 |
| ✓ | `KLayout`（Header / Sider / Content / Footer） | Layout | Ant Design、Nuxt UI |
| ✓ | `KDivider` | Divider / Separator | 四套 |
| ✓ | `KTypography` | Typography / TextEllipsis | Ant Design、Vant |
| ✓ | `KLink` | Link | Ant Design、Nuxt UI |
| ✓ | `KFieldGroup` | FieldGroup | Nuxt UI；`KControlGroup` 只是视觉拼接，不等价 |
| ✓ | `KScrollArea` | ScrollArea | Nuxt UI；P8 落地，细滚动条 + 阴影 |
| ✓ | `KSplitter` | Splitter | Ant Design、Nuxt UI；P8 落地，拖拽 + 键盘 |

## 基础展示

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KButton` | Button | 四套 |
| ✓ | `KIcon` | Icon | 四套 |
| ✓ | `KTag` | Tag | Ant Design、Ant Design Mobile、Vant；Nuxt UI Chip 可组合覆盖 |
| ✓ | `KBadge` | Badge | 四套 |
| ✓ | `KCard` | Card | 四套 |
| ✓ | `KEmpty` | Empty | 四套 |
| ✓ | `KSkeleton` | Skeleton | 四套 |
| ✓ | `KProgress` | Progress / ProgressBar / ProgressCircle | 四套 |
| ✓ | `KResult` | Result / Error / ErrorBlock | Ant Design、Ant Design Mobile |
| ✓ | `KImageCropper` | — | kit 增强件，无直接参考 |
| ✓ | `KPreview` | ImageViewer / ImagePreview | Ant Design Mobile、Vant |
| ✓ | `KAvatar` / `KAvatarGroup` | Avatar / AvatarGroup | Ant Design、Ant Design Mobile、Nuxt UI |
| ✓ | `KList` / `KCell` | List / Cell / CellGroup / CheckList | Ant Design、Ant Design Mobile、Vant |
| ✓ | `KCollapse` | Collapse / Accordion / Collapsible | 四套 |
| ✓ | `KDescriptions` | Descriptions | Ant Design |
| ✓ | `KTree` | Tree | Ant Design、Nuxt UI |
| ✓ | `KCalendar` | Calendar | 四套；P7 落地，date/month + 键盘 |
| ✓ | `KTimeline` | Timeline | Ant Design、Nuxt UI；P7 落地，三模式 + pending |
| ✓ | `KStatistic` | Statistic | Ant Design；P7 落地，千分位 + countUp |
| ✓ | `KImage` | Image | Ant Design、Ant Design Mobile、Vant；P7 落地，复用 KPreview |
| ✓ | `KCarousel` | Carousel / Swiper | 四套；P7 落地，slide/fade + 拖拽 |
| ✓ | `KQRCode` | QRCode | Ant Design；P8 零依赖 SVG，Vision 实测解码 |
| ✓ | `KWatermark` | Watermark | Ant Design、Ant Design Mobile、Vant；P8 Canvas 平铺 |
| ✓ | `KMasonry` | Masonry | Ant Design；P8 CSS columns |
| ✓ | `KBorderBeam` | BorderBeam | Ant Design；P8 mask 光束 |
| ✓ | `KMarquee` | Marquee | Nuxt UI；P8 无缝循环 + reduced-motion |
| ✓ | `KUser` | User | Nuxt UI；P8 Avatar 组合 + 状态角标 |
| ✓ | `KKbd` | Kbd | Nuxt UI；P8 组合键 + 平台映射 |
| ✓ | `KChart` | Chart | Nuxt UI；P7 零依赖 SVG + `#chart` 插槽 |
| ✓ | `KFloatButton` | FloatButton | Ant Design、Ant Design Mobile；P8 四角 + 菜单 |
| ✓ | `KFloatButtonBackTop` | FloatButton.BackTop | 二次封装；回到顶部预设 |
| ✓ | `KFloatButtonGroup` | FloatButton.Group | 二次封装；常驻堆叠容器 |

## 表单与录入

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KInput` | Input / Textarea | 四套 |
| ✓ | `KInputNumber` | InputNumber / Stepper | 四套 |
| ✓ | `KSelect` | Select / SelectMenu / InputMenu | 四套；专用 Listbox 见 `KListbox` |
| ✓ | `KControlGroup` | Space.Compact | Ant Design；视觉拼接件 |
| ✓ | `KCheckbox` | Checkbox / CheckboxGroup | 四套 |
| ✓ | `KRadio` | Radio / RadioGroup | 四套 |
| ✓ | `KSwitch` | Switch / Toggle | 四套 |
| ✓ | `KForm` | Form / FormField | 四套 |
| ✓ | `KDatePicker` | DatePicker / CalendarPicker | 四套 |
| ✓ | `KDateRangePicker` | RangePicker | Ant Design |
| ✓ | `KTimePicker` | TimePicker / InputTime | 四套 |
| ✓ | `KCascader` | Cascader / CascadePicker | 四套 |
| ✓ | `KTreeSelect` | TreeSelect | 四套 |
| ✓ | `KColorPicker` | ColorPicker | 四套 |
| ✓ | `KUpload` | Upload / Uploader / FileUpload / ImageUploader | 四套 |
| ✓ | `KMentions` | Mentions | Ant Design、Vant |
| ✓ | `KAutoComplete` | AutoComplete | Ant Design；InputMenu 部分覆盖 |
| ✓ | `KRate` | Rate / InputRating | 四套 |
| ✓ | `KSlider` | Slider | 四套 |
| ✓ | `KTransfer` | Transfer | Ant Design |
| ✓ | `KSortable` | — | kit 交互工具，无直接参考 |
| ✓ | `KSegmented` / `KToggleGroup` | Segmented / ToggleGroup / Selector | Ant Design、Ant Design Mobile、Nuxt UI |
| ✓ | `KInputTags` | InputTags | Nuxt UI；`KSelect tag` 部分覆盖 |
| ✓ | `KPinInput` | PinInput / PasscodeInput / PasswordInput | Ant Design Mobile、Vant、Nuxt UI；P7 落地，OTP + 分组 |
| ✓ | `KListbox` | Listbox | Nuxt UI；P8 单选/多选 + 键盘 |

## 反馈与浮层

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KTooltip` | Tooltip | 四套 |
| ✓ | `KPopover` | Popover | 四套 |
| ✓ | `KPopconfirm` | Popconfirm | Ant Design |
| ✓ | `KModal` | Modal / Dialog | 四套 |
| ✓ | `KMessage` | Message / Toast | 四套 |
| ✓ | `KNotification` | Notification / Notify | Ant Design、Vant |
| ✓ | `KAlert` | Alert | 四套 |
| ✓ | `KSpin` | Spin / Loading / DotLoading | 四套 |
| ✓ | `KDrawer` | Drawer / Slideover | Ant Design、Nuxt UI |
| ✓ | `KCommandPalette` | CommandPalette | Nuxt UI；P7 落地，模糊搜索 + 热键 |
| ✓ | `KNavigationMenu` | NavigationMenu | Nuxt UI；P7 落地，水平/垂直 |
| ✓ | `KContextMenu` | ContextMenu | Nuxt UI；P8 视口夹取 + 键盘 |
| ✓ | `KTour` | Tour | Ant Design；P8 高亮 + 自动避让 |

## 导航与滚动辅助

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KBreadcrumb` | Breadcrumb | 四套 |
| ✓ | `KSteps` | Steps / Stepper | 四套 |
| ✓ | `KTabs` | Tabs / CapsuleTabs / JumboTabs | 四套 |
| ✓ | `KRouterTabs` | Tabs + vue-router（组合） | 二次封装；路由页签 |
| ✓ | `KDropdown` | Dropdown / DropdownMenu | Ant Design、Nuxt UI；Vant 部分覆盖 |
| ✓ | `KMenu` | Menu / Sidebar | Ant Design、Nuxt UI；Vant 部分覆盖 |
| ✓ | `KRouterMenu` | Menu + vue-router（组合） | 二次封装；路由表生成菜单 |
| ✓ | `KAnchor` | Anchor | Ant Design、Nuxt UI |
| ✓ | `KAffix` | Affix / Sticky | Ant Design、Vant |
| ✓ | `KNavBar` | NavBar | Ant Design Mobile、Vant |
| ✓ | `KTabBar` | TabBar / Tabbar | Ant Design Mobile、Vant |

## 数据展示

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KTable` | Table | 四套 |
| ✓ | `KPagination` | Pagination | 四套 |
| ✓ | `KVirtualList` | VirtualList / Listy | kit、Ant Design |

## 移动端专项

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KActionSheet` | ActionSheet / ShareSheet | Ant Design Mobile、Vant；P9 列表 + 宫格 |
| ✓ | `KPicker` | Picker / PickerView / PickerGroup | Ant Design Mobile、Vant；P9 滚轮吸附 + 键盘 |
| ✓ | `KPullToRefresh` | PullToRefresh / PullRefresh | Ant Design Mobile、Vant；P9 触摸/鼠标 |
| ✓ | `KInfiniteScroll` | InfiniteScroll | Ant Design Mobile；P9 IntersectionObserver |
| ✓ | `KSwipeCell` | SwipeCell / SwipeAction / Swipe | Ant Design Mobile、Vant；P9 左右滑 |
| ✓ | `KSearchBar` | SearchBar / Search | Ant Design Mobile、Vant；P9 移动搜索条 |
| ✓ | `KNoticeBar` | NoticeBar | Ant Design Mobile、Vant；P9 滚动/关闭/链接 |
| ✓ | `KIndexBar` | IndexBar / IndexAnchor | Ant Design Mobile、Vant；P9 锚点 + 气泡 |
| ✓ | `KSideBar` | SideBar | Ant Design Mobile、Vant；P9 角标 + 键盘 |
| ✓ | `KNumberKeyboard` | NumberKeyboard / PasscodeInput / PasswordInput | Ant Design Mobile、Vant；P9 三件套 |
| ✓ | `KFloatingBubble` | FloatingBubble | Ant Design Mobile、Vant；P9 吸附悬浮球 |
| ✓ | `KFloatingPanel` | FloatingPanel | Ant Design Mobile、Vant；P9 悬浮面板 |
| ✓ | `KSubmitBar` | SubmitBar / ActionBar | Vant；P9 底部操作条 |
| ✓ | `KCountDown` | CountDown / RollingText | Vant；P9 倒计时 + 滚动数字 |
| ✓ | `KPopup` | Popup / CenterPopup | Ant Design Mobile、Vant；P9 五向弹层 |
| ✓ | `KSafeArea` | SafeArea | Ant Design Mobile；P9 env 安全区 |
| ✓ | `KSignature` | Signature | Vant；P9 Canvas 签名 |

## 已覆盖、不单列

| 已覆盖概念 | 承接方式 |
| --- | --- |
| Toast / Notify | `KMessage` / `KNotification` |
| Dialog | `KModal` |
| Loading / DotLoading | `KSpin` |
| Circle | `KProgress` |
| Field | `KFormItem` + `KInput` |
| Uploader / ImageUploader / FileUpload | `KUpload` |
| ImageViewer / ImagePreview | `KPreview` |
| Sticky | `KAffix` |
| DropdownMenu | `KDropdown` |
| Listy | `KVirtualList` |
| Ellipsis / TextEllipsis | `KText` / `KParagraph` 省略 + `KTooltip` 组合；Table 内部使用 OverflowTooltip |
| Footer / Container / Main / Header | `KLayout` |
| Separator | `KDivider` |
| Theme | `KConfigProvider` |
| Toggle | `KSwitch` |
| InputRating | `KRate` |
| Textarea | `KInput type="textarea"` |
| SelectMenu / InputMenu | `KSelect` / `KAutoComplete` |
| Slideover | `KDrawer` |
| Chip | `KTag` + `KButton` 组合 |
| ProgressGroup | `KProgress` 组合 |
| ToggleGroup / Segmented | `KSegmented` |

## 不纳入基础库

| 范围 | 组件 |
| --- | --- |
| Nuxt UI 页面区块 | `Page*`、`Pricing*`、`Blog*`、`AuthForm` |
| Nuxt UI 领域套件 | `Dashboard*`、`Chat*`、`Editor*`、`Content*` |
| Nuxt UI 集成件 | `ColorMode*`、`LocaleSelect`（转为主题 / i18n 能力项） |
| Vant 业务垂直件 | `Address*`、`Coupon*`、`Contact*`、`Area`、`Barrage` |
