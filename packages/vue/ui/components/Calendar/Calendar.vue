<template>
  <div
    data-part="root"
    class="k-calendar"
    :class="[`k-calendar--${size}`, { 'is-fullscreen': fullscreen, 'is-compact': !fullscreen }, classNames?.root]"
    :style="styles?.root"
  >
    <div data-part="header" class="k-calendar__header" :class="classNames?.header" :style="styles?.header">
      <div data-part="header-title" class="k-calendar__title" :class="classNames?.headerTitle" :style="styles?.headerTitle">
        <slot name="header" :title="title" :prev="prev" :next="next" :today="selectToday">
          {{ title }}
        </slot>
      </div>
      <div data-part="header-actions" class="k-calendar__actions" :class="classNames?.headerActions" :style="styles?.headerActions">
        <button
          type="button"
          class="k-calendar__nav"
          aria-label="上一页"
          @click="prev"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M15 5l-7 7 7 7" />
          </svg>
        </button>
        <button v-if="showToday" type="button" class="k-calendar__today" @click="selectToday">今天</button>
        <button
          type="button"
          class="k-calendar__nav"
          aria-label="下一页"
          @click="next"
        >
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <path d="M9 5l7 7-7 7" />
          </svg>
        </button>
      </div>
    </div>

    <div
      v-if="type === 'date'"
      data-part="weekdays"
      class="k-calendar__weekdays"
      :class="classNames?.weekdays"
      :style="styles?.weekdays"
      role="row"
    >
      <span v-for="day in weekdays" :key="day" class="k-calendar__weekday" role="columnheader">{{ day }}</span>
    </div>

    <div
      ref="gridRef"
      data-part="grid"
      class="k-calendar__grid"
      :class="classNames?.grid"
      :style="styles?.grid"
      role="grid"
      :aria-label="ariaLabel"
      @keydown="onGridKeydown"
    >
      <template v-if="type === 'date'">
        <div v-for="(row, rowIndex) in rows" :key="`row-${rowIndex}`" class="k-calendar__row" role="row">
          <button
            v-for="cell in row"
            :key="cell.ts"
            type="button"
            data-part="cell"
            class="k-calendar__cell"
            :class="[
              classNames?.cell,
              {
                'is-outside': !cell.inView,
                'is-today': cell.today,
                'is-selected': cell.ts === selectedTs,
                'is-disabled': cell.disabled,
              },
            ]"
            :style="styles?.cell"
            role="gridcell"
            :data-ts="cell.ts"
            :tabindex="cell.ts === focusedCellTs ? 0 : -1"
            :disabled="cell.disabled"
            :aria-selected="cell.ts === selectedTs"
            :aria-current="cell.today ? 'date' : undefined"
            :aria-label="cell.date.format('YYYY年M月D日')"
            @click="selectDate(cell)"
            @focus="focusedTs = cell.ts"
          >
            <span data-part="cell-content" class="k-calendar__cell-content" :class="classNames?.content" :style="styles?.content">
              <slot name="dateCell" :date="cell.date" :cell="cell">
                <span class="k-calendar__day">{{ cell.label }}</span>
              </slot>
            </span>
          </button>
        </div>
      </template>

      <template v-else>
        <button
          v-for="(month, index) in months"
          :key="month.ts"
          type="button"
          data-part="cell"
          class="k-calendar__cell k-calendar__month"
          :class="[
            classNames?.cell,
            {
              'is-today': month.today,
              'is-selected': month.ts === selectedTs,
              'is-disabled': month.disabled,
            },
          ]"
          :style="styles?.cell"
          role="gridcell"
          :data-ts="month.ts"
          :tabindex="month.ts === focusedCellTs ? 0 : -1"
          :disabled="month.disabled"
          :aria-selected="month.ts === selectedTs"
          :aria-current="month.today ? 'date' : undefined"
          @click="selectMonth(month)"
          @focus="focusedTs = month.ts"
        >
          <span data-part="cell-content" class="k-calendar__cell-content" :class="classNames?.content" :style="styles?.content">
            {{ index + 1 }}月
          </span>
        </button>
      </template>
    </div>

    <div
      v-if="$slots.footer"
      data-part="footer"
      class="k-calendar__footer"
      :class="classNames?.footer"
      :style="styles?.footer"
    >
      <slot name="footer" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import type { Dayjs } from 'dayjs';
import { kDayjs } from '../../utils/date';

defineOptions({ name: 'KCalendar' });

export type KCalendarType = 'date' | 'month';
export type KCalendarSize = 'sm' | 'md' | 'lg';
type CalendarPart =
  | 'root'
  | 'header'
  | 'headerTitle'
  | 'headerActions'
  | 'weekdays'
  | 'grid'
  | 'cell'
  | 'content'
  | 'footer';

interface KCalendarProps {
  type?: KCalendarType;
  min?: number | string;
  max?: number | string;
  disabledDate?: (date: Dayjs) => boolean;
  firstDayOfWeek?: number;
  showToday?: boolean;
  fullscreen?: boolean;
  size?: KCalendarSize;
  ariaLabel?: string;
  classNames?: Partial<Record<CalendarPart, string>>;
  styles?: Partial<Record<CalendarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCalendarProps>(), {
  type: 'date',
  min: undefined,
  max: undefined,
  disabledDate: undefined,
  firstDayOfWeek: 1,
  showToday: true,
  fullscreen: true,
  size: 'md',
  ariaLabel: '日历',
  classNames: undefined,
  styles: undefined,
});

const model = defineModel<number | null>({ default: null });

const emit = defineEmits<{
  change: [value: number | null, info: { source: CalendarSource }];
  select: [date: Dayjs];
  panelChange: [view: Dayjs];
}>();

type CalendarSource = 'select' | 'today' | 'keyboard';
type GridCell = { date: Dayjs; ts: number; label: string; inView: boolean; today: boolean; disabled: boolean };
type MonthCell = { ts: number; today: boolean; disabled: boolean };

const valueDate = computed(() => (model.value == null ? null : kDayjs(model.value)));
const selectedTs = computed(() => {
  if (!valueDate.value) return null;
  return (props.type === 'month' ? valueDate.value.startOf('month') : valueDate.value.startOf('day')).valueOf();
});

const view = ref<Dayjs>(
  (valueDate.value ?? kDayjs()).startOf(props.type === 'month' ? 'year' : 'month'),
);
const focusedTs = ref<number>(
  selectedTs.value ?? (props.type === 'month' ? kDayjs().startOf('month') : kDayjs().startOf('day')).valueOf(),
);
const focusedCellTs = computed(() => {
  if (props.type === 'month') {
    const focused = kDayjs(focusedTs.value).startOf('month');
    return (focused.isSame(view.value, 'year') ? focused : view.value.startOf('year')).valueOf();
  }
  const focused = kDayjs(focusedTs.value).startOf('day');
  return (focused.isSame(view.value, 'month') ? focused : view.value.startOf('month')).valueOf();
});
const gridRef = ref<HTMLElement | null>(null);

watch(
  () => model.value,
  (next) => {
    if (next == null) return;
    const date = kDayjs(next);
    const unit = props.type === 'month' ? 'year' : 'month';
    if (!view.value.isSame(date, unit)) view.value = date.startOf(unit);
    if (props.type === 'date') focusedTs.value = date.startOf('day').valueOf();
  },
);

const title = computed(() =>
  props.type === 'month' ? view.value.format('YYYY年') : view.value.format('YYYY年M月'),
);

const weekdayLabels = ['日', '一', '二', '三', '四', '五', '六'];
const weekdays = computed(() =>
  Array.from({ length: 7 }, (_, index) => weekdayLabels[(props.firstDayOfWeek + index) % 7]),
);

const minDate = computed(() => (props.min != null ? kDayjs(props.min) : null));
const maxDate = computed(() => (props.max != null ? kDayjs(props.max) : null));

function isDisabled(date: Dayjs): boolean {
  const day = date.startOf('day');
  if (minDate.value && day.isBefore(minDate.value.startOf('day'))) return true;
  if (maxDate.value && day.isAfter(maxDate.value.startOf('day'))) return true;
  return Boolean(props.disabledDate?.(date));
}

const rows = computed<GridCell[][]>(() => {
  const monthStart = view.value.startOf('month');
  const leading = (monthStart.day() - props.firstDayOfWeek + 7) % 7;
  const start = monthStart.subtract(leading, 'day');
  const today = kDayjs();
  const cells: GridCell[] = Array.from({ length: 42 }, (_, index) => {
    const date = start.add(index, 'day');
    return {
      date,
      ts: date.valueOf(),
      label: String(date.date()),
      inView: date.month() === monthStart.month(),
      today: date.isSame(today, 'day'),
      disabled: isDisabled(date),
    };
  });
  return Array.from({ length: 6 }, (_, index) => cells.slice(index * 7, index * 7 + 7));
});

const months = computed<MonthCell[]>(() => {
  const today = kDayjs();
  return Array.from({ length: 12 }, (_, index) => {
    const date = view.value.startOf('year').month(index);
    return {
      ts: date.valueOf(),
      today: date.isSame(today, 'month'),
      disabled: isDisabled(date),
    };
  });
});

function focusCell(ts: number) {
  focusedTs.value = ts;
  nextTick(() => {
    const node = gridRef.value?.querySelector<HTMLElement>(`[data-ts="${ts}"]`);
    node?.focus();
  });
}

function prev() {
  view.value = view.value.subtract(1, props.type === 'month' ? 'year' : 'month');
  emit('panelChange', view.value);
}

function next() {
  view.value = view.value.add(1, props.type === 'month' ? 'year' : 'month');
  emit('panelChange', view.value);
}

function commit(date: Dayjs, source: CalendarSource) {
  const value = (props.type === 'month' ? date.startOf('month') : date.startOf('day')).valueOf();
  const nextView = props.type === 'month' ? date.startOf('year') : date.startOf('month');
  if (!view.value.isSame(nextView, props.type === 'month' ? 'year' : 'month')) view.value = nextView;
  focusedTs.value = value;
  model.value = value;
  emit('change', value, { source });
  emit('select', date);
}

function selectDate(cell: GridCell, source: CalendarSource = 'select') {
  if (cell.disabled) return;
  commit(cell.date, source);
}

function selectMonth(cell: MonthCell, source: CalendarSource = 'select') {
  if (cell.disabled) return;
  commit(kDayjs(cell.ts), source);
}

function selectToday() {
  const today = kDayjs().startOf('day');
  if (isDisabled(today)) return;
  commit(today, 'today');
}

function onGridKeydown(event: KeyboardEvent) {
  const key = event.key;
  const isMonth = props.type === 'month';
  const current = kDayjs(focusedCellTs.value);
  let target: Dayjs | null = null;

  if (isMonth) {
    if (key === 'ArrowLeft') target = current.subtract(1, 'month');
    else if (key === 'ArrowRight') target = current.add(1, 'month');
    else if (key === 'ArrowUp') target = current.subtract(3, 'month');
    else if (key === 'ArrowDown') target = current.add(3, 'month');
    else if (key === 'Home') target = current.startOf('year');
    else if (key === 'End') target = current.endOf('year').startOf('month');
    else if (key === 'PageUp') target = current.subtract(1, 'year');
    else if (key === 'PageDown') target = current.add(1, 'year');
  } else {
    if (key === 'ArrowLeft') target = current.subtract(1, 'day');
    else if (key === 'ArrowRight') target = current.add(1, 'day');
    else if (key === 'ArrowUp') target = current.subtract(7, 'day');
    else if (key === 'ArrowDown') target = current.add(7, 'day');
    else if (key === 'Home') target = current.startOf('week');
    else if (key === 'End') target = current.endOf('week');
    else if (key === 'PageUp') target = current.subtract(1, 'month');
    else if (key === 'PageDown') target = current.add(1, 'month');
  }

  if (!target) return;
  event.preventDefault();
  const targetTs = isMonth ? target.startOf('month').valueOf() : target.startOf('day').valueOf();
  if (!view.value.isSame(target, isMonth ? 'year' : 'month')) {
    view.value = target.startOf(isMonth ? 'year' : 'month');
    emit('panelChange', view.value);
  }
  focusCell(targetTs);
  if (!isDisabled(target)) {
    model.value = targetTs;
    emit('change', targetTs, { source: 'keyboard' });
    emit('select', target);
  }
}
</script>

<style>
.k-calendar {
  --k-calendar-cell-size: 40px;
  --k-calendar-font-size: var(--k-font-size);
  --k-calendar-hover-bg: var(--k-color-fill-secondary);
  --k-calendar-selected-bg: var(--k-color-primary);
  --k-calendar-selected-color: var(--k-color-text-light-solid);

  display: flex;
  flex-direction: column;
  gap: 8px;
  width: 100%;
  min-width: 0;
  padding: 12px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-lg);
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font-size: var(--k-calendar-font-size);
}
.k-calendar--sm {
  --k-calendar-cell-size: 32px;
  --k-calendar-font-size: var(--k-font-size-sm);
}
.k-calendar--lg {
  --k-calendar-cell-size: 46px;
  --k-calendar-font-size: var(--k-font-size-lg);
}
.k-calendar.is-compact { padding: 8px; border: none; background: transparent; }
.k-calendar__header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
}
.k-calendar__title {
  font-size: 1.05em;
  font-weight: var(--k-font-weight-strong);
}
.k-calendar__actions {
  display: inline-flex;
  align-items: center;
  gap: 4px;
}
.k-calendar__nav,
.k-calendar__today {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 28px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text-secondary);
  font: inherit;
  font-size: var(--k-font-size-sm);
  cursor: pointer;
  transition: background var(--k-motion-duration-fast) var(--k-motion-ease-out), color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-calendar__nav { width: 28px; padding: 0; }
.k-calendar__nav:hover,
.k-calendar__today:hover {
  background: var(--k-calendar-hover-bg);
  color: var(--k-color-text);
}
.k-calendar__nav:focus-visible,
.k-calendar__today:focus-visible {
  outline: none;
  box-shadow: var(--k-control-outline);
}
.k-calendar__weekdays {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  color: var(--k-color-text-tertiary);
  font-size: var(--k-font-size-sm);
  text-align: center;
}
.k-calendar__weekday {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 28px;
}
.k-calendar__grid {
  display: flex;
  flex-direction: column;
  gap: 2px;
  outline: none;
}
.k-calendar__row {
  display: grid;
  grid-template-columns: repeat(7, 1fr);
  gap: 2px;
}
.k-calendar__cell {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  height: var(--k-calendar-cell-size);
  padding: 2px;
  border: none;
  border-radius: var(--k-border-radius);
  background: transparent;
  color: inherit;
  font: inherit;
  cursor: pointer;
  transition: background var(--k-motion-duration-fast) var(--k-motion-ease-out), color var(--k-motion-duration-fast) var(--k-motion-ease-out);
}
.k-calendar__cell:hover:not(.is-disabled) {
  background: var(--k-calendar-hover-bg);
}
.k-calendar__cell:focus-visible {
  outline: none;
  box-shadow: inset 0 0 0 2px var(--k-color-primary);
}
.k-calendar__cell.is-outside {
  color: var(--k-color-text-quaternary);
}
.k-calendar__cell.is-today .k-calendar__day {
  color: var(--k-color-primary);
  font-weight: var(--k-font-weight-strong);
}
.k-calendar__cell.is-selected {
  background: var(--k-calendar-selected-bg);
  color: var(--k-calendar-selected-color);
}
.k-calendar__cell.is-selected .k-calendar__day {
  color: inherit;
}
.k-calendar__cell.is-disabled {
  opacity: 0.4;
  cursor: not-allowed;
}
.k-calendar__cell-content {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 100%;
  border-radius: inherit;
}
.k-calendar__day {
  font-variant-numeric: tabular-nums;
}
.k-calendar__grid:has(.k-calendar__month) {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 6px;
}
.k-calendar__month {
  height: calc(var(--k-calendar-cell-size) * 1.5);
}
.k-calendar__footer {
  padding-top: 8px;
  border-top: 1px solid var(--k-color-border-secondary);
  color: var(--k-color-text-secondary);
  font-size: var(--k-font-size-sm);
}
@media (prefers-reduced-motion: reduce) {
  .k-calendar__cell,
  .k-calendar__nav,
  .k-calendar__today {
    transition: none;
  }
}
</style>
