# K UI 组件对照清单

> 更新：2026-11-21
> P1–P7 已落地 80 个组件；另有 14 个通用缺口、17 个移动端专项缺口。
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
| ☐ | `KScrollArea` | ScrollArea | Nuxt UI |
| ☐ | `KSplitter` | Splitter | Ant Design、Nuxt UI |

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
| ✓ | `KCalendar` | Calendar | 四套 |
| ✓ | `KTimeline` / `KTimelineItem` | Timeline | Ant Design、Nuxt UI |
| ✓ | `KStatistic` | Statistic | Ant Design |
| ✓ | `KImage` | Image | Ant Design、Ant Design Mobile、Vant |
| ✓ | `KCarousel` | Carousel / Swiper | 四套 |
| ☐ | `KQRCode` | QRCode | Ant Design |
| ☐ | `KWatermark` | Watermark | Ant Design、Ant Design Mobile、Vant |
| ☐ | `KMasonry` | Masonry | Ant Design |
| ☐ | `KBorderBeam` | BorderBeam | Ant Design |
| ☐ | `KMarquee` | Marquee | Nuxt UI |
| ☐ | `KUser` | User | Nuxt UI；可由 Avatar + Typography 组合 |
| ☐ | `KBanner` | Banner | Nuxt UI；可由 Alert 变体覆盖 |
| ☐ | `KKbd` | Kbd | Nuxt UI |
| ✓ | `KChart` | Chart | Nuxt UI；内置零依赖 SVG，`#chart` 插槽适配外部图表库 |
| ☐ | `KFloatButton` | FloatButton | Ant Design、Ant Design Mobile |

## 表单与录入

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KInput` | Input / Textarea | 四套 |
| ✓ | `KInputNumber` | InputNumber / Stepper | 四套 |
| ✓ | `KSelect` | Select / SelectMenu / InputMenu | 四套；Listbox 场景部分覆盖 |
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
| ✓ | `KPinInput` | PinInput / PasscodeInput / PasswordInput | Ant Design Mobile、Vant、Nuxt UI |
| ☐ | `KListbox` | Listbox | Nuxt UI；无触发器 headless 选择基座 |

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
| ✓ | `KCommandPalette` | CommandPalette | Nuxt UI |
| ✓ | `KNavigationMenu` | NavigationMenu | Nuxt UI |
| ☐ | `KContextMenu` | ContextMenu | Nuxt UI |
| ☐ | `KTour` | Tour | Ant Design |

## 导航与滚动辅助

| 状态 | 组件 | 参考组件 | 参考库 / 备注 |
| --- | --- | --- | --- |
| ✓ | `KBreadcrumb` | Breadcrumb | 四套 |
| ✓ | `KSteps` | Steps / Stepper | 四套 |
| ✓ | `KTabs` | Tabs / CapsuleTabs / JumboTabs | 四套 |
| ✓ | `KDropdown` | Dropdown / DropdownMenu | Ant Design、Nuxt UI；Vant 部分覆盖 |
| ✓ | `KMenu` | Menu / Sidebar | Ant Design、Nuxt UI；Vant 部分覆盖 |
| ✓ | `KAnchor` | Anchor | Ant Design、Nuxt UI |
| ✓ | `KBackTop` | BackTop | Ant Design、Vant |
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
| ☐ | `KActionSheet` / `KShareSheet` | ActionSheet / ShareSheet | Ant Design Mobile、Vant |
| ☐ | `KPicker` / `KPickerView` | Picker / PickerView / PickerGroup | Ant Design Mobile、Vant |
| ☐ | `KPullToRefresh` | PullToRefresh / PullRefresh | Ant Design Mobile、Vant |
| ☐ | `KInfiniteScroll` | InfiniteScroll | Ant Design Mobile |
| ☐ | `KSwipeCell` / `KSwipeAction` | SwipeCell / SwipeAction / Swipe | Ant Design Mobile、Vant |
| ☐ | `KSearchBar` | SearchBar / Search | Ant Design Mobile、Vant |
| ☐ | `KNoticeBar` | NoticeBar | Ant Design Mobile、Vant |
| ☐ | `KIndexBar` / `KIndexAnchor` | IndexBar / IndexAnchor | Ant Design Mobile、Vant |
| ☐ | `KSideBar` | SideBar | Ant Design Mobile、Vant |
| ☐ | `KNumberKeyboard` / `KPasscodeInput` / `KPasswordInput` | NumberKeyboard / PasscodeInput / PasswordInput | Ant Design Mobile、Vant |
| ☐ | `KFloatingBubble` | FloatingBubble | Ant Design Mobile、Vant |
| ☐ | `KFloatingPanel` | FloatingPanel | Ant Design Mobile、Vant |
| ☐ | `KSubmitBar` / `KActionBar` | SubmitBar / ActionBar | Vant |
| ☐ | `KCountDown` / `KRollingText` | CountDown / RollingText | Vant |
| ☐ | `KPopup` / `KCenterPopup` | Popup / CenterPopup | Ant Design Mobile、Vant |
| ☐ | `KSafeArea` | SafeArea | Ant Design Mobile |
| ☐ | `KSignature` | Signature | Vant |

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
| Ellipsis / TextEllipsis | 省略能力 / `KOverflowTooltip` |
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
| ToggleGroup / Segmented | 待补 `KSegmented`，暂不重复登记 |

## 不纳入基础库

| 范围 | 组件 |
| --- | --- |
| Nuxt UI 页面区块 | `Page*`、`Pricing*`、`Blog*`、`AuthForm` |
| Nuxt UI 领域套件 | `Dashboard*`、`Chat*`、`Editor*`、`Content*` |
| Nuxt UI 集成件 | `ColorMode*`、`LocaleSelect`（转为主题 / i18n 能力项） |
| Vant 业务垂直件 | `Address*`、`Coupon*`、`Contact*`、`Area`、`Barrage` |