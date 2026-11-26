<template>
  <div
    data-part="root"
    class="k-calendar"
    :class="[`k-calendar--${size}`, `k-calendar--${type}`, { 'is-disabled': disabled }, classNames?.root]"
    :style="styles?.root"
    role="group"
    :aria-label="ariaLabel"
  >
    <div data-part="header" class="k-calendar__header" :class="classNames?.header" :style="styles?.header">
      <button
        type="button"
        data-part="nav"
        class="k-calendar__nav"
        :class="classNames?.nav"
        :style="styles?.nav"
        :aria-label="type === 'month' ? '上一年' : '上一月'"
        :disabled="disabled"
        @click="changePanel(-1)"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7" /></svg>
      </button>

      <div data-part="title" class="k-calendar__title" :class="classNames?.title" :style="styles?.title" aria-live="polite">
        <slot name="title" :date="view" :title="titleText">{{ titleText }}</slot>
      </div>

      <button
        type="button"
        data-part="nav"
        class="k-calendar__nav"
        :class="classNames?.nav"
        :style="styles?.nav"
        :aria-label="type === 'month' ? '下一年' : '下一月'"
        :disabled="disabled"
        @click="changePanel(1)"
      >
        <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7" /></svg>
      </button>
    </div>

    <div v-if="type === 'date'" data-part="weekdays" class="k-calendar__weekdays" :class="classNames?.weekdays" :style="styles?.weekdays" aria-hidden="true">
      <span v-for="weekday in WEEKDAYS" :key="weekday">{{ weekday }}</span>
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
      <div v-for="(row, rowIndex) in rows" :key="rowIndex" class="k-calendar__row" role="row">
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
              'is-selected': cell.selected,
              'is-disabled': cell.disabled,
            },
          ]"
          :style="styles?.cell"
          role="gridcell"
          :data-ts="cell.ts"
          :tabindex="cell.ts === activeTs && !cell.disabled ? 0 : -1"
          :disabled="cell.disabled"
          :aria-selected="cell.selected"
          :aria-current="cell.today ? 'date' : undefined"
          :aria-label="cellAriaLabel(cell)"
          @click="selectCell(cell)"
          @focus="activeTs = cell.ts"
        >
          <span class="k-calendar__cell-label">{{ cell.label }}</span>
          <span
            v-if="markersFor(cell).length"
            data-part="marker"
            class="k-calendar__marker"
            :class="classNames?.marker"
            :style="[markerStyle(cell), styles?.marker]"
            aria-hidden="true"
          />
        </button>
      </div>
    </div>

    <div v-if="showToday || $slots.footer" data-part="footer" class="k-calendar__footer" :class="classNames?.footer" :style="styles?.footer">
      <slot name="footer" :view="view" :select="selectToday">
        <button v-if="showToday" type="button" class="k-calendar__today" :disabled="disabled" @click="selectToday">
          今天
        </button>
      </slot>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue';
import type { CSSProperties } from 'vue';
import type { Dayjs } from 'dayjs';
import {
  WEEKDAYS,
  buildRows,
  kDayjs,
  panelTitle,
} from '../../../utils/date';
import type { KDateCell, KPickerMode } from '../../../utils/date';

defineOptions({ name: 'KCalendar' });

export type KCalendarType = 'date' | 'month';
export type KCalendarSize = 'sm' | 'md' | 'lg';
export type KCalendarValue = string | Date | null;
export interface KCalendarMarker {
  date: KCalendarValue;
  color?: string;
  label?: string;
}

type CalendarPart =
  | 'root' | 'header' | 'nav' | 'title' | 'weekdays' | 'grid'
  | 'cell' | 'marker' | 'footer';

interface KCalendarProps {
  type?: KCalendarType;
  size?: KCalendarSize;
  min?: KCalendarValue;
  max?: KCalendarValue;
  disabled?: boolean;
  showToday?: boolean;
  disabledDate?: (date: Date) => boolean;
  markers?: KCalendarMarker[];
  format?: string;
  ariaLabel?: string;
  classNames?: Partial<Record<CalendarPart, string>>;
  styles?: Partial<Record<CalendarPart, CSSProperties>>;
}

const props = withDefaults(defineProps<KCalendarProps>(), {
  type: 'date',
  size: 'md',
  min: undefined,
  max: undefined,
  disabled: false,
  showToday: true,
  disabledDate: undefined,
  markers: () => [],
  format: undefined,
  ariaLabel: '日历',
});

const model = defineModel<KCalendarValue>({ default: undefined });
const emit = defineEmits<{
  change: [value: string, date: Date];
  panelChange: [date: Date];
}>();

const gridRef = ref<HTMLElement | null>(null);
const picker = computed<KPickerMode>(() => props.type);
const level = computed(() => (props.type === 'month' ? 'month' : 'date'));
const valueDayjs = computed<Dayjs | null>(() => (model.value ? kDayjs(model.value) : null));
const view = ref<Dayjs>((valueDayjs.value ?? kDayjs()).startOf(props.type === 'month' ? 'year' : 'month'));
const activeTs = ref(0);

const minDay = computed(() => (props.min ? kDayjs(props.min).startOf('day') : null));
const maxDay = computed(() => (props.max ? kDayjs(props.max).endOf('day') : null));

function isDisabled(d: Dayjs) {
  if (props.disabled) return true;
  if (props.type === 'month') {
    const monthStart = d.startOf('month');
    const monthEnd = d.endOf('month');
    if (minDay.value && monthEnd.isBefore(minDay.value, 'day')) return true;
    if (maxDay.value && monthStart.isAfter(maxDay.value, 'day')) return true;
  } else {
    if (minDay.value && d.isBefore(minDay.value, 'day')) return true;
    if (maxDay.value && d.isAfter(maxDay.value, 'day')) return true;
  }
  return props.disabledDate ? props.disabledDate(new Date(d.valueOf())) : false;
}

const rows = computed<KDateCell[][]>(() =>
  buildRows(view.value, level.value, picker.value, {
    value: valueDayjs.value,
    disabled: isDisabled,
  }),
);

const flatCells = computed(() => rows.value.flat());
const titleText = computed(() => panelTitle(view.value, level.value));

const markerMap = computed(() => {
  const map = new Map<string, KCalendarMarker[]>();
  for (const marker of props.markers) {
    if (!marker.date) continue;
    const key = kDayjs(marker.date).format('YYYY-MM-DD');
    const list = map.get(key) ?? [];
    list.push(marker);
    map.set(key, list);
  }
  return map;
});

function markersFor(cell: KDateCell) {
  if (props.type === 'month') return [];
  return markerMap.value.get(cell.date.format('YYYY-MM-DD')) ?? [];
}

function markerStyle(cell: KDateCell) {
  const color = markersFor(cell)[0]?.color;
  return color ? { background: color } : {};
}

function cellAriaLabel(cell: KDateCell) {
  if (props.type === 'month') return `${view.value.year()}年${cell.label}`;
  return `${cell.date.year()}年${cell.date.month() + 1}月${cell.date.date()}日${cell.today ? '，今天' : ''}`;
}

function setActiveForCurrent() {
  const cells = flatCells.value;
  if (!cells.length) return;
  const selected = cells.find(cell => cell.selected && !cell.disabled);
  const today = cells.find(cell => cell.today && !cell.disabled);
  const first = cells.find(cell => !cell.disabled);
  activeTs.value = (selected ?? today ?? first ?? cells[0]).ts;
}

watch(rows, setActiveForCurrent, { immediate: true });
watch(
  () => props.type,
  type => {
    view.value = (valueDayjs.value ?? kDayjs()).startOf(type === 'month' ? 'year' : 'month');
  },
);
watch(
  () => model.value,
  value => {
    if (!value) return;
    const d = kDayjs(value);
    view.value = d.startOf(props.type === 'month' ? 'year' : 'month');
  },
);

function outputFormat() {
  if (props.format) return props.format;
  return props.type === 'month' ? 'YYYY-MM' : 'YYYY-MM-DD';
}

function emitValue(d: Dayjs) {
  const value = d.format(outputFormat());
  model.value = value;
  emit('change', value, new Date(d.valueOf()));
}

function selectCell(cell: KDateCell) {
  if (cell.disabled) return;
  if (props.type === 'date' && !cell.inView) view.value = cell.date.startOf('month');
  emitValue(cell.date);
}

function selectToday() {
  if (props.disabled) return;
  const today = kDayjs();
  if (props.type === 'month') view.value = today.startOf('year');
  else view.value = today.startOf('month');
  if (!isDisabled(today)) emitValue(today);
}

function changePanel(delta: number) {
  if (props.disabled) return;
  view.value = view.value.add(delta, props.type === 'month' ? 'year' : 'month');
  emit('panelChange', new Date(view.value.valueOf()));
}

function focusCell(ts: number) {
  activeTs.value = ts;
  nextTick(() => {
    gridRef.value
      ?.querySelector<HTMLElement>(`[data-ts="${ts}"]`)
      ?.focus();
  });
}

function moveActive(step: number) {
  const cells = flatCells.value;
  if (!cells.length) return;
  const current = cells.findIndex(cell => cell.ts === activeTs.value);
  let index = current;
  for (let i = 0; i < cells.length; i += 1) {
    index = (index + step + cells.length) % cells.length;
    if (!cells[index].disabled) {
      focusCell(cells[index].ts);
      return;
    }
  }
}

function onGridKeydown(event: KeyboardEvent) {
  if (props.disabled) return;
  const columns = props.type === 'date' ? 7 : 3;
  const cells = flatCells.value;
  const current = cells.findIndex(cell => cell.ts === activeTs.value);
  if (current < 0) return;

  if (event.key === 'ArrowRight') {
    event.preventDefault();
    moveActive(1);
  } else if (event.key === 'ArrowLeft') {
    event.preventDefault();
    moveActive(-1);
  } else if (event.key === 'ArrowDown') {
    event.preventDefault();
    moveActive(columns);
  } else if (event.key === 'ArrowUp') {
    event.preventDefault();
    moveActive(-columns);
  } else if (event.key === 'Home') {
    event.preventDefault();
    moveActive(-(current % columns));
  } else if (event.key === 'End') {
    event.preventDefault();
    moveActive(columns - 1 - (current % columns));
  } else if (event.key === 'PageUp') {
    event.preventDefault();
    changePanel(-1);
  } else if (event.key === 'PageDown') {
    event.preventDefault();
    changePanel(1);
  } else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault();
    const cell = cells[current];
    if (cell) selectCell(cell);
  }
}
</script>

<style>
.k-calendar {
  --k-calendar-cell-size: 36px;
  --k-calendar-gap: 2px;
  --k-calendar-font-size: var(--k-font-size);

  display: flex;
  width: 100%;
  max-width: 360px;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-lg);
  background: var(--k-color-bg-container);
  color: var(--k-color-text);
  font-family: var(--k-font-family);
  font-size: var(--k-calendar-font-size);
}
.k-calendar--sm {
  --k-calendar-cell-size: 30px;
  --k-calendar-font-size: var(--k-font-size-sm);
  max-width: 300px;
  padding: 10px;
}
.k-calendar--lg {
  --k-calendar-cell-size: 42px;
  --k-calendar-font-size: var(--k-font-size-lg);
  max-width: 420px;
  padding: 14px;
}
.k-calendar__header {
  display: flex;
  align-items: center;
  gap: 6px;
}
.k-calendar__title {
  flex: 1;
  color: var(--k-color-text);
  font-size: 1.05em;
  font-weight: 600;
  text-align: center;
}
.k-calendar__nav {
  display: inline-flex;
  width: 28px;
  height: 28px;
  flex: none;
  align-items: center;
  justify-content: center;
  padding: 0;
  border: none;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text-secondary);
  cursor: pointer;
}
.k-calendar__nav:hover:not(:disabled) {
  background: var(--k-color-fill-secondary);
  color: var(--k-color-text);
}
.k-calendar__nav:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-calendar__nav:disabled {
  cursor: not-allowed;
  opacity: 0.4;
}
.k-calendar__weekdays,
.k-calendar__row {
  display: grid;
  grid-template-columns: repeat(7, minmax(0, 1fr));
  gap: var(--k-calendar-gap);
}
.k-calendar--month .k-calendar__row {
  grid-template-columns: repeat(3, minmax(0, 1fr));
}
.k-calendar__weekdays {
  color: var(--k-color-text-tertiary);
  font-size: 0.85em;
  text-align: center;
}
.k-calendar__weekdays span {
  padding: 2px 0;
}
.k-calendar__grid {
  display: flex;
  flex-direction: column;
  gap: var(--k-calendar-gap);
  outline: none;
}
.k-calendar--month .k-calendar__grid {
  gap: 6px;
}
.k-calendar__cell {
  position: relative;
  display: flex;
  min-width: 0;
  height: var(--k-calendar-cell-size);
  align-items: center;
  justify-content: center;
  padding: 0;
  border: 1px solid transparent;
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-text);
  font-family: inherit;
  font-size: inherit;
  cursor: pointer;
  outline: none;
}
.k-calendar--month .k-calendar__cell {
  height: calc(var(--k-calendar-cell-size) * 1.5);
}
.k-calendar__cell:hover:not(:disabled) {
  background: var(--k-color-fill-secondary);
}
.k-calendar__cell.is-today:hover:not(:disabled) {
  background: var(--k-color-primary-bg-hover);
}
.k-calendar__cell.is-selected:hover:not(:disabled) {
  border-color: var(--k-color-primary-hover);
  background: var(--k-color-primary-hover);
  color: #fff;
}
.k-calendar__cell:focus-visible {
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-calendar__cell.is-outside {
  color: var(--k-color-text-quaternary);
}
.k-calendar__cell.is-today {
  border-color: var(--k-color-primary-border);
  color: var(--k-color-primary-text);
  font-weight: 600;
}
.k-calendar__cell.is-selected {
  border-color: var(--k-color-primary);
  background: var(--k-color-primary);
  color: #fff;
}
.k-calendar__cell.is-selected.is-today {
  color: #fff;
}
.k-calendar__cell.is-disabled {
  color: var(--k-color-text-quaternary);
  cursor: not-allowed;
  opacity: 0.45;
}
.k-calendar__marker {
  position: absolute;
  bottom: 4px;
  left: 50%;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: var(--k-color-warning);
  transform: translateX(-50%);
}
.k-calendar__cell.is-selected .k-calendar__marker {
  background: #fff;
}
.k-calendar__footer {
  display: flex;
  align-items: center;
  justify-content: center;
  padding-top: 2px;
}
.k-calendar__today {
  min-height: 28px;
  padding: 0 12px;
  border: 1px solid var(--k-color-border-secondary);
  border-radius: var(--k-border-radius-sm);
  background: transparent;
  color: var(--k-color-primary-text);
  font-family: inherit;
  font-size: var(--k-font-size-sm);
  cursor: pointer;
}
.k-calendar__today:hover:not(:disabled) {
  border-color: var(--k-color-primary-border);
  background: var(--k-color-primary-bg);
}
.k-calendar__today:focus-visible {
  outline: none;
  box-shadow: 0 0 0 var(--k-control-outline-width) var(--k-control-outline);
}
.k-calendar.is-disabled {
  opacity: 0.6;
}
</style>